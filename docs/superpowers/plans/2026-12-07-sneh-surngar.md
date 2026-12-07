# Sneh Surngar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native, this session).

**Goal:** Build the scroll-driven 3D jewellery story site described in the spec.

**Architecture:** Static ES-module site. `jewels.js` builds procedural pieces; `scene.js` runs the pinned story timeline (progress 0..1 from scroll); `chest.js` builds the jewel chest; `viewer.js` is the "design your piece" 3D viewer; `main.js` wires DOM, chapters and links.

**Tech Stack:** Three.js 0.160 (importmap, CDN), plain CSS, no build.

**Spec:** `docs/superpowers/specs/2026-12-07-sneh-surngar-design.md`

## Global Constraints
- No build step; serve with `python3 -m http.server`.
- Copy never says real gold, diamond (except "American diamond"), or 18k. No em-dashes.
- WhatsApp number defined once in `js/data.js` (placeholder).
- Phones: fewer facets, pixel ratio capped at 1.5. Reduced motion or no WebGL: static layout.

## Review Focus
- No WebGL: page still readable (`no3d` class).
- Reduced motion: no pinned scroll, one static render.
- Portrait phone: ring and chest fit the frame.
- Resize mid-scroll keeps progress correct.
- Rapid scroll to the bottom lands on the finished chest state.

### Task 1: Data + jewel builders (`js/data.js`, `js/jewels.js`)
- [ ] Define METALS, STONES, TYPES, DESIGNS, STAGES, `waLink(text)`.
- [ ] Build `makeRing/makeNecklace/makeEarrings/makeBracelet(mats,{seg})`, `makeMats`, `tint`, `fit`, textures.

### Task 2: Chest + story scene (`js/chest.js`, `js/scene.js`)
- [ ] Chest with hinged lid and 4 slots; scene timeline: sketch, mould, plating, setting, finish, chest.

### Task 3: Viewer + page (`js/viewer.js`, `js/main.js`, `index.html`, `css/site.css`)
- [ ] Drag-to-rotate viewer with metal and stone swatches; chapters, rail, designs, WhatsApp links; ivory sections.

### Task 4: Verify (`scripts/check.mjs`) and commit
- [ ] Copy-rule check; load in browser, check console, screenshot scroll positions; commit.
