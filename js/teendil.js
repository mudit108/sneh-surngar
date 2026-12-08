// Teen Dil, modelled on the brand's photo: a fine gold cable chain, seven
// chunky rondelle rings touching at the front, and three green heart charms in
// beaded gold bezels hanging from the 1st, 4th and 7th rings.
import * as THREE from 'three';

const LINK = 0.085; // cable link pitch
const RING_R = 0.045; // rondelle: torus radius and tube
const RING_T = 0.042;
const HEART = 0.21; // charm width
const CHARMS = [[0, 0], [3, 0.1], [6, 0]]; // [ring index, extra drop]: the middle heart hangs lower

const PATH = [[1.6, 0.6], [1.22, -0.15], [0.8, -0.78], [0.48, -1.1], [0.22, -1.24], [0, -1.27]];

function chainCurve() {
  const right = PATH.map(([x, y]) => new THREE.Vector3(x, y, 0));
  const left = PATH.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector3(-x, y, 0));
  return new THREE.CatmullRomCurve3([...right, ...left], false, 'centripetal');
}

// Polished yellow gold, as in the photo: near-mirror metal with a clear lacquer glint.
function gold(mats) {
  mats.tdGold ??= new THREE.MeshPhysicalMaterial({
    color: 0xffd98c, metalness: 1, roughness: 0.17, envMapIntensity: 2.1,
    clearcoat: 0.6, clearcoatRoughness: 0.04,
    emissive: 0x3a2808, // lifts the shadowed side so it stays gold, not brown
  });
  return mats.tdGold;
}

// Deep emerald: no metal, glassy specular flashes on every facet and a faint inner glow.
function emerald(mats) {
  mats.tdEmerald ??= new THREE.MeshPhysicalMaterial({
    color: 0x05622d, metalness: 0, roughness: 0, ior: 1.58, specularIntensity: 1,
    envMapIntensity: 1.7, flatShading: true,
    emissive: 0x022a14,
  });
  return mats.tdEmerald;
}

// A small four-point glint, like light catching a facet.
let glintTex = null;
function glint(mats) {
  if (!glintTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 10);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const ray = (w, h) => {
      const r = x.createLinearGradient(32 - w, 32 - h, 32 + w, 32 + h);
      r.addColorStop(0, 'rgba(255,255,255,0)');
      r.addColorStop(0.5, 'rgba(255,255,255,.95)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = r;
      x.fillRect(32 - Math.max(w, 1), 32 - Math.max(h, 1), Math.max(w, 1) * 2, Math.max(h, 1) * 2);
    };
    ray(30, 0);
    ray(0, 30);
    glintTex = new THREE.CanvasTexture(c);
    glintTex.colorSpace = THREE.SRGBColorSpace;
  }
  mats.tdGlint ??= new THREE.SpriteMaterial({
    map: glintTex, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const sp = new THREE.Sprite(mats.tdGlint);
  sp.userData.noFit = true;
  return sp;
}

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);

// Alternate links lie flat and upright, like a real cable chain.
function cableChain(curve, mat) {
  const n = Math.floor(curve.getLength() / LINK);
  const geo = new THREE.TorusGeometry(0.036, 0.009, 6, 16);
  geo.scale(1.45, 1, 0.6); // flattened, diamond-cut style links that catch the light
  const inst = new THREE.InstancedMesh(geo, mat, n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const turn = new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2);
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    q.setFromUnitVectors(X, curve.getTangentAt(t));
    if (i % 2) q.multiply(turn);
    inst.setMatrixAt(i, m.compose(curve.getPointAt(t), q, one));
  }
  return inst;
}

// Rondelles sit tight together, threaded on the chain at the front.
function rondelles(curve, mat) {
  const L = curve.getLength();
  const geo = new THREE.TorusGeometry(RING_R, RING_T, 24, 48);
  const inst = new THREE.InstancedMesh(geo, mat, 7);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const spots = [];
  for (let i = 0; i < 7; i++) {
    const t = 0.5 + ((i - 3) * RING_T * 2.05) / L;
    const p = curve.getPointAt(t);
    q.setFromUnitVectors(Z, curve.getTangentAt(t)); // the hole runs along the chain
    inst.setMatrixAt(i, m.compose(p, q, one));
    spots.push(p);
  }
  return { inst, spots };
}

