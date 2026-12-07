// "Design your piece": one drag-to-rotate viewer, retinted by metal and stone.
import * as THREE from 'three';
import { makeEnv, makeMats, tint, makeRing, makeNecklace, makeEarrings, makeBracelet, fit } from './jewels.js';
import { METALS, STONES } from './data.js';

export function initViewer({ canvas, mobile }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.3, 7.4);
  camera.lookAt(0, 0, 0);

  const mats = makeMats();
  const q = { seg: mobile ? 6 : 10 };
  const pieces = {
    ring: fit(makeRing(mats, q), 2.7),
    necklace: fit(makeNecklace(mats, q), 3.3),
    earrings: fit(makeEarrings(mats, q), 2.4),
    bracelet: fit(makeBracelet(mats, q), 2.7),
  };
  pieces.bracelet.rotation.x = 0.85;
  const holder = new THREE.Group();
  Object.values(pieces).forEach((p) => { p.visible = false; holder.add(p); });
  scene.add(holder);

  const state = { type: 'ring', metal: 'gold', stone: 'clear' };
  function set(next) {
    Object.assign(state, next);
    tint(mats, METALS[state.metal].color, STONES[state.stone].color);
    Object.entries(pieces).forEach(([k, p]) => { p.visible = k === state.type; });
    spin.v = 0.04;
  }

  // Drag to rotate, with inertia; gentle auto-spin when idle.
  const spin = { v: 0, drag: false, x: 0, idle: 0 };
  canvas.addEventListener('pointerdown', (e) => {
    spin.drag = true; spin.x = e.clientX; spin.idle = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!spin.drag) return;
    spin.v = (e.clientX - spin.x) * 0.012;
    holder.rotation.y += spin.v;
    spin.x = e.clientX;
  });
  const end = () => { spin.drag = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.9 ? 38 : 30;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let running = false;
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    if (!spin.drag) {
      spin.idle += 1;
      spin.v *= 0.95;
      holder.rotation.y += spin.v + (spin.idle > 60 ? 0.004 : 0);
    }
    renderer.render(scene, camera);
  }
  new IntersectionObserver(([en]) => {
    const was = running;
    running = en.isIntersecting;
    if (running && !was) requestAnimationFrame(frame);
  }).observe(canvas);

  set({});
  return { set, state };
}
