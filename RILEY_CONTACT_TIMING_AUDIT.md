# Phase 1 — unpublished timing audit and prototype

No deployment authorized or performed. No live source or art changed. Phase 2 and Phase 3 not started; no art generation performed.

## Live trace
main.ts -> gameplay/startSea.ts -> SeaCaptainArt.ts -> SeaRileyAttacks.ts. startSea also loads public/legacy/data.js, engine.js, ui.js, phaser-scene.js. ui.js playCard defers resolveCardEffects until playRileyAttack invokes its onComplete callback during cleanup. takeDamage in engine.js mutates HP and Block synchronously; phaser-scene renderCombat snapshots HP for reaction/number display. Snapshot does not track Block for blocked-hit reactions.

## Source-derived times (ms, not wall-clock browser measurements)
| Stance | Total including advance/return | 1-based contact frame: onset | HP/Block resolution | Input available |
|---|---:|---|---:|---:|
| Four Sword | 1297 | 9:320, 13:464, 17:608, 21:752 | 1297, entire card | 1297 |
| Fist Blade | 1105 | 8:455 | 1105, entire card | 1105 |
| Entropy | 1230 | 7:435 | 1230, entire card | 1230 |

Actual callbacks execute on the next scene update. Current contacts are live code markers, not new visual certification. Current Four Sword includes nine 33ms frames, below the requested new minimum.

## Review proposal
Preserve all approved frames and the 40ms minimum. Four Sword cannot meet 600ms with 33 frames (minimum 1320ms); Fist Blade cannot meet 600ms with 17 frames (minimum 680ms). No frame removal or retiming of live gameplay performed.

| Stance | Proposed total | Contact onset | Proposed input unlock |
|---|---:|---|---:|
| Four Sword | 1320 | 320,480,640,800 | 800 |
| Fist Blade | 680 | 280 | 280 |
| Entropy | 1000 | 240 | 240 |

Review source: website/public/reviews/riley-contact/index.html. Side-by-side approved-frame canvas playback, slow motion, 40ms step, multi-hit and blocked-hit timing models, table, seek/state hooks. Existing 1.35 sprite scale and stance frame anchors retained. Generic floor is a timing laboratory, not a replacement arena.

## Validation and limits
Pure timeline assertions passed for all three stances, 1/2/4/6 hits and 0/20/100 Block (36 combinations). Approved frame paths checked against source/public assets; review module syntax check passed. No deployment, browser visual verification, or real card-resolver regression performed. Prototype uses test damage of 10 per hit, explicitly not card gameplay. Live damage numbers and effects unchanged.

Remaining before phase approval: visual contact-frame verification; isolated real-engine per-hit resolution preserving inter-hit Clarity and kill/status/relic ordering; charge/hand handling; immediate hit VFX including fully blocked hits; safe next-card actions during return and interruption; full card-effect regression. Do not ship the prototype's synthetic damage model into gameplay.

Need user authorization for a review-page deployment before sharing a newly published review URL. Other pre-existing review pages remain unchanged.
