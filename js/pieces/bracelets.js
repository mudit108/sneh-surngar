// Bracelets and bangles modelled on the studio photos. Each lies in the XY
// plane around the z axis (the wrist), as the shop camera tilts it into view.
import * as THREE from 'three';
import {
  polished, satin, stone, gemMesh, pave, stepCut, cableChain, snakeChain, ring, roundedLoop,
  leafShape, frame, paintTexture, glint, at, CLEAR, Z,
} from './parts.js';

const ONE = new THREE.Vector3(1, 1, 1);
const circle = (r, n = 96) => {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  return new THREE.CatmullRomCurve3(pts, true);
};

// A band made by revolving a cross-section [[radial, axial], ...] around the wrist.
function band(profile, R, mat, segs = 120) {
  const geo = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(R + r, z)), segs);
  geo.rotateX(Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}

// Closed oval cross-section: domed outside, flatter inside.
const rounded = (thick, width, n = 28) => {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 - (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    pts.push([c * (c > 0 ? thick : thick * 0.4), (Math.sin(a) * width) / 2]);
  }
  return pts;
};

// Tara Line: square stones in box settings all the way round, with a box clasp.
export function makeTennis(mats) {
  const g = new THREE.Group();
  const R = 1.15, n = 40;
  const stones = new THREE.InstancedMesh(stepCut(0.12, 0.12, 0.1), stone(mats, CLEAR), n);
  const boxes = new THREE.InstancedMesh(frame(
    new THREE.Shape([[-0.075, -0.075], [0.075, -0.075], [0.075, 0.075], [-0.075, 0.075]].map(([x, y]) => new THREE.Vector2(x, y))),
    new THREE.Shape([[-0.062, -0.062], [0.062, -0.062], [0.062, 0.062], [-0.062, 0.062]].map(([x, y]) => new THREE.Vector2(x, y))),
    0.05,
  ), polished(mats), n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    q.setFromAxisAngle(Z, a);
    const p = new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0);
    stones.setMatrixAt(i, m.compose(p.clone().setZ(0.02), q, ONE));
    boxes.setMatrixAt(i, m.compose(p, q, ONE));
  }
  g.add(stones, boxes);
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.09), polished(mats)), 0, -R - 0.02));
  g.add(at(glint(mats, 0.22), -0.6, 0.9, 0.12), at(glint(mats, 0.15), 0.9, -0.5, 0.12));
  return g;
}

// Ginkgo leaf: a fan with a wavy top edge and a notch in the middle, on a short stem.
function ginkgoShape(s) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.bezierCurveTo(-0.15 * s, 0.25 * s, -0.55 * s, 0.45 * s, -0.6 * s, 0.75 * s);
  sh.quadraticCurveTo(-0.45 * s, 0.95 * s, -0.25 * s, 0.9 * s);
  sh.quadraticCurveTo(-0.12 * s, 1.0 * s, -0.03 * s, 0.84 * s);
  sh.lineTo(0, 0.74 * s);
  sh.lineTo(0.03 * s, 0.84 * s);
  sh.quadraticCurveTo(0.12 * s, 1.0 * s, 0.25 * s, 0.9 * s);
  sh.quadraticCurveTo(0.45 * s, 0.95 * s, 0.6 * s, 0.75 * s);
  sh.bezierCurveTo(0.55 * s, 0.45 * s, 0.15 * s, 0.25 * s, 0, 0);
  return sh;
}

// Even-odd test against the leaf outline, to scatter pave inside it.
function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

// Gold ginkgo leaf pave-set with small round stones, on a curling stem. Points +y.
function ginkgo(mats, s) {
  const g = new THREE.Group();
  const shape = ginkgoShape(s);
  const leaf = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
    depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 20,
  }), polished(mats));
  leaf.position.z = -0.03;
  g.add(leaf);
  const poly = shape.getPoints(40);
  const step = s * 0.12;
  const pts = [];
  for (let y = step * 1.6; y < s; y += step * 0.87) {
    const shift = Math.round(y / (step * 0.87)) % 2 ? step / 2 : 0;
    for (let x = -s; x < s; x += step) {
      const px = x + shift;
      const margin = step * 0.45;
      if ([[0, 0], [margin, 0], [-margin, 0], [0, margin], [0, -margin]].every(([dx, dy]) => inside(poly, px + dx, y + dy))) {
        pts.push(new THREE.Vector3(px, y, 0.005));
      }
    }
  }
  g.add(pave(mats, pts, step * 0.82, { hex: CLEAR }));
  const stem = new THREE.CatmullRomCurve3([[0, 0.05], [0.02, -0.12], [-0.04, -0.3], [0.03, -0.45]]
    .map(([x, y]) => new THREE.Vector3(x * s, y * s, 0)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 24, s * 0.035, 8), polished(mats)));
  return g;
}