function heartPoints(scale, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = 16 * Math.sin(a) ** 3;
    const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    pts.push([(x / 32) * scale, ((y + 2.5) / 32) * scale]);
  }
  return pts;
}

function heartShape(scale, n = 64) {
  const s = new THREE.Shape();
  heartPoints(scale, n).forEach((v, i) => (i ? s.lineTo(...v) : s.moveTo(...v)));
  s.closePath();
  return s;
}

// A heart cut: girdle, a ring of crown facets, a flat table, and a pointed pavilion.
// Built without shared vertices so every facet is flat and flashes on its own.
function heartCutGeometry(n) {
  const rings = [[0.9, 0], [0.74, 0.1], [0.5, 0.15]].map(([sc, z]) => heartPoints(sc, n).map(([x, y]) => [x, y, z]));
  const pos = [];
  const tri = (a, b, c) => pos.push(...a, ...c, ...b); // wound so facets face out
  for (let r = 0; r < rings.length - 1; r++) {
    const lo = rings[r], hi = rings[r + 1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(lo[i], lo[j], hi[j]);
      tri(lo[i], hi[j], hi[i]);
    }
  }
  const table = rings[2], girdle = rings[0];
  const top = [0, 0.02, 0.15], apex = [0, 0.02, -0.16];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(table[i], table[j], top);
    tri(girdle[j], girdle[i], apex);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function heartCharm(mats, seg) {
  const g = new THREE.Group();
  const bezel = new THREE.ExtrudeGeometry(heartShape(1), {
    depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3,
  });
  bezel.translate(0, 0, -0.06);
  g.add(new THREE.Mesh(bezel, gold(mats)));

  const stone = new THREE.Mesh(heartCutGeometry(Math.max(16, seg * 2)), emerald(mats));
  stone.position.z = 0.04;
  g.add(stone);
  const shine = glint(mats);
  shine.position.set(-0.2, 0.12, 0.25); // on the upper left crown facets
  shine.scale.setScalar(0.42);
  g.add(shine);

  // Milgrain: a ring of tiny gold beads around the bezel.
  const outline = heartShape(1.1).getSpacedPoints(24);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.048, 10, 8), gold(mats), outline.length - 1);
  const m = new THREE.Matrix4();
  for (let i = 0; i < outline.length - 1; i++) dots.setMatrixAt(i, m.makeTranslation(outline[i].x, outline[i].y, 0.03));
  g.add(dots);

  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 20), gold(mats));
  loop.position.y = 0.33; // sits in the dip between the lobes
  g.add(loop);
  g.scale.setScalar(HEART);
  return g;
}

export function makeHeartCharms(mats, { seg = 10 } = {}) {
  const g = new THREE.Group();
  const curve = chainCurve();
  g.add(cableChain(curve, gold(mats)));
  const { inst, spots } = rondelles(curve, gold(mats));
  g.add(inst);
  const ringGeo = new THREE.TorusGeometry(0.028, 0.007, 6, 16);
  for (const [i, drop] of CHARMS) {
    // A lower charm hangs on a short run of linked jump rings.
    for (let k = 0; k <= Math.round(drop / 0.05); k++) {
      const jump = new THREE.Mesh(ringGeo, gold(mats));
      jump.position.copy(spots[i]).add(new THREE.Vector3(0, -(RING_R + RING_T) - 0.02 - k * 0.05, 0));
      if (k % 2) jump.rotation.y = Math.PI / 2;
      g.add(jump);
    }
    const c = heartCharm(mats, seg);
    c.position.copy(spots[i]).add(new THREE.Vector3(0, -(RING_R + RING_T) - 0.16 - drop, 0.01));
    g.add(c);
  }
  return g;
}
