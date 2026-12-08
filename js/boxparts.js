// Shared parts for every gift box: linen paper, satin ribbon and bow, velvet, satin,
// gold foil lettering. Used by chest.js (the story box) and boxes.js (the builder).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const rbox = (w, h, d, mat, x = 0, y = 0, z = 0, r = 0.04) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
  m.position.set(x, y, z);
  return m;
};
export const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
};

const seg = (u, a, b) => Math.min(1, Math.max(0, (u - a) / (b - a)));
export const ease = (t) => t * t * (3 - 2 * t);
export { seg };

// Fine linen weave, near white so the material colour sets the paper shade.
function linenTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#fbf8f2';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) {
    x.fillStyle = `rgba(110,95,70,${0.03 + Math.random() * 0.05})`;
    x.fillRect(0, i, 256, 1);
    x.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.06})`;
    x.fillRect(i, 0, 1, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.anisotropy = 4;
  return t;
}
let linen = null;

export function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.85)');
  g.addColorStop(0.6, 'rgba(0,0,0,.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function contactShadow(w, d, y) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, opacity: 0.7, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.userData.noFit = true; // camera fitting ignores the soft shadow
  return m;
}

export function makeMaterials(paperHex, ribbon) {
  linen ??= linenTexture();
  return {
    paper: new THREE.MeshPhysicalMaterial({
      map: linen, color: paperHex, roughness: 0.78, sheen: 0.4, sheenColor: new THREE.Color(0xfff4dc), envMapIntensity: 0.55,
    }),
    ribbon: new THREE.MeshPhysicalMaterial({
      color: ribbon.color, roughness: 0.32, sheen: 1, sheenColor: new THREE.Color(ribbon.sheen), sheenRoughness: 0.3,
      clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.9, side: THREE.DoubleSide, transparent: true,
    }),
    velvet: new THREE.MeshPhysicalMaterial({
      color: 0x4a0f1c, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xc4566e), sheenRoughness: 0.5, envMapIntensity: 0.3,
    }),
    satin: new THREE.MeshPhysicalMaterial({
      color: 0xe9dcc0, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.35, envMapIntensity: 0.6,
    }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03, envMapIntensity: 1.4 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xe2c592, metalness: 1, roughness: 0.22, envMapIntensity: 1.2 }),
  };
}

export function setRibbon(mat, ribbon) {
  mat.color.setHex(ribbon.color);
  mat.sheenColor.setHex(ribbon.sheen);
}

const GOLD_FONT = '"Cormorant Garamond", Georgia, serif';

// Two lines of gold lettering (a name above, a message below) on a transparent canvas.
// 'lid' puts them at the top and bottom of a lid lining; 'strip' stacks them on a narrow band.
export function lettering(w = 1024, h = 660, top = 'Sneh Shringar', bottom = 'Made with sneh, worn with joy.', layout = 'lid') {
  const L = layout === 'strip'
    ? { y1: 0.36, f1: 0.38, y2: 0.8, f2: 0.2 }
    : { y1: 0.125, f1: 0.145, y2: 0.89, f2: 0.062 };
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  let lines = [top, bottom];
  const draw = (t = lines[0], b = lines[1]) => {
    lines = [t, b];
    x.clearRect(0, 0, w, h);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const gold = x.createLinearGradient(0, h * (L.y1 - L.f1 / 2), 0, h * (L.y1 + L.f1 / 2));
    gold.addColorStop(0, '#f5e6c4');
    gold.addColorStop(1, '#a8865a');
    x.fillStyle = gold;
    x.shadowColor = 'rgba(70,40,20,.35)';
    x.shadowBlur = 3;
    x.shadowOffsetY = 2;
    x.font = `italic 500 ${Math.round(h * L.f1)}px ${GOLD_FONT}`;
    x.fillText(t, w / 2, h * L.y1, w * 0.92);
    x.fillStyle = '#b8966a';
    x.font = `italic 400 ${Math.round(h * L.f2)}px ${GOLD_FONT}`;
    x.fillText(b, w / 2, h * L.y2, w * 0.92);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.load(`italic 500 40px ${GOLD_FONT}`).then(() => draw()).catch(() => {});
  return { tex, draw };
}

// Gold foil wordmark stamped on a box.
export function foilText(text, w, h, px) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    x.clearRect(0, 0, w, h);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#e2c592';
    x.font = `italic 500 ${px}px ${GOLD_FONT}`;
    x.fillText(text, w / 2, h / 2);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.load(`italic 500 ${px}px ${GOLD_FONT}`).then(draw).catch(() => {});
  return tex;
}

export function foilMark(width, height) {
  return new THREE.MeshStandardMaterial({
    map: foilText('Sneh Shringar', 1024, Math.round((1024 * height) / width), 150),
    transparent: true, alphaTest: 0.35, metalness: 0.85, roughness: 0.28, envMapIntensity: 1.6,
  });
}

// A flat ribbon band following a closed loop in the XY plane, ribbon width along Z.
function loopGeometry(len, height, width, tilt) {
  const pts = [];
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI * 2;
    const px = (len / 2) * (1 + Math.cos(a));
    const py = (height / 2) * Math.sin(a) * (0.6 + 0.4 * (px / len));
    pts.push(px * Math.cos(tilt) - py * Math.sin(tilt), px * Math.sin(tilt) + py * Math.cos(tilt));
  }
  const pos = [];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const [px, py] = [pts[i * 2], pts[i * 2 + 1]];
    const pinch = 0.55 + 0.45 * Math.sin((i / n) * Math.PI); // narrower at the knot
    pos.push(px, py, (-width / 2) * pinch, px, py, (width / 2) * pinch);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Ribbon tail lying flat, with a V-cut end.
function tailGeometry(len, width) {
  const s = new THREE.Shape();
  s.moveTo(0, -width / 2);
  s.lineTo(len, -width / 2);
  s.lineTo(len - width * 0.45, 0);
  s.lineTo(len, width / 2);
  s.lineTo(0, width / 2);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  return g;
}

// A bow (two loops, two tails and a knot) along the X axis, sitting on y = 0.
export function makeBow(mat, RW, scale = 1) {
  const group = new THREE.Group();
  const loops = [];
  const tails = [];
  for (const sx of [-1, 1]) {
    const loop = new THREE.Mesh(loopGeometry(1.15 * scale, 0.8 * scale, RW * 0.95, 0.5), mat);
    loop.scale.x = sx;
    loop.rotation.y = sx * 0.12;
    loop.position.y = 0.06 * scale;
    group.add(loop);
    loops.push(loop);
    const tail = new THREE.Mesh(tailGeometry(1.0 * scale, RW * 0.85), mat);
    tail.rotation.y = sx > 0 ? -0.55 : Math.PI + 0.55;
    tail.position.y = 0.008;
    group.add(tail);
    tails.push(tail);
  }
  group.add(rbox(0.3 * scale, 0.2 * scale, RW * 1.05, mat, 0, 0.1 * scale, 0, 0.08 * scale)); // knot
  return { group, loops, tails };
}

// Unties a ribbon group: u = 0 tied, 1 gone. Loops pull through the knot, the tails
// slip, then the ribbon fades. Scales to nothing at the end so camera fitting skips it.
export function untie(tie, bow, mat, u) {
  const pull = u < 0.6 ? u / 0.6 : 1;
  const k = ease(pull);
  bow.loops.forEach((l) => { l.scale.set(l.scale.x < 0 ? -(1 - k) - 1e-4 : 1 - k + 1e-4, 1 - k * 0.6, 1); });
  bow.tails.forEach((tl) => { tl.scale.x = 1 + k * 0.5; });
  mat.opacity = 1 - seg(u, 0.45, 1);
  tie.visible = u < 1;
  tie.scale.setScalar(u < 1 ? 1 : 1e-4);
}
