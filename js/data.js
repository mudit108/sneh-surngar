// Single source of truth for brand data. Replace PHONE with the real WhatsApp number.
export const BRAND = 'Sneh Shringar';
export const PHONE = '919999999999';
export const PHONE_SHOW = '+91 99999 99999';

export const METALS = {
  gold: { label: 'Gold tone', color: 0xe2c592, css: '#e2c592' },
  rose: { label: 'Rose gold tone', color: 0xe3a38f, css: '#e3a38f' },
  silver: { label: 'Silver tone', color: 0xe4e8ee, css: '#e4e8ee' },
};

export const STONES = {
  clear: { label: 'American diamond', color: 0xffffff, css: '#f4f6fa' },
  ruby: { label: 'Ruby red', color: 0xa8102c, css: '#a8102c' },
  emerald: { label: 'Emerald green', color: 0x0f9d63, css: '#0f9d63' },
  sapphire: { label: 'Sapphire blue', color: 0x2a4fd6, css: '#2a4fd6' },
  smoky: { label: 'Smoky brown stone', color: 0x4a2216, css: '#5a2e1e' },
  pink: { label: 'Pink stone', color: 0xf0a3c0, css: '#f0a3c0' },
  enamel: { label: 'Painted enamel', color: 0xd9577a, css: '#d9577a' },
  pearl: { label: 'Faux pearl', color: 0xf4ece0, css: '#f4ece0' },
  none: { label: '', color: 0xffffff, css: '' },
};

export const TYPES = [
  { key: 'ring', label: 'Rings', one: 'ring' },
  { key: 'necklace', label: 'Necklaces', one: 'necklace' },
  { key: 'earrings', label: 'Earrings', one: 'pair of earrings' },
  { key: 'bracelet', label: 'Bracelets', one: 'bracelet' },
];

// The real pieces, shot in our studio. Prices are sample prices in rupees: edit them here, nowhere else.
// style: which 3D builder draws it. photos: how many real photos it has (img/p/<id>-<n>.webp).
// finish: optional text in place of "metal, stone" for pieces that are not metal with a stone.
export const DESIGNS = [
  { id: 'trikon', name: 'Trikon Pendant', type: 'necklace', style: 'trikon', metal: 'gold', stone: 'clear', price: 749, photos: 2, line: 'An open triangle lined with American diamond stones, a small bow on top.' },
  { id: 'teendil', name: 'Teen Dil Charms', type: 'necklace', style: 'hearts', metal: 'gold', stone: 'emerald', price: 699, photos: 1, line: 'Three green heart charms on gold tone rings and a fine chain.' },
  { id: 'kahwa', name: 'Kahwa Pendant', type: 'necklace', style: 'beads', metal: 'gold', stone: 'smoky', price: 649, photos: 2, line: 'Gold tone beads and an oval smoky brown stone on a fine chain.' },
  { id: 'titli', name: 'Titli Charm Pendant', type: 'necklace', style: 'titli', metal: 'gold', stone: 'clear', price: 699, photos: 2, line: 'A flower and a butterfly in American diamond stones on a beaded chain.' },
  { id: 'patti', name: 'Patti Lariat', type: 'necklace', style: 'lariat', metal: 'gold', stone: 'emerald', price: 599, photos: 2, line: 'A soft gold tone lariat that ends in two leaf drops with green stones.' },
  { id: 'belpanna', name: 'Bel Panna Pendant', type: 'necklace', style: 'vine', metal: 'gold', stone: 'emerald', price: 549, photos: 2, line: 'A long vine of leaves with two green baguette stones.' },
  { id: 'belgulabi', name: 'Bel Gulabi Pendant', type: 'necklace', style: 'vine', metal: 'gold', stone: 'pink', price: 549, photos: 1, line: 'The same leafy vine, set with pink stones.' },
  { id: 'sutra', name: 'Sutra Chain', type: 'necklace', style: 'snake', metal: 'gold', stone: 'pink', price: 499, photos: 1, line: 'A smooth flat gold tone chain with a tiny pink flower drop.' },
  { id: 'lehar', name: 'Lehar Earrings', type: 'earrings', style: 'hammered', metal: 'gold', stone: 'none', price: 449, photos: 1, line: 'Bold hammered gold tone studs that catch every light.' },
  { id: 'chaarjodi', name: 'Chaar Jodi Set', type: 'earrings', style: 'set4', metal: 'gold', stone: 'pearl', price: 499, photos: 1, line: 'Four pairs on one card: sparkling studs, gold hoops and bow drops with pearl hearts.' },
  { id: 'laal', name: 'Laal Chaukor Drops', type: 'earrings', style: 'squaredrop', metal: 'gold', stone: 'ruby', price: 399, photos: 1, line: 'Square deep red stones on small hoops.' },
  { id: 'rang', name: 'Rang Studs', type: 'earrings', style: 'enamelstud', metal: 'gold', stone: 'enamel', price: 249, finish: 'Gold tone, painted enamel', photos: 1, line: 'Painted enamel studs in soft colours. Tell us your pick on WhatsApp.' },
  { id: 'aarohi', name: 'Aarohi Rings', type: 'ring', style: 'solitaire', metal: 'silver', stone: 'clear', price: 349, photos: 2, line: 'Adjustable silver tone rings with American diamond stones.' },
  { id: 'tara', name: 'Tara Line', type: 'bracelet', style: 'tennis', metal: 'silver', stone: 'clear', price: 649, photos: 2, line: 'A full line of sparkle around the wrist.' },
  { id: 'titlibangle', name: 'Ginkgo Leaf Bangle', type: 'bracelet', style: 'titlibangle', metal: 'gold', stone: 'clear', price: 699, photos: 2, line: 'An open gold tone bangle lined with American diamonds, a ginkgo leaf at each end.' },
  { id: 'gulabi', name: 'Gulabi Meena Bangle', type: 'bracelet', style: 'meena', metal: 'gold', stone: 'enamel', price: 549, finish: 'Cream enamel, pink roses', photos: 2, line: 'A cream enamel bangle painted with pink roses.' },
  { id: 'kada', name: 'Sona Kada', type: 'bracelet', style: 'kada', metal: 'gold', stone: 'none', price: 599, photos: 1, line: 'A smooth gold tone kada with small screw details.' },
  { id: 'chaukor', name: 'Chaukor Bangle Pair', type: 'bracelet', style: 'chaukor', metal: 'gold', stone: 'none', price: 499, finish: 'Gold tone and ivory', photos: 1, line: 'A soft square gold tone bangle with an ivory hexagon partner.' },
  { id: 'belkangan', name: 'Bel Bracelet', type: 'bracelet', style: 'leafchain', metal: 'gold', stone: 'clear', price: 549, photos: 1, line: 'A slim chain of leaves set with shimmering stones.' },
  { id: 'teenlady', name: 'Teen Lady Set', type: 'bracelet', style: 'threechain', metal: 'gold', stone: 'clear', price: 449, photos: 1, line: 'Three fine bracelets on one card: a coin, a stone line and a sparkle chain.' },
];

