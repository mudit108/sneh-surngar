// 3D product shots for the shop cards: each design is rendered once with its
// own metal and stone, then turned into an image. Pieces are drawn one at a
// time between frames so twenty detailed models never freeze the page.
import * as THREE from 'three';
import { makeMats, tint, makePiece } from './jewels.js';
import { makeStudioEnv, addStudioLights, studioRenderer } from './studio.js';
import { METALS, STONES } from './data.js';

const HALF_FOV = Math.tan(THREE.MathUtils.degToRad(15));
const PENDANT_SHARE = 0.55; // necklaces: frame the lower part, where the pendant hangs, like the photos
const MARGIN = 1.15;
const SUPERSAMPLE = 2; // draw at twice the size, then scale down: fine chains stay crisp
const SHADOW = { blur: 0.022, drop: 0.028, alpha: 0.5 }; // fractions of the shot size

// Scales the render down onto a 2D canvas with a soft shadow under the piece.
function compose(src, out) {
  const ctx = out.getContext('2d');
  const s = out.width;
  ctx.clearRect(0, 0, s, s);
  ctx.imageSmoothingQuality = 'high';
  if ('filter' in ctx) {
    ctx.filter = `blur(${Math.round(s * SHADOW.blur)}px) brightness(0)`;
    ctx.globalAlpha = SHADOW.alpha;
    ctx.drawImage(src, 0, s * SHADOW.drop, s, s);
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(src, 0, 0, s, s);
}

// Points the camera so the piece fills the shot; necklaces get a close-up of the pendant.
function frame(camera, piece, closeUp) {
  const box = new THREE.Box3().setFromObject(piece);
  const size = box.getSize(new THREE.Vector3());
  const span = closeUp ? size.y * PENDANT_SHARE : Math.max(size.x, size.y) * MARGIN;
  const y = closeUp ? box.min.y + span / 2 - size.y * 0.04 : (box.min.y + box.max.y) / 2;
  const dist = span / 2 / HALF_FOV + size.z / 2;
  camera.position.set(0, y + dist * 0.055, dist);
  camera.lookAt(0, y, 0);
}

const nextFrame = () => new Promise((r) => (window.requestIdleCallback
  ? requestIdleCallback(() => r(), { timeout: 200 })
  : requestAnimationFrame(() => r())));

// Calls onShot(index, url) as each shot is ready; resolves with all urls.
export async function renderThumbs(designs, size = 560, onShot = () => {}) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size * SUPERSAMPLE, size * SUPERSAMPLE, false);
  studioRenderer(renderer);
  const out = document.createElement('canvas');
  out.width = out.height = size;

  const scene = new THREE.Scene();
  scene.environment = makeStudioEnv(renderer);
  addStudioLights(scene);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.4, 7.2);
  camera.lookAt(0, 0, 0);

  const urls = [];
  try {
    for (const [i, d] of designs.entries()) {
      await nextFrame();
      const mats = makeMats();
      tint(mats, METALS[d.metal].color, STONES[d.stone].color);
      const { piece, pose } = makePiece(d, mats, { seg: 16 });
      piece.rotation.set(pose.x, pose.y, 0);
      scene.add(piece);
      frame(camera, piece, d.type === 'necklace');
      renderer.render(scene, camera);
      compose(canvas, out);
      urls[i] = out.toDataURL('image/png');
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
