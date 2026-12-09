// The bag drawer: lists pieces and gift boxes, shows the savings and delivery, sends the order on WhatsApp.
import { BOX_COLOURS, RIBBONS, MULTIBUY, DELIVERY, FESTIVE, BRAND } from './data.js';
import { priceBag, formatINR, festiveOn } from './pricing.js';
import { setQty, removeItem, removeBox, emptyBag, setSurat, setCode } from './cart.js';
import { orderMessage } from './order.js';
import { waLink } from './data.js';
import { $, $$, esc, trapTab } from './dom.js';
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
      <p class="save">${l.fee ? `Packaging ${formatINR(l.fee)}` : 'Box free'}, its ${l.size} pieces count towards multi-buy</p>
    </div>
    <div class="bag-end"><b>${formatINR(l.total)}</b><button type="button" class="link" data-rmbox="${esc(l.uid)}">Remove</button></div>
  </li>`;
}

function hintText(p) {
  const multi = p.hint
    ? `Add ${p.hint.need} more piece${p.hint.need === 1 ? '' : 's'} to save ${pct(p.hint.off)} on everything.`
    : `You have the best multi-buy saving: ${pct(p.multiOff)} off.`;
  const ship = p.delivery ? ` Add ${formatINR(p.deliveryNeed)} more for free delivery.` : '';
  return multi + ship;
}

const askCode = (word = 'Ask') => `<a href="${waLink(`Hi ${BRAND}, could I have the ${FESTIVE.name} code?`)}" target="_blank" rel="noopener">${word} us on WhatsApp</a>`;

// The festive code box: shown while the offer runs, or while an old code is still in the bag.
function renderCode(p) {
  const form = $('#bag-code');
  form.hidden = !(festiveOn(FESTIVE) || p.code);
  if (form.hidden) return;
  const input = $('#bag-code-in');
  if (document.activeElement !== input) input.value = p.code;
  form.dataset.state = p.codeStatus;
  $('#bag-code-msg').innerHTML = {
    none: `${FESTIVE.name}: an extra ${pct(FESTIVE.off)} off with our festive code, till ${FESTIVE.lastDay}. No code yet? ${askCode()}.`,
    ok: `${esc(p.code)} applied: an extra ${pct(p.festOff)} off. <button type="button" class="link" data-code-rm>Remove</button>`,
    bad: `That code does not work. Check the spelling, or ${askCode('ask')}.`,
    off: `The festive offer has ended. <button type="button" class="link" data-code-rm>Remove code</button>`,
  }[p.codeStatus];
}

const deliveryLabel = (p) => {
  if (p.deliveryFree === 'surat') return 'Free in Surat';
  if (p.deliveryFree === 'over') return 'Free';
  return formatINR(p.delivery);
};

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
        <p>Pick a piece from the shop, or build a gift box. Buy 4 pieces and save 40%.</p>
        ${festiveOn(FESTIVE) ? `<p class="fest-empty">Christmas gifting? Your festive code takes an extra ${pct(FESTIVE.off)} off on top.</p>` : ''}
        <button type="button" class="pill" data-build>Build a gift box</button></li>`;
      sum.hidden = true;
      return;
    }
    list.innerHTML = p.lines.map((l) => (l.kind === 'item' ? itemRow(l, shotFor(l.id)) : boxRow(l))).join('');
    sum.hidden = false;
    $('#bag-hint').textContent = hintText(p);
    const tiers = [...MULTIBUY].sort((a, b) => a.min - b.min).map((t, i, all) => `${t.min}${i === all.length - 1 ? '+' : ''} pieces ${pct(t.off)}`).join(', ');
    $('#bag-tiers').textContent = `Multi-buy: ${tiers} off. Delivery ${formatINR(DELIVERY.fee)} under ${formatINR(DELIVERY.freeFrom)}, free in ${DELIVERY.city}.`;
    renderCode(p);
    $$('[data-surat]', root).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.surat === String(p.surat))));
    $('#bag-lines').innerHTML = [
      ['Subtotal', formatINR(p.subtotal)],
      p.multiSave ? [`Multi-buy ${pct(p.multiOff)} off`, `-${formatINR(p.multiSave)}`] : null,
      p.festSave ? [`Festive code, extra ${pct(p.festOff)} off`, `-${formatINR(p.festSave)}`] : null,
      ['Delivery', deliveryLabel(p)],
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
    if (t.dataset.surat) store.update((b) => setSurat(b, t.dataset.surat === 'true'));
    if ('build' in t.dataset) { close(); onBuild(); }
    if ('codeRm' in t.dataset) { store.update((b) => setCode(b, '')); $('#bag-code-in').focus(); }
    if (t.id === 'bag-clear') store.update((b) => ({ ...emptyBag(), surat: b.surat }));
  });
  $('#bag-code').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#bag-code-in');
    store.update((b) => setCode(b, input.value));
    input.value = store.get().code;
  });
  document.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') close();
    trapTab(panel, e);
  });
  store.subscribe(render);
  return { open, close, refresh: () => render(store.get()) };
}
