// The velvet jewel chest at the end of the story: hinged lid, four slots.
import * as THREE from 'three';
import { makeNecklace, makeEarrings, makeBracelet, fit, gemGeometry } from './jewels.js';

export const CHEST_W = 5;
export const CHEST_D = 3.4;
// Slot centres, local to the chest (top face is y = 0). Slot 0 is for the story ring.
export const SLOTS = [
  new THREE.Vector3(-1.15, 0, 0.75),
  new THREE.Vector3(1.15, 0, 0.75),
  new THREE.Vector3(-1.15, 0, -0.75),
  new THREE.Vector3(1.15, 0, -0.75),
];

export function makeChest(mats, { seg = 10 } = {}) {
  const W = CHEST_W, D = CHEST_D, H = 1.2;
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x1b0f0a, roughness: 0.45, metalness: 0.1, envMapIntensity: 0.8 });
  const velvet = new THREE.MeshStandardMaterial({ color: 0x0a3a2c, roughness: 1, metalness: 0, envMapIntensity: 0.3 });
  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    return m;
  };

  group.add(box(W, H, D, wood, 0, -H / 2, 0));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, D - 0.4), velvet);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.004;
  group.add(floor);

  // Gold frame and dividers
  group.add(box(W, 0.06, 0.14, mats.metal, 0, 0.02, D / 2 - 0.07));
  group.add(box(W, 0.06, 0.14, mats.metal, 0, 0.02, -D / 2 + 0.07));
  group.add(box(0.14, 0.06, D, mats.metal, -W / 2 + 0.07, 0.02, 0));
  group.add(box(0.14, 0.06, D, mats.metal, W / 2 - 0.07, 0.02, 0));
  group.add(box(0.06, 0.14, D - 0.4, mats.metal, 0, 0.07, 0));
  group.add(box(W - 0.4, 0.14, 0.06, mats.metal, 0, 0.07, 0));

  // Lid, hinged at the back edge
  const hinge = new THREE.Group();
  hinge.position.set(0, 0, -D / 2);
  hinge.add(box(W, 0.5, D, wood, 0, 0.25, D / 2));
  const lining = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, D - 0.4), velvet);
  lining.rotation.x = Math.PI / 2;
  lining.position.set(0, -0.004, D / 2);
  hinge.add(lining);
  const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 8, 48), mats.metal);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.51, D / 2);
  hinge.add(emblem);
  const stone = new THREE.Mesh(gemGeometry(seg), mats.gem);
  stone.scale.setScalar(0.24);
  stone.position.set(0, 0.62, D / 2);
  hinge.add(stone);
  hinge.add(box(W, 0.05, 0.05, mats.metal, 0, 0.5, D));
  group.add(hinge);

  // Display pieces in slots 1..3, each in a pop group so they can scale in.
  const make = [
    [SLOTS[1], fit(makeNecklace(mats, { seg }), 1.9), 0.08],
    [SLOTS[2], fit(makeEarrings(mats, { seg }), 1.2), 0.08],
    [SLOTS[3], fit(makeBracelet(mats, { seg }), 1.5), 0.1],
  ];
  const pops = make.map(([slot, piece, y]) => {
    const pop = new THREE.Group();
    pop.position.copy(slot).setY(y);
    piece.rotation.x = -Math.PI / 2; // lay flat on the velvet
    pop.add(piece);
    pop.scale.setScalar(0.0001);
    group.add(pop);
    return pop;
  });

  return { group, hinge, pops };
}
