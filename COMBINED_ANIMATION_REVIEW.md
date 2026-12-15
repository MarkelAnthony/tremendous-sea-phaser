# Combined isolated animation regression

Review: /combined-animation-review.html. Live entry, live combat and live save key unchanged.
Separate save key: tremendousSeaCombinedAnimationReviewSave.

Combined runtime uses Phase 2 Riley art/attack and UI timing overrides plus Phase 4 Branch support/cast overrides. No new art or scale/timing edits. Entropy remains separate accepted clip playback linked from the review toolbar, NOT a combat-integrated attack; full three-phase combat integration is not verified or implied.

Browser tests:
- Fixed isolated review boot race: wait for Phaser gameReady before setup; otherwise legacy HTML render could remove the canvas. Fighters/canvas visible on retest.
- All 31 cases started: five Riley regressions, 23 Branch assignments, three retained punches. 29 completed within 2.7s; Phoenix Rebirth and Willow's Prone Shot completed on individual 7s retests. No runtime errors reported.
- Riley target 2: enemy HP [200,200] -> [200,179], four contacts, returned home. Fully blocked case: HP unchanged, block [999,999] -> [999,978], still animated and returned home.
- FistBlade: target 2 HP 186, one contact, returned home, scale 1.35. Switching Branch -> Riley worked.
- Branch fire/support/jab playback histories recorded; Christmas Dinner player HP 75 -> 75, energy 99 -> 100 (2 gain less 1 cost). Duplicate support history entries are telemetry, not proof of repeated animation.

Limitations: a long browser test batch timed out and continued, so completion retests were run separately. Final timing probe incorrectly read .r/.b instead of .riley/.branch; intermediate damage-held timing is NOT verified by that probe. Target dummy panels have no creature art (review targets). Entropy combat playback, every card at quarter speed, persistence reload, and real enemy art were not tested. Release hold remains in force.
