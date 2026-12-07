import { METALS, STONES, TYPES, DESIGNS, STAGES, waLink } from './data.js';
import { initStory } from './scene.js';
import { renderThumbs } from './thumbs.js';

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 760px)').matches;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const story = $('#story');
let gl = hasWebGL();
if (!gl) root.classList.add('no3d');
if (reduced || !gl) story.classList.add('static');

// Chapters fade in and out by progress window
const chapters = [...document.querySelectorAll('.chap')].map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b }));
const rail = $('#rail');
rail.innerHTML = STAGES.map(([name]) => `<li><span></span>${name}</li>`).join('');
const dots = [...rail.children];
const boxStart = STAGES[STAGES.length - 1][1];

function onProgress(p) {
  for (const { el, a, b } of chapters) {
    const o = Math.min(clamp((p - a) / 0.025), 1 - clamp((p - (b - 0.025)) / 0.025));
    el.style.opacity = o.toFixed(3);
    el.style.transform = `translateY(${((1 - o) * 24).toFixed(1)}px)`;
    el.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
  }
  let active = 0;
  STAGES.forEach(([, s], i) => { if (p >= s) active = i; });
  dots.forEach((d, i) => d.classList.toggle('on', i === active));
  story.style.setProperty('--f', clamp((p - boxStart) / (1 - boxStart)).toFixed(3));
  $('.cue').style.opacity = p < 0.04 ? 1 : 0;
}

// Free band (px from the stage top) for the open box: below the nav and clear of
// the closing caption, whichever side of the screen the caption sits on.
const navEl = $('.nav');
const endChap = $('.chap.end');
function safeArea() {
  const h = $('.stage').clientHeight;
  const navBottom = navEl.offsetHeight + 8;
  const top = endChap.offsetTop;
  const bottom = top + endChap.offsetHeight;
  return (top + bottom) / 2 > h / 2
    ? { top: navBottom, bottom: top - 8 }
    : { top: Math.max(navBottom, bottom + 8), bottom: h - 12 };
}

if (gl) {
  try {
    initStory({ canvas: $('#story-canvas'), section: story, mobile, staticMode: reduced, onProgress, safeArea, onPick });
  } catch (err) {
    console.error('3D story failed', err);
    gl = false;
    root.classList.add('no3d');
    story.classList.add('static');
  }
}

// Selected pieces
const grid = $('#designs');
grid.innerHTML = DESIGNS.map((d) => {
  const t = TYPES.find((x) => x.key === d.type);
  const finish = `${METALS[d.metal].label}, ${STONES[d.stone].label}`;
  const msg = `Hi Sneh Surngar, I would like to enquire about ${d.name} (${t.one}, ${finish}).`;
  return `<article class="card rv">
    <figure class="shot"><img alt="${d.name}, ${t.one} in ${finish}" width="560" height="560"></figure>
    <div class="body">
      <p class="kind">${t.label.replace(/s$/, '')}</p>
      <h3>${d.name}</h3>
      <p>${d.line}</p>
      <p class="finish"><i style="--c:${METALS[d.metal].css}"></i><i style="--c:${STONES[d.stone].css}"></i>${finish}</p>
      <a class="btn dark sm" href="${waLink(msg)}" target="_blank" rel="noopener">Enquire</a>
    </div>
  </article>`;
}).join('');

// Product shots, rendered once and shared by the collection and the sheet.
let shots = null;
function ensureShots() {
  if (shots || !gl) return shots;
  try {
    shots = renderThumbs(DESIGNS, mobile ? 420 : 560);
    grid.querySelectorAll('.shot img').forEach((img, i) => { img.src = shots[i]; });
  } catch (err) {
    console.error('Product shots failed', err);
    root.classList.add('no-shots');
  }
  return shots;
}
if (gl) {
  new IntersectionObserver(([en], obs) => {
    if (!en.isIntersecting) return;
    obs.disconnect();
    ensureShots();
  }, { rootMargin: '800px' }).observe(grid);
} else {
  root.classList.add('no-shots');
}

// Liquid glass sheet: opens from the tapped piece (or a chip) with that category.
const SLOT_TYPES = ['ring', 'necklace', 'earrings', 'bracelet'];
const sheet = $('#sheet');
const panel = $('.sheet-panel');
const dim = $('.sheet-dim');
let origin = { x: innerWidth / 2, y: innerHeight / 2 };
let lastFocus = null;
let openScrollY = 0;

