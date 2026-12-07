import { METALS, STONES, TYPES, DESIGNS, STAGES, waLink } from './data.js';
import { initStory } from './scene.js';
import { initViewer } from './viewer.js';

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
  story.style.setProperty('--f', clamp((p - 0.8) / 0.2).toFixed(3));
  $('.cue').style.opacity = p < 0.04 ? 1 : 0;
}

if (gl) {
  try {
    initStory({ canvas: $('#story-canvas'), section: story, mobile, staticMode: reduced, onProgress });
  } catch (err) {
    console.error('3D story failed', err);
    gl = false;
    root.classList.add('no3d');
    story.classList.add('static');
  }
}

// Collection: viewer, tabs, swatches, enquiry link
const view = gl ? initViewer({ canvas: $('#viewer'), mobile }) : null;
const state = { type: 'ring', metal: 'gold', stone: 'clear' };
const tabs = $('#tabs');
const metals = $('#metals');
const stones = $('#stones');

tabs.innerHTML = TYPES.map((t) => `<button type="button" data-k="${t.key}">${t.label}</button>`).join('');
metals.innerHTML = Object.entries(METALS).map(([k, m]) => `<button type="button" data-k="${k}" title="${m.label}" aria-label="${m.label}" style="--c:${m.css}"></button>`).join('');
stones.innerHTML = Object.entries(STONES).map(([k, s]) => `<button type="button" data-k="${k}" title="${s.label}" aria-label="${s.label}" style="--c:${s.css}"></button>`).join('');

function sync() {
  view?.set(state);
  for (const [box, key] of [[tabs, 'type'], [metals, 'metal'], [stones, 'stone']]) {
    [...box.children].forEach((b) => b.classList.toggle('on', b.dataset.k === state[key]));
  }
  const t = TYPES.find((x) => x.key === state.type);
  $('#pick').textContent = `${METALS[state.metal].label}, ${STONES[state.stone].label}`;
  $('#enq').href = waLink(`Hi Sneh Surngar, I would like to enquire about a ${t.one} in ${METALS[state.metal].label} with ${STONES[state.stone].label} stones.`);
}
for (const [box, key] of [[tabs, 'type'], [metals, 'metal'], [stones, 'stone']]) {
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state[key] = b.dataset.k;
    sync();
  });
}

// Signature designs
$('#designs').innerHTML = DESIGNS.map((d, i) => {
  const t = TYPES.find((x) => x.key === d.type);
  const msg = `Hi Sneh Surngar, I would like to enquire about ${d.name} (${t.one}, ${METALS[d.metal].label}, ${STONES[d.stone].label}).`;
  return `<article class="card rv">
    <div class="chips"><i style="--c:${METALS[d.metal].css}"></i><i style="--c:${STONES[d.stone].css}"></i></div>
    <p class="kind">${t.label.replace(/s$/, '')}</p>
    <h3>${d.name}</h3>
    <p>${d.line}</p>
    <div class="row"><button type="button" class="link" data-i="${i}">See it in 3D</button>
    <a class="link" href="${waLink(msg)}" target="_blank" rel="noopener">Enquire</a></div>
  </article>`;
}).join('');
$('#designs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-i]');
  if (!b) return;
  const d = DESIGNS[+b.dataset.i];
  Object.assign(state, { type: d.type, metal: d.metal, stone: d.stone });
  sync();
  $('#studio').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
});
sync();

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

if (reduced || !gl) onProgress(0.8);
else onProgress(0);
