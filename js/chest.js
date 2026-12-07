// The gift box at the end of the story: linen-wrapped, tied with a satin ribbon and
// bow, padded velvet trays, and a satin-lined lid with a mirror. Origin = top of the cushions.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeNecklace, makeEarrings, makeBracelet, fit } from './jewels.js';

export const CHEST_W = 5;
export const CHEST_D = 3.4;
// Slot centres, local to the chest. Slot 0 is for the story ring.
export const SLOTS = [
  new THREE.Vector3(-1.15, 0, 0.75),
  new THREE.Vector3(1.15, 0, 0.75),
  new THREE.Vector3(-1.15, 0, -0.75),
  new THREE.Vector3(1.15, 0, -0.75),
];

const RIM = 0.35; // wall height above the cushions

// Fine linen weave for the wrapped paper of the gift box.
function linenTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#efe5cf';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) {
    x.fillStyle = `rgba(120,95,60,${0.03 + Math.random() * 0.05})`;
    x.fillRect(0, i, 256, 1);
    x.fillStyle = `rgba(255,250,235,${0.04 + Math.random() * 0.06})`;
    x.fillRect(i, 0, 1, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.anisotropy = 4;
  return t;
}

// Gold foil wordmark stamped on the front of the box.
function foilText(text, w, h, px) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    x.clearRect(0, 0, w, h);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#e2bf6a';
    x.font = `italic 500 ${px}px "Cormorant Garamond", Georgia, serif`;
    x.fillText(text, w / 2, h / 2);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.load(`italic 500 ${px}px "Cormorant Garamond"`).then(draw).catch(() => {});
  return tex;
}

// A flat ribbon band following a closed loop in the XY plane, ribbon width along Z.
function loopGeometry(len, height, width, tilt) {
  const pts = [];
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI * 2;
    const px = (len / 2) * (1 + Math.cos(a));
    const py = (height / 2) * Math.sin(a) * (0.6 + 0.4 * (px / len));
    pts.push(px * Math.cos(tilt) - py * Math.sin(tilt), px * Math.sin(tilt) + py * Math.cos(tilt));
  }
  const pos = [];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const [px, py] = [pts[i * 2], pts[i * 2 + 1]];
    const pinch = 0.55 + 0.45 * Math.sin((i / n) * Math.PI); // narrower at the knot
    pos.push(px, py, -width / 2 * pinch, px, py, width / 2 * pinch);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Ribbon tail lying on the lid, with a V-cut end.
function tailGeometry(len, width) {
  const s = new THREE.Shape();
  s.moveTo(0, -width / 2);
  s.lineTo(len, -width / 2);
  s.lineTo(len - width * 0.45, 0);
  s.lineTo(len, width / 2);
  s.lineTo(0, width / 2);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  return g;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.85)');
  g.addColorStop(0.6, 'rgba(0,0,0,.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Gold lettering for the satin lid lining: brand name above the mirror, message below.
function lidLettering() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 660;
  const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    x.clearRect(0, 0, c.width, c.height);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const gold = x.createLinearGradient(0, 0, 0, 120);
    gold.addColorStop(0, '#f3dc9a');
    gold.addColorStop(1, '#a8801f');
    x.fillStyle = gold;
    x.shadowColor = 'rgba(80,50,0,.35)';
    x.shadowBlur = 3;
    x.shadowOffsetY = 2;
    x.font = 'italic 500 96px "Cormorant Garamond", Georgia, serif';
    x.fillText('Sneh Surngar', 512, 82);
    x.font = 'italic 400 40px "Cormorant Garamond", Georgia, serif';
    x.fillText('Made with sneh, worn with joy.', 512, 586);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.load('italic 500 96px "Cormorant Garamond"').then(draw).catch(() => {});
  return tex;
}

