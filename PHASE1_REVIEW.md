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
1. Eviscerate's approved glove barrage hits targets at staggered times. Simultaneous AoE resolution cannot coincide with every distinct contact without a choreography decision. Draft resolves real damage together at the final glove (2700 ms). Earlier gloves have no damage. Needs decision, not silent art changes.
2. Full status/relic matrix and detailed effect-order audit remain; parity suite is a selected sample.
3. Old/live baseline uses its original animation clocks; review clock scaling exists for copied controllers, but side-by-side slow motion has not been fully synchronized/verified for every baseline controller.
4. Advancing art in real creature encounters still requires verification, beyond synthetic targets. Do not call overlap fully fixed.
5. Phase 2, Fraying Edge, Entropy entry power-up, 17-frame Entropy art/contact sheet work NOT started, as requested.
