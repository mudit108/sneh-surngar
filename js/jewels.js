// Procedural jewellery: no model files. Gems are faceted mirror-metal so the
// room environment gives them sparkle without costly refraction.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeBeadPendant } from './kahwa.js';
import { makeHeartCharms } from './teendil.js';
import { makeTrikon, makeTitli, makeLariat, makeVine, makeSnake } from './pieces/necklaces.js';
import { makeHammered, makeSet4, makeSquareDrop, makeEnamelStuds } from './pieces/earrings.js';
import { makeSolitaireRings } from './pieces/rings.js';
import {
  makeTennis, makeTitliBangle, makeMeena, makeKada, makeChaukor, makeLeafChain, makeThreeChains,
} from './pieces/bracelets.js';

// The real pieces' 3D builders, by the `style` named in data.js.
export const STYLES = {
  beads: makeBeadPendant, hearts: makeHeartCharms,
  trikon: makeTrikon, titli: makeTitli, lariat: makeLariat, vine: makeVine, snake: makeSnake,
  hammered: makeHammered, set4: makeSet4, squaredrop: makeSquareDrop, enamelstud: makeEnamelStuds,
  solitaire: makeSolitaireRings,
  tennis: makeTennis, titlibangle: makeTitliBangle, meena: makeMeena, kada: makeKada,
  chaukor: makeChaukor, leafchain: makeLeafChain, threechain: makeThreeChains,
};
const styled = (style, mats, opts) => STYLES[style]?.(mats, opts) ?? null;

export function makeEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  return tex;
}

export function makeMats() {
  return {
    metal: new THREE.MeshStandardMaterial({ color: 0xe2c592, metalness: 1, roughness: 0.2, envMapIntensity: 1.2 }),
    gem: new THREE.MeshStandardMaterial({
      color: 0xffffff, metalness: 0.8, roughness: 0.05, flatShading: true,
      envMapIntensity: 3.2, emissive: 0x2a2a2a,
    }),
    pearl: new THREE.MeshStandardMaterial({ color: 0xf3eee4, metalness: 0.15, roughness: 0.22, envMapIntensity: 1 }),
  };
}

export function tint(mats, metalHex, stoneHex) {
  mats.metal.color.setHex(metalHex);
  mats.gem.color.setHex(stoneHex);
  mats.gem.emissive.setHex(stoneHex).multiplyScalar(stoneHex === 0xffffff ? 0.12 : 0.22);
}

const gemCache = {};
export function gemGeometry(seg = 10) {
  if (gemCache[seg]) return gemCache[seg];
  // Brilliant-cut profile, listed bottom to top so faces point outward.
  const pts = [[0, -0.95], [0.62, -0.36], [1, 0], [1, 0.04], [0.8, 0.24], [0.52, 0.42], [0, 0.42]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  gemCache[seg] = new THREE.LatheGeometry(pts, seg);
  return gemCache[seg];
}

function gem(mats, seg, sx, sy, sz, y = 0) {
  const m = new THREE.Mesh(gemGeometry(seg), mats.gem);
  m.scale.set(sx, sy ?? sx, sz ?? sx);
  m.position.y = y;
  return m;
}

export function makeRing(mats, { seg = 10, style } = {}) {
  const real = styled(style, mats, { seg });
  if (real) return real;
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 24, 80), mats.metal);
  g.add(band);

  const r = 0.36;
  const gemY = 1.39;
  const main = gem(mats, seg, r, r, r, gemY);
  g.add(main);

  const claws = [];
  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group();
    pivot.position.y = gemY;
    pivot.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    const claw = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.3, 8), mats.metal);
    claw.position.set(r * 1.02, 0.06, 0);
    pivot.add(claw);
    g.add(pivot);
    claws.push(claw);
  }

  const shoulders = new THREE.Group();
  for (const a of [0.42, 0.7, -0.42, -0.7]) {
    const s = gem(mats, seg, 0.085);
    s.position.set(1.13 * Math.sin(a), 1.13 * Math.cos(a), 0);
    s.rotation.z = -a;
    shoulders.add(s);
  }
  g.add(shoulders);

  g.userData = { band, gem: main, claws, shoulders, gemY, gemR: r };
  return g;
}