export function makeChest(mats, { seg = 10 } = {}) {
  const W = CHEST_W, D = CHEST_D;
  const group = new THREE.Group();

  const paper = new THREE.MeshPhysicalMaterial({
    map: linenTexture(), roughness: 0.78, metalness: 0, sheen: 0.4, sheenColor: new THREE.Color(0xfff4dc), envMapIntensity: 0.55,
  });
  const ribbon = new THREE.MeshPhysicalMaterial({
    color: 0x0c4433, roughness: 0.32, sheen: 1, sheenColor: new THREE.Color(0x63d3a6), sheenRoughness: 0.3,
    clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.9, side: THREE.DoubleSide,
  });
  const velvet = new THREE.MeshPhysicalMaterial({
    color: 0x0a3a2c, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0x2fae85), sheenRoughness: 0.5, envMapIntensity: 0.3,
  });
  const satin = new THREE.MeshPhysicalMaterial({
    color: 0xe9dcc0, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.35, envMapIntensity: 0.6,
  });
  const mirror = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03, envMapIntensity: 1.4 });

  const rbox = (w, h, d, mat, x, y, z, r = 0.04) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    m.position.set(x, y, z);
    return m;
  };
  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    return m;
  };

  // Contact shadow under the box
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, D * 1.9), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, opacity: 0.7, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.21;
  shadow.userData.noFit = true; // camera fitting ignores the soft shadow
  group.add(shadow);

  // Linen-wrapped base with crisp edges, and its walls
  group.add(rbox(W, 1.18, D, paper, 0, -0.61, 0, 0.025));
  const t = 0.2;
  const wallY = (RIM - 0.02) / 2 - 0.02;
  const wallH = RIM + 0.02;
  group.add(rbox(W, wallH, t, paper, 0, wallY, D / 2 - t / 2, 0.02));
  group.add(rbox(W, wallH, t, paper, 0, wallY, -D / 2 + t / 2, 0.02));
  group.add(rbox(t, wallH, D - 2 * t + 0.02, paper, -W / 2 + t / 2, wallY, 0, 0.02));
  group.add(rbox(t, wallH, D - 2 * t + 0.02, paper, W / 2 - t / 2, wallY, 0, 0.02));
  // gold foil line round the top edge of the base
  for (const sz of [-1, 1]) group.add(box(W - 0.06, 0.012, 0.03, mats.metal, 0, RIM + 0.004, sz * (D / 2 - t / 2)));
  for (const sx of [-1, 1]) group.add(box(0.03, 0.012, D - 0.06, mats.metal, sx * (W / 2 - t / 2), RIM + 0.004, 0));

  // Gold foil wordmark on the front
  const mark = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.52),
    new THREE.MeshStandardMaterial({ map: foilText('Sneh Surngar', 1024, 204, 150), transparent: true, alphaTest: 0.35, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.6 })
  );
  mark.position.set(0, -0.55, D / 2 + 0.004);
  group.add(mark);

  // Padded velvet trays
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * t, D - 2 * t), velvet);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.015;
  group.add(floor);
  for (const s of SLOTS) group.add(rbox(2.0, 0.18, 1.3, velvet, s.x, -0.09, s.z, 0.07));
  group.add(rbox(0.07, 0.26, D - 2 * t, mats.metal, 0, 0.1, 0, 0.02));
  group.add(rbox(W - 2 * t, 0.26, 0.07, mats.metal, 0, 0.1, 0, 0.02));

  // Lid, slightly larger than the base like a fitted gift box lid, hinged at the back
  const LH = 0.5, O = 0.05; // lid height, overhang
  const hinge = new THREE.Group();
  hinge.position.set(0, RIM, -D / 2);
  const lidW = W + 2 * O, lidD = D + 2 * O;
  hinge.add(rbox(lidW, LH, lidD, paper, 0, LH / 2, D / 2, 0.03));
  // gold foil lip round the lid's lower edge
  for (const sz of [-1, 1]) hinge.add(box(lidW + 0.012, 0.03, 0.02, mats.metal, 0, 0.015, D / 2 + sz * (lidD / 2 - 0.004)));
  for (const sx of [-1, 1]) hinge.add(box(0.02, 0.03, lidD + 0.012, mats.metal, sx * (lidW / 2 - 0.004), 0.015, D / 2));

  // Satin ribbon: a cross on the lid running down its four sides, tied in a bow
  const RW = 0.4, rt = 0.012, top = LH + rt / 2;
  const tie = new THREE.Group();
  tie.add(box(lidW + 2 * rt, rt, RW, ribbon, 0, top, D / 2));
  tie.add(box(RW, rt, lidD + 2 * rt, ribbon, 0, top + 0.002, D / 2));
  for (const sx of [-1, 1]) tie.add(box(rt, LH - 0.03, RW, ribbon, sx * (lidW / 2 + rt / 2), LH / 2 + 0.015, D / 2));
  for (const sz of [-1, 1]) tie.add(box(RW, LH - 0.03, rt, ribbon, 0, LH / 2 + 0.015, D / 2 + sz * (lidD / 2 + rt / 2)));
  const bow = new THREE.Group();
  bow.position.set(0, top + 0.01, D / 2);
  const loops = [], tails = [];
  for (const sx of [-1, 1]) {
    const loop = new THREE.Mesh(loopGeometry(1.15, 0.8, RW * 0.95, 0.5), ribbon);
    loop.scale.x = sx;
    loop.rotation.y = sx * 0.12;
    loop.position.y = 0.06;
    bow.add(loop);
    loops.push(loop);
    const tail = new THREE.Mesh(tailGeometry(1.0, RW * 0.85), ribbon);
    tail.rotation.y = sx > 0 ? -0.55 : Math.PI + 0.55;
    tail.position.y = 0.008;
    bow.add(tail);
    tails.push(tail);
  }
  bow.add(rbox(0.3, 0.2, RW * 1.05, ribbon, 0, 0.1, 0, 0.08)); // knot
  tie.add(bow);
  hinge.add(tie);
  ribbon.transparent = true;

  // Untie the ribbon: u = 0 tied, 1 gone. The loops pull through the knot, the
  // tails slip away, then the ribbon fades so the lid can open clean.
  const untie = (u) => {
    const pull = u < 0.6 ? u / 0.6 : 1;
    const k = pull * pull * (3 - 2 * pull);
    loops.forEach((l) => { l.scale.set(l.scale.x < 0 ? -(1 - k) - 1e-4 : 1 - k + 1e-4, 1 - k * 0.6, 1); });
    tails.forEach((tl) => { tl.scale.x = 1 + k * 0.5; });
    ribbon.opacity = 1 - Math.min(1, Math.max(0, (u - 0.45) / 0.55));
    tie.visible = u < 1;
    tie.scale.setScalar(u < 1 ? 1 : 1e-4); // keeps camera fitting to the open box only
  };

  // satin lining with a framed mirror on the underside
  hinge.add(rbox(lidW - 0.12, 0.08, lidD - 0.12, satin, 0, -0.035, D / 2, 0.03));
  hinge.add(rbox(2.7, 0.03, 1.6, mats.metal, 0, -0.08, D / 2, 0.015));
  hinge.add(rbox(2.5, 0.03, 1.4, mirror, 0, -0.1, D / 2, 0.01));
  const letters = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 0.5, D - 0.5),
    new THREE.MeshBasicMaterial({ map: lidLettering(), transparent: true, depthWrite: false })
  );
  letters.rotation.x = Math.PI / 2; // face down, reads upright when the lid is open
  letters.position.set(0, -0.078, D / 2);
  hinge.add(letters);
  group.add(hinge);

  // Display pieces in slots 1..3, each in a pop group so they can scale in.
  const make = [
    [SLOTS[1], fit(makeNecklace(mats, { seg }), 1.9), 0.08],
    [SLOTS[2], fit(makeEarrings(mats, { seg }), 1.2), 0.08],
    [SLOTS[3], fit(makeBracelet(mats, { seg }), 1.5), 0.1],
  ];
  const pops = make.map((entry) => {
    const [slot, piece, y] = entry;
    const pop = new THREE.Group();
    pop.position.copy(slot).setY(y);
    pop.userData.baseY = y;
    pop.userData.slot = make.indexOf(entry) + 1;
    piece.rotation.x = -Math.PI / 2; // lay flat on the cushion
    pop.add(piece);
    pop.scale.setScalar(0.0001);
    group.add(pop);
    return pop;
  });

  // Invisible flat tap targets, one per tray, used when a tap misses the piece itself.
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hits = SLOTS.map((s, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.3, 1.3), hitMat);
    m.position.set(s.x, 0.12, s.z);
    m.userData = { slot: i, noFit: true };
    group.add(m);
    return m;
  });

  return { group, hinge, pops, hits, untie };
}
