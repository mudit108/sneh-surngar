// Necklaces modelled on the studio photos. Each returns a Group in the XY
// plane, facing +z, chain at the top and the pendant at the bottom.
import * as THREE from 'three';
import {
  polished, satin, stone, gemMesh, pave, stepCut, neckCurve, NECK, cableChain, snakeChain,
  flatChain, stations, ring, roundedLoop, along, leafShape, extrude, frame, roundRectShape, glint, at, CLEAR,
} from './parts.js';

const BOTTOM = NECK[NECK.length - 1][1]; // lowest point of the neck curve

// Two pave loops and a knot, as on the Trikon bail.
function bow(mats, w = 0.075) {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const loop = new THREE.EllipseCurve(side * w, 0, w, w * 0.62, 0, Math.PI * 2);
    const pts = loop.getSpacedPoints(10).slice(0, 10).map((p) => new THREE.Vector3(p.x, p.y, 0.012));
    const rim = new THREE.CatmullRomCurve3(loop.getSpacedPoints(40).map((p) => new THREE.Vector3(p.x, p.y, 0)), true);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(rim, 48, 0.009, 6, true), polished(mats)));
    g.add(pave(mats, pts, 0.032, { hex: CLEAR }));
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), polished(mats));
    tail.position.set(side * 0.035, -0.06, 0);
    tail.rotation.z = side * 0.5;
    g.add(tail);
  }
  g.add(at(gemMesh(mats, 0.045, { hex: CLEAR }), 0, 0, 0.02));
  return g;
}

// An open triangle, point down, with a polished rim either side of a pave line.
function trikonPendant(mats) {
  const g = new THREE.Group();
  const corners = (k) => [[-0.34 * k, 0.24 * k], [0.34 * k, 0.24 * k], [0, -0.38 * k]];
  for (const k of [1.06, 0.84]) {
    const rim = roundedLoop(corners(k).map(([x, y]) => [x, y - 0.02]), 0.15 * k);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(rim, 160, 0.016, 8, true), polished(mats)));
  }
  const mid = roundedLoop(corners(0.95).map(([x, y]) => [x, y - 0.02]), 0.15 * 0.95);
  g.add(pave(mats, along(mid, 34).map((p) => p.setZ(0.012)), 0.05, { hex: CLEAR }));
  g.add(at(bow(mats), 0, 0.27, 0.02));
  g.add(at(glint(mats, 0.16), -0.2, 0.12, 0.08));
  g.add(at(glint(mats, 0.11), 0.16, -0.12, 0.08));
  return g;
}

export function makeTrikon(mats) {
  const g = new THREE.Group();
  g.add(cableChain(neckCurve(NECK), satin(mats), { pitch: 0.06, r: 0.026, t: 0.007 }));
  g.add(at(trikonPendant(mats), 0, BOTTOM - 0.34));
  return g;
}

// A gold petal pave-set with a line of small round stones that shrink toward the tips,
// the way the charms in the photos sparkle. Points along +y.
const PETAL_STONES = 3;
function setPetal(mats, w, l) {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(extrude(leafShape(w * 1.15, l), 0.012, 0.006), polished(mats));
  plate.position.z = -0.014;
  g.add(plate);
  for (let i = 0; i < PETAL_STONES; i++) {
    const y = ((i + 0.5) / PETAL_STONES - 0.5) * l * 0.62;
    const size = w * 0.62 * Math.sqrt(Math.max(0.2, 1 - ((2 * y) / l) ** 2));
    g.add(at(gemMesh(mats, size, { hex: CLEAR }), 0, y, 0.004));
  }
  return g;
}

// Flower of six pave petals round a centre stone.
function flower(mats, size = 0.16) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = setPetal(mats, size * 0.2, size * 0.6);
    petal.position.set(Math.sin(a) * size * 0.36, Math.cos(a) * size * 0.36, 0);
    petal.rotation.z = -a;
    g.add(petal);
  }
  g.add(at(ring(polished(mats), size * 0.16, size * 0.035), 0, 0, 0.005));
  g.add(at(gemMesh(mats, size * 0.3, { hex: CLEAR }), 0, 0, 0.012));
  return g;
}

