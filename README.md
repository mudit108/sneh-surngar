# Sneh Surngar

Scroll-driven 3D story site and shop for an artificial jewellery brand (rings, necklaces, earrings, bracelets), with a 3D gift box builder and a bag that checks out on WhatsApp.
Spec: `docs/superpowers/specs/2026-12-07-sneh-surngar-design.md`. Plan: `docs/superpowers/plans/2026-12-07-sneh-surngar.md`.

## Run
```
python3 -m http.server 4174
```
Open http://localhost:4174 (ES modules need a server; `file://` will not work). Three.js loads from a CDN.

## Files
- `index.html`: markup and chapter copy. `css/site.css`: styles.
- `js/data.js`: brand, WhatsApp number (placeholder), metals, stones, designs.
- `js/jewels.js`: procedural ring, necklace, earrings, bracelet.
- `js/chest.js`: the ribbon-tied gift box (unties, then the lid opens). `js/scene.js`: the pinned story in 4 stages (sketch, mould and plate, set and shine, box).
- `js/thumbs.js`: renders each selected piece in 3D as its card image. `js/main.js`: wiring.
- Pieces and prices live in `DESIGNS` in `js/data.js`. Box sizes and discounts in `BOXES`, colours in `BOX_COLOURS` and `RIBBONS`, multi-buy tiers in `MULTIBUY`.
- `js/pricing.js`: pure price maths (box discount, packaging fee, multi-buy). `js/cart.js`: bag state in localStorage. `js/order.js`: the WhatsApp order text.
- `js/shop.js`: shop grid and filters. `js/bagui.js`: the bag drawer. `css/shop.css`: shop, bag, FAQ.
- Gift boxes: `js/boxparts.js` (shared box pieces: linen, ribbon, bow, lettering), `js/boxes.js` (Jodi drawer box, Trio hatbox, Khazana chest), `js/builder3d.js` (the turntable scene), `js/builder.js` (the 4 step builder). `css/builder.css`. The builder loads only when you scroll near it.

## Pricing rules
- Jodi (2 pieces) 10% off, Trio (3) 15% off, packaging ₹149. Khazana (4) 20% off with the box free.
- Multi-buy across the whole bag: 5+ pieces 5% off, 8+ pieces 10% off, on piece amounts after box savings (not on packaging).
- Prices are samples until the brand confirms them. Tests: `node --test tests/*.test.mjs`.

## Before launch
- Set the real WhatsApp number in `js/data.js` (`PHONE`, `PHONE_SHOW`).
- Set real prices in `DESIGNS`.
- Check the copy claims (anti-tarnish, light, gift ready) and the FAQ delivery and payment answers are true for the brand.
- Run `node scripts/check.mjs` (copy rules, prices, boxes, and the tests).
