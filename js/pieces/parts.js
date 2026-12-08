// Shared parts for the real pieces: polished metal, faceted stones, chains,
// pave lines, glints and small shapes. Every builder gets the same `mats`
// object (from makeMats) and caches extra materials on it, so thumbs.js can
// dispose them all with Object.values(mats).
import * as THREE from 'three';

export const X = new THREE.Vector3(1, 0, 0);
export const Y = new THREE.Vector3(0, 1, 0);
export const Z = new THREE.Vector3(0, 0, 1);
const ONE = new THREE.Vector3(1, 1, 1);

// Polished finishes keyed by the metal colour tint() sets on mats.metal.
const POLISH = {
  0xe2c592: { color: 0xf9cf7e, emissive: 0x1c1306 }, // gold tone
  0xe4e8ee: { color: 0xf3f4f6, emissive: 0x2a2c30 }, // silver tone
  0xe3a38f: { color: 0xf6b9a0, emissive: 0x24120c }, // rose gold tone
};

// Near-mirror metal with a clear lacquer glint. The studio light does the work;
// the faint emissive only stops the darkest reflections going muddy.
export function polished(mats) {
  if (!mats.pPolish) {
    const p = POLISH[mats.metal.color.getHex()] ?? { color: mats.metal.color.getHex(), emissive: 0x111111 };
    mats.pPolish = new THREE.MeshPhysicalMaterial({
      color: p.color, metalness: 1, roughness: 0.11, envMapIntensity: 1.5,
      clearcoat: 0.5, clearcoatRoughness: 0.04, emissive: p.emissive,
    });
  }
  return mats.pPolish;
}

// Softer satin metal for chains, so fine links do not flicker.
export function satin(mats) {
  if (!mats.pSatin) {
    mats.pSatin = polished(mats).clone();
    mats.pSatin.roughness = 0.24;
    mats.pSatin.clearcoat = 0;
  }
  return mats.pSatin;
}

// Faceted stone. Clear stones use the mirror gem (American diamond sparkle);
// coloured ones are deep and glassy, with bright facet flashes and a faint inner glow.
export function stone(mats, hex) {
  const c = hex ?? mats.gem.color.getHex();
  if (c === 0xffffff) return clearStone(mats);
  const key = `pStone${c}`;
  mats[key] ??= new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(c).multiplyScalar(0.62), metalness: 0.3, roughness: 0, ior: 2,
    specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.2, flatShading: true,
    emissive: new THREE.Color(c).multiplyScalar(0.12), iridescence: 0.25, iridescenceIOR: 1.6,
  });
  return mats[key];
}

// American diamond: mirror facets that catch the softboxes as white flashes
// against dark facets, with a little rainbow fire.
export function clearStone(mats) {
  mats.pClear ??= new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 1, roughness: 0, flatShading: true, envMapIntensity: 2.9,
    emissive: 0x383b42, iridescence: 0.55, iridescenceIOR: 1.9, clearcoat: 1, clearcoatRoughness: 0,
  });
  return mats.pClear;
}

export const CLEAR = 0xffffff;

// Brilliant cut, table facing +z.
const cutCache = {};
export function brilliant(seg = 10) {
  if (cutCache[seg]) return cutCache[seg];
  const pts = [[0, -0.95], [0.62, -0.36], [1, 0], [1, 0.04], [0.8, 0.24], [0.52, 0.42], [0, 0.42]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateX(Math.PI / 2);
  cutCache[seg] = g;
  return g;
}

// Step cut (baguette, square or cushion): a box with a sloped crown and a pointed keel.
export function stepCut(w, h, depth = 0.5) {
  const t = Math.min(w, h) * 0.22;
  const ring4 = (sx, sy, z) => [[-sx, -sy, z], [sx, -sy, z], [sx, sy, z], [-sx, sy, z]];
  const girdle = ring4(w / 2, h / 2, 0);
  const table = ring4(w / 2 - t, h / 2 - t, depth * 0.35);
  const keel = ring4(w * 0.12, h * 0.12, -depth * 0.65);
  const pos = [];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const band = (lo, hi) => {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      tri(lo[i], lo[j], hi[j]);
      tri(lo[i], hi[j], hi[i]);
    }
  };
  band(girdle, table);
  band(keel, girdle);
  tri(table[0], table[1], table[2]);
  tri(table[0], table[2], table[3]);
  tri(keel[0], keel[2], keel[1]);
  tri(keel[0], keel[3], keel[2]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// One stone of width `size`, stretched to `aspect` (height / width): a marquise when > 1.
export function gemMesh(mats, size, { aspect = 1, hex, seg = 12 } = {}) {
  const m = new THREE.Mesh(brilliant(seg), stone(mats, hex));
  m.scale.set(size / 2, (size / 2) * aspect, size / 2);
  return m;
}

// A row of small stones (pave) at points, tables facing `normal` (default +z).
export function pave(mats, points, size, { hex, normal = Z, seg = 8 } = {}) {
  const inst = new THREE.InstancedMesh(brilliant(seg), stone(mats, hex), points.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromUnitVectors(Z, normal);
  const s = new THREE.Vector3(size / 2, size / 2, size / 2);
  points.forEach((p, i) => inst.setMatrixAt(i, m.compose(p, q, s)));
  return inst;
}

// Neck curve from a half path [[x, y], ...] mirrored about x = 0, ending at the centre.
export function neckCurve(path) {
  const right = path.map(([x, y]) => new THREE.Vector3(x, y, 0));
  const left = path.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector3(-x, y, 0));
  return new THREE.CatmullRomCurve3([...right, ...left], false, 'centripetal');
}

export const NECK = [[1.6, 0.6], [1.22, -0.15], [0.8, -0.78], [0.48, -1.1], [0.22, -1.24], [0, -1.27]];

// Cable chain: alternate links flat and upright.
export function cableChain(curve, mat, { pitch = 0.085, r = 0.036, t = 0.009 } = {}) {
  const n = Math.floor(curve.getLength() / pitch);
  const geo = new THREE.TorusGeometry(r, t, 6, 16);
  geo.scale(1.45, 1, 0.6);
  const inst = new THREE.InstancedMesh(geo, mat, n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const turn = new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    q.setFromUnitVectors(X, curve.getTangentAt(u));
    if (i % 2) q.multiply(turn);
    inst.setMatrixAt(i, m.compose(curve.getPointAt(u), q, ONE));
  }
  return inst;
}

// Round snake chain.
export const snakeChain = (curve, mat, r = 0.018) => new THREE.Mesh(new THREE.TubeGeometry(curve, 260, r, 10), mat);

// Flat herringbone ribbon that faces the viewer.
const DOME_STEPS = 12;
export function flatChain(curve, mat, w = 0.07, t = 0.014) {
  // A lens cross-section, gently domed on both faces. Shape x runs across the band and
  // shape y becomes the curve's binormal (z for a chain in the XY plane), so a face looks
  // at the viewer whichever way the binormal points.
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  for (let i = 1; i < DOME_STEPS; i++) {
    const a = Math.PI - (i / DOME_STEPS) * Math.PI;
    shape.lineTo(Math.cos(a) * (w / 2), (Math.sin(a) * t) / 2);
  }
  shape.lineTo(w / 2, 0);
  for (let i = 1; i < DOME_STEPS; i++) {
    const a = -(i / DOME_STEPS) * Math.PI;
    shape.lineTo(Math.cos(a) * (w / 2), (Math.sin(a) * t) / 2);
  }
  shape.closePath();
  return new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { steps: 320, extrudePath: curve, bevelEnabled: false }), mat);
}