// Butterfly: two large and two small pave wings and a slim gold body.
export function butterfly(mats, size = 0.16) {
  const g = new THREE.Group();
  const wing = (a, s) => {
    const w = setPetal(mats, size * s * 0.8, size * s * 1.45);
    w.position.set(Math.sin(a) * size * 0.3, Math.cos(a) * size * 0.3, 0);
    w.rotation.z = -a;
    return w;
  };
  for (const side of [-1, 1]) {
    g.add(wing(side * 0.9, 0.5));
    g.add(wing(side * 2.3, 0.36));
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(size * 0.05, size * 0.5, 4, 8), polished(mats));
  g.add(body);
  return g;
}

// A barrel-shaped ring with two rows of pave, threaded on the chain.
function paveBarrel(mats) {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 32, 1, true), polished(mats));
  band.rotation.z = Math.PI / 2;
  g.add(band);
  for (const x of [-0.065, 0.065]) {
    const lip = ring(polished(mats), 0.085, 0.012, { seg: 40 });
    lip.rotation.y = Math.PI / 2;
    lip.position.x = x;
    g.add(lip);
  }
  for (const x of [-0.03, 0.03]) {
    const pts = [];
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.32;
      pts.push(new THREE.Vector3(x, Math.sin(a) * 0.09, Math.cos(a) * 0.09));
    }
    const row = pave(mats, pts, 0.034, { hex: CLEAR });
    g.add(row);
  }
  return g;
}

export function makeTitli(mats) {
  const g = new THREE.Group();
  const curve = neckCurve(NECK);
  g.add(snakeChain(curve, satin(mats), 0.011));
  g.add(stations(curve, polished(mats), 0.22, 0.022));
  const p = new THREE.Group();
  p.add(paveBarrel(mats));
  const f = flower(mats, 0.16);
  const b = butterfly(mats, 0.14);
  p.add(at(f, -0.06, -0.27, 0.02), at(b, 0.1, -0.2, 0.04));
  for (const [x, y] of [[-0.05, -0.12], [0.08, -0.1]]) p.add(at(ring(polished(mats), 0.022, 0.006), x, y));
  p.add(at(glint(mats, 0.14), -0.08, -0.25, 0.1));
  g.add(at(p, 0, BOTTOM));
  return g;
}

// A green stone in a gold tulip, on a stem with two leaves: the end of each lariat tail.
function leafDrop(mats) {
  const g = new THREE.Group();
  // Tulip bloom: three gold petals cupping a green stone.
  const petal = extrude(leafShape(0.075, 0.15), 0.014);
  for (const [x, y, rz] of [[0, 0.02, 0], [-0.045, -0.005, 0.5], [0.045, -0.005, -0.5]]) {
    const m = new THREE.Mesh(petal, polished(mats));
    m.position.set(x, y, -0.012);
    m.rotation.z = rz;
    g.add(m);
  }
  g.add(at(gemMesh(mats, 0.07, { aspect: 1.3 }), 0, -0.005, 0.016));
  // Stem, then two leaves opening out below the bloom.
  const stem = new THREE.CatmullRomCurve3([[0, -0.06], [0.01, -0.13], [0, -0.2]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 12, 0.011, 6), polished(mats)));
  const leaf = extrude(leafShape(0.06, 0.14), 0.014);
  for (const side of [-1, 1]) {
    const l = new THREE.Mesh(leaf, polished(mats));
    l.position.set(side * 0.045, -0.17, 0);
    l.rotation.z = -side * 0.95;
    g.add(l);
  }
  return g;
}

