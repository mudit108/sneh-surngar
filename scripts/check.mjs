// Copy and config checks. Run: node scripts/check.mjs
import { readFileSync } from 'node:fs';

const files = ['index.html', 'js/data.js', 'js/main.js'];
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

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('check ok');
