// A piece's detail view: its real photos, its 3D render and a live 3D view
// to turn, with the basics and the actions (bag, gift box, WhatsApp).
// Every piece has its own link, #piece-<id>, so it can be shared.
import { DESIGNS, TYPES, STONES, photosOf, waLink } from './data.js';
import { formatINR } from './pricing.js';
import { addItem } from './cart.js';
import { finishOf, swatches, typeOne, srcsetOf } from './shop.js';
import { $, $$, esc, trapTab, toast } from './dom.js';

const HASH = /^#piece-([a-z0-9]+)$/;
const SWIPE = 40; // px

export function initDetail({ store, gl, mobile, reduced, shot3d, onGift }) {
  const root = document.documentElement;
  const view = $('#piece');
  const panel = $('.piece-panel', view);
  const img = $('#pv-img');
  const canvas = $('#pv-3d');
  const thumbs = $('#pv-thumbs');
  let d = null;
  let items = [];
  let index = 0;
  let pushed = false;
  let lastFocus = null;
  let viewer = null;
  let viewerLoad = null;

  const loadViewer = () => {
    viewerLoad ??= import('./viewer.js')
      .then((m) => (viewer = m.initViewer({ canvas, mobile, reduced })))
      .catch((err) => { console.error('3D viewer failed to load', err); return null; });
    return viewerLoad;
  };

  // Photos, then the 3D still if it has been drawn, then the live 3D view.
  function itemsOf(piece) {
    const list = photosOf(piece).map((p) => ({ kind: 'photo', src: p.src, srcset: srcsetOf(p), thumb: p.small, label: 'Real photo' }));
    const still = shot3d(piece.id);
    if (still) list.push({ kind: 'still', src: still, thumb: still, label: '3D render' });
    if (gl) list.push({ kind: 'live', thumb: still, label: 'Turn in 3D' });
    return list;
  }

  function show(i) {
    index = (i + items.length) % items.length;
    const it = items[index];
    const live = it.kind === 'live';
    img.hidden = live;
    canvas.hidden = !live;
    $('#pv-hint').hidden = !live;
    if (live) {
      loadViewer().then((v) => v && items[index] === it && v.show(d));
    } else {
      viewer?.stop();
      img.removeAttribute('srcset');
      if (it.srcset) {
        img.srcset = it.srcset;
        img.sizes = '(max-width: 760px) 100vw, 560px';
      }
      img.src = it.src;
      img.alt = `${d.name}, ${it.label.toLowerCase()}`;
    }
    $('#pv-count').textContent = `${index + 1} / ${items.length} · ${it.label}`;
    $$('button', thumbs).forEach((b, k) => b.setAttribute('aria-current', String(k === index)));
  }

  function fill(piece) {
    d = piece;
    items = itemsOf(piece);
    const t = TYPES.find((x) => x.key === piece.type);
    const n = photosOf(piece).length;
    $('#piece-kind').textContent = typeOne(piece);
    $('#piece-name').textContent = piece.name;
    $('#piece-finish').innerHTML = `${swatches(piece)}${esc(finishOf(piece))}`;
    $('#piece-price').textContent = formatINR(piece.price);
    $('#piece-line').textContent = piece.line;
    const stones = STONES[piece.stone].label;
    const facts = [
      ['Type', t.label.replace(/s$/, '')],
      ['Finish', finishOf(piece)],
      ...(stones && !piece.finish ? [['Stones', stones]] : []),
      ['Photos', `${n} real ${n === 1 ? 'photo' : 'photos'}${gl ? ' and a 3D model' : ''}`],
    ];
    $('#piece-facts').innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#piece-wa').href = waLink(`Hi Sneh Shringar, I would like to ask about ${piece.name} (${location.origin}${location.pathname}#piece-${piece.id}).`);
    thumbs.innerHTML = items.map((it, k) => `<button type="button" data-k="${k}" aria-label="${it.label} ${k + 1}">${
      it.thumb ? `<img src="${it.thumb}" alt="" width="72" height="72">` : ''}${it.kind === 'live' ? '<span>3D</span>' : ''}</button>`).join('');
    $('.pv-arrow.prev').hidden = items.length < 2;
    $('.pv-arrow.next').hidden = items.length < 2;
    show(0);
  }

  function animate(opening) {
    if (reduced) return Promise.resolve();
    $('.piece-dim', view).animate(opening ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' });
    const a = panel.animate(
      opening ? [{ opacity: 0, transform: 'translateY(24px) scale(.98)' }, { opacity: 1, transform: 'none' }]
        : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(.98)' }],
      { duration: opening ? 380 : 220, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
    return a.finished;
  }

  function open(id, { push = true } = {}) {
    const piece = DESIGNS.find((x) => x.id === id);
    if (!piece) return;
    if (view.hidden) lastFocus = document.activeElement;
    fill(piece);
    if (push && location.hash !== `#piece-${id}`) {
      history.pushState({ piece: id }, '', `#piece-${id}`);
      pushed = true;
    }
    if (!view.hidden) return;
    view.hidden = false;
    root.classList.add('piece-open');
    animate(true);
    $('#piece-close').focus({ preventScroll: true });
  }

  function hide() {
    if (view.hidden) return Promise.resolve();
    viewer?.stop();
    return animate(false).then(() => {
      view.hidden = true;
      root.classList.remove('piece-open');
      lastFocus?.focus?.({ preventScroll: true });
    });
  }

  // Closing walks back the history entry we added, so Back does not reopen it.
  function close() {
    if (pushed) {
      pushed = false;
      history.back();
    } else {
      if (HASH.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
      hide();
    }
  }

  function sync() {
    const m = location.hash.match(HASH);
    if (m) open(m[1], { push: false });
    else hide();
  }

  $('#piece-close').addEventListener('click', close);
  view.addEventListener('click', (e) => { if (e.target === view || e.target.classList.contains('piece-dim')) close(); });
  $('.pv-arrow.prev').addEventListener('click', () => show(index - 1));
  $('.pv-arrow.next').addEventListener('click', () => show(index + 1));
  thumbs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (b) show(+b.dataset.k);
  });
  $('#piece-add').addEventListener('click', () => {
    store.update((bag) => addItem(bag, d.id));
    toast(`${d.name} added to your bag`);
  });
  $('#piece-gift').addEventListener('click', () => {
    const id = d.id;
    close();
    onGift(id);
  });

  // Swipe between images (the live 3D view keeps its drag for turning).
  let downX = null;
  img.addEventListener('pointerdown', (e) => { downX = e.clientX; });
  img.addEventListener('pointerup', (e) => {
    if (downX === null) return;
    const dx = e.clientX - downX;
    downX = null;
    if (Math.abs(dx) > SWIPE) show(index + (dx < 0 ? 1 : -1));
  });
  img.addEventListener('dragstart', (e) => e.preventDefault());

  document.addEventListener('keydown', (e) => {
    if (view.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'ArrowLeft') show(index - 1);
    trapTab(panel, e);
  });
  addEventListener('popstate', sync);
  addEventListener('hashchange', sync);
  sync();

  return {
    open,
    // A 3D still arrived while the view is open: add it to the gallery.
    refresh(id) {
      if (view.hidden || !d || d.id !== id) return;
      const kind = items[index].kind;
      fill(d);
      show(Math.max(0, items.findIndex((x) => x.kind === kind)));
    },
  };
}
