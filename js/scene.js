// The pinned story scene. One number drives everything: progress p in 0..1.
//   0-.18 sketch | .18-.42 mould + plate | .42-.64 set + shine | .64-1 jewel box
import * as THREE from 'three';
import { makeEnv, makeMats, makeRing, glowTexture, starTexture } from './jewels.js';
import { makeChest, SLOTS } from './chest.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

const CLAY = new THREE.Color(0x8b8278);
const MOLTEN = new THREE.Color(0xff9a3c);
const GOLD = new THREE.Color(0xe2c592);
const CHEST_Y = -1.8;

// Camera elevation for the box on portrait screens (about 35 degrees).
// Camera elevation over the open box: high enough to look down into the trays.
const BOX_ELEV = 0.8; // radians, about 46 degrees
const FIT_DIR = new THREE.Vector3(0, Math.sin(BOX_ELEV), Math.cos(BOX_ELEV));

export function initStory({ canvas, section, mobile, staticMode, onProgress, safeArea, onPick }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const camera = new THREE.PerspectiveCamera(mobile ? 42 : 35, 1, 0.1, 100);

  const key = new THREE.SpotLight(0xfff0d0, 120, 30, 0.6, 0.6, 2);
  key.position.set(3, 6, 5);
  const rim = new THREE.DirectionalLight(0xe8909f, 0.8);
  rim.position.set(-5, 2, -4);
  const fill = new THREE.PointLight(0xffe2b0, 0, 14, 2);
  fill.position.set(0, 1.6, 3.2);
  scene.add(key, rim, fill);

  const mats = makeMats();
  mats.metal.transparent = true;
  const quality = { seg: mobile ? 6 : 10 };

  // Ring and its sketch
  const ring = makeRing(mats, quality);
  const { band, gem, claws, shoulders, gemY, gemR } = ring.userData;
  const ringRoot = new THREE.Group();
  ringRoot.add(ring);
  ringRoot.userData.slot = 0;
  scene.add(ringRoot);

  const sketchMat = new THREE.LineBasicMaterial({ color: 0xf0d089, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const bandLines = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.TorusGeometry(1, 0.12, 8, 44)), sketchMat);
  const gemLines = new THREE.LineSegments(new THREE.EdgesGeometry(gem.geometry), sketchMat);
  gemLines.scale.setScalar(gemR);
  gemLines.position.y = gemY;
  const sketch = new THREE.Group();
  sketch.add(bandLines, gemLines);
  ringRoot.add(sketch);
  const draw = (lines, f) => {
    const n = lines.geometry.attributes.position.count;
    lines.geometry.setDrawRange(0, Math.floor((n * f) / 2) * 2);
  };

  // Glow, sparkles, dust
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffc870, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  glow.position.z = -1;
  scene.add(glow);

  const sparkN = mobile ? 70 : 140;
  const sp = new Float32Array(sparkN * 3);
  for (let i = 0; i < sparkN; i++) {
    const r = 1.2 + Math.random() * 1.4;
    const a = Math.random() * Math.PI * 2;
    const b = Math.acos(2 * Math.random() - 1);
    sp.set([r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)], i * 3);
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparkMat = new THREE.PointsMaterial({ map: starTexture(), size: 0.28, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffe9b8 });
  const sparkles = new THREE.Points(sparkGeo, sparkMat);
  scene.add(sparkles);

  const dustN = mobile ? 90 : 220;
  const dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) dp.set([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 8 - 1], i * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.03, color: 0xf5d9a0, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(dust);

  // Chest
  const chest = makeChest(mats, quality);
  chest.group.position.y = -9;
  chest.group.visible = false;
  scene.add(chest.group);

  // Layout / camera
  let aspect = 1;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const target = new THREE.Vector3();
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  let view = { w: 1, h: 1 };
  let chestFit = null;

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    view = { w, h };
    aspect = w / h;
    camera.aspect = aspect;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    chestFit = aspect < 0.9 ? fitOpenChest(w, h) : null;
  }

  // Portrait screens: find the camera that fits the fully open box (lid included)
  // inside the free band between the nav and the closing caption.
  function fitOpenChest(w, h) {
    const safe = safeArea?.();
    if (!safe || safe.bottom - safe.top < 120) return null;
    chest.group.position.y = CHEST_Y;
    chest.hinge.rotation.x = -1.9;
    chest.untie(1);
    chest.group.updateMatrixWorld(true);
    const box = new THREE.Box3();
    chest.group.children.forEach((c) => { if (!c.userData.noFit) box.expandByObject(c); });
    const center = box.getCenter(new THREE.Vector3());
    const corners = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));

    const cam = new THREE.PerspectiveCamera(camera.fov, w / h, 0.1, 200);
    const yHi = 1 - (2 * safe.top) / h;
    const yLo = 1 - (2 * safe.bottom) / h;
    const project = (d) => {
      cam.position.copy(center).addScaledVector(FIT_DIR, d);
      cam.lookAt(center);
      cam.updateMatrixWorld();
      let x = 0, ymin = Infinity, ymax = -Infinity;
      const v = new THREE.Vector3();
      for (const c of corners) {
        v.copy(c).project(cam);
        x = Math.max(x, Math.abs(v.x));
        ymin = Math.min(ymin, v.y);
        ymax = Math.max(ymax, v.y);
      }
      return { x, ymin, ymax };
    };
    let lo = 2, hi = 120;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      const r = project(mid);
      if (r.x <= 0.95 && r.ymax - r.ymin <= (yHi - yLo) * 0.97) hi = mid;
      else lo = mid;
    }
    const r = project(hi);
    const shift = (yHi + yLo) / 2 - (r.ymax + r.ymin) / 2; // in NDC, + = move image up
    return { pos: center.clone().addScaledVector(FIT_DIR, hi), look: center, offsetPx: (shift * h) / 2 };
  }

  // Tray picking: pieces lift when hovered (mouse) or tapped (touch).
  const lift = [0, 0, 0, 0];
  let hovered = -1;
  let pickReady = false;

  const slotWorld = SLOTS[0].clone().add(new THREE.Vector3(0, 0.52, 0)).setY(CHEST_Y + 0.52);

  // Four stages: sketch 0-.18 | mould + plate .18-.42 | set + shine .42-.64 | box .64-1
  function apply(p, t) {
    const sk = seg(p, 0, 0.16);
    draw(bandLines, ease(clamp(sk * 2)));
    draw(gemLines, ease(clamp(sk * 2 - 1)));
    sketchMat.opacity = lerp(1, 0.3, seg(p, 0.18, 0.28)) * (1 - seg(p, 0.42, 0.5));
    sketch.visible = sketchMat.opacity > 0.01;

    // Mould + plating on the band
    const bandA = seg(p, 0.18, 0.26);
    band.visible = bandA > 0;
    mats.metal.opacity = bandA;
    const plate = seg(p, 0.26, 0.4);
    if (plate < 0.5) {
      const k = plate * 2;
      mats.metal.color.copy(CLAY).lerp(MOLTEN, k);
      mats.metal.roughness = lerp(0.9, 0.45, k);
      mats.metal.metalness = lerp(0.1, 0.6, k);
      mats.metal.emissiveIntensity = k * 1.3;
    } else {
      const k = (plate - 0.5) * 2;
      mats.metal.color.copy(MOLTEN).lerp(GOLD, k);
      mats.metal.roughness = lerp(0.45, 0.2, k);
      mats.metal.metalness = lerp(0.6, 1, k);
      mats.metal.emissiveIntensity = (1 - k) * 1.3;
    }
    mats.metal.emissive.setHex(0xff5a10);

    // Setting: stone drops in, claws close
    const d = seg(p, 0.42, 0.52);
    const c = seg(p, 0.5, 0.56);
    gem.visible = d > 0;
    gem.position.y = gemY + (1 - easeOut(d)) * 2.4;
    gem.scale.setScalar(gemR * lerp(0.2, 1, easeOut(d)));
    gem.rotation.y = (1 - d) * 6;
    claws.forEach((cl) => {
      cl.parent.visible = d > 0;
      cl.rotation.z = -(1 - ease(c)) * 0.7;
    });
    shoulders.visible = p > 0.52;

    // Shine: lift and spin, then into the box
    const e = seg(p, 0.54, 0.64);
    const f = seg(p, 0.64, 1);
    const yaw = 0.5 + Math.min(p, 0.64) * 2.2 + ease(e) * Math.PI * 2;
    ringRoot.rotation.set(0.12 * (1 - f), yaw, 0);
    const bob = Math.sin(t * 1.4) * 0.04 * (1 - f);
    const fly = ease(seg(f, 0.46, 0.78));
    ringRoot.position.set(
      lerp(0, slotWorld.x, fly),
      lerp(0, slotWorld.y, fly) + Math.sin(e * Math.PI) * 0.3 + Math.sin(fly * Math.PI) * 1.2 + bob,
      lerp(0, slotWorld.z, fly)
    );
    ringRoot.scale.setScalar(lerp(1, 0.45, fly));

    // Chest
    chest.group.visible = f > 0;
    fill.intensity = 28 * ease(seg(f, 0.1, 0.5));
    // The box rises closed and tied, the bow unties, then the lid lifts.
    chest.group.position.y = lerp(-9, CHEST_Y, easeOut(seg(f, 0, 0.24)));
    chest.untie(seg(f, 0.22, 0.38));
    chest.hinge.rotation.x = -1.9 * ease(seg(f, 0.36, 0.58));
    pickReady = f > 0.97;
    for (let i = 0; i < 4; i++) lift[i] += ((pickReady && i === hovered ? 1 : 0) - lift[i]) * 0.18;
    chest.pops.forEach((pop, i) => {
      const grow = Math.max(0.0001, ease(seg(f, 0.6 + i * 0.08, 0.8 + i * 0.08)));
      pop.scale.setScalar(grow * (1 + 0.06 * lift[i + 1]));
      pop.position.y = pop.userData.baseY + lift[i + 1] * 0.16;
    });
    ringRoot.position.y += lift[0] * 0.16;

    // Glow and sparkles
    const flash = Math.max(0, 1 - Math.abs(p - 0.52) / 0.04);
    glow.material.opacity = (0.04 + 0.16 * seg(p, 0.26, 0.4) + flash * 0.5 + 0.14 * seg(p, 0.54, 0.64)) * (1 - 0.5 * f);
    glow.scale.setScalar(lerp(5, 9, f));
    glow.position.copy(ringRoot.position).setZ(-1);
    sparkMat.opacity = clamp(seg(p, 0.5, 0.56) * 0.9 + flash) * (0.5 + 0.5 * Math.sin(t * 3));
    sparkMat.size = 0.2 + 0.12 * Math.sin(t * 2.2);
    sparkles.position.lerpVectors(new THREE.Vector3(), new THREE.Vector3(0, CHEST_Y + 1, 0), ease(seg(f, 0.2, 0.6)));
    sparkles.scale.setScalar(lerp(1, 2, f));
    sparkles.rotation.y = t * 0.3;
    dust.rotation.y = t * 0.02;

    // Camera. Wide screens: ring sits right of the text column.
    // Portrait phones: the box gets a higher, closer camera so it fills the screen.
    const fa = ease(seg(f, 0, 0.5));
    const portrait = aspect < 0.9;
    const wide = aspect > 1.1;
    const distRing = portrait ? Math.max(7, 1.7 / (tan * aspect)) : Math.max(8, 1.9 / (tan * aspect));
    const distChest = portrait ? 2.85 / (tan * aspect) : Math.max(13, 3.4 / (tan * aspect));
    const chestLookY = portrait ? -2.6 : 0.1;
    const chestCamY = portrait ? distChest * 0.62 : chestLookY + distChest * Math.sin(BOX_ELEV);
    const chestCamZ = portrait ? distChest * 0.82 : distChest * Math.cos(BOX_ELEV);
    const offX = wide ? lerp(-1.15, -0.9, fa) : 0;
    const offY = wide ? 0 : lerp(portrait ? -0.7 : -0.85, 0, fa);
    pointer.sx += (pointer.x - pointer.sx) * 0.06;
    pointer.sy += (pointer.y - pointer.sy) * 0.06;
    if (chestFit) {
      // Portrait: blend from the ring shot to the fitted box shot, shifting the
      // image so the box sits centred in the band above the caption.
      camera.position.set(pointer.sx * 0.3, 0.6 + offY, distRing).lerp(chestFit.pos, fa);
      target.set(0, 0.45 + offY, 0).lerp(chestFit.look, fa);
      camera.lookAt(target);
      camera.setViewOffset(view.w, view.h, 0, chestFit.offsetPx * fa, view.w, view.h);
    } else {
      camera.position.set(offX + pointer.sx * 0.5, lerp(0.6, chestCamY, fa) + offY + pointer.sy * 0.3, lerp(distRing, chestCamZ, fa));
      target.set(offX, lerp(0.45, chestLookY, fa) + offY, 0);
      camera.lookAt(target);
    }
    key.position.set(3, 6, 5);
    key.target.position.copy(ringRoot.position);
    key.target.updateMatrixWorld();

    onProgress?.(p);
  }

  let cur = 0;
  let running = false;
  let last = performance.now();
  const progress = () => {
    const r = section.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - window.innerHeight));
  };

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    cur += (progress() - cur) * (1 - Math.exp(-dt * 5));
    if (Math.abs(progress() - cur) < 0.0004) cur = progress();
    apply(cur, now / 1000);
    renderer.render(scene, camera);
  }

  function renderStatic() {
    resize();
    apply(0.62, 1);
    renderer.render(scene, camera);
  }

  new ResizeObserver(() => (staticMode ? renderStatic() : resize())).observe(canvas);
  // Also refit when the page layout changes without the canvas resizing (the festive ribbon comes or goes).
  // Not on window resize: iPhone Safari fires that as its address bar shrinks, which would jolt the story.
  addEventListener('sneh:layout', () => (staticMode ? renderStatic() : resize()));
  // Web fonts change the caption height, which changes the free band for the box.
  document.fonts?.ready.then(() => (staticMode ? renderStatic() : resize()));
  window.addEventListener('pointermove', (ev) => {
    pointer.x = (ev.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = -(ev.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function hitTest(ev) {
    if (!pickReady) return -1;
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // The pieces themselves first (so a tall ring is not mistaken for the tray
    // behind it), then the flat tray targets.
    const slotOf = (o) => { while (o && o.userData.slot === undefined) o = o.parent; return o ? o.userData.slot : -1; };
    const piece = ray.intersectObjects([ring, ...chest.pops], true)[0];
    if (piece) return slotOf(piece.object);
    const tray = ray.intersectObjects(chest.hits, false)[0];
    return tray ? tray.object.userData.slot : -1;
  }
  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    hovered = hitTest(ev);
    canvas.style.cursor = hovered >= 0 ? 'pointer' : '';
  });
  canvas.addEventListener('pointerleave', () => { hovered = -1; canvas.style.cursor = ''; });
  canvas.addEventListener('click', (ev) => {
    const slot = hitTest(ev);
    if (slot < 0) return;
    hovered = slot; // brief lift as tap feedback on touch screens
    setTimeout(() => { if (hovered === slot) hovered = -1; }, 450);
    onPick?.(slot, ev.clientX, ev.clientY);
  });

  if (staticMode) {
    renderStatic();
  } else {
    resize();
    cur = progress();
    new IntersectionObserver(([en]) => {
      const was = running;
      running = en.isIntersecting;
      if (running && !was) {
        last = performance.now();
        requestAnimationFrame(frame);
      }
    }, { rootMargin: '100px' }).observe(section);
  }
}
