# Sneh Surngar: 3D jewellery story site (design)

## Intent
Showpiece brand site for **Sneh Surngar**, an online artificial (imitation) jewellery brand selling rings, necklaces, earrings and bracelets. One scroll-driven 3D story that makes the brand feel premium and memorable, then lets people browse and enquire. Same spirit as the Jain Synthetics wardrobe: one object holds the whole story.

## Goals
- Wow on first scroll: real WebGL 3D, not CSS tricks.
- Honest craft story for artificial jewellery (no claims of real gold or diamonds).
- Four categories reachable fast; enquire via WhatsApp.
- Smooth on mid-range phones; accessible fallbacks.

## Non-goals / anti-goals
- No cart, checkout or backend. No prices (shared on WhatsApp, as on the saree site).
- Not a generic template look; not heavy enough to stutter on phones.
- Never say "real gold", "diamond", "18k". Use gold-tone, anti-tarnish, American diamond, kundan, pearl.

## The story (one pinned 3D scene, scroll-scrubbed)
1. **Sketch**: a glowing gold line-drawing of a ring floats in dark space.
2. **Mould**: the line becomes a solid band; the stone forms.
3. **Plating**: band turns molten gold-tone, then cools to a bright polish.
4. **Setting**: a faceted CZ stone (refractive glass material) is set; claws close.
5. **Finish**: the ring lifts, spins, sparkles, then descends into a velvet jewel chest.
6. **The chest opens** into four trays: Rings, Necklaces, Earrings, Bracelets (mirrors the wardrobe's 4 compartments). Each tray shows a 3D piece.
Below the scene: ivory gallery per category (tilt-to-rotate 3D pieces, Enquire on WhatsApp), brand story ("sneh" + "surngar"), how to order, contact footer.

## Look
Midnight black, deep emerald, champagne gold, pearl white; ivory sections below the scene. Serif display type with a clean sans. Motion respects prefers-reduced-motion (static poster scenes).

## Approaches considered
- **A. Three.js procedural scene + GSAP ScrollTrigger (chosen).** Gems and metal built in code with real refraction/reflection, no model files. Most impressive; needs care on phones.
- B. Pre-rendered image/video sequence scrubbed by scroll. Easy to make look good, but heavy downloads, not interactive, needs rendering tools.
- C. CSS 3D only. Lightest, but cannot do refraction or sparkle; looks like the wardrobe, not new.

## Constraints and decisions (my calls)
- Static site, no build step: `index.html`, `css/site.css`, `js/data.js`, `js/scene.js`, `js/site.js`. Three.js, GSAP, ScrollTrigger and Lenis from CDNs.
- Own folder: `/Users/muditdayma/Downloads/sneh-surngar`, own git repo.
- Phones: lower facet count, capped pixel ratio, no post effects. Desktop gets bloom-like glow via sprites, not heavy passes.
- WhatsApp number is a placeholder in one constant in `js/data.js` until you give the real one.
- Product names and photos are placeholders (rendered 3D pieces) until real photos arrive.

## Left to the builder
Exact camera path, shader details for the gem, sparkle particles, typography pairing, copy polish.
