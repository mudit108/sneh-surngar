// The shop grid: every piece with its price, a type filter, Add to bag and Gift it.
import { DESIGNS, TYPES, METALS, STONES, photosOf } from './data.js';
import { formatINR } from './pricing.js';
import { addItem } from './cart.js';
import { $$, toast } from './dom.js';
import { summaryOf, starsHTML, SAMPLE_REVIEWS } from './reviews.js';

export const finishOf = (d) => d.finish ?? [METALS[d.metal].label, STONES[d.stone].label].filter(Boolean).join(', ');
export const swatches = (d) => [METALS[d.metal].css, STONES[d.stone].css].filter(Boolean)
  .map((c) => `<i style="--c:${c}"></i>`).join('');
export const typeOne = (d) => TYPES.find((t) => t.key === d.type).label.replace(/s$/, '');

export const CARD_SIZES = '(max-width: 760px) 50vw, (max-width: 1180px) 33vw, 380px';
export const srcsetOf = (p) => `${p.small} 500w, ${p.src} 1000w`;

// Real photos first, then the 3D render (filled in once it is drawn). One frame shows at a time.
function frames(d) {
  const t = TYPES.find((x) => x.key === d.type);
  const photos = photosOf(d).map((p, i) => `<img class="fr${i ? '' : ' on'}" data-kind="photo" src="${p.small}"
    srcset="${srcsetOf(p)}" sizes="${CARD_SIZES}" width="500" height="500" loading="lazy" decoding="async"
    alt="${i ? '' : `${d.name}, ${t.one} in ${finishOf(d)}, real photo`}">`);
  return [...photos, '<img class="fr" data-kind="3d" data-3d alt="" width="500" height="500">'].join('');
}

// Stars and review count under the name, or "New piece" before the first review.
export function rateLine(id) {
  const s = summaryOf(id);
  if (!s.count) return '<p class="rate new">New piece</p>';
  return `<p class="rate">${starsHTML(s.avg)}<b>${s.avg.toFixed(1)}</b><span>(${s.count} review${s.count === 1 ? '' : 's'}${SAMPLE_REVIEWS ? ', sample' : ''})</span></p>`;
}

function card(d) {
  return `<article class="card rv" data-type="${d.type}" data-id="${d.id}">
    <button type="button" class="shot" data-open="${d.id}" aria-label="View ${d.name}: photos, 3D and details">
      ${frames(d)}<span class="shot-tag" aria-hidden="true">Real photo</span>
    </button>
    <div class="body">
      <p class="kind">${typeOne(d)}</p>
      <h3><button type="button" class="name" data-open="${d.id}">${d.name}</button></h3>
      ${rateLine(d.id)}
      <p>${d.line}</p>
      <p class="finish">${swatches(d)}${finishOf(d)}</p>
      <p class="price">${formatINR(d.price)}</p>
      <div class="acts">
        <button type="button" class="btn dark sm" data-add="${d.id}">Add to bag</button>
        <button type="button" class="link" data-gift="${d.id}">Gift it in a box</button>
      </div>
    </div>
  </article>`;
}

export function initShop({ grid, filters, store, onGift, onOpen }) {
  grid.innerHTML = DESIGNS.map(card).join('');
  filters.innerHTML = [['all', 'All'], ...TYPES.map((t) => [t.key, t.label])]
    .map(([k, label], i) => `<button type="button" class="fchip${i ? '' : ' on'}" data-f="${k}" aria-pressed="${i ? 'false' : 'true'}">${label}</button>`)
    .join('');

  filters.addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]');
    if (!b) return;
    $$('[data-f]', filters).forEach((x) => {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
    $$('.card', grid).forEach((c) => { c.hidden = b.dataset.f !== 'all' && c.dataset.type !== b.dataset.f; });
  });

  grid.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    const gift = e.target.closest('[data-gift]');
    const open = e.target.closest('[data-open]');
    if (open) {
      onOpen(open.dataset.open, open);
    } else if (add) {
      const d = DESIGNS.find((x) => x.id === add.dataset.add);
      store.update((bag) => addItem(bag, d.id));
      toast(`${d.name} added to your bag`);
    } else if (gift) {
      onGift(gift.dataset.gift);
    }
  });
}
