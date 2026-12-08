// The three gift boxes for the builder, all with one interface:
//   { group, slots: [{ parent, pos, size }], hits, setOpen(u), setColour(hex), setRibbon(r), setNote(top, bottom) }
// u in setOpen runs 0 (closed, ribbon tied) to 1 (ribbon gone, box fully open).
// Origin is the top of the cushions, like the Khazana in chest.js.
import * as THREE from 'three';
import { makeChest } from './chest.js';
import {
  rbox, box, contactShadow, makeMaterials, setRibbon, lettering, foilMark, makeBow, untie, seg, ease,
} from './boxparts.js';

const hitMat = new THREE.MeshBasicMaterial({ visible: false });
function slotHits(slots, w, d) {
  return slots.map((s, i) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), hitMat);
    h.position.copy(s.pos).setY(0.12);
    h.userData = { slot: i, noFit: true };
    s.parent.add(h);
    return h;
  });
}

// Jodi: a slim sleeve with a drawer that slides out on a silk tassel. Holds 2.
function makeJodi(paper, ribbon) {
  const W = 3.4, D = 2.2, H = 0.74, T = 0.07;
  const m = makeMaterials(paper, ribbon);
  const group = new THREE.Group();
  group.add(contactShadow(W * 1.8, D * 2.4, -H / 2 - 0.002));

  // Sleeve, open at the front and back
  group.add(rbox(W, T, D, m.paper, 0, H / 2 - T / 2, 0, 0.02));
  group.add(rbox(W, T, D, m.paper, 0, -H / 2 + T / 2, 0, 0.02));
  for (const sx of [-1, 1]) group.add(rbox(T, H, D, m.paper, sx * (W / 2 - T / 2), 0, 0, 0.02));
  for (const sz of [-1, 1]) group.add(box(W - 0.02, 0.012, 0.025, m.gold, 0, H / 2 + 0.002, sz * (D / 2 - 0.02)));
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.34), foilMark(1.7, 0.34));
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(0.55, H / 2 + 0.004, 0.25);
  group.add(mark);

  // The drawer: velvet pads for two pieces, a satin strip with the message at the back
  const tray = new THREE.Group();
  const iw = W - 2 * T - 0.02;
  tray.add(rbox(iw, 0.05, D - 0.06, m.paper, 0, -H / 2 + T + 0.03, 0, 0.01));
  for (const sx of [-1, 1]) tray.add(rbox(0.05, 0.32, D - 0.06, m.paper, sx * (iw / 2 - 0.025), -0.14, 0, 0.01));
  tray.add(rbox(iw, 0.32, 0.05, m.paper, 0, -0.14, -D / 2 + 0.055, 0.01));
  const slots = [-0.76, 0.76].map((x) => ({ parent: tray, pos: new THREE.Vector3(x, 0, 0.28), size: 1.3 }));
  for (const s of slots) tray.add(rbox(1.42, 0.26, 1.3, m.velvet, s.pos.x, -0.13, s.pos.z, 0.07));
  tray.add(rbox(0.05, 0.28, 1.3, m.gold, 0, -0.1, 0.28, 0.015));
  tray.add(rbox(iw - 0.1, 0.22, 0.5, m.satin, 0, -0.11, -0.7, 0.03));
  const words = lettering(1024, 170, 'Sneh Shringar', 'Made with sneh, worn with joy.', 'strip');
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(iw - 0.2, 0.44), new THREE.MeshBasicMaterial({ map: words.tex, transparent: true, depthWrite: false }));
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.003, -0.7);
  tray.add(strip);
  // front panel that closes the sleeve, with the silk tassel pull
  tray.add(rbox(W - 0.02, H - 0.01, 0.07, m.paper, 0, 0, D / 2 + 0.035, 0.02));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 24), m.gold);
  ring.position.set(0, 0.08, D / 2 + 0.085);
  tray.add(ring);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), m.gold);
  bead.position.set(0, -0.02, D / 2 + 0.1);
  tray.add(bead);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 16, 1, true), m.ribbon);
  tassel.position.set(0, -0.2, D / 2 + 0.1);
  tray.add(tassel);
  group.add(tray);

  // Ribbon round the sleeve and across the drawer front, holding it shut
  const RW = 0.36, rt = 0.012, bx = -0.95;
  const tie = new THREE.Group();
  tie.add(box(RW, rt, D + 0.02, m.ribbon, bx, H / 2 + rt / 2, 0));
  tie.add(box(RW, rt, D + 0.02, m.ribbon, bx, -H / 2 - rt / 2, 0));
  tie.add(box(RW, H + 0.02, rt, m.ribbon, bx, 0, D / 2 + 0.07 + rt));
  tie.add(box(RW, H + 0.02, rt, m.ribbon, bx, 0, -D / 2 - rt));
  const bow = makeBow(m.ribbon, RW, 0.85);
  bow.group.position.set(bx, H / 2 + rt + 0.01, 0.1);
  tie.add(bow.group);
  group.add(tie);

  return {
    group, slots, hits: slotHits(slots, 1.42, 1.3),
    setOpen(u) {
      untie(tie, bow, m.ribbon, seg(u, 0, 0.42));
      tray.position.z = 1.55 * ease(seg(u, 0.38, 1));
    },
    setColour: (hex) => m.paper.color.setHex(hex),
    setRibbon: (r) => setRibbon(m.ribbon, r),
    setNote: (top, bottom) => words.draw(top, bottom),
  };
}