export function makeLariat(mats) {
  const g = new THREE.Group();
  const slider = -1.05;
  const neck = neckCurve([[1.6, 0.6], [1.2, -0.12], [0.72, -0.66], [0.3, -0.96], [0, slider]]);
  g.add(snakeChain(neck, satin(mats), 0.022));
  const tails = [
    [[0, slider], [-0.04, -1.3], [-0.1, -1.55], [-0.12, -1.66]],
    [[0, slider], [0.06, -1.35], [0.15, -1.7], [0.2, -1.9]],
  ];
  for (const path of tails) {
    const c = new THREE.CatmullRomCurve3(path.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    g.add(snakeChain(c, satin(mats), 0.02));
    const [ex, ey] = path[path.length - 1];
    g.add(at(leafDrop(mats), ex, ey - 0.06, 0.01));
  }
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.055, 24, 16), polished(mats)), 0, slider));
  g.add(at(glint(mats, 0.1), 0.2, -1.93, 0.08));
  return g;
}

// A baguette in a thin gold frame.
function baguette(mats, w, h) {
  const g = new THREE.Group();
  const outer = roundRectShape(w + 0.035, h + 0.035, 0.012);
  const inner = roundRectShape(w, h, 0.004);
  g.add(new THREE.Mesh(frame(outer, inner, 0.03), polished(mats)));
  const s = new THREE.Mesh(stepCut(w, h, 0.06), stone(mats));
  s.position.z = 0.01;
  g.add(s);
  return g;
}

// A clear marquise leaf in a gold outline, on a short stem.
function vineLeaf(mats, side) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(frame(leafShape(0.07, 0.15), leafShape(0.05, 0.12), 0.018), polished(mats)));
  g.add(gemMesh(mats, 0.045, { aspect: 2.4, hex: CLEAR }));
  g.rotation.z = side * 0.9;
  return g;
}

// The long vine: two baguettes, wavy stems with leaves, a round stone at the tip.
function vinePendant(mats) {
  const g = new THREE.Group();
  const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.09, 12), polished(mats));
  g.add(at(bail, 0, -0.05));
  g.add(at(baguette(mats, 0.085, 0.15), 0, -0.2));
  const stem = (y0, y1) => new THREE.CatmullRomCurve3([
    [0, y0], [0.05, y0 - 0.08], [-0.04, y0 - 0.17], [0.04, y0 - 0.26], [0, y1],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const s1 = stem(-0.29, -0.62);
  const s2 = stem(-0.82, -1.15);
  for (const s of [s1, s2]) g.add(new THREE.Mesh(new THREE.TubeGeometry(s, 40, 0.013, 6), polished(mats)));
  g.add(at(vineLeaf(mats, -1), -0.07, -0.37), at(vineLeaf(mats, 1), 0.07, -0.52));
  g.add(at(baguette(mats, 0.085, 0.15), 0, -0.72));
  g.add(at(vineLeaf(mats, -1), -0.07, -0.9), at(vineLeaf(mats, 1), 0.07, -1.05));
  g.add(at(gemMesh(mats, 0.07, { hex: CLEAR }), 0, -1.19, 0.01));
  g.add(at(glint(mats, 0.13), -0.03, -0.17, 0.06), at(glint(mats, 0.1), 0.02, -0.7, 0.06));
  return g;
}

export function makeVine(mats) {
  const g = new THREE.Group();
  g.add(cableChain(neckCurve(NECK), satin(mats), { pitch: 0.06, r: 0.026, t: 0.007 }));
  g.add(at(vinePendant(mats), 0, BOTTOM));
  return g;
}

// A flat, mirror-bright herringbone chain with a tiny pink flower drop.
export function makeSnake(mats) {
  const g = new THREE.Group();
  g.add(flatChain(neckCurve(NECK), satin(mats), 0.05, 0.012));
  const p = new THREE.Group();
  p.add(at(ring(polished(mats), 0.025, 0.007), 0, -0.03));
  p.add(at(gemMesh(mats, 0.08, { aspect: 1.35 }), 0, -0.12, 0.01));
  const leaf = vineLeaf(mats, 0.6);
  leaf.scale.setScalar(0.7);
  p.add(at(leaf, 0.03, -0.24));
  p.add(at(gemMesh(mats, 0.035, { hex: CLEAR }), -0.03, -0.25, 0.01));
  p.add(at(glint(mats, 0.08), -0.02, -0.1, 0.06));
  p.scale.setScalar(1.7);
  g.add(at(p, 0, BOTTOM));
  return g;
}
