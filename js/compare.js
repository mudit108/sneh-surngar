// Photo vs 3D: the live Teen Dil Charms model beside the real photo.
// Drag to turn it; it sways gently unless the visitor prefers reduced motion.
import * as THREE from 'three';
import { makeEnv, makeMats, tint, makeNecklace, fit } from './jewels.js';
import { DESIGNS, METALS, STONES } from './data.js';

const SWAY = 0.35; // radians either side
const SWAY_SPEED = 0.45;
const DRAG_TURN = 0.01; // radians per pixel
const FRAME_SIZE = 3.4;
const VIEW_HEIGHT = 1.35; // world units shown top to bottom, close like the photo
const CHARM_LIFT = 0.42; // look this far above the lowest point (the charms)

export function initCompare({ canvas, mobile, reduced, id = 'teendil' }) {
  const d = DESIGNS.find((x) => x.id === id);
  if (!d) throw new Error(`No design "${id}" to compare`);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const key = new THREE.DirectionalLight(0xfff0d0, 1.2);
  key.position.set(3, 5, 4);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

  const mats = makeMats();
  tint(mats, METALS[d.metal].color, STONES[d.stone].color);
  const piece = fit(makeNecklace(mats, { seg: mobile ? 8 : 12, style: d.style }), FRAME_SIZE);
  // Frame the charms the way the photo does: close up, chain rising out of view.
  const low = new THREE.Box3().setFromObject(piece).min.y;
  const target = new THREE.Vector3(0, low + CHARM_LIFT, 0);
  const dist = VIEW_HEIGHT / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.position.set(0, target.y + 0.15, dist);
  camera.lookAt(target);
  const turn = new THREE.Group();
  turn.add(piece);
  scene.add(turn);

  let drag = null;
  let offset = 0;
  canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (drag === null) return;
    offset += (e.clientX - drag) * DRAG_TURN;
    drag = e.clientX;
    if (reduced) draw(0);
  });
  const release = () => { drag = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function draw(t) {
    const sway = reduced ? 0 : Math.sin(t * SWAY_SPEED) * SWAY;
    turn.rotation.y = sway + offset;
    renderer.render(scene, camera);
  }

  let visible = false;
  let raf = 0;
  const loop = (ms) => {
    draw(ms / 1000);
    raf = visible && !reduced ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) { resize(); raf = requestAnimationFrame(loop); }
  }).observe(canvas);
  window.addEventListener('resize', () => { resize(); if (reduced) draw(0); });
}