// Trio: a round hatbox with a lift-off lid. Holds 3 in velvet wedges.
function makeTrio(paper, ribbon) {
  const R = 1.9, RIM = 0.3, WALL = 0.13;
  const m = makeMaterials(paper, ribbon);
  const group = new THREE.Group();
  group.add(contactShadow(R * 3.6, R * 3.6, -1.102));

  const profile = [[0, -1.1], [R, -1.1], [R, RIM], [R - WALL, RIM], [R - WALL, -0.02], [0, -0.02]].map(([x, y]) => new THREE.Vector2(x, y));
  group.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 72), m.paper));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R - WALL / 2, 0.018, 8, 96), m.gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = RIM + 0.004;
  group.add(rim);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.42, 48, 1, true, -0.6, 1.2), foilMark(R * 1.2, 0.42));
  band.position.y = -0.45;
  group.add(band);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(R - WALL, 64), m.velvet);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.015;
  group.add(floor);
  const third = (Math.PI * 2) / 3;
  const slots = [0, 1, 2].map((i) => {
    const a = i * third;
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(R - WALL - 0.05, R - WALL - 0.05, 0.18, 32, 1, false, a - third / 2 + 0.05, third - 0.1), m.velvet);
    cushion.position.y = -0.09;
    group.add(cushion);
    const div = rbox(0.06, 0.26, R - WALL, m.gold, 0, 0.1, 0, 0.02);
    const d = a + third / 2;
    div.position.set(Math.sin(d) * (R - WALL) / 2, 0.1, Math.cos(d) * (R - WALL) / 2);
    div.rotation.y = d;
    group.add(div);
    return { parent: group, pos: new THREE.Vector3(Math.sin(a) * 1.0, 0, Math.cos(a) * 1.0), size: 1.25 };
  });
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 24), m.gold);
  boss.position.y = 0.11;
  group.add(boss);

  // Lift-off lid with satin underside, gold lettering and a ribbon cross with a bow
  const LR = R + 0.06, LH = 0.45;
  const lid = new THREE.Group();
  lid.position.y = RIM;
  const lidBody = new THREE.Mesh(new THREE.CylinderGeometry(LR, LR, LH, 72), m.paper);
  lidBody.position.y = LH / 2;
  lid.add(lidBody);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(LR, 0.016, 8, 96), m.gold);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.012;
  lid.add(lip);
  const under = new THREE.Mesh(new THREE.CircleGeometry(LR - 0.06, 64), m.satin);
  under.rotation.x = Math.PI / 2;
  under.position.y = -0.003;
  lid.add(under);
  const words = lettering();
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.87), new THREE.MeshBasicMaterial({ map: words.tex, transparent: true, depthWrite: false }));
  letters.rotation.x = Math.PI / 2;
  letters.position.y = -0.006;
  lid.add(letters);

  const RW = 0.38, rt = 0.012, top = LH + rt / 2;
  const tie = new THREE.Group();
  tie.add(box(2 * LR + 0.02, rt, RW, m.ribbon, 0, top, 0));
  tie.add(box(RW, rt, 2 * LR + 0.02, m.ribbon, 0, top + 0.002, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const s = box(RW, LH - 0.03, rt, m.ribbon, Math.sin(a) * (LR + rt / 2), LH / 2 + 0.015, Math.cos(a) * (LR + rt / 2));
    s.rotation.y = a;
    tie.add(s);
  }
  const bow = makeBow(m.ribbon, RW);
  bow.group.position.y = top + 0.01;
  tie.add(bow.group);
  lid.add(tie);
  group.add(lid);

  return {
    group, slots, hits: slotHits(slots, 1.3, 1.3),
    setOpen(u) {
      untie(tie, bow, m.ribbon, seg(u, 0, 0.42));
      const v = ease(seg(u, 0.38, 1));
      lid.position.set(0, RIM + v * 1.55 + Math.sin(v * Math.PI) * 0.9, -v * (R + 0.75));
      lid.rotation.x = -1.3 * v;
    },
    setColour: (hex) => m.paper.color.setHex(hex),
    setRibbon: (r) => setRibbon(m.ribbon, r),
    setNote: (top, bottom) => words.draw(top, bottom),
  };
}

function makeKhazana(paper, ribbon) {
  const chest = makeChest(null, { display: false, paper, ribbon });
  return { ...chest, slots: chest.slots.map((s) => ({ ...s, parent: chest.group })) };
}

const MAKERS = { jodi: makeJodi, trio: makeTrio, khazana: makeKhazana };

export function makeGiftBox(key, { colour, ribbon }) {
  const make = MAKERS[key];
  if (!make) throw new Error(`Unknown gift box: ${key}`);
  return make(colour.color, ribbon);
}