// Ginkgo Leaf Bangle: an open double wire with a pave line and a pave ginkgo leaf at each end.
export function makeTitliBangle(mats) {
  const g = new THREE.Group();
  const R = 1.1, gap = 0.55, arc = Math.PI * 2 - gap;
  for (const dz of [-0.055, 0.055]) {
    const wire = ring(polished(mats), R, 0.028, { arc, seg: 120 });
    wire.rotation.z = Math.PI / 2 + gap / 2;
    wire.position.z = dz;
    g.add(wire);
  }
  const pts = [];
  for (let i = 0; i < 46; i++) {
    const a = Math.PI / 2 + gap / 2 + ((i + 0.5) / 46) * arc;
    pts.push(new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0.03));
  }
  g.add(pave(mats, pts, 0.07, { hex: CLEAR }));
  for (const side of [-1, 1]) {
    const a = Math.PI / 2 + side * (gap / 2 + 0.04);
    const leaf = ginkgo(mats, 0.5);
    leaf.position.set(Math.cos(a) * R, Math.sin(a) * R, 0.08);
    leaf.rotation.z = a - Math.PI / 2 + side * 0.5;
    g.add(leaf);
  }
  g.add(at(glint(mats, 0.2), -0.25, 1.15, 0.2));
  return g;
}

