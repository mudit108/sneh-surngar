// Earrings modelled on the studio photos, laid out in the XY plane facing +z.
import * as THREE from 'three';
import {
  polished, stone, gemMesh, stepCut, ring, extrude, frame, roundRectShape, paintTexture, glint, at, CLEAR,
} from './parts.js';

// Nearest point inside a rounded rectangle, to trim a grid into a soft square.
function clampRounded(x, y, w, h, r) {
  const cx = Math.max(Math.abs(x) - (w / 2 - r), 0);
  const cy = Math.max(Math.abs(y) - (h / 2 - r), 0);
  const d = Math.hypot(cx, cy);
  if (d <= r) return [x, y];
  const k = r / d;
  return [Math.sign(x) * (w / 2 - r + cx * k), Math.sign(y) * (h / 2 - r + cy * k)];
}

// Seeded random, so each earring of the pair crumples the same way every time.
function seeded(seed) {
  let t = Math.floor(seed * 1e6) >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// Folds running in random directions: sharp creases, rounded crests, like crushed foil.
const FOLDS = 9;
function crumple(seed) {
  const rnd = seeded(seed);
  return Array.from({ length: FOLDS }, (_, k) => {
    const a = rnd() * Math.PI;
    return { cx: Math.cos(a), cy: Math.sin(a), f: 3.5 + rnd() * 9, p: rnd() * 6.3, amp: 0.085 / (1 + k * 0.45) };
  });
}

// Crumpled, mirror-polished gold: a dense grid pushed in and out by folds.
function hammeredStud(mats, seed) {
  const w = 0.5, h = 0.62, r = 0.12;
  const geo = new THREE.PlaneGeometry(w, h, 90, 110);
  const p = geo.attributes.position;
  const folds = crumple(seed);
  for (let i = 0; i < p.count; i++) {
    const [x, y] = clampRounded(p.getX(i), p.getY(i), w, h, r);
    let fold = 0;
    for (const f of folds) fold += Math.abs(Math.sin(f.f * (x * f.cx + y * f.cy) + f.p)) * f.amp;
    const edge = Math.min(1, (w / 2 - Math.abs(x)) / 0.05, (h / 2 - Math.abs(y)) / 0.05); // calm at the rim
    const dome = 0.05 * (1 - (x / (w / 2)) ** 2) * (1 - (y / (h / 2)) ** 2);
    p.setXYZ(i, x, y, 0.03 + dome + fold * (0.35 + 0.65 * Math.max(edge, 0)));
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, polished(mats)));
  const back = new THREE.Mesh(extrude(roundRectShape(w, h, r), 0.04, 0.012), polished(mats));
  g.add(back);
  g.add(at(glint(mats, 0.14), -0.1, 0.12, 0.14), at(glint(mats, 0.09), 0.12, -0.15, 0.13));
  return g;
}

export function makeHammered(mats) {
  const g = new THREE.Group();
  g.add(at(hammeredStud(mats, 0.31), -0.29, 0), at(hammeredStud(mats, 0.77), 0.29, 0));
  return g;
}

// A round stone in a four-prong gold basket.
function stud(mats, size = 0.14) {
  const g = new THREE.Group();
  g.add(ring(polished(mats), size * 0.48, size * 0.06));
  g.add(at(gemMesh(mats, size, { hex: CLEAR }), 0, 0, 0.01));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const prong = new THREE.Mesh(new THREE.SphereGeometry(size * 0.08, 8, 6), polished(mats));
    g.add(at(prong, Math.cos(a) * size * 0.5, Math.sin(a) * size * 0.5, size * 0.12));
  }
  return g;
}

// A gold ribbon bow: two loops and two tails drawn as one tube each.
function bowKnot(mats, s = 0.1) {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const loop = new THREE.CatmullRomCurve3([
      [0, 0], [side * 0.6, 0.55], [side * 1.1, 0.35], [side * 0.9, -0.05], [0, 0],
    ].map(([x, y]) => new THREE.Vector3(x * s, y * s, 0)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(loop, 30, s * 0.12, 6), polished(mats)));
    const tail = new THREE.CatmullRomCurve3([
      [0, 0], [side * 0.35, -0.5], [side * 0.6, -1.0],
    ].map(([x, y]) => new THREE.Vector3(x * s, y * s, 0)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(tail, 16, s * 0.12, 6), polished(mats)));
  }
  g.add(new THREE.Mesh(new THREE.SphereGeometry(s * 0.22, 12, 10), polished(mats)));
  return g;
}

// Puffy pearl heart.
function pearlHeart(mats, s = 0.2) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -s * 0.5);
  shape.bezierCurveTo(s * 0.55, -s * 0.05, s * 0.55, s * 0.5, 0, s * 0.25);
  shape.bezierCurveTo(-s * 0.55, s * 0.5, -s * 0.55, -s * 0.05, 0, -s * 0.5);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: s * 0.05, bevelEnabled: true, bevelThickness: s * 0.18, bevelSize: s * 0.08, bevelSegments: 8, curveSegments: 24,
  });
  geo.center();
  return new THREE.Mesh(geo, mats.pearl);
}

