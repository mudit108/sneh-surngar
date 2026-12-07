// Single source of truth for brand data. Replace PHONE with the real WhatsApp number.
export const BRAND = 'Sneh Surngar';
export const PHONE = '919999999999';
export const PHONE_SHOW = '+91 99999 99999';

export const METALS = {
  gold: { label: 'Gold tone', color: 0xd9b25f, css: '#d9b25f' },
  rose: { label: 'Rose gold tone', color: 0xe3a38f, css: '#e3a38f' },
  silver: { label: 'Silver tone', color: 0xe4e8ee, css: '#e4e8ee' },
};

export const STONES = {
  clear: { label: 'American diamond', color: 0xffffff, css: '#f4f6fa' },
  ruby: { label: 'Ruby red', color: 0xd01a3c, css: '#d01a3c' },
  emerald: { label: 'Emerald green', color: 0x0f9d63, css: '#0f9d63' },
  sapphire: { label: 'Sapphire blue', color: 0x2a4fd6, css: '#2a4fd6' },
};

export const TYPES = [
  { key: 'ring', label: 'Rings', one: 'ring' },
  { key: 'necklace', label: 'Necklaces', one: 'necklace' },
  { key: 'earrings', label: 'Earrings', one: 'pair of earrings' },
  { key: 'bracelet', label: 'Bracelets', one: 'bracelet' },
];

export const DESIGNS = [
  { name: 'Aarohi Solitaire', type: 'ring', metal: 'gold', stone: 'clear', line: 'One bright stone in a warm gold tone band.' },
  { name: 'Rubaiyat Ring', type: 'ring', metal: 'rose', stone: 'ruby', line: 'A deep red stone on rose gold tone.' },
  { name: 'Moti Mala', type: 'necklace', metal: 'gold', stone: 'clear', line: 'Pearl beads with a sparkling drop.' },
  { name: 'Noor Pendant', type: 'necklace', metal: 'silver', stone: 'sapphire', line: 'A blue drop on a fine silver tone chain.' },
  { name: 'Jhilmil Drops', type: 'earrings', metal: 'gold', stone: 'emerald', line: 'Green drops that move with you.' },
  { name: 'Chandni Studs', type: 'earrings', metal: 'silver', stone: 'clear', line: 'Moonlight studs for every day.' },
  { name: 'Tara Line', type: 'bracelet', metal: 'silver', stone: 'clear', line: 'A full line of sparkle around the wrist.' },
  { name: 'Gulab Cuff', type: 'bracelet', metal: 'rose', stone: 'ruby', line: 'Rose gold tone with red stones.' },
];

// Story stages: [label, start progress]
export const STAGES = [
  ['Sketch', 0],
  ['Mould', 0.18],
  ['Plating', 0.34],
  ['Setting', 0.5],
  ['Finish', 0.66],
  ['Yours', 0.8],
];

export const waLink = (text) =>
  `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
