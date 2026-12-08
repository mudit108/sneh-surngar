// The bag drawer: lists pieces and gift boxes, shows the savings, sends the order on WhatsApp.
import { BOX_COLOURS, RIBBONS, MULTIBUY } from './data.js';
import { priceBag, formatINR } from './pricing.js';
import { setQty, removeItem, removeBox, emptyBag } from './cart.js';
import { orderMessage } from './order.js';
import { waLink } from './data.js';
import { $, esc, trapTab } from './dom.js';
import { finishOf, typeOne } from './shop.js';

const pct = (off) => `${Math.round(off * 100)}%`;

function itemRow(l, shot) {
  const d = l.design;
  return `<li class="bag-row">
    ${shot ? `<img src="${shot}" alt="">` : '<span class="bag-ph"></span>'}
    <div class="bag-info">
      <h3>${d.name}</h3>
      <p>${typeOne(d)}, ${finishOf(d)}</p>
      <div class="qty" aria-label="Quantity of ${d.name}">
        <button type="button" data-dec="${d.id}" aria-label="One less">&minus;</button>
        <span>${l.qty}</span>
        <button type="button" data-inc="${d.id}" aria-label="One more">+</button>
      </div>
    </div>
    <div class="bag-end"><b>${formatINR(l.total)}</b><button type="button" class="link" data-rm="${d.id}">Remove</button></div>
  </li>`;
}

function boxRow(l) {
  const c = BOX_COLOURS[l.colour], r = RIBBONS[l.ribbon];
  return `<li class="bag-row box">
    <span class="bag-box" style="--c:${c.css};--r:${r.css}" aria-hidden="true"></span>
    <div class="bag-info">
      <h3>${l.box.name} gift box</h3>
      <p>${l.pieces.map((d) => d.name).join(', ')}</p>
      <p>${c.label} box, ${r.label} ribbon${l.to ? `, for ${esc(l.to)}` : ''}</p>
      ${l.note ? `<p class="bag-note">"${esc(l.note)}"</p>` : ''}
      <p class="save">You save ${formatINR(l.boxSave)} (${pct(l.box.off)})${l.fee ? `, box ${formatINR(l.fee)}` : ', box free'}</p>
    </div>
    <div class="bag-end"><b>${formatINR(l.total)}</b><button type="button" class="link" data-rmbox="${esc(l.uid)}">Remove</button></div>
  </li>`;
}

function hintText(p) {
  if (!p.hint) return `You have the best multi-buy saving: ${pct(p.multiOff)} off.`;
  const n = p.hint.need;
  return `Add ${n} more piece${n === 1 ? '' : 's'} to save ${pct(p.hint.off)} on everything.`;
}

export function initBag({ store, shotFor, onBuild }) {
  const root = $('#bag');
  const panel = $('.bag-panel', root);
  const list = $('#bag-list');
  const sum = $('#bag-sum');
  const countEl = $('#bag-count');
  const openBtn = $('#bag-open');
  let lastFocus = null;

  function render(bag) {
    const p = priceBag(bag);
    countEl.textContent = p.pieceCount;
    countEl.hidden = p.pieceCount === 0;
    openBtn.setAttribute('aria-label', `Open bag, ${p.pieceCount} piece${p.pieceCount === 1 ? '' : 's'}`);
    $('#bag-title-count').textContent = p.pieceCount ? `${p.pieceCount} piece${p.pieceCount === 1 ? '' : 's'}` : 'Empty';
    if (!p.lines.length) {
      list.innerHTML = `<li class="bag-empty"><p>Your bag is empty.</p>
        <p>Pick a piece from the shop, or build a gift box and save up to 20%.</p>
        <button type="button" class="pill" data-build>Build a gift box</button></li>`;
      sum.hidden = true;
      return;
    }
    list.innerHTML = p.lines.map((l) => (l.kind === 'item' ? itemRow(l, shotFor(l.id)) : boxRow(l))).join('');
    sum.hidden = false;
    $('#bag-hint').textContent = hintText(p);
    const tiers = [...MULTIBUY].sort((a, b) => a.min - b.min).map((t) => `${t.min}+ pieces ${pct(t.off)} off`).join(', ');
    $('#bag-tiers').textContent = `Multi-buy: ${tiers}.`;
    $('#bag-lines').innerHTML = [
      ['Subtotal', formatINR(p.subtotal)],
      p.boxSaves ? ['Gift box savings', `-${formatINR(p.boxSaves)}`] : null,
      p.multiSave ? [`Multi-buy ${pct(p.multiOff)} off`, `-${formatINR(p.multiSave)}`] : null,
    ].filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('#bag-total').textContent = formatINR(p.total);
    $('#bag-saved').textContent = p.savings ? `You save ${formatINR(p.savings)}` : '';
    $('#bag-order').href = waLink(orderMessage(p));
  }

  function open() {
    lastFocus = document.activeElement;
    root.hidden = false;
    requestAnimationFrame(() => root.classList.add('open'));
    document.documentElement.classList.add('sheet-open');
    $('#bag-close').focus({ preventScroll: true });
  }
  function close() {
    if (root.hidden) return;
    root.classList.remove('open');
    document.documentElement.classList.remove('sheet-open');
    setTimeout(() => { root.hidden = true; }, 320);
    lastFocus?.focus?.({ preventScroll: true });
  }

  openBtn.addEventListener('click', open);
  $('#bag-close').addEventListener('click', close);
  root.addEventListener('click', (e) => {
    if (e.target.classList.contains('bag-dim')) return close();
    const t = e.target.closest('button');
    if (!t) return;
    const { dec, inc, rm, rmbox } = t.dataset;
    if (dec) store.update((b) => setQty(b, dec, b.items.find((i) => i.id === dec).qty - 1));
    if (inc) store.update((b) => setQty(b, inc, b.items.find((i) => i.id === inc).qty + 1));
    if (rm) store.update((b) => removeItem(b, rm));
    if (rmbox) store.update((b) => removeBox(b, rmbox));
    if ('build' in t.dataset) { close(); onBuild(); }
    if (t.id === 'bag-clear') store.update(() => emptyBag());
  });
  document.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') close();
    trapTab(panel, e);
  });
  store.subscribe(render);
  return { open, close, refresh: () => render(store.get()) };
}