function bowDrop(mats) {
  const g = new THREE.Group();
  g.add(bowKnot(mats, 0.1));
  g.add(at(pearlHeart(mats, 0.22), 0, -0.2, 0.02));
  return g;
}

// A wide, flat gold huggie hoop seen a little from the side.
function huggie(mats, r = 0.12) {
  const hoop = ring(polished(mats), r, 0.032, { arc: Math.PI * 1.75, seg: 40 });
  hoop.scale.z = 2.3;
  hoop.rotation.set(0.25, 0.75, Math.PI * 1.375);
  return hoop;
}

// Four pairs, as on their card: studs on top; bow hearts and hoops below.
export function makeSet4(mats) {
  const g = new THREE.Group();
  g.add(at(stud(mats), -0.22, 0.42), at(stud(mats), 0.22, 0.42));
  g.add(at(bowDrop(mats), -0.72, 0), at(bowDrop(mats), 0.72, 0));
  g.add(at(huggie(mats), -0.24, -0.06), at(huggie(mats), 0.24, -0.06));
  g.add(at(glint(mats, 0.1), -0.25, 0.46, 0.08));
  return g;
}

// A small hoop, then a square red stone turned on its point in a gold frame.
function squareDrop(mats) {
  const g = new THREE.Group();
  const hoop = ring(polished(mats), 0.085, 0.016, { arc: Math.PI * 1.85, seg: 36 });
  hoop.rotation.set(0, 0.5, Math.PI * 0.575);
  g.add(at(hoop, 0, 0.3));
  g.add(at(ring(polished(mats), 0.02, 0.006), 0, 0.2));
  const sq = new THREE.Group();
  const outer = roundRectShape(0.27, 0.27, 0.02);
  const inner = roundRectShape(0.22, 0.22, 0.005);
  sq.add(new THREE.Mesh(frame(outer, inner, 0.035), polished(mats)));
  sq.add(at(new THREE.Mesh(stepCut(0.22, 0.22, 0.1), stone(mats)), 0, 0, 0.012));
  sq.rotation.z = Math.PI / 4;
  g.add(at(sq, 0, 0, 0));
  g.add(at(glint(mats, 0.12), -0.04, 0.05, 0.08));
  return g;
}

export function makeSquareDrop(mats) {
  const g = new THREE.Group();
  g.add(at(squareDrop(mats), -0.3, 0), at(squareDrop(mats), 0.3, 0));
  return g;
}

// Painted enamel faces for the studs, in the soft colours of the display.
const ENAMEL = [
  { shape: 'oval', bg: ['#d4eedf', '#9fd2b8'], flower: '#f2a7bb', centre: '#d9577a' },
  { shape: 'rect', bg: ['#cf3a40', '#a52630'], flower: '#fff4ee', centre: '#f1cf72' },
  { shape: 'oval', bg: ['#ece2f7', '#cdbbe9'], flower: '#a06cc0', centre: '#f6d2e0' },
];

function enamelTexture(e) {
  return paintTexture(256, 256, (x, w, h) => {
    const bg = x.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, e.bg[0]);
    bg.addColorStop(1, e.bg[1]);
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#5d9c5a';
    x.lineWidth = 10;
    x.beginPath();
    x.moveTo(w * 0.5, h * 0.92);
    x.quadraticCurveTo(w * 0.42, h * 0.6, w * 0.5, h * 0.45);
    x.stroke();
    x.fillStyle = '#6fb06a';
    x.beginPath();
    x.ellipse(w * 0.36, h * 0.7, 30, 14, -0.6, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = e.flower;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      x.beginPath();
      x.arc(w * 0.5 + Math.cos(a) * 34, h * 0.4 + Math.sin(a) * 34, 30, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = e.centre;
    x.beginPath();
    x.arc(w * 0.5, h * 0.4, 22, 0, Math.PI * 2);
    x.fill();
  });
}

function enamelShape(kind, w, h) {
  if (kind === 'rect') return roundRectShape(w, h, w * 0.3);
  const s = new THREE.Shape();
  s.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2);
  return s;
}

function enamelStud(mats, e, i) {
  const g = new THREE.Group();
  const w = 0.26, h = 0.32;
  g.add(new THREE.Mesh(frame(enamelShape(e.shape, w + 0.05, h + 0.05), enamelShape(e.shape, w, h), 0.04), polished(mats)));
  const key = `pEnamel${i}`;
  if (!mats[key]) {
    const map = enamelTexture(e);
    map.repeat.set(1 / w, 1 / h);
    map.offset.set(0.5, 0.5);
    mats[key] = new THREE.MeshPhysicalMaterial({ map, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
  }
  const face = new THREE.Mesh(new THREE.ShapeGeometry(enamelShape(e.shape, w, h), 24), mats[key]);
  face.position.z = 0.005;
  g.add(face);
  return g;
}

// Three of the painted pairs, as they sit in the display tray.
export function makeEnamelStuds(mats) {
  const g = new THREE.Group();
  ENAMEL.forEach((e, i) => {
    const y = (1 - i) * 0.44;
    g.add(at(enamelStud(mats, e, i), -0.2, y), at(enamelStud(mats, e, i), 0.2, y));
  });
  return g;
}
