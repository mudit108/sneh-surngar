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

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);

// Alternate links lie flat and upright, like a real cable chain.
function cableChain(curve, mat) {
  const n = Math.floor(curve.getLength() / LINK);
  const geo = new THREE.TorusGeometry(0.036, 0.009, 6, 16);
  geo.scale(1.45, 1, 1);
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
  const geo = new THREE.TorusGeometry(RING_R, RING_T, 16, 32);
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

function heartShape(scale, n = 64) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = 16 * Math.sin(a) ** 3;
    const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    const v = [(x / 32) * scale, ((y + 2.5) / 32) * scale];
    if (i === 0) s.moveTo(...v);
    else s.lineTo(...v);
  }
  return s;
}

// Deep, faceted green: darker than the shared stone so it reads as emerald.
function heartGem(mats) {
  mats.heartGem ??= new THREE.MeshPhysicalMaterial({
    color: mats.gem.color.clone().multiplyScalar(0.36), metalness: 0.5, roughness: 0.03,
    flatShading: true, clearcoat: 1, envMapIntensity: 2.2,
    emissive: mats.gem.color.clone().multiplyScalar(0.06),
  });
  return mats.heartGem;
}

function heartCharm(mats, seg) {
  const g = new THREE.Group();
  const bezel = new THREE.ExtrudeGeometry(heartShape(1), {
    depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3,
  });
  bezel.translate(0, 0, -0.06);
  g.add(new THREE.Mesh(bezel, mats.metal));

  // Few outline points and a stepped bevel give the stone flat facets.
  const stone = new THREE.ExtrudeGeometry(heartShape(0.74, Math.max(14, seg * 2)), {
    depth: 0.02, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.08, bevelSegments: 2,
  });
  stone.translate(0, 0, 0.03);
  g.add(new THREE.Mesh(stone, heartGem(mats)));

  // Milgrain: a ring of tiny gold beads around the bezel.
  const outline = heartShape(1.1).getSpacedPoints(24);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.048, 10, 8), mats.metal, outline.length - 1);
  const m = new THREE.Matrix4();
  for (let i = 0; i < outline.length - 1; i++) dots.setMatrixAt(i, m.makeTranslation(outline[i].x, outline[i].y, 0.03));
  g.add(dots);

  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 20), mats.metal);
  loop.position.y = 0.33; // sits in the dip between the lobes
  g.add(loop);
  g.scale.setScalar(HEART);
  return g;
}

export function makeHeartCharms(mats, { seg = 10 } = {}) {
  const g = new THREE.Group();
  const curve = chainCurve();
  g.add(cableChain(curve, mats.metal));
  mats.ring ??= mats.metal.clone();
  mats.ring.roughness = 0.3; // polished but bright, like the photo's rondelles
  mats.ring.envMapIntensity = 1.8;
  const { inst, spots } = rondelles(curve, mats.ring);
  g.add(inst);
  const ringGeo = new THREE.TorusGeometry(0.028, 0.007, 6, 16);
  for (const [i, drop] of CHARMS) {
    // A lower charm hangs on a short run of linked jump rings.
    for (let k = 0; k <= Math.round(drop / 0.05); k++) {
      const jump = new THREE.Mesh(ringGeo, mats.metal);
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