function morph(opening) {
  const r = panel.getBoundingClientRect();
  const dx = origin.x - (r.left + r.width / 2);
  const dy = origin.y - (r.top + r.height / 2);
  const drop = { transform: `translate(${dx}px, ${dy}px) scale(0.12)`, opacity: 0, borderRadius: '80px' };
  const full = { transform: 'none', opacity: 1, borderRadius: getComputedStyle(panel).borderRadius };
  if (reduced) return panel.animate(opening ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: 160 });
  // Fade only the dim layer: fading the sheet itself would switch off the glass blur.
  dim.animate(opening ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: opening ? 300 : 260, fill: 'both' });
  return panel.animate(opening ? [drop, full] : [full, drop], {
    duration: opening ? 620 : 340,
    easing: opening ? 'cubic-bezier(.18,1.25,.3,1)' : 'cubic-bezier(.5,0,.75,.4)',
  });
}

function openSheet(type, x, y) {
  const t = TYPES.find((k) => k.key === type);
  const items = DESIGNS.map((d, i) => ({ d, i })).filter(({ d }) => d.type === type);
  const imgs = ensureShots();
  $('#sheet-kind').textContent = t.label;
  $('#sheet-count').textContent = `${items.length} selected ${items.length === 1 ? 'piece' : 'pieces'}`;
  $('#sheet-list').innerHTML = items.map(({ d, i }) => {
    const finish = `${METALS[d.metal].label}, ${STONES[d.stone].label}`;
    const msg = `Hi Sneh Surngar, I would like to enquire about ${d.name} (${t.one}, ${finish}).`;
    const img = imgs?.[i] ? `<img src="${imgs[i]}" alt="${d.name}, ${t.one} in ${finish}">` : '';
    return `<li class="tile">${img}<div class="info"><h3>${d.name}</h3><p>${finish}</p>
      <a class="pill" href="${waLink(msg)}" target="_blank" rel="noopener">Enquire</a></div></li>`;
  }).join('');
  origin = { x: x ?? innerWidth / 2, y: y ?? innerHeight / 2 };
  lastFocus = document.activeElement;
  openScrollY = scrollY;
  sheet.hidden = false;
  root.classList.add('sheet-open');
  morph(true);
  $('#sheet-close').focus({ preventScroll: true });
}

function closeSheet(then) {
  if (sheet.hidden) return;
  morph(false).finished.then(() => {
    sheet.hidden = true;
    dim.getAnimations().forEach((a) => a.cancel());
    root.classList.remove('sheet-open');
    lastFocus?.focus?.({ preventScroll: true });
    then?.();
  });
}

function onPick(slot, x, y) { openSheet(SLOT_TYPES[slot], x, y); }

document.querySelectorAll('.chip[data-type]').forEach((b) => b.addEventListener('click', () => {
  const r = b.getBoundingClientRect();
  openSheet(b.dataset.type, r.left + r.width / 2, r.top + r.height / 2);
}));
$('#sheet-close').addEventListener('click', () => closeSheet());
sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target === dim) closeSheet(); });
$('#sheet-all').addEventListener('click', (e) => {
  e.preventDefault();
  closeSheet(() => $('#collection').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
});
document.addEventListener('keydown', (e) => {
  if (sheet.hidden) return;
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Tab') { // keep focus inside the sheet
    const f = [...panel.querySelectorAll('button, a[href]')];
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
addEventListener('scroll', () => { if (!sheet.hidden && Math.abs(scrollY - openScrollY) > 40) closeSheet(); }, { passive: true });

// Light that follows the pointer across glass surfaces
document.addEventListener('pointermove', (e) => {
  const g = e.target.closest?.('.glass');
  if (!g) return;
  const r = g.getBoundingClientRect();
  g.style.setProperty('--mx', `${e.clientX - r.left}px`);
  g.style.setProperty('--my', `${e.clientY - r.top}px`);
}, { passive: true });

// General enquiry links
document.querySelectorAll('[data-wa]').forEach((a) => {
  a.href = waLink('Hi Sneh Surngar, I would like to know more about your jewellery.');
  a.target = '_blank';
  a.rel = 'noopener';
});

// Reveal on scroll
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.15 });
document.querySelectorAll('.rv').forEach((el) => io.observe(el));

onProgress(reduced || !gl ? 1 : 0);
