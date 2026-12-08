// The gift box builder: 1 choose a box, 2 fill its trays, 3 colour, ribbon and note,
// 4 preview and add to bag. State is replaced, never changed in place.
import { DESIGNS, TYPES, BOXES, BOX_COLOURS, RIBBONS, NOTE_MAX, NAME_MAX } from './data.js';
import { boxQuote, formatINR, tierFor } from './pricing.js';
import { addBox } from './cart.js';
import { $, $$, esc, reduced, toast } from './dom.js';
import { typeOne } from './shop.js';

const STEPS = ['Box', 'Pieces', 'Personalise', 'Review'];
const DEFAULT_TOP = 'Sneh Shringar';
const DEFAULT_NOTE = 'Made with sneh, worn with joy.';
const pct = (off) => `${Math.round(off * 100)}%`;
const resize = (pieces, n) => Array.from({ length: n }, (_, i) => pieces[i] ?? null);
const fresh = () => ({ step: 1, box: 'trio', pieces: [null, null, null], active: 0, colour: 'ivory', ribbon: 'burgundy', to: '', note: '', filter: 'all' });

export function initBuilder({ gl, mobile, store, shotFor, onAdded }) {
  const root = $('#builder');
  const body = $('#b-body');
  const quoteEl = $('#b-quote');
  const tip = $('#b-tip');
  const back = $('#b-back');
  const next = $('#b-next');
  let state = fresh();
  let scene = null;
  let boxShots = {};

  if (gl) {
    import('./builder3d.js').then(({ initGiftScene }) => {
      scene = initGiftScene({ canvas: $('#gift-canvas'), mobile, reduced });
      scene.onSlotTap((i) => set({ active: i }));
      boxShots = scene.snapshots(BOXES.map((b) => b.key), styleOf(state));
      sync3d(null, state);
      render();
    }).catch((err) => {
      console.error('Gift box preview failed', err);
      root.classList.add('flat');
    });
  } else {
    root.classList.add('flat');
  }

  const styleOf = (s) => ({ colour: BOX_COLOURS[s.colour], ribbon: RIBBONS[s.ribbon] });
  const noteOf = (s) => [s.to ? `For ${s.to}` : DEFAULT_TOP, s.note || DEFAULT_NOTE];
  const firstEmpty = (pieces) => pieces.findIndex((p) => !p);

  function sync3d(prev, s) {
    if (!scene) return;
    if (!prev || prev.box !== s.box) scene.show(s.box, styleOf(s));
    else if (prev.colour !== s.colour || prev.ribbon !== s.ribbon) scene.setStyle(styleOf(s));
    scene.setNote(...noteOf(s));
    scene.setPieces(s.pieces);
    scene.setActive(s.step === 2 ? s.active : -1);
    const mode = s.step === 1 ? 'closed' : s.step === 4 ? 'preview' : 'open';
    if (!prev || prev.step !== s.step || prev.box !== s.box) scene.setMode(mode);
  }

  function set(patch) {
    const prev = state;
    state = { ...state, ...patch };
    sync3d(prev, state);
    render();
  }

  // Step bodies
  function stepBox(s) {
    return `<h3 class="b-h">Choose your box</h3>
      <div class="b-boxes" role="radiogroup" aria-label="Gift box">
      ${BOXES.map((b) => `<button type="button" role="radio" aria-checked="${s.box === b.key}" class="b-box${s.box === b.key ? ' on' : ''}" data-box="${b.key}">
        ${boxShots[b.key] ? `<img src="${boxShots[b.key]}" alt="">` : `<span class="b-box-ico" data-size="${b.size}"></span>`}
        <b>${b.name}</b><span>${b.size} pieces</span><em>${pct(tierFor(b.size))} off${b.fee ? '' : ', box free'}</em>
      </button>`).join('')}
      </div>
      <p class="b-line">${BOXES.find((b) => b.key === s.box).line}</p>`;
  }

  function stepPieces(s) {
    const trays = s.pieces.map((id, i) => {
      const d = DESIGNS.find((x) => x.id === id);
      return `<li><button type="button" class="b-tray${s.active === i ? ' on' : ''}" data-tray="${i}" aria-pressed="${s.active === i}">
        <span>Tray ${i + 1}</span>${d ? `<b>${d.name}</b>` : '<i>Empty, choose below</i>'}</button>
        ${d ? `<button type="button" class="b-x" data-clear="${i}" aria-label="Empty tray ${i + 1}">&times;</button>` : ''}</li>`;
    }).join('');
    const chips = [['all', 'All'], ...TYPES.map((t) => [t.key, t.label])].map(([k, l]) =>
      `<button type="button" class="b-f${s.filter === k ? ' on' : ''}" data-filter="${k}" aria-pressed="${s.filter === k}">${l}</button>`).join('');
    const picks = DESIGNS.filter((d) => s.filter === 'all' || d.type === s.filter).map((d) => {
      const img = shotFor(d.id);
      const inBox = s.pieces.includes(d.id);
      return `<button type="button" class="b-pick${inBox ? ' in' : ''}" data-pick="${d.id}">
        ${img ? `<img src="${img}" alt="">` : '<span class="b-ph"></span>'}
        <b>${d.name}</b><span>${typeOne(d)} · ${formatINR(d.price)}</span></button>`;
    }).join('');
    return `<h3 class="b-h">Fill tray ${s.active + 1}</h3>
      <ul class="b-trays">${trays}</ul>
      <div class="b-filters">${chips}</div>
      <div class="b-picks">${picks}</div>`;
  }

  function swatches(name, options, current) {
    return Object.entries(options).map(([k, o]) =>
      `<button type="button" class="b-sw${current === k ? ' on' : ''}" data-${name}="${k}" aria-pressed="${current === k}" style="--c:${o.css}"><i></i>${o.label}</button>`).join('');
  }

  function stepStyle(s) {
    return `<h3 class="b-h">Make it theirs</h3>
      <p class="b-label">Box colour</p><div class="b-sws">${swatches('colour', BOX_COLOURS, s.colour)}</div>
      <p class="b-label">Ribbon</p><div class="b-sws">${swatches('ribbon', RIBBONS, s.ribbon)}</div>
      <label class="b-label" for="b-to">For (shown inside the lid)</label>
      <input id="b-to" class="b-in" maxlength="${NAME_MAX}" placeholder="Their name" value="${esc(s.to)}" autocomplete="off">
      <label class="b-label" for="b-note">Your message <span id="b-count">${s.note.length}/${NOTE_MAX}</span></label>
      <textarea id="b-note" class="b-in" maxlength="${NOTE_MAX}" rows="2" placeholder="${DEFAULT_NOTE}">${esc(s.note)}</textarea>`;
  }

  function stepReview(s) {
    const q = boxQuote(s.box, s.pieces);
    return `<h3 class="b-h">Your ${q.box.name} box</h3>
      <ul class="b-review">${q.pieces.map((d) => `<li><span>${d.name}</span><span>${formatINR(d.price)}</span></li>`).join('')}</ul>
      <p class="b-meta">${BOX_COLOURS[s.colour].label} box, ${RIBBONS[s.ribbon].label} ribbon</p>
      ${s.to ? `<p class="b-meta">For ${esc(s.to)}</p>` : ''}
      <p class="b-meta"><i>"${esc(s.note || DEFAULT_NOTE)}"</i></p>
      <button type="button" class="link b-again" data-again>Start a new box</button>`;
  }

  function quote(s) {
    const q = boxQuote(s.box, s.pieces);
    return `<div class="q-row"><span>${q.filled} of ${q.size} trays filled</span><span>Pieces ${formatINR(q.piecesFull)}</span></div>
      <div class="q-row save"><span>Multi-buy ${pct(q.off)} off</span><span>-${formatINR(q.save)}</span></div>
      <div class="q-row"><span>Packaging</span><span>${q.fee ? formatINR(q.fee) : 'Free'}</span></div>
      <div class="q-row total"><span>Box total</span><b>${formatINR(q.total)}</b></div>`;
  }

  function tipText(s) {
    const q = boxQuote(s.box, s.pieces);
    if (s.step === 1) return 'Pick a box: it spins so you can see the ribbon.';
    if (s.step === 2 && !q.complete) return scene ? 'Tap a tray in the box, then pick a piece.' : 'Choose a tray, then pick a piece.';
    if (s.step === 2 && q.size < 4) {
      const up = BOXES.find((b) => b.size === q.size + 1);
      return `Room for one more? A ${up.name} holds ${up.size} and saves ${pct(tierFor(up.size))}${up.fee ? '' : ', box free'}.`;
    }
    if (s.step === 3) return 'Your note appears in gold inside the lid.';
    if (s.step === 4) return 'Tied with ribbon and ready to give.';
    return 'Every tray is filled.';
  }

  function render() {
    const s = state;
    const q = boxQuote(s.box, s.pieces);
    $('#b-steps').innerHTML = STEPS.map((name, i) => {
      const n = i + 1;
      const can = n <= 2 || q.complete;
      return `<li><button type="button" data-step="${n}" class="${s.step === n ? 'on' : ''}${n < s.step ? ' done' : ''}" ${can ? '' : 'disabled'} aria-current="${s.step === n ? 'step' : 'false'}"><span>${n}</span>${name}</button></li>`;
    }).join('');
    body.innerHTML = [stepBox, stepPieces, stepStyle, stepReview][s.step - 1](s);
    quoteEl.innerHTML = quote(s);
    tip.textContent = tipText(s);
    back.hidden = s.step === 1;
    const labels = ['Fill the trays', 'Personalise', 'Preview', 'Add gift box to bag'];
    next.textContent = labels[s.step - 1];
    next.disabled = s.step >= 2 && !q.complete;
  }

  // Events
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.box) {
      const size = BOXES.find((x) => x.key === d.box).size;
      const pieces = resize(state.pieces, size);
      set({ box: d.box, pieces, active: Math.max(0, firstEmpty(pieces)) });
    } else if (d.tray) set({ active: +d.tray });
    else if (d.clear) {
      const pieces = state.pieces.map((p, i) => (i === +d.clear ? null : p));
      set({ pieces, active: +d.clear });
    } else if (d.filter) set({ filter: d.filter });
    else if (d.pick) {
      const pieces = state.pieces.map((p, i) => (i === state.active ? d.pick : p));
      const nextEmpty = firstEmpty(pieces);
      set({ pieces, active: nextEmpty >= 0 ? nextEmpty : state.active });
    } else if (d.colour) set({ colour: d.colour });
    else if (d.ribbon) set({ ribbon: d.ribbon });
    else if ('again' in d) set(fresh());
  });
  body.addEventListener('input', (e) => {
    if (e.target.id === 'b-to') state = { ...state, to: e.target.value.slice(0, NAME_MAX) };
    if (e.target.id === 'b-note') {
      state = { ...state, note: e.target.value.slice(0, NOTE_MAX) };
      $('#b-count').textContent = `${state.note.length}/${NOTE_MAX}`;
    }
    scene?.setNote(...noteOf(state)); // typing updates the lid without redrawing the form
  });
  $('#b-steps').addEventListener('click', (e) => {
    const b = e.target.closest('[data-step]');
    if (b && !b.disabled) set({ step: +b.dataset.step });
  });
  back.addEventListener('click', () => set({ step: Math.max(1, state.step - 1) }));
  next.addEventListener('click', () => {
    if (state.step < 4) {
      set({ step: state.step + 1, active: Math.max(0, firstEmpty(state.pieces)) });
      return;
    }
    const s = state;
    store.update((bag) => addBox(bag, {
      uid: `box-${Date.now().toString(36)}`, box: s.box, pieces: s.pieces, colour: s.colour, ribbon: s.ribbon, to: s.to.trim(), note: s.note.trim(),
    }));
    toast(`${BOXES.find((b) => b.key === s.box).name} gift box added to your bag`);
    set(fresh());
    onAdded();
  });

  render();

  return {
    // Puts a piece from the shop into the box being built.
    gift(id) {
      const slot = firstEmpty(state.pieces);
      const pieces = state.pieces.map((p, i) => (i === (slot >= 0 ? slot : state.active) ? id : p));
      const nextEmpty = firstEmpty(pieces);
      set({ step: 2, pieces, active: nextEmpty >= 0 ? nextEmpty : 0 });
      const d = DESIGNS.find((x) => x.id === id);
      toast(`${d.name} is in your ${BOXES.find((b) => b.key === state.box).name} box`);
    },
    refreshShots: render,
  };
}
