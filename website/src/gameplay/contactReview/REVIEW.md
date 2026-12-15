# Isolated real-card contact integration

Entry: /contact-integration-review.html. No live import reaches this entry or its attack module. UI resolver is a review-only copy of legacy/ui.js, using a generator to pause the existing hit loop, with a distinct save key. No art changes or generation.

Approved prototype timings: FourSword 1320 ms (33 frames), FistBlade 680 ms (17 frames), Entropy 1000 ms (17 frames). All durations >=40 ms. Existing scale 1.35 and feet anchors retained.

Browser checks: FourSword rff HP 200 ->196 ->192 ->188 ->176 at measured 333/483/650/800 ms, matching overflow on last contact. FistBlade blocked rps2: HP 200 unchanged, block 999 ->985 at 283 ms. Entropy rps2 HP 200 ->186 at 250 ms. No runtime errors. Render quantization applies. Second FourSword rps2 accepted during return at ~850 ms: busy false ->true, second real HP reduction 179 ->158, hand 1 ->0, energy 97 ->95. Home anchor and 1.35 scale preserved.

Not release-ready: early card-setup effects before first hit require an effect-order audit; AoE is still serialized by target; random, lethal, repeat, status-heavy and full relic parity tests outstanding. Existing target-side art can overlap enemy UI during advance; no placement/scale adjustment made. Do not promote or describe as fully verified.
