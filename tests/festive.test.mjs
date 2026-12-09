// Run: node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceBag, checkCode, festiveOn, codeHash } from '../js/pricing.js';
import { emptyBag, setCode, sanitize, addItem } from '../js/cart.js';
import { orderMessage } from '../js/order.js';
import { FESTIVE as LIVE_FESTIVE } from '../js/data.js';

const FESTIVE = { codeHash: codeHash('XMAS26'), off: 0.15, from: '2026-12-01T00:00:00+05:30', until: '2027-01-02T00:00:00+05:30' };
const cat = {
  DESIGNS: [
    { id: 'a', name: 'A', type: 'ring', price: 400 },
    { id: 'b', name: 'B', type: 'necklace', price: 800 },
  ],
  BOXES: [{ key: 'jodi', name: 'Jodi', size: 2, fee: 149 }],
  MULTIBUY: [{ min: 4, off: 0.4 }, { min: 3, off: 0.2 }, { min: 2, off: 0.1 }],
  DELIVERY: { fee: 150, freeFrom: 1000, city: 'Surat' },
  FESTIVE,
};
const XMAS = new Date('2026-12-25T12:00:00+05:30');
const LATE = new Date('2027-01-02T00:00:01+05:30');
const EARLY = new Date('2026-11-30T23:59:00+05:30');

test('the festive season runs from its start until its end, then switches itself off', () => {
  assert.equal(festiveOn(FESTIVE, XMAS), true);
  assert.equal(festiveOn(FESTIVE, new Date('2027-01-01T23:59:00+05:30')), true);
  assert.equal(festiveOn(FESTIVE, LATE), false);
  assert.equal(festiveOn(FESTIVE, EARLY), false);
  assert.equal(festiveOn(undefined, XMAS), false);
});

test('the code is checked without caring about case or spaces', () => {
  assert.equal(checkCode(' xmas26 ', FESTIVE, XMAS), 'ok');
  assert.equal(checkCode('XMAS27', FESTIVE, XMAS), 'bad');
  assert.equal(checkCode('', FESTIVE, XMAS), 'none');
  assert.equal(checkCode('XMAS26', FESTIVE, LATE), 'off');
});

test('one piece with the code takes 15% off', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 1 }], boxes: [], code: 'XMAS26' }, cat, XMAS);
  assert.equal(r.codeStatus, 'ok');
  assert.equal(r.festSave, 60);
  assert.equal(r.goods, 340);
  assert.equal(r.total, 490);
  assert.equal(r.savings, 60);
});

test('the code takes an extra 15% after multi-buy and free delivery is checked after both', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 5 }], boxes: [], code: 'xmas26' }, cat, XMAS);
  assert.equal(r.multiSave, 800); // 40% of 2000
  assert.equal(r.festSave, 180); // 15% of 1200
  assert.equal(r.goods, 1020);
  assert.equal(r.delivery, 0);
  assert.equal(r.savings, 980);
  assert.equal(r.total, 1020);
});

test('gift box packaging is never discounted by the code', () => {
  const box = { uid: 'x', box: 'jodi', pieces: ['a', 'b'], colour: 'ivory', ribbon: 'burgundy', to: '', note: '' };
  const r = priceBag({ items: [], boxes: [box], code: 'XMAS26' }, cat, XMAS);
  assert.equal(r.multiSave, 120);
  assert.equal(r.festSave, 162); // 15% of 1080
  assert.equal(r.goods, 1200 + 149 - 120 - 162);
});

test('a wrong code or a code after the season saves nothing', () => {
  const bag = { items: [{ id: 'a', qty: 1 }], boxes: [] };
  const wrong = priceBag({ ...bag, code: 'HELLO' }, cat, XMAS);
  assert.equal(wrong.codeStatus, 'bad');
  assert.equal(wrong.festSave, 0);
  assert.equal(wrong.total, 550);
  const late = priceBag({ ...bag, code: 'XMAS26' }, cat, LATE);
  assert.equal(late.codeStatus, 'off');
  assert.equal(late.festSave, 0);
});

test('setCode cleans the code and keeps the old bag unchanged', () => {
  const a = addItem(emptyBag(), 'aarohi');
  const b = setCode(a, '  xmas-26!! ');
  assert.equal(a.code, '');
  assert.equal(b.code, 'XMAS26');
  assert.equal(setCode(b, 'x'.repeat(50)).code.length, 20);
  assert.equal(sanitize(JSON.stringify(b)).code, 'XMAS26');
  assert.equal(sanitize(JSON.stringify({ items: [], code: 42 })).code, '');
});

test('the WhatsApp order names the festive code and its saving', () => {
  const r = priceBag({ items: [{ id: 'a', qty: 1 }], boxes: [], code: 'XMAS26' }, cat, XMAS);
  const msg = orderMessage(r);
  assert.match(msg, /Festive code XMAS26, extra 15% off: -₹60/);
});

test('the live festive offer is well formed', () => {
  assert.match(LIVE_FESTIVE.codeHash, /^[0-9a-f]{14}$/);
  assert.equal(LIVE_FESTIVE.code, undefined, 'keep the code itself out of data.js');
  assert.ok(LIVE_FESTIVE.off > 0 && LIVE_FESTIVE.off < 1);
  assert.ok(new Date(LIVE_FESTIVE.from) < new Date(LIVE_FESTIVE.until));
});

test('every Christmas pick is a real piece in the shop', async () => {
  const { DESIGNS } = await import('../js/data.js');
  const ids = new Set(DESIGNS.map((d) => d.id));
  assert.ok(LIVE_FESTIVE.picks.length > 0);
  for (const id of LIVE_FESTIVE.picks) assert.ok(ids.has(id), `${id} is not in DESIGNS`);
});

test('the code is checked by its hash, in any case and spacing', () => {
  assert.equal(codeHash('XMAS26'), codeHash(' xmas-26 '));
  assert.notEqual(codeHash('XMAS26'), codeHash('XMAS27'));
  assert.match(codeHash('XMAS26'), /^[0-9a-f]{14}$/);
  const XMAS = new Date('2026-12-20T12:00:00+05:30');
  assert.equal(checkCode('xmas26', FESTIVE, XMAS), 'ok');
  assert.equal(checkCode('XMAS27', FESTIVE, XMAS), 'bad');
});
