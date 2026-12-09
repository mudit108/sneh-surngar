# Sneh Shringar

Scroll-driven 3D story site and shop for an artificial jewellery brand: 20 real pieces, each with studio photos and a 3D model, with a 3D gift box builder and a bag that checks out on WhatsApp.
Spec: `docs/superpowers/specs/2026-12-07-sneh-surngar-design.md`. Plan: `docs/superpowers/plans/2026-12-07-sneh-surngar.md`.

## Run
```
python3 -m http.server 4174
```
Open http://localhost:4174 (ES modules need a server; `file://` will not work). Three.js loads from a CDN.

## Files
- `index.html`: markup and chapter copy. `css/site.css`: styles.
- `js/data.js`: brand, WhatsApp number (placeholder), metals, stones, designs.
- `js/jewels.js`: materials, the generic ring/necklace/earrings/bracelet, `makePiece` and the `STYLES` registry that maps each design's `style` to its 3D builder.
- `js/pieces/`: a 3D model of every real piece. `parts.js` (polished metal, faceted stones, chains, pave, glints), `necklaces.js`, `earrings.js`, `rings.js`, `bracelets.js`; plus `js/kahwa.js` and `js/teendil.js`.
- Real photos: `img/p/<id>-<n>.webp` (1000 px) and `-sm.webp` (500 px), made by `scripts/photos.sh` from the crop list in `scripts/photos.txt` (sources are the drive folder, not in git; needs ffmpeg and cwebp). A design's `photos` count says how many it has.
- `js/chest.js`: the ribbon-tied gift box (unties, then the lid opens). `js/scene.js`: the pinned story in 4 stages (sketch, mould and plate, set and shine, box).
- `js/thumbs.js`: renders each piece in 3D, one at a time while the page is idle. `js/shuffle.js`: shop cards fade between their real photos and the 3D render, one card at a time. `js/detail.js` + `css/detail.css`: a piece's detail view (photos, 3D render, live 3D, details, bag, gift, WhatsApp), linked as `#piece-<id>`. `js/viewer.js`: the live drag-to-turn 3D view. `js/studio.js`: photo-studio lighting (softboxes in a dark room) shared by the card renders and the live view; card renders are drawn at twice the size and get a soft shadow. `js/main.js`: wiring.
- Pieces and prices live in `DESIGNS` in `js/data.js`. Box sizes and discounts in `BOXES`, colours in `BOX_COLOURS` and `RIBBONS`, multi-buy tiers in `MULTIBUY`.
- `js/pricing.js`: pure price maths (box discount, packaging fee, multi-buy, festive code). `js/cart.js`: bag state in localStorage. `js/order.js`: the WhatsApp order text.
- `js/festive.js` + `css/festive.css`: the Christmas and New Year theme (ribbon, fairy lights, gold snow) and `?code=` links. The code's fingerprint (`codeHash`, never the code itself), its discount and its dates live in `FESTIVE` in `js/data.js`; the theme and the code switch themselves off after `until`. To change the code, print a new fingerprint with `codeHash()` from `js/pricing.js`. Share `https://sneh01.vercel.app/?code=<the code>` to put the code straight into a buyer's bag.
- `js/reviews.js`: customer reviews by piece. Stars and counts on cards and in the piece view are worked out from these lists. `SAMPLE_REVIEWS` shows placeholder reviews on the test site; `scripts/check.mjs` fails on main while it is true.
- `js/shop.js`: shop grid and filters. `js/bagui.js`: the bag drawer. `css/shop.css`: shop, bag, FAQ.
- Gift boxes: `js/boxparts.js` (shared box pieces: linen, ribbon, bow, lettering), `js/boxes.js` (Jodi drawer box, Trio hatbox, Khazana chest), `js/builder3d.js` (the turntable scene), `js/builder.js` (the 4 step builder). `css/builder.css`. The builder loads only when you scroll near it.

## Pricing rules
- Multi-buy across the whole bag, gift box pieces included: 2 pieces 10% off, 3 pieces 20% off, 4 or more 40% off. Set in `MULTIBUY`.
- Gift boxes have no discount of their own. Packaging: Jodi and Trio ₹149, Khazana free.
- Delivery (`DELIVERY`): free in Surat (the customer picks Surat in the bag), otherwise ₹150 when the order after discount is under ₹1,000, free from ₹1,000.
- Prices are samples until the brand confirms them. Tests: `node --test tests/*.test.mjs`.

## Before launch
- Set the real WhatsApp number in `js/data.js` (`PHONE`, `PHONE_SHOW`).
- Set real prices in `DESIGNS`.
- Check the copy claims (anti-tarnish, light, gift ready) and the FAQ delivery and payment answers are true for the brand.
- Run `node scripts/check.mjs` (copy rules, prices, boxes, and the tests).
