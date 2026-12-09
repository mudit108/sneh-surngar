// Christmas and New Year theme: a ribbon under the nav, fairy lights, gold snow over the story,
// baubles, Christmas pick tags, a New Year countdown, and ?code=... links that put the festive
// code in the bag. Everything is off outside FESTIVE dates.
import { FESTIVE, BRAND, waLink } from './data.js';
import { festiveOn, checkCode } from './pricing.js';
import { setCode } from './cart.js';
import { $, $$, toast } from './dom.js';

const pct = (off) => `${Math.round(off * 100)}%`;
const HIDE_KEY = 'sneh-fest-bar-hidden';
const FLAKES = { desktop: 70, mobile: 34 };
const DAY = 86400000;
const LAYOUT = 'sneh:layout'; // tells the story scene the free space above the 3D box changed

// Section jumps stop below the ribbon, not under it.
const setRibbonRoom = (px) => document.documentElement.style.setProperty('--fest-h', `${px}px`);
const askLink = (label) => `<a href="${waLink(`Hi ${BRAND}, could I have the ${FESTIVE.name} code?`)}" target="_blank" rel="noopener">${label}</a>`;

function ribbon() {
  const bar = document.createElement('div');
  bar.className = 'fest-bar';
  bar.innerHTML = `<p><span class="fest-star" aria-hidden="true"></span>
    <span class="fb-long"><b>${FESTIVE.name}</b> An extra ${pct(FESTIVE.off)} off with our festive code, till ${FESTIVE.lastDay}.</span>
    <span class="fb-short">Extra ${pct(FESTIVE.off)} off till ${FESTIVE.lastDay}</span>
    ${askLink('Get the code')}</p>
    <button type="button" class="fest-x" aria-label="Hide the festive offer">&times;</button>`;
  bar.querySelector('.fest-x').addEventListener('click', () => {
    bar.remove();
    setRibbonRoom(0);
    dispatchEvent(new Event(LAYOUT)); // the 3D box can use the freed space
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
    const sameWidth = canvas.clientWidth === w;
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = mobile ? FLAKES.mobile : FLAKES.desktop;
    if (flakes.length !== count || !sameWidth) flakes = Array.from({ length: count }, () => makeFlake(w, h, false));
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
  // Follows the stage's own size (100svh), so the iPhone address bar sliding away does not restart the snow.
  new ResizeObserver(() => { size(); run(); }).observe(canvas);
  size();
  run();
}

// Three baubles on ribbons, hung in the top corner of a section.
const BAUBLE_COLOURS = [['#9b1b2e', '#e0566a'], ['#c9a24e', '#fff0c4'], ['#1f5a40', '#5fae86']];
function baubles(section) {
  const el = document.createElement('div');
  el.className = 'fest-baubles';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = BAUBLE_COLOURS.map(([dark, light], i) => `<span style="--d:${dark};--l:${light};--i:${i}"><i></i></span>`).join('');
  section.prepend(el);
}

function pickTags() {
  FESTIVE.picks.forEach((id) => {
    const shot = $(`.card[data-id="${id}"] .shot`);
    if (!shot || shot.querySelector('.fest-tag')) return;
    shot.insertAdjacentHTML('beforeend', '<span class="fest-tag">Christmas pick</span>');
  });
}

function countdownText(now = new Date()) {
  const ny = new Date(`${FESTIVE.newYear}-01-01T00:00:00+05:30`);
  const days = Math.ceil((ny - now) / DAY);
  if (days <= 0) return `Happy New Year ${FESTIVE.newYear}!`;
  return days === 1 ? `1 day to ${FESTIVE.newYear}` : `${days} days to ${FESTIVE.newYear}`;
}

function footerGreeting() {
  const fine = $('.foot .fine');
  if (!fine) return;
  const p = document.createElement('div');
  p.className = 'fest-greet';
  p.innerHTML = `<p class="fg-title">Merry Christmas <em>and a happy New Year</em></p>
    <p class="fg-count">${countdownText()}</p>`;
  fine.before(p);
}

// Small words in places people already read: the gift offers, the piece view and the help.
function festiveCopy() {
  const offers = $('#offers');
  if (offers) offers.insertAdjacentHTML('beforeend', `<li class="fest-offer"><b>Festive code</b><span>On top of every box</span><em>Extra ${pct(FESTIVE.off)} off</em></li>`);
  const note = $('.pnote');
  if (note) note.insertAdjacentHTML('afterend', `<p class="pnote fest-pnote">${FESTIVE.name}: an extra ${pct(FESTIVE.off)} off with our festive code, till ${FESTIVE.lastDay}. ${askLink('Get the code')}</p>`);
  const qa = $('.qa');
  if (qa) {
    qa.insertAdjacentHTML('afterbegin', `<details class="fest-qa"><summary>Is there a ${FESTIVE.name} offer?</summary>
      <p>Yes. Till ${FESTIVE.lastDay}, our festive code takes an extra ${pct(FESTIVE.off)} off your pieces, on top of the multi-buy saving. Type it in your bag before you send the order. ${askLink('Ask us for the code on WhatsApp')}.</p></details>`);
  }
}

export function initFestive({ store, reduced, mobile }) {
  codeFromLink(store);
  if (!festiveOn(FESTIVE)) return;
  document.documentElement.classList.add('festive');
  let hidden = false;
  try { hidden = sessionStorage.getItem(HIDE_KEY) === '1'; } catch { /* storage blocked */ }
  if (!hidden) {
    const bar = ribbon();
    $('.nav').append(bar);
    setRibbonRoom(bar.offsetHeight);
    dispatchEvent(new Event(LAYOUT));
  }
  const eyebrow = $('.chap.hero .eyebrow');
  if (eyebrow) eyebrow.textContent = `The ${FESTIVE.name} edit`;
  const stage = $('.story .stage');
  if (stage && !reduced) snow(stage, mobile);
  $$('#gift, #shop').forEach(baubles);
  pickTags();
  footerGreeting();
  festiveCopy();
}