export function makeNecklace(mats, { seg = 10, style } = {}) {
  const real = styled(style, mats, { seg });
  if (real) return real;
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const u = (2 * i) / 40 - 1;
    pts.push(new THREE.Vector3(u * 1.7, 1.4 * u * u - 1.4, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.018, 6), mats.metal));

  const n = 33;
  const pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 16, 12), mats.pearl, n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const p = curve.getPoint((i + 1) / (n + 1));
    pearls.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
  }
  g.add(pearls);

  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 20), mats.metal);
  bail.position.y = -1.46;
  g.add(bail);
  g.add(gem(mats, seg, 0.3, 0.42, 0.3, -1.78));
  return g;
}

function oneEarring(mats, seg) {
  const g = new THREE.Group();
  g.add(gem(mats, seg, 0.14, 0.14, 0.14, 1.0));
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 6), mats.metal);
  bar.position.y = 0.7;
  g.add(bar);
  g.add(gem(mats, seg, 0.26, 0.38, 0.26, 0.15));
  return g;
}

export function makeEarrings(mats, { seg = 10, style } = {}) {
  const real = styled(style, mats, { seg });
  if (real) return real;
  const g = new THREE.Group();
  for (const x of [-0.75, 0.75]) {
    const e = oneEarring(mats, seg);
    e.position.x = x;
    g.add(e);
  }
  return g;
}

export function makeBracelet(mats, { seg = 10, style } = {}) {
  const real = styled(style, mats, { seg });
  if (real) return real;
  const g = new THREE.Group();
  const R = 1.25;
  const n = 26;
  for (const z of [-0.1, 0.1]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 10, 90), mats.metal);
    t.position.z = z;
    g.add(t);
  }
  const inst = new THREE.InstancedMesh(gemGeometry(seg), mats.gem, n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(0.12, 0.12, 0.12);
  const pos = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pos.set(R * Math.cos(a), R * Math.sin(a), 0);
    q.setFromEuler(new THREE.Euler(0, 0, a - Math.PI / 2));
    inst.setMatrixAt(i, m.compose(pos, q, s));
  }
  g.add(inst);
  return g;
}

// Centre a piece and scale its longest side to `size`.
export function fit(piece, size) {
  const box = new THREE.Box3().setFromObject(piece);
  const c = box.getCenter(new THREE.Vector3());
  const d = box.getSize(new THREE.Vector3());
  piece.position.sub(c);
  const wrap = new THREE.Group();
  wrap.add(piece);
  wrap.scale.setScalar(size / Math.max(d.x, d.y, d.z));
  return wrap;
}

function canvasTex(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const glowTexture = () =>
  canvasTex((x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.15, 'rgba(255,255,255,.55)');
    g.addColorStop(0.4, 'rgba(255,255,255,.18)');
    g.addColorStop(0.7, 'rgba(255,255,255,.04)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  });

export const starTexture = () =>
  canvasTex((x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 14);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(255,255,255,.9)';
    x.fillRect(31, 2, 2, 60);
    x.fillRect(2, 31, 60, 2);
  });

// How each type is built, sized and turned for a product shot.
const TYPE_BUILD = {
  ring: [makeRing, 2.6, { y: 0.55, x: 0 }],
  necklace: [makeNecklace, 3.2, { y: 0.35, x: 0 }],
  earrings: [makeEarrings, 2.4, { y: 0.45, x: 0 }],
  bracelet: [makeBracelet, 2.6, { y: 0.35, x: 0.85 }],
};

// One design, built, centred and sized, with its resting pose: { piece, pose }.
export function makePiece(d, mats, { seg = 10 } = {}) {
  const [make, size, pose] = TYPE_BUILD[d.type];
  return { piece: fit(make(mats, { seg, style: d.style }), size), pose };
}
