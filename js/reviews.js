// Customer reviews, by piece id. The stars and "(N reviews)" on the site are worked out from
// these lists, so add every real review here and nothing else.
// A review: { stars: 1 to 5, name, city, text, date: 'YYYY-MM' }. Only stars is required:
// a rating with no words still counts towards the average.
import { DESIGNS } from './data.js';

// true while REVIEWS holds placeholder text for the test site. check.mjs refuses to put
// sample reviews on main, so the live site only ever shows real ones.
export const SAMPLE_REVIEWS = true;

const REAL = {
  // trikon: [
  //   { stars: 5, name: 'Priya S.', city: 'Surat', text: 'Looks exactly like the photo.', date: '2026-11' },
  //   { stars: 4 },
  // ],
};

const SAMPLE_TEXT = [
  'Sample text: this is where a customer review will go.',
  'Sample text: real reviews from WhatsApp and Instagram will replace this.',
  'Sample text: layout preview only.',
];
const samples = () => Object.fromEntries(DESIGNS.map((d, i) => [d.id,
  SAMPLE_TEXT.map((text, k) => ({ stars: [5, 4, 3, 5, 4][(i + k) % 5], name: 'Sample review', text, date: `2026-${10 + k}` }))]));

export const REVIEWS = SAMPLE_REVIEWS ? samples() : REAL;

const valid = (rev) => rev && Number.isInteger(rev.stars) && rev.stars >= 1 && rev.stars <= 5;

// { count, avg (one decimal, 0 when none), dist: counts for 1 to 5 stars }
export function summary(list) {
  const ok = (Array.isArray(list) ? list : []).filter(valid);
  const dist = [0, 0, 0, 0, 0];
  ok.forEach((rev) => { dist[rev.stars - 1] += 1; });
  const avg = ok.length ? Math.round((ok.reduce((s, rev) => s + rev.stars, 0) / ok.length) * 10 + 1e-9) / 10 : 0;
  return { count: ok.length, avg, dist };
}

// Written reviews for a piece, newest first. Star-only ratings count in summary() but are not listed.
export const reviewsOf = (id, all = REVIEWS) => (all[id] || [])
  .filter((rev) => valid(rev) && typeof rev.text === 'string' && rev.text.trim())
  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

export const summaryOf = (id, all = REVIEWS) => summary(all[id]);

// Gold stars filled to the average; the label is read out by screen readers.
export const starsHTML = (avg) =>
  `<span class="stars" style="--r:${avg}" role="img" aria-label="${avg} out of 5 stars"></span>`;