// Cream enamel painted with pink roses and green leaves, edged in gold.
function meenaTexture() {
  const t = paintTexture(1024, 128, (x, w, h) => {
    x.fillStyle = '#f6eddc';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const cx = (i + 0.5) * (w / 8);
      x.fillStyle = '#3f8f4e';
      for (const s of [-1, 1]) {
        x.beginPath();
        x.ellipse(cx + s * 30, h / 2 + 8, 18, 7, s * 0.5, 0, Math.PI * 2);
        x.fill();
      }
      x.fillStyle = '#d64b72';
      x.beginPath();
      x.arc(cx, h / 2, 20, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#f28fae';
      x.beginPath();
      x.arc(cx - 5, h / 2 - 4, 11, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#9e2048';
      x.lineWidth = 3;
      x.beginPath();
      x.arc(cx, h / 2, 13, 0.4, 4.6);
      x.stroke();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export function makeMeena(mats) {
  const g = new THREE.Group();
  const R = 1.08;
  mats.pMeena ??= new THREE.MeshPhysicalMaterial({ map: meenaTexture(), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  g.add(band(rounded(0.07, 0.3), R, mats.pMeena));
  for (const dz of [-0.155, 0.155]) {
    const rim = ring(polished(mats), R + 0.005, 0.02, { seg: 120 });
    rim.position.z = dz;
    g.add(rim);
  }
  g.add(at(glint(mats, 0.2), -0.5, 1.0, 0.25));
  return g;
}

// Sona Kada: a domed polished band with small screw heads and two tiny stones.
export function makeKada(mats) {
  const g = new THREE.Group();
  const R = 1.08;
  g.add(band(rounded(0.06, 0.26), R, polished(mats)));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const head = new THREE.Group();
    head.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.022, 20), polished(mats)));
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.012), satin(mats));
    slot.position.y = 0.006;
    head.add(slot);
    head.position.set(Math.cos(a) * (R + 0.062), Math.sin(a) * (R + 0.062), 0);
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
    head.rotateY(i * 0.7);
    g.add(head);
  }
  for (const a of [Math.PI * 0.62, Math.PI * 1.62]) {
    const s = gemMesh(mats, 0.085, { hex: CLEAR });
    s.position.set(Math.cos(a) * (R + 0.06), Math.sin(a) * (R + 0.06), 0);
    s.quaternion.setFromUnitVectors(Z, new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
    g.add(s);
  }
  g.add(at(glint(mats, 0.2), -0.7, 0.8, 0.2));
  return g;
}

// Chaukor pair: a soft-square gold bangle linked with an ivory hexagon.
export function makeChaukor(mats) {
  const g = new THREE.Group();
  const sq = roundedLoop([[-0.95, -0.95], [0.95, -0.95], [0.95, 0.95], [-0.95, 0.95]], 0.5);
  const gold = new THREE.Mesh(new THREE.TubeGeometry(sq, 200, 0.06, 12, true), polished(mats));
  gold.scale.z = 2.4;
  g.add(gold);
  const hex = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    hex.push([Math.cos(a) * 1.08, Math.sin(a) * 1.08]);
  }
  mats.pIvory ??= new THREE.MeshPhysicalMaterial({
    color: 0xf3ead6, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.1, sheen: 0.4, sheenColor: 0xfff6e6,
  });
  const ivory = new THREE.Mesh(new THREE.TubeGeometry(roundedLoop(hex, 0.12), 200, 0.075, 12, true), mats.pIvory);
  ivory.scale.z = 2.2;
  const linked = new THREE.Group();
  linked.add(ivory);
  linked.position.set(0.75, 0, 0.1);
  linked.rotation.y = 0.55;
  g.add(linked);
  g.add(at(glint(mats, 0.2), -0.75, 0.75, 0.2));
  return g;
}

// Bel Bracelet: marquise stones in clear, aqua and lilac, each in a gold leaf outline, linked round the wrist.
const BEL_TINTS = [CLEAR, 0xb9d3ee, 0xd8c3ec];
export function makeLeafChain(mats) {
  const g = new THREE.Group();
  const R = 1.12, n = 22;
  g.add(snakeChain(circle(R), satin(mats), 0.012));
  const outline = frame(leafShape(0.13, 0.28), leafShape(0.1, 0.23), 0.024);
  const leaves = new THREE.InstancedMesh(outline, polished(mats), n);
  const gems = BEL_TINTS.map((hex) => new THREE.InstancedMesh(gemMesh(mats, 1).geometry, stone(mats, hex), Math.ceil(n / BEL_TINTS.length)));
  const counts = BEL_TINTS.map(() => 0);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const gemScale = new THREE.Vector3(0.03, 0.078, 0.03);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const tilt = (i % 2 ? 1 : -1) * 0.45;
    q.setFromAxisAngle(Z, a + tilt);
    const p = new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0.01);
    leaves.setMatrixAt(i, m.compose(p, q, ONE));
    const k = i % BEL_TINTS.length;
    gems[k].setMatrixAt(counts[k]++, m.compose(p.clone().setZ(0.022), q, gemScale));
  }
  gems.forEach((mesh, k) => { mesh.count = counts[k]; });
  g.add(leaves, ...gems);
  g.add(at(glint(mats, 0.2), -0.6, 0.95, 0.15));
  return g;
}

// Teen Lady Set: three fine bracelets stacked: a coin chain, a station chain, a sparkle line.
export function makeThreeChains(mats) {
  const g = new THREE.Group();
  // 1. Cable chain with a pave-rimmed coin.
  const c1 = circle(1.18);
  g.add(at(cableChain(c1, satin(mats), { pitch: 0.06, r: 0.026, t: 0.007 }), 0, 0, 0.12));
  const coin = new THREE.Group();
  coin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 32).rotateX(Math.PI / 2), polished(mats)));
  const rimPts = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    rimPts.push(new THREE.Vector3(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.015));
  }
  coin.add(pave(mats, rimPts, 0.03, { hex: CLEAR }));
  g.add(at(coin, 0, -1.3, 0.12));
  // 2. Snake chain with five bezel-set stones.
  g.add(snakeChain(circle(1.08), satin(mats), 0.012));
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5;
    const cup = ring(polished(mats), 0.045, 0.014);
    const p = [Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0.01];
    g.add(at(cup, ...p));
    g.add(at(gemMesh(mats, 0.08, { hex: CLEAR }), p[0], p[1], 0.02));
  }
  // 3. A slim line of small stones between two rails.
  const c3 = circle(0.98, 120);
  for (const dz of [-0.13, -0.07]) g.add(at(snakeChain(c3, satin(mats), 0.008), 0, 0, dz));
  const line = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    line.push(new THREE.Vector3(Math.cos(a) * 0.98, Math.sin(a) * 0.98, -0.1));
  }
  g.add(pave(mats, line, 0.075, { hex: CLEAR }));
  g.add(at(glint(mats, 0.18), -0.4, -1.1, 0.25));
  return g;
}
