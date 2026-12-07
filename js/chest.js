// The jewel chest at the end of the story: lacquered wood, gold fittings, padded
// velvet trays, and a satin-lined lid with a mirror. Origin = top of the cushions.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeNecklace, makeEarrings, makeBracelet, fit, gemGeometry } from './jewels.js';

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

function woodTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#4a2a18';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {
    const y = Math.random() * 512;
    const a = 0.05 + Math.random() * 0.18;
    x.strokeStyle = Math.random() < 0.5 ? `rgba(20,8,2,${a})` : `rgba(160,95,52,${a * 0.6})`;
    x.lineWidth = 0.6 + Math.random() * 2.4;
    x.beginPath();
    x.moveTo(0, y);
    for (let px = 0; px <= 512; px += 32) x.lineTo(px, y + Math.sin(px * 0.02 + i) * 3 + (Math.random() - 0.5) * 1.5);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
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

  const wood = new THREE.MeshPhysicalMaterial({
    map: woodTexture(), roughness: 0.38, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.2, envMapIntensity: 0.9,
  });
  const darkWood = wood.clone();
  darkWood.color = new THREE.Color(0x8a6a58);
  const velvet = new THREE.MeshPhysicalMaterial({
    color: 0x0a3a2c, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0x2fae85), sheenRoughness: 0.5, envMapIntensity: 0.3,
  });
  const satin = new THREE.MeshPhysicalMaterial({
    color: 0xe9dcc0, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.35, envMapIntensity: 0.6,
  });
  const mirror = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03, envMapIntensity: 1.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x050403, roughness: 0.8 });

  const rbox = (w, h, d, mat, x, y, z, r = 0.04) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    m.position.set(x, y, z);
    return m;
  };

  // Contact shadow under the chest
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, D * 1.9), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, opacity: 0.7, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.3;
  shadow.userData.noFit = true; // camera fitting ignores the soft shadow
  group.add(shadow);

  // Body, walls, feet
  group.add(rbox(W, 1.18, D, wood, 0, -0.61, 0, 0.08));
  const t = 0.25;
  const wallY = (RIM - 0.02) / 2 - 0.0;
  const wallH = RIM + 0.02;
  group.add(rbox(W, wallH, t, wood, 0, wallY - 0.02, D / 2 - t / 2, 0.05));
  group.add(rbox(W, wallH, t, wood, 0, wallY - 0.02, -D / 2 + t / 2, 0.05));
  group.add(rbox(t, wallH, D - 2 * t + 0.02, wood, -W / 2 + t / 2, wallY - 0.02, 0, 0.05));
  group.add(rbox(t, wallH, D - 2 * t + 0.02, wood, W / 2 - t / 2, wallY - 0.02, 0, 0.05));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 20), mats.metal);
    foot.position.set(sx * (W / 2 - 0.25), -1.26, sz * (D / 2 - 0.25));
    group.add(foot);
    // gold corner caps on the base
    group.add(rbox(0.3, 0.34, 0.3, mats.metal, sx * (W / 2 - 0.05), -1.0, sz * (D / 2 - 0.05), 0.05));
  }
  group.add(rbox(W + 0.04, 0.05, D + 0.04, mats.metal, 0, -0.98, 0, 0.02));
  // gold line along the rim
  group.add(rbox(W - 0.1, 0.02, 0.05, mats.metal, 0, RIM + 0.005, D / 2 - t / 2, 0.01));
  group.add(rbox(W - 0.1, 0.02, 0.05, mats.metal, 0, RIM + 0.005, -D / 2 + t / 2, 0.01));

  // Padded velvet trays
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * t, D - 2 * t), velvet);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.015;
  group.add(floor);
  for (const s of SLOTS) group.add(rbox(2.0, 0.18, 1.3, velvet, s.x, -0.09, s.z, 0.07));
  group.add(rbox(0.07, 0.26, D - 2 * t, mats.metal, 0, 0.1, 0, 0.02));
  group.add(rbox(W - 2 * t, 0.26, 0.07, mats.metal, 0, 0.1, 0, 0.02));

  // Front lock plate with keyhole
  group.add(rbox(0.56, 0.62, 0.07, mats.metal, 0, -0.3, D / 2 + 0.03, 0.03));
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), dark);
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, -0.26, D / 2 + 0.07);
  group.add(hole);
  group.add(rbox(0.04, 0.16, 0.02, dark, 0, -0.38, D / 2 + 0.07, 0.01));

  // Lid, hinged on the back rim
  const hinge = new THREE.Group();
  hinge.position.set(0, RIM, -D / 2);
  hinge.add(rbox(W, 0.55, D, wood, 0, 0.275, D / 2, 0.1));
  hinge.add(rbox(W - 0.9, 0.04, D - 0.9, darkWood, 0, 0.56, D / 2, 0.02));
  const fw = W - 0.9, fd = D - 0.9;
  hinge.add(rbox(fw + 0.06, 0.03, 0.05, mats.metal, 0, 0.585, D / 2 + fd / 2, 0.01));
  hinge.add(rbox(fw + 0.06, 0.03, 0.05, mats.metal, 0, 0.585, D / 2 - fd / 2, 0.01));
  hinge.add(rbox(0.05, 0.03, fd + 0.06, mats.metal, fw / 2, 0.585, D / 2, 0.01));
  hinge.add(rbox(0.05, 0.03, fd + 0.06, mats.metal, -fw / 2, 0.585, D / 2, 0.01));
  const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 8, 48), mats.metal);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.6, D / 2);
  hinge.add(emblem);
  const stone = new THREE.Mesh(gemGeometry(seg), mats.gem);
  stone.scale.setScalar(0.24);
  stone.position.set(0, 0.72, D / 2);
  hinge.add(stone);
  for (const sx of [-1, 1]) for (const sz of [0, 1]) {
    hinge.add(rbox(0.3, 0.3, 0.3, mats.metal, sx * (W / 2 - 0.05), 0.4, sz ? D - 0.05 : 0.05, 0.05));
  }
  // hasp tongue that meets the lock plate
  hinge.add(rbox(0.3, 0.62, 0.05, mats.metal, 0, 0.05, D + 0.03, 0.02));
  // hinge barrels
  for (const x of [-1.5, 1.5]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 16), mats.metal);
    b.rotation.z = Math.PI / 2;
    b.position.set(x, 0.04, -0.04);
    hinge.add(b);
  }
  // satin lining with a framed mirror on the underside
  hinge.add(rbox(W - 0.5, 0.08, D - 0.5, satin, 0, -0.035, D / 2, 0.03));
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

  return { group, hinge, pops, hits };
}
