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
    initStory({ canvas: $('#story-canvas'), section: story, mobile, staticMode: reduced, onProgress, safeArea });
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

// Render the product shots once the collection is close to view.
if (gl) {
  new IntersectionObserver(([en], obs) => {
    if (!en.isIntersecting) return;
    obs.disconnect();
    try {
      const urls = renderThumbs(DESIGNS, mobile ? 420 : 560);
      grid.querySelectorAll('.shot img').forEach((img, i) => { img.src = urls[i]; });
    } catch (err) {
      console.error('Product shots failed', err);
      root.classList.add('no-shots');
    }
  }, { rootMargin: '800px' }).observe(grid);
} else {
  root.classList.add('no-shots');
}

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
