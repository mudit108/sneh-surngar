// Christmas and New Year theme: a ribbon under the nav, fairy lights, gold snow over the story,
// and ?code=... links that put the festive code in the bag. Everything is off outside FESTIVE dates.
import { FESTIVE, BRAND, waLink } from './data.js';
import { festiveOn, checkCode } from './pricing.js';
import { setCode } from './cart.js';
import { $, toast } from './dom.js';

const pct = (off) => `${Math.round(off * 100)}%`;
const HIDE_KEY = 'sneh-fest-bar-hidden';
const FLAKES = { desktop: 70, mobile: 34 };

function ribbon() {
  const bar = document.createElement('div');
  bar.className = 'fest-bar';
  bar.innerHTML = `<p><span class="fest-star" aria-hidden="true"></span>
    <b>${FESTIVE.name}</b> An extra ${pct(FESTIVE.off)} off with our festive code, till ${FESTIVE.lastDay}.
    <a href="${waLink(`Hi ${BRAND}, could I have the ${FESTIVE.name} code?`)}" target="_blank" rel="noopener">Get the code</a></p>
    <button type="button" class="fest-x" aria-label="Hide the festive offer">&times;</button>`;
  bar.querySelector('.fest-x').addEventListener('click', () => {
    bar.remove();
    try { sessionStorage.setItem(HIDE_KEY, '1'); } catch { /* private mode: hide for this page only */ }
  });
  return bar;
}

// Applies ?code=XYZ from a shared link, then takes it out of the address bar.
function codeFromLink(store) {
  const url = new URL(location.href);
  const code = url.searchParams.get('code');
  if (code === null) return;
  url.searchParams.delete('code');
  history.replaceState(history.state, '', url);
  const status = checkCode(code, FESTIVE);
  if (status === 'ok') {
    store.update((b) => setCode(b, code));
    toast(`Festive code applied: an extra ${pct(FESTIVE.off)} off in your bag`);
  } else {
    toast(status === 'off' ? 'That festive offer has ended' : 'That festive code does not work');
  }
}

function makeFlake(w, h, fresh) {
  return {
    x: Math.random() * w,
    y: fresh ? -10 : Math.random() * h,
    r: 0.6 + Math.random() * 1.8,
    vy: 12 + Math.random() * 26,
    sway: 8 + Math.random() * 18,
    phase: Math.random() * Math.PI * 2,
    star: Math.random() < 0.18,
    hue: Math.random() < 0.6 ? '241,224,192' : '255,250,244',
  };
}

function drawFlake(ctx, f, x, t) {
  const glow = 0.45 + 0.35 * Math.sin(t * 2 + f.phase);
  ctx.fillStyle = `rgba(${f.hue},${glow})`;
  if (!f.star) {
    ctx.beginPath();
    ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const s = f.r * 2.6;
  ctx.beginPath();
  ctx.moveTo(x, f.y - s);
  ctx.quadraticCurveTo(x, f.y, x + s, f.y);
  ctx.quadraticCurveTo(x, f.y, x, f.y + s);
  ctx.quadraticCurveTo(x, f.y, x - s, f.y);
  ctx.quadraticCurveTo(x, f.y, x, f.y - s);
  ctx.fill();
}

// Slow gold snow over the story stage; pauses off screen and in hidden tabs.
function snow(stage, mobile) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fest-snow';
  canvas.setAttribute('aria-hidden', 'true');
  stage.querySelector('#story-canvas')?.after(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let w = 0, h = 0, flakes = [], raf = 0, last = 0, visible = true;

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: mobile ? FLAKES.mobile : FLAKES.desktop }, () => makeFlake(w, h, false));
  };
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const t = now / 1000;
    ctx.clearRect(0, 0, w, h);
    flakes = flakes.map((f) => {
      const y = f.y + f.vy * dt;
      return y > h + 10 ? makeFlake(w, h, true) : { ...f, y };
    });
    flakes.forEach((f) => drawFlake(ctx, f, f.x + Math.sin(t * 0.6 + f.phase) * f.sway, t));
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);
  addEventListener('resize', () => { size(); run(); });
  size();
  run();
}

export function initFestive({ store, reduced, mobile }) {
  codeFromLink(store);
  if (!festiveOn(FESTIVE)) return;
  document.documentElement.classList.add('festive');
  let hidden = false;
  try { hidden = sessionStorage.getItem(HIDE_KEY) === '1'; } catch { /* storage blocked */ }
  if (!hidden) $('.nav').append(ribbon());
  const eyebrow = $('.chap.hero .eyebrow');
  if (eyebrow) eyebrow.textContent = `The ${FESTIVE.name} edit`;
  const stage = $('.story .stage');
  if (stage && !reduced) snow(stage, mobile);
}
