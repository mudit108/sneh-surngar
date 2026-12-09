// The shopping bag: single pieces plus finished gift boxes, kept in localStorage.
// Every change returns a new bag; nothing is changed in place.
import { DESIGNS, BOXES, BOX_COLOURS, RIBBONS, NOTE_MAX, NAME_MAX } from './data.js';
import { cleanCode } from './pricing.js';

const KEY = 'sneh-bag-v1';
const MAX_QTY = 20;

export const emptyBag = () => ({ items: [], boxes: [], surat: false, code: '' });

const clampQty = (q) => Math.max(0, Math.min(MAX_QTY, Math.floor(Number(q) || 0)));

export function addItem(bag, id, qty = 1) {
  const found = bag.items.some((it) => it.id === id);
  const items = found
    ? bag.items.map((it) => (it.id === id ? { ...it, qty: clampQty(it.qty + qty) } : it))
    : [...bag.items, { id, qty: clampQty(qty) }];
  return { ...bag, items };
}

export function setQty(bag, id, qty) {
  const q = clampQty(qty);
  if (q === 0) return removeItem(bag, id);
  return { ...bag, items: bag.items.map((it) => (it.id === id ? { ...it, qty: q } : it)) };
}

export const removeItem = (bag, id) => ({ ...bag, items: bag.items.filter((it) => it.id !== id) });
export const addBox = (bag, box) => ({ ...bag, boxes: [...bag.boxes, { ...box, pieces: [...box.pieces] }] });
export const removeBox = (bag, uid) => ({ ...bag, boxes: bag.boxes.filter((b) => b.uid !== uid) });
export const setSurat = (bag, surat) => ({ ...bag, surat: Boolean(surat) });
export const setCode = (bag, code) => ({ ...bag, code: cleanCode(code) });

const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');

// Turns whatever was saved (or tampered with) into a valid bag.
export function sanitize(raw, cat = { DESIGNS, BOXES }) {
  let data = raw;
  if (typeof raw === 'string') {
    try { data = JSON.parse(raw); } catch { return emptyBag(); }
  }
  if (!data || typeof data !== 'object') return emptyBag();
  const ids = new Set(cat.DESIGNS.map((d) => d.id));

  const items = (Array.isArray(data.items) ? data.items : [])
    .filter((it) => it && ids.has(it.id) && clampQty(it.qty) > 0)
    .map((it) => ({ id: it.id, qty: clampQty(it.qty) }));

  const boxes = (Array.isArray(data.boxes) ? data.boxes : []).flatMap((b) => {
    const kind = b && cat.BOXES.find((x) => x.key === b.box);
    if (!kind || !Array.isArray(b.pieces)) return [];
    const pieces = b.pieces.filter((id) => ids.has(id));
    if (pieces.length !== kind.size) return [];
    return [{
      uid: text(b.uid, 40) || `box-${Date.now()}`,
      box: kind.key,
      pieces,
      colour: BOX_COLOURS[b.colour] ? b.colour : 'ivory',
      ribbon: RIBBONS[b.ribbon] ? b.ribbon : 'burgundy',
      to: text(b.to, NAME_MAX),
      note: text(b.note, NOTE_MAX),
    }];
  });
  return { items, boxes, surat: data.surat === true, code: cleanCode(data.code) };
}

// A tiny store for the page: holds the bag, saves it, tells listeners when it changes.
export function createStore(storage = globalThis.localStorage) {
  let bag = emptyBag();
  try {
    bag = sanitize(storage?.getItem(KEY) ?? null);
  } catch (err) {
    console.warn('Saved bag could not be read, starting empty', err);
  }
  const subs = new Set();
  return {
    get: () => bag,
    update(fn) {
      bag = fn(bag);
      try {
        storage?.setItem(KEY, JSON.stringify(bag));
      } catch (err) {
        console.warn('Bag could not be saved on this device', err);
      }
      subs.forEach((s) => s(bag));
    },
    subscribe(fn) {
      subs.add(fn);
      fn(bag);
      return () => subs.delete(fn);
    },
  };
}
