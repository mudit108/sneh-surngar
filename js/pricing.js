// All price rules in one place: multi-buy discounts, the festive code, box packaging and delivery.
// Pure functions with no DOM or 3D, so they run in the browser and in node tests.
import * as DATA from './data.js';

const MAX_QTY = 20;
const round = (n) => Math.round(n);

const defaults = () => ({ DESIGNS: DATA.DESIGNS, BOXES: DATA.BOXES, MULTIBUY: DATA.MULTIBUY, DELIVERY: DATA.DELIVERY, FESTIVE: DATA.FESTIVE });

export const cleanCode = (v) => (typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20) : '');

// A short fingerprint of a code (53-bit cyrb53, 14 hex digits), so data.js never holds the code itself.
// It only keeps the code out of plain sight; every order is still confirmed on WhatsApp.
// New code: node -e "import('./js/pricing.js').then((m) => console.log(m.codeHash('NEWCODE')))"
export function codeHash(v) {
  const s = cleanCode(v);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

// True while the festive offer is running.
export function festiveOn(rule, now = new Date()) {
  if (!rule) return false;
  const t = now.getTime();
  return t >= Date.parse(rule.from) && t < Date.parse(rule.until);
}

// 'none' (no code typed), 'ok', 'bad' (wrong code) or 'off' (right code, season over).
export function checkCode(code, rule, now = new Date()) {
  const c = cleanCode(code);
  if (!c) return 'none';
  if (!rule || codeHash(c) !== rule.codeHash) return 'bad';
  return festiveOn(rule, now) ? 'ok' : 'off';
}

export function formatINR(n) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

// The next multi-buy step above `count` pieces, or null when the top tier is reached.
export function nextTier(count, tiers) {
  const up = [...tiers].sort((a, b) => a.min - b.min).find((t) => t.min > count);
  return up ? { need: up.min - count, off: up.off } : null;
}

export function tierFor(count, tiers = DATA.MULTIBUY) {
  const hit = [...tiers].sort((a, b) => b.min - a.min).find((t) => count >= t.min);
  return hit ? hit.off : 0;
}

const byId = (designs) => new Map(designs.map((d) => [d.id, d]));

// Price of one box while it is built, at the multi-buy rate its own pieces reach.
// In the bag the discount comes from every piece in the bag, so it can only go up.
export function boxQuote(boxKey, pieceIds, cat = defaults()) {
  const box = cat.BOXES.find((b) => b.key === boxKey);
  if (!box) throw new Error(`Unknown gift box: ${boxKey}`);
  const designs = byId(cat.DESIGNS);
  const pieces = pieceIds.map((id) => designs.get(id) || null);
  const filled = pieces.filter(Boolean);
  const piecesFull = filled.reduce((s, d) => s + d.price, 0);
  const off = tierFor(box.size, cat.MULTIBUY);
  const save = round(piecesFull * off);
  return {
    box,
    pieces,
    size: box.size,
    filled: filled.length,
    complete: filled.length === box.size && pieces.length === box.size,
    piecesFull,
    off,
    save,
    fee: box.fee,
    total: piecesFull - save + box.fee,
  };
}

// Delivery: free in Surat, free when the order (after discount) reaches freeFrom, else the fee.
function deliveryFor(goods, surat, rule) {
  if (goods <= 0) return { delivery: 0, deliveryFree: null, deliveryNeed: 0 };
  if (surat) return { delivery: 0, deliveryFree: 'surat', deliveryNeed: 0 };
  if (goods >= rule.freeFrom) return { delivery: 0, deliveryFree: 'over', deliveryNeed: 0 };
  return { delivery: rule.fee, deliveryFree: null, deliveryNeed: rule.freeFrom - goods };
}

// Prices a whole bag: { items: [{ id, qty }], boxes: [{ uid, box, pieces, ... }], surat }.
export function priceBag(bag, cat = defaults(), now = new Date()) {
  const designs = byId(cat.DESIGNS);
  let dropped = 0;

  const itemLines = (bag.items || []).flatMap((it) => {
    const d = designs.get(it.id);
    const qty = Math.min(MAX_QTY, Math.floor(Number(it.qty) || 0));
    if (!d || qty < 1) { dropped += d ? 0 : 1; return []; }
    return [{ kind: 'item', id: d.id, design: d, qty, unit: d.price, total: d.price * qty }];
  });

  const boxLines = (bag.boxes || []).flatMap((b) => {
    if (!cat.BOXES.some((x) => x.key === b.box)) { dropped += 1; return []; }
    const q = boxQuote(b.box, b.pieces || [], cat);
    if (!q.complete) { dropped += 1; return []; }
    return [{ kind: 'box', ...b, ...q, pieces: q.pieces, total: q.piecesFull + q.fee }];
  });

  const piecesFull = itemLines.reduce((s, l) => s + l.total, 0) + boxLines.reduce((s, l) => s + l.piecesFull, 0);
  const fees = boxLines.reduce((s, l) => s + l.fee, 0);
  const pieceCount = itemLines.reduce((s, l) => s + l.qty, 0) + boxLines.reduce((s, l) => s + l.size, 0);

  const multiOff = tierFor(pieceCount, cat.MULTIBUY);
  const multiSave = round(piecesFull * multiOff);
  const subtotal = piecesFull + fees;
  // The festive code takes its extra share off the pieces after multi-buy, never off packaging.
  const codeStatus = checkCode(bag.code, cat.FESTIVE, now);
  const festOff = codeStatus === 'ok' ? cat.FESTIVE.off : 0;
  const festSave = round((piecesFull - multiSave) * festOff);
  const goods = subtotal - multiSave - festSave;
  const ship = deliveryFor(goods, Boolean(bag.surat), cat.DELIVERY);

  return {
    lines: [...itemLines, ...boxLines],
    pieceCount,
    subtotal,
    fees,
    multiOff,
    multiSave,
    code: cleanCode(bag.code),
    codeStatus,
    festOff,
    festSave,
    savings: multiSave + festSave,
    goods,
    ...ship,
    surat: Boolean(bag.surat),
    total: goods + ship.delivery,
    hint: nextTier(pieceCount, cat.MULTIBUY),
    dropped,
  };
}
