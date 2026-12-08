// The 3D side of the gift box builder: shows the chosen box, opens it, drops pieces
// into the trays, ties it shut again for the preview. Renders only while on screen.
import * as THREE from 'three';
import { makeEnv, makeMats, tint, makeRing, makeNecklace, makeEarrings, makeBracelet, fit, glowTexture } from './jewels.js';
import { DESIGNS, METALS, STONES } from './data.js';
import { makeGiftBox } from './boxes.js';

const MAKE = { ring: makeRing, necklace: makeNecklace, earrings: makeEarrings, bracelet: makeBracelet };
// Size of each type relative to its tray.
const FIT = { ring: 0.62, necklace: 1.05, earrings: 0.72, bracelet: 0.86 };
const ELEV = 0.74; // camera elevation over the box, radians
const SPIN = 0.35; // turntable speed, radians per second
const REST_ANGLE = -0.32; // how the open box sits, turned a little to show depth
const DROP = 0.65; // seconds for a piece to fall into its tray

const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

export function initGiftScene({ canvas, mobile, reduced }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const key = new THREE.SpotLight(0xfff0d0, 110, 30, 0.7, 0.6, 2);
  key.position.set(3, 7, 6);
  const rim = new THREE.DirectionalLight(0xe8909f, 0.7);
  rim.position.set(-5, 2, -4);
  const fill = new THREE.PointLight(0xffe2b0, 18, 14, 2);
  fill.position.set(0, 2.4, 3.4);
  scene.add(key, rim, fill);

  const holder = new THREE.Group(); // turntable
  scene.add(holder);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({
    map: glowTexture(), color: 0xffcf70, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  glow.rotation.x = -Math.PI / 2;
  glow.userData.noFit = true;

  let gift = null;
  let pieces = []; // per slot: { id, obj, t }
  let open = 0, openTarget = 0;
  let mode = 'closed';
  let spinLeft = 0; // preview: radians still to turn
  let active = -1;
  let fits = { closed: null, open: null }; // camera for the closed box, and for closed + open
  let fitCam = { pos: new THREE.Vector3(0, 6, 10), look: new THREE.Vector3() };
  let running = false, last = 0;
  const target = new THREE.Vector3();

  function fitTo(bounds) {
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const radius = size.length() / 2;
    const dist = (radius / tan) * (camera.aspect < 1 ? 1 / camera.aspect : 1) * (mobile ? 0.86 : 0.8);
    return { look: center, pos: center.clone().add(new THREE.Vector3(0, Math.sin(ELEV), Math.cos(ELEV)).multiplyScalar(dist)) };
  }

  function frameBox() {
    // Fit the camera from a fixed elevation: once for the closed box, once for it opening.
    const bounds = new THREE.Box3();
    const turn = holder.rotation.y;
    holder.rotation.y = REST_ANGLE;
    for (const u of [0, 1]) {
      gift.setOpen(u);
      holder.updateMatrixWorld(true);
      gift.group.traverse((o) => { if (o.isMesh && !o.userData.noFit && o.visible) bounds.expandByObject(o); });
      if (u === 0) fits.closed = fitTo(bounds.clone().expandByScalar(0.5)); // room to spin
    }
    fits.open = fitTo(bounds);
    gift.setOpen(open);
    holder.rotation.y = turn;
    pickFit();
  }
  const pickFit = () => { fitCam = (openTarget > 0 || open > 0.05 ? fits.open : fits.closed) ?? fitCam; };

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (gift) frameBox();
  }

  function disposePiece(p) {
    holder.remove(p.obj);
    p.obj.parent?.remove(p.obj);
    p.obj.traverse((o) => { if (o.material?.dispose) o.material.dispose(); });
  }

  function buildPiece(id, slot) {
    const d = DESIGNS.find((x) => x.id === id);
    const mats = makeMats();
    tint(mats, METALS[d.metal].color, STONES[d.stone].color);
    const size = slot.size * FIT[d.type];
    const obj = new THREE.Group();
    const piece = fit(MAKE[d.type](mats, { seg: mobile ? 6 : 10, style: d.style }), size);
    if (d.type === 'ring') {
      piece.rotation.y = 0.5; // stands in the cushion slit
      obj.userData.baseY = size * 0.42;
    } else {
      piece.rotation.x = -Math.PI / 2; // lies on the cushion
      obj.userData.baseY = 0.07;
    }
    obj.add(piece);
    obj.position.copy(slot.pos);
    slot.parent.add(obj);
    return obj;
  }

  function show(key, style) {
    if (gift) {
      pieces.forEach((p) => p && disposePiece(p));
      holder.remove(gift.group);
    }
    pieces = [];
    gift = makeGiftBox(key, style);
    holder.add(gift.group);
    gift.setOpen(open);
    frameBox();
    camera.position.copy(fitCam.pos);
    target.copy(fitCam.look);
    setActive(active);
  }

  function setPieces(ids) {
    if (!gift) return;
    gift.slots.forEach((slot, i) => {
      const want = ids[i] || null;
      const have = pieces[i];
      if (have && have.id === want) return;
      if (have) disposePiece(have);
      pieces[i] = want ? { id: want, obj: buildPiece(want, slot), t: reduced ? DROP : 0 } : null;
    });
  }

  function setActive(i) {
    active = i;
    glow.parent?.remove(glow);
    const slot = gift?.slots[i];
    if (!slot) return;
    glow.position.copy(slot.pos).setY(0.02);
    glow.scale.setScalar(slot.size);
    slot.parent.add(glow);
  }

  function setMode(m) {
    mode = m;
    openTarget = m === 'closed' ? 0 : m === 'preview' ? 0 : 1;
    if (m === 'preview') spinLeft = Math.PI * 2;
    if (reduced) open = openTarget;
    pickFit();
  }

  function apply(dt, t) {
    open += (openTarget - open) * (1 - Math.exp(-dt * 2.4));
    if (Math.abs(openTarget - open) < 0.002) open = openTarget;
    gift.setOpen(open);
    pickFit();

    // Turntable: spin while closed, rest at an angle while open, one full turn in preview.
    if (reduced) holder.rotation.y = REST_ANGLE;
    else if (mode === 'closed') holder.rotation.y += dt * SPIN;
    else if (mode === 'preview' && open < 0.05 && spinLeft > 0) {
      const step = Math.min(spinLeft, dt * 1.6);
      holder.rotation.y += step;
      spinLeft -= step;
    } else if (mode !== 'preview' || spinLeft <= 0) {
      const tgt = REST_ANGLE + Math.round((holder.rotation.y - REST_ANGLE) / (Math.PI * 2)) * Math.PI * 2;
      holder.rotation.y += (tgt - holder.rotation.y) * (1 - Math.exp(-dt * 3));
    }

    pieces.forEach((p) => {
      if (!p) return;
      p.t = Math.min(DROP, p.t + dt);
      const k = easeOutBack(p.t / DROP);
      p.obj.position.y = p.obj.userData.baseY + (1 - k) * 2.4;
      p.obj.visible = open > 0.55;
    });
    glow.visible = mode === 'open' && open > 0.8 && active >= 0 && !pieces[active];
    glow.material.opacity = 0.45 + 0.25 * Math.sin(t * 3.2);

    camera.position.lerp(fitCam.pos, 1 - Math.exp(-dt * 4));
    target.lerp(fitCam.look, 1 - Math.exp(-dt * 4));
    camera.lookAt(target);
  }

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (gift) apply(dt, now / 1000);
    renderer.render(scene, camera);
  }

  // Product-style pictures of each box, closed and tied, for the box cards.
  function snapshots(keys, style) {
    const keep = { open, mode, turn: holder.rotation.y };
    const shots = {};
    open = 0;
    keys.forEach((k) => {
      show(k, style);
      holder.rotation.y = -0.5;
      gift.setOpen(0);
      camera.position.copy(fitCam.pos);
      camera.lookAt(fitCam.look);
      renderer.render(scene, camera);
      shots[k] = canvas.toDataURL('image/png');
    });
    open = keep.open;
    mode = keep.mode;
    holder.rotation.y = keep.turn;
    return shots;
  }

  // Taps on a tray
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let onTap = null;
  function slotAt(ev) {
    if (!gift || open < 0.9) return -1;
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(gift.hits, false)[0];
    return hit ? hit.object.userData.slot : -1;
  }
  canvas.addEventListener('pointermove', (ev) => { canvas.style.cursor = slotAt(ev) >= 0 ? 'pointer' : ''; });
  canvas.addEventListener('click', (ev) => {
    const s = slotAt(ev);
    if (s >= 0) onTap?.(s);
  });

  new ResizeObserver(resize).observe(canvas);
  resize();
  new IntersectionObserver(([en]) => {
    const was = running;
    running = en.isIntersecting;
    if (running && !was) {
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }, { rootMargin: '100px' }).observe(canvas);

  return {
    show,
    setPieces,
    setActive,
    setMode,
    snapshots,
    setStyle({ colour, ribbon }) { gift?.setColour(colour.color); gift?.setRibbon(ribbon); },
    setNote: (top, bottom) => gift?.setNote(top, bottom),
    onSlotTap(fn) { onTap = fn; },
  };
}
