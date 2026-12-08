// Run: node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyBag, addItem, setQty, removeItem, addBox, removeBox, sanitize } from '../js/cart.js';
import { orderMessage } from '../js/order.js';
import { priceBag } from '../js/pricing.js';
import { DESIGNS, BOXES } from '../js/data.js';

const giftBox = (over = {}) => ({
  uid: 'b1', box: 'jodi', pieces: ['aarohi', 'chandni'], colour: 'ivory', ribbon: 'champagne', to: 'Priya', note: 'Happy birthday', ...over,
});

test('adding the same piece twice raises its quantity and leaves the old bag untouched', () => {
  const a = emptyBag();
  const b = addItem(a, 'aarohi');
  const c = addItem(b, 'aarohi');
  assert.deepEqual(a.items, []);
  assert.deepEqual(b.items, [{ id: 'aarohi', qty: 1 }]);
  assert.deepEqual(c.items, [{ id: 'aarohi', qty: 2 }]);
});

test('quantity is capped at 20 and setting it to 0 removes the piece', () => {
  const b = setQty(addItem(emptyBag(), 'tara'), 'tara', 50);
  assert.equal(b.items[0].qty, 20);
  assert.deepEqual(setQty(b, 'tara', 0).items, []);
  assert.deepEqual(removeItem(b, 'tara').items, []);
});

test('gift boxes are added and removed by their id', () => {
  const b = addBox(emptyBag(), giftBox());
  assert.equal(b.boxes.length, 1);
  assert.deepEqual(removeBox(b, 'b1').boxes, []);
});

test('sanitize keeps a good saved bag and drops anything broken or unknown', () => {
  const raw = {
    items: [{ id: 'aarohi', qty: 2 }, { id: 'nope', qty: 1 }, { id: 'tara', qty: 'x' }, 'junk'],
    boxes: [
      giftBox(),
      giftBox({ uid: 'b2', box: 'mystery' }),
      giftBox({ uid: 'b3', pieces: ['aarohi'] }),
      giftBox({ uid: 'b4', colour: 'purple', ribbon: 'plaid', note: 'x'.repeat(200), to: '<b>Asha</b>' }),
    ],
  };
  const b = sanitize(raw, { DESIGNS, BOXES });
  assert.deepEqual(b.items, [{ id: 'aarohi', qty: 2 }]);
  assert.deepEqual(b.boxes.map((x) => x.uid), ['b1', 'b4']);
  const b4 = b.boxes[1];
  assert.equal(b4.colour, 'ivory');
  assert.equal(b4.ribbon, 'burgundy');
  assert.equal(b4.note.length, 60);
  assert.equal(b4.to, '<b>Asha</b>'.slice(0, 24));
  assert.deepEqual(sanitize(null, { DESIGNS, BOXES }), emptyBag());
  assert.deepEqual(sanitize('{bad json', { DESIGNS, BOXES }), emptyBag());
});

test('the WhatsApp order lists every piece, the box details, the savings and the total', () => {
  const bag = addBox(addItem(emptyBag(), 'moti'), giftBox());
  const priced = priceBag(bag);
  const msg = orderMessage(priced);
  assert.match(msg, /Moti Mala/);
  assert.match(msg, /Jodi gift box/);
  assert.match(msg, /Aarohi Solitaire/);
  assert.match(msg, /Chandni Studs/);
  assert.match(msg, /Blush ivory box, Champagne satin ribbon/);
  assert.match(msg, /For: Priya/);
  assert.match(msg, /Message: "Happy birthday"/);
  assert.match(msg, /Multi-buy 20% off/); // 2 box pieces + 1 loose piece
  assert.match(msg, /Deliver to: Outside Surat/);
  assert.match(msg, /Delivery: (Free|₹150)/);
  assert.ok(msg.includes(`Total: ₹${priced.total.toLocaleString('en-IN')}`));
  assert.ok(!msg.includes('—'));
});

test('the order mentions the multi-buy discount once it applies', () => {
  const bag = setQty(addItem(emptyBag(), 'chandni'), 'chandni', 5);
  const msg = orderMessage(priceBag(bag));
  assert.match(msg, /Multi-buy 40% off/);
});
