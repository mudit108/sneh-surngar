// Copy and config checks. Run: node scripts/check.mjs
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { DESIGNS, BOXES, MULTIBUY, DELIVERY, METALS, STONES, TYPES, photosOf } from '../js/data.js';
import { SAMPLE_REVIEWS } from '../js/reviews.js';

const files = ['index.html', 'js/data.js', 'js/main.js', 'js/builder.js', 'js/bagui.js', 'js/shop.js', 'js/order.js', 'js/detail.js', 'js/shuffle.js', 'js/festive.js', 'js/reviews.js'];
const text = files.map((f) => [f, readFileSync(f, 'utf8')]);
const problems = [];

for (const [f, t] of text) {
  if (t.includes('—')) problems.push(`${f}: em-dash found`);
  if (/real gold|18\s?k|24\s?k|\bsolid gold\b/i.test(t)) problems.push(`${f}: claims real gold`);
  // "diamond" is only allowed as "American diamond"
  for (const m of t.matchAll(/(.{0,10})diamond/gi)) {
    if (!/American\s$/i.test(m[1])) problems.push(`${f}: "diamond" without "American": ${m[0]}`);
  }
}
const data = readFileSync('js/data.js', 'utf8');
if (!/export const PHONE = '\d{10,13}'/.test(data)) problems.push('js/data.js: PHONE missing or malformed');

for (const d of DESIGNS) {
  if (!Number.isInteger(d.price) || d.price <= 0) problems.push(`js/data.js: ${d.id} has no valid price`);
  if (!METALS[d.metal] || !STONES[d.stone]) problems.push(`js/data.js: ${d.id} has an unknown metal or stone`);
  if (!TYPES.some((t) => t.key === d.type)) problems.push(`js/data.js: ${d.id} has an unknown type`);
  if (!d.style) problems.push(`js/data.js: ${d.id} has no 3D style`);
  if (!(d.photos >= 1)) problems.push(`js/data.js: ${d.id} has no real photos`);
  for (const p of photosOf(d)) {
    for (const f of [p.src, p.small]) if (!existsSync(f)) problems.push(`${d.id}: missing photo ${f}`);
  }
}
if (new Set(DESIGNS.map((d) => d.id)).size !== DESIGNS.length) problems.push('js/data.js: design ids are not unique');
// Every style must have a 3D builder in the STYLES registry (jewels.js imports three, so read it as text).
const registry = readFileSync('js/jewels.js', 'utf8').match(/export const STYLES = \{([\s\S]*?)\};/)?.[1] ?? '';
const styles = new Set([...registry.matchAll(/(\w+): make\w+/g)].map((m) => m[1]));
for (const d of DESIGNS) if (!styles.has(d.style)) problems.push(`js/jewels.js: no 3D builder for style "${d.style}" (${d.id})`);
for (const b of BOXES) {
  if (!(b.fee >= 0) || ![2, 3, 4].includes(b.size)) problems.push(`js/data.js: box ${b.key} is malformed`);
}
for (const t of MULTIBUY) {
  if (!(t.off > 0 && t.off < 1) || !(t.min >= 2)) problems.push(`js/data.js: multi-buy tier ${t.min} is malformed`);
}
if (!(DELIVERY.fee >= 0 && DELIVERY.freeFrom > 0 && DELIVERY.city)) {
  problems.push('js/data.js: DELIVERY is malformed');
}
// Sample reviews are for the test site only: main must carry real reviews (or none).
const branch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
if (SAMPLE_REVIEWS && branch === 'main') problems.push('js/reviews.js: SAMPLE_REVIEWS is true on main. Add the real reviews and set it to false first.');
try {
  execSync('node --test tests/*.test.mjs', { stdio: 'pipe' });
} catch (e) {
  problems.push(`tests failed:\n${e.stdout}`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('check ok');
