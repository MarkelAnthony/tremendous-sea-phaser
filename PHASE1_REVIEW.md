# Phase 1 — local review draft, NOT RELEASE READY

No production entry, damage formula, card definition, live art, scale or Branch duration was changed. No generation, deployment or version was created. The review uses isolated entry points and copied resolvers. Open /phase1-comparison.html on a local Vite server for the old/new panels. It is not published yet.

## Riley exact planned clocks
- FourSword 900 ms; keep original one-based frames 5–25. Remove 1–4 and 26–33. Contact frames 9,13,17,21 at 160,320,480,640 ms. Twenty frames at 40 ms, final retained frame at 100 ms.
- FistBlade 800 ms; retain all 17. Contact frame 8 at 280 ms. First sixteen at 40 ms; last at 160 ms.
- Entropy 1000 ms; retain all 17. Contact frame 7 at 240 ms. Six at 40 ms, then 100 ms, ten at 66 ms.
- No frame shorter than 40 ms. Real HP/block changes occur in contact callbacks. Original damage/status expressions are retained.

## Executed checks (local browser)
- Ten sequential animation cases pass immediate no-damage and exact home restoration, with no browser errors: Fourfold Fury, blocked Precision Strike, FistBlade Precision Strike, Entropy Precision Strike, Twin Blades, Chaos Bolt, lethal Precision Strike, Haymaker, Eviscerate, Phantom Volley.
- Typical actual contacts at 60Hz: FourSword 167/333/483/650 ms; FistBlade 283 ms; Entropy 250 ms; Haymaker 917–933 ms; Eviscerate 2700–2717 ms; generic cast 800–817 ms. Rendering quantizes planned times.
- Twin Blades AoE: all three HP values change in the same callback (999->992 on first contact; 992->981 on second), no target serialization.
- Megaton real HP 999->969 at 2000 ms, not launch. Fury real HP 999->985 at 3233 ms; restored idle/busy false after completion.
- Encore after Fourfold Fury repeats correctly: target HP 999->975->951; player HP becomes 1; no browser errors.
- Sixteen deterministic final-state comparisons against untouched live resolveCardEffects pass: four Riley and four Branch cards, each at HP999 and HP1, with starting Bleed/Enflame and Sugarblood Crown/Cinderglass Vial hooks. HP, block, statuses, alive, clarity, energy and fire bonus compared. This is NOT exhaustive relic verification.
- Review labels hidden during Riley advance and restored afterward; health readouts preserved. Screenshot check confirms labels hidden. Synthetic targets are intentional placeholder rectangles, not creature-art verification.

## Branch proposals — not applied
Jab 450/heavy 540 ms unchanged; fire 1700->1000; kick 1105->800; Haymaker 2750->1800; Megaton ~2667->1800; Eviscerate 3200->2200 requested, but 64 drawn steps at minimum40ms require2560ms (must approve step removal to reach2200); Fury4800->2500 with body/charge/torrent retimed together. Wraithfire1450 unchanged pending approval.

## Unfinished gates / do not claim complete
1. Eviscerate decision APPROVED: all targets take real damage together at the final overall glove impact (2700 ms at the unchanged Branch clock), not on earlier individual impacts or at the end of recovery. The contact adapter and every target's impact metadata now share a single clock derived from the approved launches. Glove motion, art and duration are unchanged.
2. Full status/relic matrix and detailed effect-order audit remain; parity suite is a selected sample.
3. Old/live baseline uses its original animation clocks; review clock scaling exists for copied controllers, but side-by-side slow motion has not been fully synchronized/verified for every baseline controller.
4. Advancing art in real creature encounters still requires verification, beyond synthetic targets. Do not call overlap fully fixed.
5. Phase 2, Fraying Edge, Entropy entry power-up, 17-frame Entropy art/contact sheet work NOT started, as requested.

