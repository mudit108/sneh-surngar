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
    { id: 'e', name: 'E', type: 'ring', price: 300 },
  ],
  BOXES: [
    { key: 'jodi', name: 'Jodi', size: 2, fee: 149 },
    { key: 'trio', name: 'Trio', size: 3, fee: 149 },
    { key: 'khazana', name: 'Khazana', size: 4, fee: 0 },
  ],
  MULTIBUY: [{ min: 4, off: 0.4 }, { min: 3, off: 0.2 }, { min: 2, off: 0.1 }],
  DELIVERY: { fee: 150, freeFrom: 1000 },
};
const box = (key, pieces) => ({ uid: key + pieces.join(''), box: key, pieces, colour: 'ivory', ribbon: 'burgundy', to: '', note: '' });

test('empty bag costs nothing, has no delivery charge and hints at the first multi-buy tier', () => {
  const r = priceBag({ items: [], boxes: [] }, cat);
  assert.equal(r.total, 0);
  assert.equal(r.delivery, 0);
  assert.deepEqual(r.hint, { need: 2, off: 0.1 });
});

test('one piece under 1000 is full price plus 150 delivery', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 1 }], boxes: [] }, cat);
  assert.equal(r.subtotal, 400);
  assert.equal(r.multiSave, 0);
  assert.equal(r.delivery, 150);
  assert.equal(r.deliveryNeed, 600);
  assert.equal(r.total, 550);
});

test('delivery in Surat is always free', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 1 }], boxes: [], surat: true }, cat);
  assert.equal(r.delivery, 0);
  assert.equal(r.deliveryFree, 'surat');
  assert.equal(r.total, 400);
});

test('2 pieces take 10% off', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 2 }], boxes: [] }, cat);
  assert.equal(r.multiOff, 0.1);
  assert.equal(r.multiSave, 80);
  assert.equal(r.delivery, 150); // 720 is under 1000
  assert.equal(r.total, 870);
});

test('3 pieces take 20% off and the 1000 threshold is checked after the discount', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 1 }, { id: 'b', qty: 1 }, { id: 'e', qty: 1 }], boxes: [] }, cat);
  assert.equal(r.multiOff, 0.2);
  assert.equal(r.multiSave, 300); // 20% of 1500
  assert.equal(r.delivery, 0); // 1200 is over 1000
  assert.equal(r.deliveryFree, 'over');
  assert.equal(r.total, 1200);
  assert.deepEqual(r.hint, { need: 1, off: 0.4 });
});

test('4 or more pieces take 40% off and there is no further hint', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 5 }], boxes: [] }, cat);
  assert.equal(r.multiOff, 0.4);
  assert.equal(r.multiSave, 800);
  assert.equal(r.hint, null);
});

test('gift box pieces count towards multi-buy; packaging is charged but never discounted', () => {
  const r = priceBag({ items: [], boxes: [box('jodi', ['a', 'b'])] }, cat);
  const line = r.lines[0];
  assert.equal(line.piecesFull, 1200);
  assert.equal(line.fee, 149);
  assert.equal(line.total, 1349);
  assert.equal(r.multiSave, 120); // 10% of 1200, not of the box fee
  assert.equal(r.total, 1229);
  const kh = priceBag({ items: [], boxes: [box('khazana', ['a', 'b', 'c', 'd'])] }, cat);
  assert.equal(kh.multiSave, 920); // 40% of 2300
  assert.equal(kh.fees, 0);
  assert.equal(kh.total, 1380);
});

test('a box and loose pieces share one multi-buy tier', () => {
  const r = priceBag({ items: [{ id: 'e', qty: 1 }], boxes: [box('jodi', ['a', 'c'])] }, cat);
  assert.equal(r.pieceCount, 3);
  assert.equal(r.multiSave, Math.round(1200 * 0.2));
});

test('unknown pieces and incomplete boxes are left out of the total', () => {
  const r = priceBag({ items: [{ id: 'gone', qty: 1 }, { id: 'a', qty: 1 }], boxes: [box('trio', ['a', 'b'])] }, cat);
  assert.equal(r.subtotal, 400);
  assert.equal(r.pieceCount, 1);
  assert.equal(r.dropped, 2);
});

test('quantities are whole numbers from 1 to 20', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 0 }, { id: 'b', qty: 2.7 }, { id: 'c', qty: 99 }], boxes: [] }, cat);
  assert.equal(r.lines.length, 2);
  assert.equal(r.lines[0].qty, 2);
  assert.equal(r.lines[1].qty, 20);
});

test('boxQuote prices a box being built at the multi-buy rate for its size', () => {
  const q = boxQuote('trio', ['a', null, 'c'], cat);
  assert.equal(q.filled, 2);
  assert.equal(q.piecesFull, 900);
  assert.equal(q.off, 0.2);
  assert.equal(q.save, 180);
  assert.equal(q.total, 900 - 180 + 149);
  assert.equal(q.complete, false);
});

test('nextTier finds the next multi-buy step', () => {
  assert.deepEqual(nextTier(0, cat.MULTIBUY), { need: 2, off: 0.1 });
  assert.deepEqual(nextTier(2, cat.MULTIBUY), { need: 1, off: 0.2 });
  assert.equal(nextTier(4, cat.MULTIBUY), null);
});

test('rupees are written the Indian way', () => {
  assert.equal(formatINR(1299), '₹1,299');
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.equal(formatINR(0), '₹0');
});
