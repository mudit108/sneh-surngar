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
  ruby: { label: 'Ruby red', color: 0xd01a3c, css: '#d01a3c' },
  emerald: { label: 'Emerald green', color: 0x0f9d63, css: '#0f9d63' },
  sapphire: { label: 'Sapphire blue', color: 0x2a4fd6, css: '#2a4fd6' },
  smoky: { label: 'Smoky brown stone', color: 0x4a2216, css: '#5a2e1e' },
};

export const TYPES = [
  { key: 'ring', label: 'Rings', one: 'ring' },
  { key: 'necklace', label: 'Necklaces', one: 'necklace' },
  { key: 'earrings', label: 'Earrings', one: 'pair of earrings' },
  { key: 'bracelet', label: 'Bracelets', one: 'bracelet' },
];

// Selected pieces. Prices are sample prices in rupees: edit them here, nowhere else.
export const DESIGNS = [
  { id: 'aarohi', name: 'Aarohi Solitaire', type: 'ring', metal: 'gold', stone: 'clear', price: 449, line: 'One bright stone in a warm gold tone band.' },
  { id: 'rubaiyat', name: 'Rubaiyat Ring', type: 'ring', metal: 'rose', stone: 'ruby', price: 499, line: 'A deep red stone on rose gold tone.' },
  { id: 'neelam', name: 'Neelam Band', type: 'ring', metal: 'silver', stone: 'sapphire', price: 399, line: 'A cool blue stone on a slim silver tone band.' },
  { id: 'moti', name: 'Moti Mala', type: 'necklace', metal: 'gold', stone: 'clear', price: 899, line: 'Pearl beads with a sparkling drop.' },
  { id: 'noor', name: 'Noor Pendant', type: 'necklace', metal: 'silver', stone: 'sapphire', price: 749, line: 'A blue drop on a fine silver tone chain.' },
  { id: 'panna', name: 'Panna Mala', type: 'necklace', metal: 'gold', stone: 'emerald', price: 849, line: 'Pearls with a green drop for festive days.' },
  { id: 'kahwa', name: 'Kahwa Pendant', type: 'necklace', style: 'beads', metal: 'gold', stone: 'smoky', price: 649, line: 'Gold tone beads and an oval smoky brown stone on a fine chain.' },
  { id: 'teendil', name: 'Teen Dil Charms', type: 'necklace', style: 'hearts', metal: 'gold', stone: 'emerald', price: 699, line: 'Three green heart charms on gold tone rings and a fine chain.' },
  { id: 'jhilmil', name: 'Jhilmil Drops', type: 'earrings', metal: 'gold', stone: 'emerald', price: 549, line: 'Green drops that move with you.' },
  { id: 'chandni', name: 'Chandni Studs', type: 'earrings', metal: 'silver', stone: 'clear', price: 349, line: 'Moonlight studs for every day.' },
  { id: 'laali', name: 'Laali Drops', type: 'earrings', metal: 'rose', stone: 'ruby', price: 499, line: 'Small red drops in rose gold tone.' },
  { id: 'tara', name: 'Tara Line', type: 'bracelet', metal: 'silver', stone: 'clear', price: 649, line: 'A full line of sparkle around the wrist.' },
  { id: 'gulab', name: 'Gulab Cuff', type: 'bracelet', metal: 'rose', stone: 'ruby', price: 699, line: 'Rose gold tone with red stones.' },
  { id: 'sona', name: 'Sona Bangle', type: 'bracelet', metal: 'gold', stone: 'emerald', price: 599, line: 'A gold tone bangle set with green stones.' },
];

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
