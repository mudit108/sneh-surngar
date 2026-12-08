// 3D product shots for the shop cards: each design is rendered once with its
// own metal and stone, then turned into an image. Pieces are drawn one at a
// time between frames so twenty detailed models never freeze the page.
import * as THREE from 'three';
import { makeEnv, makeMats, tint, makePiece } from './jewels.js';
import { METALS, STONES } from './data.js';

const nextFrame = () => new Promise((r) => (window.requestIdleCallback
  ? requestIdleCallback(() => r(), { timeout: 200 })
  : requestAnimationFrame(() => r())));

// Calls onShot(index, url) as each shot is ready; resolves with all urls.
export async function renderThumbs(designs, size = 560, onShot = () => {}) {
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

  const urls = [];
  try {
    for (const [i, d] of designs.entries()) {
      await nextFrame();
      const mats = makeMats();
      tint(mats, METALS[d.metal].color, STONES[d.stone].color);
      const { piece, pose } = makePiece(d, mats, { seg: 10 });
      piece.rotation.set(pose.x, pose.y, 0);
      scene.add(piece);
      renderer.render(scene, camera);
      urls[i] = canvas.toDataURL('image/png');
      scene.remove(piece);
      piece.traverse((o) => o.geometry?.dispose?.());
      Object.values(mats).forEach((m) => m.dispose?.());
      onShot(i, urls[i]);
    }
  } finally {
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return urls;
}
