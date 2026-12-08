# Plan: Real pieces, real photos and a 3D model of each

**Complexity:** Large (about 20 pieces, each needing photo crops and a hand-built 3D model)

## What you asked for

1. The shop shows the real pieces from the drive shoot, with real photos.
2. Each piece also gets a high quality 3D model, built the way Kahwa and Teen Dil were.
3. Each shop card shuffles between its real photos and its 3D render.
4. Clicking a card opens a detail view: its photos and 3D image, plus name, type, finish, price, a short description, Add to bag, Gift it in a box and Ask on WhatsApp.

## The pieces (proposed names, sample prices you can change)

| # | Piece | Proposed name | Type | Photos |
|---|---|---|---|---|
| 1 | Smoky brown oval on bead chain | Kahwa Pendant (exists) | necklace | _BAJ7887-7895, MOV |
| 2 | Three green heart charms | Teen Dil Charms (exists) | necklace | your phone photo only |
| 3 | Gold open triangle with AD stones | Trikon Pendant | necklace | IMG_1356-1357, MOV |
| 4 | Silver tone butterfly and flower charm | Titli Charm Pendant | necklace | _BAJ7950-7961 |
| 5 | Gold lariat with green leaf drops | Patti Lariat | necklace | _BAJ7984-7990 |
| 6 | Long vine pendant, green baguettes | Bel Panna Pendant | necklace | _BAJ7939-7949 |
| 7 | Long vine pendant, red baguettes | Bel Laal Pendant | necklace | _BAJ7942-7949 (soft) |
| 8 | Fine snake chain, small pendant | Sutra Chain | necklace | _BAJ7962-7983 |
| 9 | Chunky hammered gold earrings | Lehar Earrings | earrings | _BAJ7922-7927 |
| 10 | 4-pair set: studs, bows, hoops, pearl hearts | Chaar Jodi Set | earrings | _BAJ7928-7938 |
| 11 | Square drops, dark red stone | Laal Chaukor Drops | earrings | _BAJ7874-7875 |
| 12 | Enamel studs, many colours | Rang Studs | earrings | _BAJ7916-7921 |
| 13 | AD solitaire and cluster rings | Aarohi Solitaire (reuse name) | ring | _BAJ7887-7889, model shots |
| 14 | AD tennis bracelet | Tara Line (reuse name) | bracelet | _BAJ7950-7961 |
| 15 | AD butterfly bangle | Titli Bangle | bracelet | _BAJ7901-7908 |
| 16 | Pink floral enamel bangle | Gulabi Meena Bangle | bracelet | _BAJ7901-7908, model shots |
| 17 | Gold screw kada | Sona Kada | bracelet | _BAJ7901-7908 |
| 18 | Gold square + ivory hexagon bangles | Chaukor Bangle Pair | bracelet | _BAJ7874-7886 |
| 19 | Gold leaf vine bracelets | Bel Bracelet | bracelet | _BAJ7911-7915 |
| 20 | Card of 3 fine bracelets | Teen Lady Set | bracelet | _BAJ7876-7886, 8003-8010 |

The invented sample pieces (Rubaiyat, Neelam, Moti, Noor, Panna, Jhilmil, Chandni, Laali, Gulab, Sona Bangle) would be removed, so the shop only sells what you really have. Your choice: see question at the end.

## Phases

### Phase 1: Data model
- `js/data.js`: each design gains `photos: ['img/p/<id>-1', ...]` (base names; `-sm` and full sizes are built), an optional `finish` text for pieces that are not "metal + stone" (enamel, ivory acrylic, pearl), and `style` naming its 3D builder.
- New finishes: `STONES.enamel` (pink), `STONES.pearl`, `METALS.ivory` (acrylic).
- `scripts/check.mjs`: every design has 1+ photos, every photo file exists in both sizes, every `style` has a builder.
- Tests: `tests/data.test.mjs` (ids unique, prices whole rupees, photo lists valid). Bag tests keep passing; a bag holding a removed id is already dropped by `sanitize` (check it).

