// Run: node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summary, REVIEWS, reviewsOf } from '../js/reviews.js';
import { DESIGNS } from '../js/data.js';

const r = (stars, extra = {}) => ({ stars, ...extra });

test('a piece with no reviews has a count of 0 and no average', () => {
  assert.deepEqual(summary([]), { count: 0, avg: 0, dist: [0, 0, 0, 0, 0] });
  assert.deepEqual(summary(undefined), { count: 0, avg: 0, dist: [0, 0, 0, 0, 0] });
});

test('the average is rounded to one decimal and the count is the number of reviews', () => {
  const s = summary([r(5), r(4), r(4), r(4)]);
  assert.equal(s.count, 4);
  assert.equal(s.avg, 4.3); // 4.25 rounds up
  assert.deepEqual(s.dist, [0, 0, 0, 3, 1]); // index 0 = 1 star ... index 4 = 5 stars
});

test('reviews with stars outside 1 to 5 or not whole are ignored', () => {
  const s = summary([r(5), r(0), r(6), r(3.5), r('4'), null]);
  assert.equal(s.count, 1);
  assert.equal(s.avg, 5);
});

test('every review belongs to a real piece and has whole stars from 1 to 5', () => {
  const ids = new Set(DESIGNS.map((d) => d.id));
  for (const [id, list] of Object.entries(REVIEWS)) {
    assert.ok(ids.has(id), `${id} is not a piece in the shop`);
    for (const rev of list) assert.ok(Number.isInteger(rev.stars) && rev.stars >= 1 && rev.stars <= 5, `${id}: bad stars ${rev.stars}`);
  }
});

test('reviewsOf lists the newest written reviews first', () => {
  const list = reviewsOf('x', { x: [r(4, { text: 'Old', date: '2026-10' }), r(5), r(3, { text: 'New', date: '2026-12' })] });
  assert.deepEqual(list.map((v) => v.text), ['New', 'Old']);
});
