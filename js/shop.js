// The shop grid: every piece with its price, a type filter, Add to bag and Gift it.
import { DESIGNS, TYPES, METALS, STONES } from './data.js';
import { formatINR } from './pricing.js';
import { addItem } from './cart.js';
import { $$, toast } from './dom.js';

export const finishOf = (d) => d.finish ?? [METALS[d.metal].label, STONES[d.stone].label].filter(Boolean).join(', ');
export const swatches = (d) => [METALS[d.metal].css, STONES[d.stone].css].filter(Boolean)
  .map((c) => `<i style="--c:${c}"></i>`).join('');
export const typeOne = (d) => TYPES.find((t) => t.key === d.type).label.replace(/s$/, '');

function card(d) {
  const t = TYPES.find((x) => x.key === d.type);
  return `<article class="card rv" data-type="${d.type}" data-id="${d.id}">
    <figure class="shot"><img alt="${d.name}, ${t.one} in ${finishOf(d)}" width="560" height="560"></figure>
    <div class="body">
      <p class="kind">${typeOne(d)}</p>
      <h3>${d.name}</h3>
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

export function initShop({ grid, filters, store, onGift }) {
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
    if (add) {
      const d = DESIGNS.find((x) => x.id === add.dataset.add);
      store.update((bag) => addItem(bag, d.id));
      toast(`${d.name} added to your bag`);
    } else if (gift) {
      onGift(gift.dataset.gift);
    }
  });
}
