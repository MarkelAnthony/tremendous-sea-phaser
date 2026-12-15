# Phase 1 release authorization

User approved the Phase 1 draft and Branch timing proposals: “everything is approved lets continue”. Scope remains Phase 1 only. Eviscerate resolves all targets together at its final overall impact. Preserve approved artwork, Riley scale and feet anchors, choreography, and all card/relic outcomes. No new art. Phase 2 mapping requires separate review before implementation.

Release checks and integration are in progress; this note does not assert a successful release.

## Approved clocks (milliseconds)
|Clip|Old total|Approved total|Contact / input unlock|
|---|---:|---:|---|
|Four Sword|1297|900|160, 320, 480, 640 / 640|
|Fist Blade|1105|800|280 / 280|
|Entropy|1230|1000|240 / 240|
|Jab|450|450|180 / 180|
|Heavy|540|540|360 / 360|
|Fire/cast|1700|1000|470.588 / 470.588|
|Kick|1105|800|369.231 / 369.231|
|Haymaker|2750|1800|600 / 600|
|Megaton|2666.667|1800|1350 / 1350|
|Eviscerate|3200|2560|2160 / 2160, all targets together|
|Fury|4800|2500|1677.083 / 1677.083|
|Wraithfire|1450|1450|660 / 660|

Eviscerate uses the proposed 2560 ms minimum: all 64 steps remain, each 40 ms.
Fury's body and effect painter share a single proportionally compressed clock.
Production keeps the existing save key. A frozen original resolver and scene remain
in public/reviews/pre-phase1-* for parity checks and old/new comparison.

## Verification before deployment
- TypeScript passes. All 20 existing automated tests pass from website working directory; two added release tests pass.
- Integrated resolver rerun: 16,368 / 16,368 deterministic outcome comparisons pass against the frozen pre-Phase 1 resolver, including each individual relic. This is not exhaustive combined-relic coverage.
- Ten sequential animation checks: immediate HP unchanged, exact home position/scale restored in every case. Measured Haymaker contact 600 ms; Eviscerate 2167 ms (2160 planned).
- Visual check found Riley hidden behind the enemy container despite child depth. Fixed by temporarily raising her existing parent container, restoring its original depth on return. Rechecked screenshot confirms the attacking sprite renders in front; controls remain above the arena. No sprite size/anchor adjustment.
- Local Vite initially lacked generated character atlases; local asset packing restores them. Deployed build regenerates these automatically.

Phase 2 not implemented; no crew or sidekick art generated.
