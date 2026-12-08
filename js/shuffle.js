// Shop cards cross-fade between their real photos and the 3D render. One card
// changes at a time, never all at once. Cards pause while hovered or focused,
// off screen or in a hidden tab; nothing moves under reduced motion.
import { $$ } from './dom.js';

const EVERY = 2200; // ms between two card changes across the grid
const TAG = { photo: 'Real photo', '3d': '3D view' };

// Frames that can be shown: photos, and the 3D render once it has an image.
const framesOf = (card) => $$('.fr', card).filter((img) => img.getAttribute('src'));

export function showFrame(card, index) {
  const all = framesOf(card);
  if (!all.length) return;
  const i = ((index % all.length) + all.length) % all.length;
  $$('.fr', card).forEach((img) => img.classList.toggle('on', img === all[i]));
  const tag = card.querySelector('.shot-tag');
  if (tag) tag.textContent = TAG[all[i].dataset.kind] ?? '';
}

function advance(card) {
  const all = framesOf(card);
  if (all.length < 2) return false;
  const now = all.findIndex((img) => img.classList.contains('on'));
  showFrame(card, now + 1);
  return true;
}

export function startShuffle(grid, { reduced }) {
  if (reduced) return;
  const visible = new Set();
  const held = new Set();
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) visible.add(e.target);
    else visible.delete(e.target);
  }), { threshold: 0.4 });
  const cards = $$('.card', grid);
  cards.forEach((c) => {
    io.observe(c);
    c.addEventListener('pointerenter', () => held.add(c));
    c.addEventListener('pointerleave', () => held.delete(c));
    c.addEventListener('focusin', () => held.add(c));
    c.addEventListener('focusout', () => held.delete(c));
  });
  let next = Math.floor(Math.random() * cards.length);
  setInterval(() => {
    if (document.hidden) return;
    // Walk the grid from where we left off and change the first card that can.
    for (let k = 0; k < cards.length; k++) {
      const c = cards[(next + k) % cards.length];
      if (c.hidden || held.has(c) || !visible.has(c)) continue;
      if (advance(c)) { next = (next + k + 1 + Math.floor(Math.random() * 3)) % cards.length; return; }
    }
  }, EVERY);
}
