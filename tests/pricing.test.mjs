// Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceBag, boxQuote, formatINR, nextTier } from '../js/pricing.js';

// A small fixed catalogue so the tests do not move when shop prices change.
const cat = {
  DESIGNS: [
    { id: 'a', name: 'A', type: 'ring', price: 400 },
    { id: 'b', name: 'B', type: 'necklace', price: 800 },
    { id: 'c', name: 'C', type: 'earrings', price: 500 },
    { id: 'd', name: 'D', type: 'bracelet', price: 600 },
  ],
  BOXES: [
    { key: 'jodi', name: 'Jodi', size: 2, off: 0.1, fee: 149 },
    { key: 'trio', name: 'Trio', size: 3, off: 0.15, fee: 149 },
    { key: 'khazana', name: 'Khazana', size: 4, off: 0.2, fee: 0 },
  ],
  MULTIBUY: [{ min: 8, off: 0.1 }, { min: 5, off: 0.05 }],
};
const box = (key, pieces) => ({ uid: key + pieces.join(''), box: key, pieces, colour: 'ivory', ribbon: 'burgundy', to: '', note: '' });

test('empty bag costs nothing and hints at the first multi-buy tier', () => {
  const r = priceBag({ items: [], boxes: [] }, cat);
  assert.equal(r.total, 0);
  assert.equal(r.pieceCount, 0);
  assert.deepEqual(r.hint, { need: 5, off: 0.05 });
});

test('single pieces are charged at full price', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 2 }, { id: 'b', qty: 1 }], boxes: [] }, cat);
  assert.equal(r.subtotal, 1600);
  assert.equal(r.savings, 0);
  assert.equal(r.total, 1600);
  assert.equal(r.pieceCount, 3);
  assert.equal(r.lines[0].total, 800);
});

test('a Jodi box takes 10% off its pieces and adds the box fee', () => {
  const r = priceBag({ items: [], boxes: [box('jodi', ['a', 'b'])] }, cat);
  const line = r.lines[0];
  assert.equal(line.piecesFull, 1200);
  assert.equal(line.boxSave, 120);
  assert.equal(line.fee, 149);
  assert.equal(line.total, 1229);
  assert.equal(r.total, 1229);
  assert.equal(r.savings, 120);
});

test('a Trio box takes 15% off and a Khazana box 20% with free packaging', () => {
  const trio = priceBag({ items: [], boxes: [box('trio', ['a', 'b', 'c'])] }, cat);
  assert.equal(trio.lines[0].boxSave, 255); // 15% of 1700
  assert.equal(trio.total, 1700 - 255 + 149);
  const kh = priceBag({ items: [], boxes: [box('khazana', ['a', 'b', 'c', 'd'])] }, cat);
  assert.equal(kh.lines[0].boxSave, 460); // 20% of 2300
  assert.equal(kh.lines[0].fee, 0);
  assert.equal(kh.total, 1840);
});

test('5 pieces unlock 5% off everything, applied after the box discount and not on the box fee', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 3 }], boxes: [box('jodi', ['b', 'c'])] }, cat);
  assert.equal(r.pieceCount, 5);
  assert.equal(r.multiOff, 0.05);
  // pieces after box discount: 1200 + (1300 - 130) = 2370, 5% = 118.5 -> 119
  assert.equal(r.multiSave, 119);
  assert.equal(r.total, 1200 + 1300 + 149 - 130 - 119);
  assert.deepEqual(r.hint, { need: 3, off: 0.1 });
});

test('8 pieces unlock 10% and there is no further hint', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 4 }], boxes: [box('khazana', ['a', 'b', 'c', 'd'])] }, cat);
  assert.equal(r.pieceCount, 8);
  assert.equal(r.multiOff, 0.1);
  assert.equal(r.multiSave, Math.round((1600 + 2300 - 460) * 0.1));
  assert.equal(r.hint, null);
});

test('unknown pieces and incomplete boxes are left out of the total', () => {
  const r = priceBag({ items: [{ id: 'gone', qty: 1 }, { id: 'a', qty: 1 }], boxes: [box('trio', ['a', 'b'])] }, cat);
  assert.equal(r.total, 400);
  assert.equal(r.pieceCount, 1);
  assert.equal(r.dropped, 2);
});

test('quantities are whole numbers from 1 to 20', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 0 }, { id: 'b', qty: 2.7 }, { id: 'c', qty: 99 }], boxes: [] }, cat);
  assert.equal(r.lines.length, 2);
  assert.equal(r.lines[0].qty, 2);
  assert.equal(r.lines[1].qty, 20);
});

test('boxQuote prices a box being built, filled or not', () => {
  const q = boxQuote('trio', ['a', null, 'c'], cat);
  assert.equal(q.filled, 2);
  assert.equal(q.size, 3);
  assert.equal(q.piecesFull, 900);
  assert.equal(q.boxSave, 135);
  assert.equal(q.total, 900 - 135 + 149);
  assert.equal(q.complete, false);
});

test('nextTier finds the next multi-buy step', () => {
  assert.deepEqual(nextTier(0, cat.MULTIBUY), { need: 5, off: 0.05 });
  assert.deepEqual(nextTier(6, cat.MULTIBUY), { need: 2, off: 0.1 });
  assert.equal(nextTier(9, cat.MULTIBUY), null);
});

test('rupees are written the Indian way', () => {
  assert.equal(formatINR(1299), '₹1,299');
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.equal(formatINR(0), '₹0');
});
