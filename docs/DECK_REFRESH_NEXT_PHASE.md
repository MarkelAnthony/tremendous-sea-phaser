# Next phase — battle environment audit and focused refresh

User requested the Kindleroot-inspired deck/backdrop phase, excluding work already live. Card testers are explicitly excluded.

Release baseline: 80dc817 (approved Riley Phase 2 integration).

Already implemented in the current runtime; do not recreate:
- Branch's approved Kindleroot deck and its existing decoration treatment.
- Riley's two-layer lantern-lit arena (SeaShipDeck.ts loads backdrop and deck).
- Riley Phase 1 contact timing and Phase 2 support/stance cues, Fraying Edge Bleed and Entropy entry.

This phase is environment-only. Preserve captain source pixels, scale, origins, feet anchors, battle formation, card behavior and timing. Reuse existing artwork; do not generate or charge for replacement art without an approved scope. No card testing or isolated card playback.

Outstanding work: inspect the actual battle composition and address only demonstrable environment defects, then verify the affected real-encounter view. Historical review documents are not evidence that a feature is absent from the live runtime.

## Audit result

The requested deck/backdrop milestone is already live, not pending. Commit `4eed8b8` integrated Riley's two-layer arena, and `SeaShipDeck.ts` already uses Branch's approved Kindleroot environment. Those features must be excluded per the user's instruction.

Checked the deployed root in actual Riley and Branch encounters using `window.startVoyage`, not any card tester. Captured `screenshots/deck-phase-live-riley.png` and `screenshots/deck-phase-live-kindleroot.png` and inspected both. Both have visible deck/backdrop artwork and grounded, unobscured captains. Branch's runtime reports feetY 355 and no runtime errors. No replacement arena or duplicate integration is warranted by this check.

Visible unfinished content: enemies remain plain salmon rectangles in both encounters (Bilge Crab Swarm and Drowned Sailor). This is enemy-art work, not a deck/backdrop defect. Minor upper-scene label/decorative crowding also remains, but no new lighting, character art, HUD redesign or unrelated mechanics have been changed under this environment scope.

Outcome: close the duplicate deck/backdrop milestone without changing or deploying gameplay. Next separate production scope should be enemy visuals (subject to art plan approval), rather than repeating completed arenas. No assets generated; no tool-generation charges. Documentation-only handoff saved.
