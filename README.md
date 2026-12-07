# Sneh Surngar

Scroll-driven 3D story site for an artificial jewellery brand (rings, necklaces, earrings, bracelets).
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
- `js/chest.js`: the velvet chest. `js/scene.js`: the pinned story (progress 0..1).
- `js/viewer.js`: the design-your-piece viewer. `js/main.js`: wiring.

## Before launch
- Set the real WhatsApp number in `js/data.js` (`PHONE`, `PHONE_SHOW`).
- Check the copy claims (anti-tarnish, light, gift ready) are true for the brand.
- Run `node scripts/check.mjs`.
