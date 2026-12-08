// The live 3D view inside a piece's detail view: one renderer, reused for
// every piece. Drag to turn it; it sways gently unless the visitor prefers
// reduced motion, and only draws while it is on screen.
import * as THREE from 'three';
import { makeEnv, makeMats, tint, makePiece } from './jewels.js';
import { METALS, STONES } from './data.js';

const SWAY = 0.35; // radians either side
const SWAY_SPEED = 0.45;
const DRAG_TURN = 0.01; // radians per pixel

export function initViewer({ canvas, mobile, reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const key = new THREE.DirectionalLight(0xfff0d0, 1.2);
  key.position.set(3, 5, 4);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.4, 7.2);
  camera.lookAt(0, 0, 0);

  const turn = new THREE.Group();
  scene.add(turn);
  let current = null; // { piece, mats, pose }
  let offset = 0;
  let drag = null;
  let raf = 0;
  let running = false;

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function draw(t) {
    if (!current) return;
    turn.rotation.y = current.pose.y + (reduced ? 0 : Math.sin(t * SWAY_SPEED) * SWAY) + offset;
    renderer.render(scene, camera);
  }

  const loop = (ms) => {
    draw(ms / 1000);
    raf = running && !reduced ? requestAnimationFrame(loop) : 0;
  };

  function clear() {
    if (!current) return;
    turn.remove(current.piece);
    current.piece.traverse((o) => o.geometry?.dispose?.());
    Object.values(current.mats).forEach((m) => m.dispose?.());
    current = null;
  }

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
  addEventListener('resize', () => { resize(); if (reduced) draw(0); });

  return {
    // Show one design and start drawing.
    show(d) {
      clear();
      const mats = makeMats();
      tint(mats, METALS[d.metal].color, STONES[d.stone].color);
      const { piece, pose } = makePiece(d, mats, { seg: mobile ? 10 : 14 });
      piece.rotation.x = pose.x;
      turn.add(piece);
      current = { piece, mats, pose };
      offset = 0;
      running = true;
      resize();
      if (!raf) raf = requestAnimationFrame(loop);
    },
    // Stop drawing (the canvas is hidden or the view closed).
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
