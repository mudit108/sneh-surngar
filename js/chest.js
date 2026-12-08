// The Khazana gift box: linen-wrapped, tied with a satin ribbon and bow, four padded
// velvet trays, and a satin-lined lid with a mirror. Origin = top of the cushions.
// The story uses it with display pieces; the builder uses it empty and restyles it.
import * as THREE from 'three';
import { makeNecklace, makeEarrings, makeBracelet, fit } from './jewels.js';
import { RIBBONS } from './data.js';
import {
  rbox, box, contactShadow, makeMaterials, setRibbon, lettering, foilMark, makeBow, untie as untieRibbon, seg, ease,
} from './boxparts.js';

export const CHEST_W = 5;
export const CHEST_D = 3.4;
// Slot centres, local to the box. Slot 0 is for the story ring.
export const SLOTS = [
  new THREE.Vector3(-1.15, 0, 0.75),
  new THREE.Vector3(1.15, 0, 0.75),
  new THREE.Vector3(-1.15, 0, -0.75),
  new THREE.Vector3(1.15, 0, -0.75),
];

const RIM = 0.35; // wall height above the cushions
const LID_OPEN = -1.9; // radians

export function makeChest(jewelMats, { seg: quality = 10, display = true, paper = 0xf6e4dc, ribbon = RIBBONS.burgundy } = {}) {
  const W = CHEST_W, D = CHEST_D;
  const group = new THREE.Group();
  const m = makeMaterials(paper, ribbon);

  group.add(contactShadow(W * 1.9, D * 1.9, -1.21));

  // Linen-wrapped base with crisp edges, and its walls
  group.add(rbox(W, 1.18, D, m.paper, 0, -0.61, 0, 0.025));
  const t = 0.2;
  const wallY = (RIM - 0.02) / 2 - 0.02;
  const wallH = RIM + 0.02;
  group.add(rbox(W, wallH, t, m.paper, 0, wallY, D / 2 - t / 2, 0.02));
  group.add(rbox(W, wallH, t, m.paper, 0, wallY, -D / 2 + t / 2, 0.02));
  group.add(rbox(t, wallH, D - 2 * t + 0.02, m.paper, -W / 2 + t / 2, wallY, 0, 0.02));
  group.add(rbox(t, wallH, D - 2 * t + 0.02, m.paper, W / 2 - t / 2, wallY, 0, 0.02));
  // gold foil line round the top edge of the base
  for (const sz of [-1, 1]) group.add(box(W - 0.06, 0.012, 0.03, m.gold, 0, RIM + 0.004, sz * (D / 2 - t / 2)));
  for (const sx of [-1, 1]) group.add(box(0.03, 0.012, D - 0.06, m.gold, sx * (W / 2 - t / 2), RIM + 0.004, 0));

  // Gold foil wordmark on the front
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.52), foilMark(2.6, 0.52));
  mark.position.set(0, -0.55, D / 2 + 0.004);
  group.add(mark);

  // Padded velvet trays
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * t, D - 2 * t), m.velvet);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.015;
  group.add(floor);
  for (const s of SLOTS) group.add(rbox(2.0, 0.18, 1.3, m.velvet, s.x, -0.09, s.z, 0.07));
  group.add(rbox(0.07, 0.26, D - 2 * t, m.gold, 0, 0.1, 0, 0.02));
  group.add(rbox(W - 2 * t, 0.26, 0.07, m.gold, 0, 0.1, 0, 0.02));

  // Lid, slightly larger than the base like a fitted gift box lid, hinged at the back
  const LH = 0.5, O = 0.05; // lid height, overhang
  const hinge = new THREE.Group();
  hinge.position.set(0, RIM, -D / 2);
  const lidW = W + 2 * O, lidD = D + 2 * O;
  hinge.add(rbox(lidW, LH, lidD, m.paper, 0, LH / 2, D / 2, 0.03));
  // gold foil lip round the lid's lower edge
  for (const sz of [-1, 1]) hinge.add(box(lidW + 0.012, 0.03, 0.02, m.gold, 0, 0.015, D / 2 + sz * (lidD / 2 - 0.004)));
  for (const sx of [-1, 1]) hinge.add(box(0.02, 0.03, lidD + 0.012, m.gold, sx * (lidW / 2 - 0.004), 0.015, D / 2));

  // Satin ribbon: a cross on the lid running down its four sides, tied in a bow
  const RW = 0.4, rt = 0.012, top = LH + rt / 2;
  const tie = new THREE.Group();
  tie.add(box(lidW + 2 * rt, rt, RW, m.ribbon, 0, top, D / 2));
  tie.add(box(RW, rt, lidD + 2 * rt, m.ribbon, 0, top + 0.002, D / 2));
  for (const sx of [-1, 1]) tie.add(box(rt, LH - 0.03, RW, m.ribbon, sx * (lidW / 2 + rt / 2), LH / 2 + 0.015, D / 2));
  for (const sz of [-1, 1]) tie.add(box(RW, LH - 0.03, rt, m.ribbon, 0, LH / 2 + 0.015, D / 2 + sz * (lidD / 2 + rt / 2)));
  const bow = makeBow(m.ribbon, RW);
  bow.group.position.set(0, top + 0.01, D / 2);
  tie.add(bow.group);
  hinge.add(tie);

  // satin lining with a framed mirror and gold lettering on the underside
  hinge.add(rbox(lidW - 0.12, 0.08, lidD - 0.12, m.satin, 0, -0.035, D / 2, 0.03));
  hinge.add(rbox(2.7, 0.03, 1.6, m.gold, 0, -0.08, D / 2, 0.015));
  hinge.add(rbox(2.5, 0.03, 1.4, m.mirror, 0, -0.1, D / 2, 0.01));
  const words = lettering();
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.5, D - 0.5), new THREE.MeshBasicMaterial({ map: words.tex, transparent: true, depthWrite: false }));
  letters.rotation.x = Math.PI / 2; // face down, reads upright when the lid is open
  letters.position.set(0, -0.078, D / 2);
  hinge.add(letters);
  group.add(hinge);

  // Display pieces in slots 1..3 for the story, each in a pop group so they can scale in.
  const make = display ? [
    [SLOTS[1], fit(makeNecklace(jewelMats, { seg: quality, style: 'beads' }), 1.25), 0.08],
    [SLOTS[2], fit(makeEarrings(jewelMats, { seg: quality }), 1.2), 0.08],
    [SLOTS[3], fit(makeBracelet(jewelMats, { seg: quality }), 1.5), 0.1],
  ] : [];
  const pops = make.map(([slot, piece, y], i) => {
    const pop = new THREE.Group();
    pop.position.copy(slot).setY(y);
    pop.userData.baseY = y;
    pop.userData.slot = i + 1;
    piece.rotation.x = -Math.PI / 2; // lay flat on the cushion
    pop.add(piece);
    pop.scale.setScalar(0.0001);
    group.add(pop);
    return pop;
  });

  // Invisible flat tap targets, one per tray, used when a tap misses the piece itself.
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hits = SLOTS.map((s, i) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.3, 1.3), hitMat);
    h.position.set(s.x, 0.12, s.z);
    h.userData = { slot: i, noFit: true };
    group.add(h);
    return h;
  });

  const untie = (u) => untieRibbon(tie, bow, m.ribbon, u);
  return {
    group, hinge, pops, hits, untie,
    // Builder interface (see boxes.js)
    slots: SLOTS.map((p) => ({ pos: p.clone(), size: 1.7 })),
    setOpen(u) {
      untie(seg(u, 0, 0.42));
      hinge.rotation.x = LID_OPEN * ease(seg(u, 0.38, 1));
    },
    setColour: (hex) => m.paper.color.setHex(hex),
    setRibbon: (r) => setRibbon(m.ribbon, r),
    setNote: (top, bottom) => words.draw(top, bottom),
  };
}
