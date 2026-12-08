// Product shots for the collection cards: each design is rendered once in 3D
// with its own metal and stone, then turned into an image. No photos needed.
import * as THREE from 'three';
import { makeEnv, makeMats, tint, makeRing, makeNecklace, makeEarrings, makeBracelet, fit } from './jewels.js';
import { METALS, STONES } from './data.js';

const BUILD = {
  ring: [makeRing, 2.6, { y: 0.55, x: 0 }],
  necklace: [makeNecklace, 3.2, { y: 0.35, x: 0 }],
  earrings: [makeEarrings, 2.4, { y: 0.45, x: 0 }],
  bracelet: [makeBracelet, 2.6, { y: 0.35, x: 0.85 }],
};

export function renderThumbs(designs, size = 560) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const key = new THREE.DirectionalLight(0xfff0d0, 1.2);
  key.position.set(3, 5, 4);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.4, 7.2);
  camera.lookAt(0, 0, 0);

  const urls = designs.map((d) => {
    const mats = makeMats();
    tint(mats, METALS[d.metal].color, STONES[d.stone].color);
    const [make, fitSize, pose] = BUILD[d.type];
    const piece = fit(make(mats, { seg: 10, style: d.style }), fitSize);
    piece.rotation.set(pose.x, pose.y, 0);
    scene.add(piece);
    renderer.render(scene, camera);
    const url = canvas.toDataURL('image/png');
    scene.remove(piece);
    Object.values(mats).forEach((m) => m.dispose());
    return url;
  });

  renderer.dispose();
  renderer.forceContextLoss();
  return urls;
}
