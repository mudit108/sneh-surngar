// Photo-studio lighting for the product 3D: a dark room with bright softboxes,
// so polished metal and stones show crisp light and dark reflections the way
// they do in a jewellery photo, instead of a flat grey room.
import * as THREE from 'three';

const ROOM_TOP = new THREE.Color(0.035, 0.03, 0.03);
const ROOM_MID = new THREE.Color(0.09, 0.075, 0.07);
const ROOM_FLOOR = new THREE.Color(0.32, 0.27, 0.23); // warm bounce from an ivory table

// [width, height, position, brightness, colour]; each panel faces the centre.
const PANELS = [
  [7, 7, [0, 9, 0.5], 3.2, 0xfff6ea], // overhead softbox
  [1.4, 7, [-7, 1, 3], 5, 0xfff1de], // key strip, left
  [1.1, 6, [7, 0.5, 2.5], 2.2, 0xf4f1ff], // fill strip, right
  [9, 1.2, [0, 2.5, -8], 2.6, 0xffe2c8], // rim light behind
  [0.7, 0.7, [2.5, 3.5, 8], 14, 0xffffff], // small spots: the sparkle in the stones
  [0.5, 0.5, [-3.5, 4.5, 7], 11, 0xffffff],
  [0.5, 0.5, [0.5, -1.5, 8], 6, 0xfff4e6],
];

function room() {
  const geo = new THREE.SphereGeometry(12, 48, 24);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 12;
    if (y > 0) c.copy(ROOM_MID).lerp(ROOM_TOP, y);
    else c.copy(ROOM_MID).lerp(ROOM_FLOOR, Math.min(1, -y * 1.6));
    c.toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }));
}

function panel([w, h, p, glow, hex]) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(glow), side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...p);
  m.lookAt(0, 0, 0);
  return m;
}

export function makeStudioEnv(renderer) {
  const env = new THREE.Scene();
  env.add(room());
  PANELS.forEach((p) => env.add(panel(p)));
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.01).texture;
  pm.dispose();
  env.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return tex;
}

// Real lights on top of the reflections: a warm key, a cool rim and a soft fill.
export function addStudioLights(scene) {
  const key = new THREE.DirectionalLight(0xfff0dc, 1.5);
  key.position.set(3, 5, 4);
  const rim = new THREE.DirectionalLight(0xdfe6ff, 0.7);
  rim.position.set(-4, 2, -3);
  scene.add(key, rim, new THREE.HemisphereLight(0xfff6ee, 0x3a2a24, 0.35));
}

export function studioRenderer(renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}
