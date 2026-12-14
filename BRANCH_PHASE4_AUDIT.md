# Phase 4 — Branch routing audit and proposal

REVIEW ONLY. No gameplay routing changed; no deployment or new live version. Entropy retry accepted by the user with “proceed”; live integration still withheld under the review-first release gate. No Riley art, sizing, anchors or runtime changed.

## How to read this inventory
These are static routing results for a valid target and an idle, available approved Branch sprite. Busy-animation guards can suppress playback. Existing block/heal clips are effect-driven and can append to attacks; they are not guaranteed card-start animations. Duplicate starter copies share one row with every ID listed. Proposal approval is required before editing routing. Heavy is available but no current approved-art card route selects it: named heavy cards use dedicated specials instead.

## Durations (current runtime, not proposed changes)
| Clip | Total | Basis |
|---|---:|---|
| Haymaker | 2,750 ms | 33 × (1000/12) |
| Fury | 4,800 ms | 2,400 charge + 2,400 release |
| Wraithfire | 1,450 ms | Explicit cleanup threshold |
| Megaton | 2,666.7 ms | 32 × (1000/12), includes recovery |
| Eviscerate | 3,200 ms | Explicit cleanup threshold |
| Jab | 450 ms | 5 playback poses × 90 |
| Heavy | 540 ms | 6 × 90; currently unrouted |
| Fire/cast | 1,700 ms | 17 × 100 |
| Kick | 1,105 ms | 13 × 85 |
| Block | 1,700 ms | 17 × 100 |
| Heal | 1,870 ms | 17 × 110 |

For regular clips Phaser uses a 1 ms base frame plus the per-frame duration offset; the totals above include both. Runtime update granularity may add a small completion delay. Riley comparison: proposed Four Sword 1,297 ms; Fist Blade 1,105 ms; accepted Entropy retry 1,230 ms.

## Unused timing constant
`APPROVED_FIRE_DURATIONS` appears only in its declaration (`SeaApprovedBranchTiming.ts`), with no imports or callers in source. It contains 13 entries while the active fire clip has 17 frames. Proposed change: delete this unused file after routing proposal approval. Do not apply its timings to the 17-frame clip. No removal performed in this audit.

