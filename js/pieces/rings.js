// Aarohi Rings, modelled on the studio photos: two adjustable silver tone
// rings, a solitaire in a halo and a flower cluster. Band in the XY plane,
// stones on top (+y), tables facing up.
import * as THREE from 'three';
import { polished, stone, gemMesh, pave, stepCut, ring, glint, at, CLEAR } from './parts.js';

const PINK = 0xf0a3c0;
const FACE_CAMERA = 1.0; // tip the heads toward the viewer, as the rings are worn in the photos

const UP = new THREE.Vector3(0, 1, 0);

// Open, adjustable band: the two ends pass each other under the head.
function openBand(mats) {
  const g = new THREE.Group();
  const band = ring(polished(mats), 1, 0.055, { arc: Math.PI * 1.82, seg: 96 });
  band.rotation.z = Math.PI / 2 + Math.PI * 0.09;
  g.add(band);
  for (const side of [-1, 1]) {
    const end = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), polished(mats));
    const a = Math.PI / 2 + side * Math.PI * 0.09;
    g.add(at(end, Math.cos(a), Math.sin(a), side * 0.06));
  }
  return g;
}

// Table facing up.
const upright = (m) => { m.rotation.x = -Math.PI / 2; return m; };

function solitaireHead(mats) {
  const g = new THREE.Group();
  g.add(upright(gemMesh(mats, 0.7, { hex: CLEAR, seg: 16 })));
  const halo = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    halo.push(new THREE.Vector3(Math.cos(a) * 0.46, -0.03, Math.sin(a) * 0.46));
  }
  g.add(pave(mats, halo, 0.14, { hex: CLEAR, normal: UP }));
  const rim = ring(polished(mats), 0.46, 0.035, { seg: 48 });
  rim.rotation.x = Math.PI / 2;
  g.add(at(rim, 0, -0.08));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const prong = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), polished(mats));
    g.add(at(prong, Math.cos(a) * 0.34, 0.07, Math.sin(a) * 0.34));
  }
  return g;
}

// A square of nine round stones turned on its point, with a pink square stone beside it.
function clusterHead(mats) {
  const g = new THREE.Group();
  const grid = [];
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const x = (i - j) * 0.16, z = (i + j) * 0.16;
      grid.push(new THREE.Vector3(x, 0, z));
    }
  }
  g.add(pave(mats, grid, 0.21, { hex: CLEAR, normal: UP }));
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.62), polished(mats));
  plate.rotation.y = Math.PI / 4;
  g.add(at(plate, 0, -0.06));
  const pink = new THREE.Mesh(stepCut(0.24, 0.24, 0.14), stone(mats, PINK));
  pink.rotation.x = -Math.PI / 2;
  g.add(at(pink, 0.42, -0.02, 0.28));
  return g;
}

export function makeSolitaireRings(mats) {
  const g = new THREE.Group();
  const a = openBand(mats);
  a.add(at(solitaireHead(mats), 0, 1.1));
  a.add(at(glint(mats, 0.3), -0.12, 1.22, 0.2));
  a.rotation.x = FACE_CAMERA;
  const b = openBand(mats);
  b.add(at(clusterHead(mats), 0, 1.06));
  b.scale.setScalar(0.9);
  b.rotation.set(FACE_CAMERA, -0.35, 0);
  g.add(at(a, -0.7, 0, 0));
  g.add(at(b, 0.75, -0.1, -0.4));
  return g;
}