### Phase 2: Photos
- `scripts/photos.json`: one entry per output photo: source file, crop box, rotation, and a light/warmth lift.
- `scripts/photos.sh`: reads the manifest and, with ffmpeg + cwebp, writes `img/p/<id>-N.webp` (1200 px) and `-sm.webp` (600 px), square crops for cards.
- 2 to 4 photos per piece: one clean product shot first, then a worn or styled shot. Pick the sharpest frame of each run; crops that show the model's face are avoided unless you say they are fine.
- Budget: about 80-150 KB per large image, lazy loaded.

### Phase 3: 3D models (the big part)
- New modules by type so no file passes 400 lines: `js/pieces/pendants.js`, `earrings.js`, `bangles.js`, `rings.js`, `bracelets.js`. `jewels.js` dispatches by `style` (as it does for beads and hearts today).
- Built in batches, each piece checked side by side against its photo (like the Teen Dil compare) before moving on:
  1. Pendants and chains (3-8)
  2. Earrings (9-12)
  3. Bangles and kada (15-18)
  4. Bracelets and rings (13, 14, 19, 20)
- Shared parts reused: polished gold material, faceted stones, cable chain, milgrain edge (from teendil.js, moved into a shared `js/pieces/parts.js`).
- Every model must also sit right in the gift box trays and the jewel chest (fit check).

### Phase 4: Shuffling cards
- `js/shop.js`: card shows a stack of images (photos + 3D render). Every few seconds one card crossfades to its next image, cards staggered so the grid never changes all at once.
- Pauses when off screen, when the tab is hidden, and on hover/focus. Under reduced motion: no auto shuffle, photo shown, small dots to switch by hand.
- 3D renders: `renderThumbs` now renders in small batches when idle (20 pieces at once would stall the page).

### Phase 5: Detail view
- New `js/detail.js` + `css/detail.css`: a dialog opened by clicking a card (the image or name; buttons keep their own actions).
- Contents: large image with thumbnails (photos, the 3D render, and a "Turn in 3D" tab that loads the live drag-to-rotate model, reusing `compare.js`), name, type, finish, price, description, Add to bag, Gift it in a box, Ask on WhatsApp.
- Swipe and arrow keys between images; Escape and backdrop close; focus is trapped and returned (same pattern as the bag and sheet).
- Link to a piece: `#piece-<id>` opens it, so you can share a piece on WhatsApp.
- The current "Photo and 3D" section is folded into this view and removed.

### Phase 6: Everything else that lists pieces
- Bag, gift box picker and category sheet show the first real photo, falling back to the 3D render.
- Copy: shop lede, FAQ and meta description mention real photos; README and CLAUDE notes updated.

### Phase 7: Check and ship
- `node --test tests/*.test.mjs`, `node scripts/check.mjs`, browser check on desktop and phone (cards, detail view, bag, gift box), page weight check.
- Commit after each phase, push, confirm live on sneh01.vercel.app.

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| 20 hand-built models take a long time | High | Batches by type, shared parts, ship each batch as it is done |
| Photos are dark and soft in places | High | Pick sharpest frames, lift brightness and warmth, flag weak ones |
| Several pieces share one photo | Medium | Crop each piece out; a shared styled shot can sit on more than one piece |
| Page weight from 50+ photos | Medium | WebP, two sizes, lazy load, only the first photo loads up front |
| Rendering 20 3D shots stalls phones | Medium | Render in idle batches, smaller size on phones |
| Model's face in worn shots | Medium | Crop below the chin unless you OK faces |
| Old bags hold removed pieces | Low | Already dropped by the bag sanitizer; test covers it |

## Not in this plan
- Real prices and stock levels (prices stay samples until you send them).
- The 5 videos (could be a hero loop later).
