// All price rules in one place: gift box discounts, multi-buy discounts and box fees.
// Pure functions with no DOM or 3D, so they run in the browser and in node tests.
import * as DATA from './data.js';

const MAX_QTY = 20;
const round = (n) => Math.round(n);

const defaults = () => ({ DESIGNS: DATA.DESIGNS, BOXES: DATA.BOXES, MULTIBUY: DATA.MULTIBUY });

export function formatINR(n) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

// The next multi-buy step above `count` pieces, or null when the top tier is reached.
export function nextTier(count, tiers) {
  const up = [...tiers].sort((a, b) => a.min - b.min).find((t) => t.min > count);
  return up ? { need: up.min - count, off: up.off } : null;
}

function tierFor(count, tiers) {
  const hit = [...tiers].sort((a, b) => b.min - a.min).find((t) => count >= t.min);
  return hit ? hit.off : 0;
}

const byId = (designs) => new Map(designs.map((d) => [d.id, d]));

// Price of one box, whether or not every tray is filled yet. Empty trays are null.
export function boxQuote(boxKey, pieceIds, cat = defaults()) {
  const box = cat.BOXES.find((b) => b.key === boxKey);
  if (!box) throw new Error(`Unknown gift box: ${boxKey}`);
  const designs = byId(cat.DESIGNS);
  const pieces = pieceIds.map((id) => designs.get(id) || null);
  const filled = pieces.filter(Boolean);
  const piecesFull = filled.reduce((s, d) => s + d.price, 0);
  const boxSave = round(piecesFull * box.off);
  return {
    box,
    pieces,
    size: box.size,
    filled: filled.length,
    complete: filled.length === box.size && pieces.length === box.size,
    piecesFull,
    boxSave,
    fee: box.fee,
    total: piecesFull - boxSave + box.fee,
  };
}

// Prices a whole bag: { items: [{ id, qty }], boxes: [{ uid, box, pieces, ... }] }.
export function priceBag(bag, cat = defaults()) {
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
    return [{ kind: 'box', ...b, ...q, pieces: q.pieces }];
  });

  const itemsFull = itemLines.reduce((s, l) => s + l.total, 0);
  const boxPiecesFull = boxLines.reduce((s, l) => s + l.piecesFull, 0);
  const boxSaves = boxLines.reduce((s, l) => s + l.boxSave, 0);
  const fees = boxLines.reduce((s, l) => s + l.fee, 0);
  const pieceCount = itemLines.reduce((s, l) => s + l.qty, 0) + boxLines.reduce((s, l) => s + l.size, 0);

  const multiOff = tierFor(pieceCount, cat.MULTIBUY);
  const multiSave = round((itemsFull + boxPiecesFull - boxSaves) * multiOff);
  const subtotal = itemsFull + boxPiecesFull + fees;
  const savings = boxSaves + multiSave;

  return {
    lines: [...itemLines, ...boxLines],
    pieceCount,
    subtotal,
    boxSaves,
    fees,
    multiOff,
    multiSave,
    savings,
    total: subtotal - savings,
    hint: nextTier(pieceCount, cat.MULTIBUY),
    dropped,
  };
}
