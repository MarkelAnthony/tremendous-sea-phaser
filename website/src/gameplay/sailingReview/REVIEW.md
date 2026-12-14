# Phase 2 — isolated sailing visual review

Status: audit and before/after preparation. Not approved for live gameplay.

Scope: sailing visuals only. Preserve route data, layout, interactions and gameplay. No changes to Riley or combat. No generated art requested or charged for this code-only pass.

Live import trace: main.ts -> gameplay/startSea.ts -> SeaVoyageChart.ts and legacy/data.js, engine.js, ui.js, phaser-scene.js. Review changes must be isolated from those live imports.

The existing Riley contact review remains review-only; moving to Phase 2 does not release Phase 1.

Prepared sailing-pixel-review.html, a standalone entry with no startSea import. Before reproduces live transition markup; after is an integer-scaled 640x360 canvas with snapped ship travel, four wave/foam poses, flat ocean/sky bands, timber/gold frame and thresholded raster lettering. Limitations: retained ship palette and fractional source-to-native sample size; no existing shared pixel-font asset; before does not reproduce live bulb cleanup. This is a visual proposal, not live integration or route-chart redesign.

Review revision: unified ocean base to #102d41 from y=200 to the bottom, retaining small wave/foam clusters. Restored original sailing Georgia destination heading and Arial supporting text without thresholding. Ship treatment and live imports unchanged.
