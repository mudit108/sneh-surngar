// Writes the WhatsApp order message from a priced bag (see pricing.js).
import { BRAND, TYPES, BOX_COLOURS, RIBBONS, DELIVERY } from './data.js';
import { formatINR } from './pricing.js';

const typeName = (key) => {
  const t = TYPES.find((x) => x.key === key);
  return t ? t.label.replace(/s$/, '') : key;
};
const pct = (off) => `${Math.round(off * 100)}%`;

function boxLines(line, n) {
  const out = [`${n}. ${line.box.name} gift box (${line.size} pieces) = ${formatINR(line.total)}`];
  line.pieces.forEach((d) => out.push(`   - ${d.name} (${typeName(d.type)}) ${formatINR(d.price)}`));
  out.push(`   ${BOX_COLOURS[line.colour]?.label ?? line.colour} box, ${RIBBONS[line.ribbon]?.label ?? line.ribbon} ribbon`);
  out.push(`   Pieces ${formatINR(line.piecesFull)}, packaging ${line.fee ? formatINR(line.fee) : 'free'}`);
  if (line.to) out.push(`   For: ${line.to}`);
  if (line.note) out.push(`   Message: "${line.note}"`);
  return out;
}

export function orderMessage(priced) {
  const out = [`Hi ${BRAND}, I would like to order:`, ''];
  priced.lines.forEach((line, i) => {
    if (line.kind === 'item') {
      out.push(`${i + 1}. ${line.design.name} (${typeName(line.design.type)}) x${line.qty} = ${formatINR(line.total)}`);
    } else {
      out.push(...boxLines(line, i + 1));
    }
  });
  out.push('', `Pieces: ${priced.pieceCount}`, `Subtotal: ${formatINR(priced.subtotal)}`);
  if (priced.multiSave) out.push(`Multi-buy ${pct(priced.multiOff)} off: -${formatINR(priced.multiSave)}`);
  if (priced.festSave) out.push(`Festive code ${priced.code}, extra ${pct(priced.festOff)} off: -${formatINR(priced.festSave)}`);
  out.push(`Deliver to: ${priced.surat ? DELIVERY.city : `Outside ${DELIVERY.city}`}`);
  out.push(`Delivery: ${priced.delivery ? formatINR(priced.delivery) : 'Free'}`);
  out.push(`Total: ${formatINR(priced.total)}`, '', 'Please confirm availability and my address. Thank you!');
  return out.join('\n');
}