// Photo paths for a design: [{ src, small }] in display order.
export const photosOf = (d) => Array.from({ length: d.photos || 0 }, (_, i) => ({
  src: `img/p/${d.id}-${i + 1}.webp`,
  small: `img/p/${d.id}-${i + 1}-sm.webp`,
}));

// Gift boxes. fee = packaging price in rupees. Their pieces count towards multi-buy.
export const BOXES = [
  { key: 'jodi', name: 'Jodi', size: 2, fee: 149, line: 'A slim box with a drawer that slides out on a silk tassel.' },
  { key: 'trio', name: 'Trio', size: 3, fee: 149, line: 'A round hatbox with a lift-off lid and a satin bow.' },
  { key: 'khazana', name: 'Khazana', size: 4, fee: 0, line: 'Our four-tray treasure box with a mirror in the lid.' },
];

export const BOX_COLOURS = {
  ivory: { label: 'Blush ivory', color: 0xf6e4dc, css: '#f6e4dc' },
  espresso: { label: 'Espresso', color: 0x3a2318, css: '#4a2e20' },
  burgundy: { label: 'Burgundy', color: 0x5c1424, css: '#6e1f30' },
};

export const RIBBONS = {
  burgundy: { label: 'Burgundy satin', color: 0x5a1222, sheen: 0xd8708a, css: '#6e1f30' },
  champagne: { label: 'Champagne satin', color: 0xc9a670, sheen: 0xfff0d2, css: '#d8bc8a' },
  blush: { label: 'Blush satin', color: 0xd99a9a, sheen: 0xffe0e0, css: '#d99a9a' },
};

// Discount on every piece in the bag (gift box pieces included) by piece count, largest first.
export const MULTIBUY = [
  { min: 4, off: 0.4 },
  { min: 3, off: 0.2 },
  { min: 2, off: 0.1 },
];

// Christmas and New Year offer: an extra `off` after multi-buy for anyone with the code.
// The theme and the code switch themselves on at `from` and off at `until` (India time).
export const FESTIVE = {
  name: 'Christmas and New Year',
  codeHash: '084a7abad70c9b', // the code's fingerprint: codeHash() in pricing.js makes a new one
  off: 0.15,
  from: '2026-12-01T00:00:00+05:30',
  until: '2027-01-02T00:00:00+05:30',
  lastDay: '1 Jan',
  newYear: 2027,
  // Shop cards that wear a small Christmas pick tag while the offer runs.
  picks: ['trikon', 'titli', 'teendil', 'aarohi', 'titlibangle', 'chaarjodi'],
};

// Delivery charge in rupees, waived in Surat and on orders of freeFrom or more after discount.
export const DELIVERY = { fee: 150, freeFrom: 1000, city: 'Surat' };

export const NOTE_MAX = 60;
export const NAME_MAX = 24;

// Story stages: [label, start progress]
export const STAGES = [
  ['Sketch', 0],
  ['Mould and plate', 0.18],
  ['Set and shine', 0.42],
  ['Yours', 0.64],
];

export const waLink = (text) =>
  `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