// Small balls threaded along a curve every `pitch` (satellite chain stations).
export function stations(curve, mat, pitch = 0.2, r = 0.022) {
  const n = Math.floor(curve.getLength() / pitch);
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), mat, n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const p = curve.getPointAt((i + 0.5) / n);
    inst.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
  }
  return inst;
}

export function ring(mat, r, t, { arc = Math.PI * 2, seg = 24 } = {}) {
  return new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, seg, arc), mat);
}

// Closed curve with rounded corners through `corners` ([[x, y], ...]).
export function roundedLoop(corners, radius, steps = 10) {
  const pts = [];
  const n = corners.length;
  for (let i = 0; i < n; i++) {
    const p = new THREE.Vector2(...corners[i]);
    const a = new THREE.Vector2(...corners[(i + n - 1) % n]).sub(p).normalize();
    const b = new THREE.Vector2(...corners[(i + 1) % n]).sub(p).normalize();
    const s = p.clone().addScaledVector(a, radius);
    const e = p.clone().addScaledVector(b, radius);
    for (let k = 0; k <= steps; k++) {
      const u = k / steps; // quadratic bezier from s through the corner to e
      const x = (1 - u) ** 2 * s.x + 2 * (1 - u) * u * p.x + u * u * e.x;
      const y = (1 - u) ** 2 * s.y + 2 * (1 - u) * u * p.y + u * u * e.y;
      pts.push(new THREE.Vector3(x, y, 0));
    }
  }
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}

// n points spread along a curve between u0 and u1.
export function along(curve, n, u0 = 0, u1 = 1) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(curve.getPointAt(u0 + ((u1 - u0) * (i + 0.5)) / n));
  return out;
}

// Leaf outline (pointed both ends), width w, length l, pointing +y.
export function leafShape(w, l) {
  const s = new THREE.Shape();
  s.moveTo(0, -l / 2);
  s.quadraticCurveTo(w, 0, 0, l / 2);
  s.quadraticCurveTo(-w, 0, 0, -l / 2);
  return s;
}

export function extrude(shape, depth, bevel = depth * 0.4) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 16,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

// A bezel: the outer outline with the inner outline cut out.
export function frame(outer, inner, depth) {
  const s = new THREE.Shape(outer.getPoints(32));
  s.holes.push(new THREE.Path(inner.getPoints(32).reverse()));
  return extrude(s, depth, depth * 0.3);
}

export function roundRectShape(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

// A small four-point glint sprite, like light catching a facet. Ignored by fit().
let glintTex = null;
export function glint(mats, scale = 0.1) {
  if (!glintTex) {
    glintTex = paintTexture(64, 64, (x) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 10);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      for (const [w, h] of [[30, 1], [1, 30]]) {
        const r = x.createLinearGradient(32 - w, 32 - h, 32 + w, 32 + h);
        r.addColorStop(0, 'rgba(255,255,255,0)');
        r.addColorStop(0.5, 'rgba(255,255,255,.95)');
        r.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = r;
        x.fillRect(32 - w, 32 - h, w * 2, h * 2);
      }
    });
  }
  mats.pGlint ??= new THREE.SpriteMaterial({
    map: glintTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const sp = new THREE.Sprite(mats.pGlint);
  sp.scale.setScalar(scale);
  sp.userData.noFit = true;
  return sp;
}

// A painted texture from a 2D drawing function (enamel faces, printed patterns).
export function paintTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Position an object and return it, for terse assembly.
export function at(obj, x, y, z = 0) {
  obj.position.set(x, y, z);
  return obj;
}