## Card → clip inventory
| Card (IDs) | Current primary | Existing effect-driven follow-up | Proposed primary | Reason |
|---|---|---|---|---|
| Flame Jab (bfj1, bfj0, bfj2) | jab | — | jab | Keep existing routing. |
| Cinder Fist (bcf1, bcf2) | jab | — | jab | Keep existing routing. |
| Branch's Resolve (bres1, bres2, bres3) | no guaranteed clip | block | no guaranteed clip | Keep existing routing. |
| Slow Burn (bsb1, bsb2) | fire/cast | — | fire/cast | Keep existing routing. |
| Charred Cross (bcc1) | jab | — | jab | Keep existing routing. |
| Reckless Blaze (brb) | jab | — | jab | Keep existing routing. |
| Scorch Kick (bsk) | kick | — | kick | Keep existing routing. |
| Blazing Edge (bbe) | fire/cast | — | fire/cast | Keep existing routing. |
| Dark Flame (bdf) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Solar Flare (bsf) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Phoenix Straight (bpf) | jab | heal if HP restored | jab | Explicitly preserve real punch on jab. |
| Wraithfire Bolt (bwb) | Wraithfire | — | Wraithfire | Keep existing routing. |
| Wildfire Haymaker (bwh) | Haymaker | — | Haymaker | Keep existing routing. |
| Branch's Fury (bbf) | Fury | — | Fury | Keep existing routing. |
| Fireball Candy - Fafnir (bffa) | fire/cast | — | fire/cast | Keep existing routing. |
| Emberfy (bemb) | fire/cast | — | fire/cast | Keep existing routing. |
| Wildfire Lash (bwl) | fire/cast | — | fire/cast | Keep existing routing. |
| Phoenix Fire Storm (bfs) | fire/cast | heal if HP restored | fire/cast | Keep existing routing. |
| Fireball Candy - Wildfire (bfw) | fire/cast | — | fire/cast | Keep existing routing. |
| Draft Up (bdu) | no guaranteed clip | — | fire/cast | Draw/air-energy gesture; no healing implied. |
| Sage's Remedy (bsr) | no guaranteed clip | heal | no guaranteed clip | Keep existing routing. |
| Banked Coals (bbc) | no guaranteed clip | block if stacks removed | block | Converts enemy heat into protection, even when no stacks exist. |
| Fuel the Fire (bft) | no guaranteed clip | — | fire/cast | Heat manipulation / energy gain. |
| Cinderwall (bcw) | no guaranteed clip | block if positive | block | Defensive heat wall, even at zero resulting Block. |
| Implode (bab) | fire/cast | — | fire/cast | Keep existing routing. |
| Fireball Candy - Eviscerate (bfe) | Eviscerate | — | Eviscerate | Keep existing routing. |
| Rock Candy - Stoneskin (brcs) | no guaranteed clip | — | block | Negates an incoming attack. |
| Christmas Dinner (bcd) | no guaranteed clip | — | heal | Closest approved restorative gesture; grants energy, NOT HP. |
| Fireball Candy - Blood Ignite (bfcbi) | fire/cast | — | fire/cast | Keep existing routing. |
| Fireball Candy - Supernova (bfcsn) | fire/cast | — | fire/cast | Keep existing routing. |
| Fire Inside (btfi) | fire/cast | — | fire/cast | Keep existing routing. |
| Branch Bomb (bbb) | fire/cast | — | fire/cast | Keep existing routing. |
| Nova Guard (bng) | no guaranteed clip | block if positive | block | Defensive conversion, even with zero own heat. |
| Fireball Candy - Megaton (bfcmt) | Megaton | — | Megaton | Keep existing routing. |
| Living Ember (ble) | fire/cast | — | fire/cast | Keep existing routing. |
| Burn Bomb (bbbomb) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Fireball Candy - C4 Trigger (bfc4t) | no guaranteed clip | — | fire/cast | Places a delayed spell mark. |
| Hot Flash (bhf) | fire/cast | — | fire/cast | Keep existing routing. |
| Fire Spin (bfspin) | fire/cast | — | fire/cast | Keep existing routing. |
| Lung Smoke (blsmoke) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Wildfire Gambit (bwg) | fire/cast | — | fire/cast | Keep existing routing. |
| Hot Hand (bhh) | jab | — | jab | Explicitly preserve real punch on jab. |
| Suffocate (bsuf) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Fireball Candy - Phoenix Awakening (bfcpa) | no guaranteed clip | heal | no guaranteed clip | Keep existing routing. |
| Fireball Candy - Flame On! (bfcfo) | no guaranteed clip | — | fire/cast | Persistent fire empowerment. |
| Fireball Candy - Cinderguard (bfccg) | no guaranteed clip | — | block | Persistent defensive empowerment. |
| Thistle's Boom (bthb) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Willow's Prone Shot (bwps) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Twin Strike (btwst) | jab | — | jab | Explicitly preserve real punch on jab. |
| Arcane Cinder (bmwall) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Phoenix Ember (bme1) | fire/cast | heal | fire/cast | Keep existing routing. |
| Mystic Detonation (bme2) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Phoenix Ward (bme3) | no guaranteed clip | block, heal | no guaranteed clip | Keep existing routing. |
| Piercing Hex (bme4) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Phoenix Cascade (bme5) | jab | heal if HP restored | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Phantom Volley (bme6) | fire/cast | — | fire/cast | Keep existing routing. |
| Wraith's Grasp (bme7) | jab | — | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Phoenix Rebirth (bme8) | jab | heal if HP restored | fire/cast | Replace spell-like fallback jab; no dedicated approved physical move. |
| Fireball Candy - Arcane Immolation (bme9) | fire/cast | — | fire/cast | Keep existing routing. |
| Fireball Candy - Phoenix Reckoning (bme10) | fire/cast | heal | fire/cast | Keep existing routing. |

Support proposals change visual playback only: Christmas Dinner still grants energy, not healing; conditional defenses should animate even when they grant zero Block. Retain actual effect-driven healing/block follow-ups where applicable; do not change damage, energy, card mechanics, or any clip timing.