## Follow-up continuation — unpublished
- Added `phase1-validation.js`, loaded only by the isolated Phase 1 entry. Local browser executed 16,368 deterministic outcome comparisons: every unique Riley/Branch card, normal HP with Block and lethal HP without Block, sample relic pair plus each RELIC_POOL/BOSS_RELIC_POOL item individually. All matched the original resolver for serialized player, combat and deck states. This is resolver parity, not a proof of every animation/effect ordering or combined relic interaction. Encore is included in the card pool, but its full previous-card context still requires the separate real-play scenario.
- Re-ran the ten animated checks with packed local atlases: all preserved no-early-damage and exact home position/scale; zero runtime errors.
- Added `BaselineRiley.ts`, a review-only copy of current live playback with a scaled elapsed clock. Baseline globals point to it only in `phase1-baseline.html`. Verified Four Sword at quarter speed: all 33 frames across roughly 5.2 wall-clock seconds, scale 1.35. Production Riley module untouched. Branch baseline special clocks are still not synchronized; do not claim all-captain comparison complete.
- Review Riley now suppresses separate DOM intent metadata as well as canvas name labels during attack; review scene respects suppression across contact renders, restores living targets afterward. Local screenshot shows clean separation of test controls and attack area, no intent cards over Riley. Targets remain deliberate test rectangles; real creature art coverage is NOT verified. A viewport screenshot cuts off lower controls because the local viewport is short; the document is scrollable.
- TypeScript no-emit check passed. No deploy, publishing, new version, generation, live import changes, Branch retiming, art edits, scale changes, or Phase 2 work.
- Remaining decisions unchanged: Eviscerate staggered glove contacts versus simultaneous AoE; Branch timing approvals; full Branch baseline slow-motion sync; contextual status/relic/repeat visual timing audit. No release approval requested yet.

## Eviscerate final-impact decision — review only
User selected simultaneous damage to every target at the end of the glove barrage. The prior draft already resolved real AoE damage at 2700 ms; this change makes that decision explicit and removes the inconsistent per-target impact metadata. `EVISCERATE_FINAL_IMPACT_MS` is derived from the last launch (step 48 + six travel steps) at the unchanged 50 ms step interval and is shared by the review contact adapter and every target's impact timestamp.

Local browser check after this change: three targets retained HP999/Block7 through step53; the single final callback at measured 2717 ms changed every target to HP982/Block0 and unlocked input. No earlier HP changes or runtime errors. TypeScript no-emit check passed. No production files, art, choreography, timings or card effects changed. No deployment or new version. Branch retiming still awaits approval; the older unresolved-decision note above is superseded by this section.

## Comparison continuation — still unpublished
- Added review-only `BaselineBranch.ts`: baseline specials use the copied scaled-clock controllers at their unchanged production durations. The baseline resolver still applies damage immediately, intentionally showing the old behavior. No production imports were changed.
- Comparison Play both now copies baseline captain, stance, card and Block into both separate battles before starting. Contact logs now report animation milliseconds (rather than unscaled wall-clock scene time) at quarter speed.
- Local browser quarter-speed checks: Haymaker, Megaton, Eviscerate, Fury and Wraithfire stayed active at about 279–321 animation ms / 1.1 wall-clock seconds in BOTH panels. Draft HP stayed unchanged then; baseline HP had already changed. Both completed without errors. Draft contacts measured 921, 2004, 2704, 3221 and 662 animation ms respectively; final outcomes matched across panels and input was unlocked at each draft final contact.
- Local normal-speed synchronized Fourfold Fury check: both panels loaded the same card; draft four contacts measured 167/333/483/650 ms. Scale remained 1.35. The card's resulting stance change is an existing effect, not a review setting change.
- Screenshot at 780×493 confirms top controls are readable with no overlap. At narrow widths panels stack and game views require scrolling; it does NOT prove both battle panels are simultaneously visible. Desktop-wide visual check and real encounter-art coverage remain open. No claim of full visual verification.
- Corrected the comparison page's obsolete Eviscerate decision/full-matrix notes. Earlier unresolved-decision text above is historical and superseded.
- Branch timing proposals remain unapplied. No live edits, art generation, release, version or deployment. Phase 2 remains unstarted.
