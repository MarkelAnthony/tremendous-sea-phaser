# Riley support-card effects — UNRELEASED LOCAL DRAFT

User prohibits publication, new released versions and live integration until approval.
No Vite build input was added, no live module imports this directory, no live rules or art changed. Never deploy this work without explicit permission. Local Vite-only entry: website/riley-support-local.html.

## Contents
- RileySupportEffects: separate rear/front 192x192 native-grid canvas textures, rendered at existing 1.35 pixel scale; opaque hard pixels or empty pixels only. No blur or gradients, no sprite scale/frame/tint/texture mutations. HP flash copies current frame alpha to a separate overlay. Job queue waits for attack return, entry and Block playback.
- 12 support cues: whirlwind with colored sword trails; HP preflash + existing approved entry; Immovable slam/ring/impact/shatter/unused visual fade; white-green heal specks/cleanse debris; breath/spark; two sizes of inward clarity motes; Encore dim/cone/drain/repeat; 3 sound rings/amp indicator; permanent pillar, clock, crimson glints/pulse and persistent local indicators.
- Review harness calls existing card generators in isolated in-memory sessions, does not duplicate card formulas. Logical rules generally resolve immediately and displayed counters are staged for review. This is NOT production sequencing integration.
- Standalone controls for all cards, 3 stances, slow motion, selected required scenarios, synthetic attack→support and support→Block.

## Confirmed existing behavior / conflicts
Embrace already triggers 850 ms approved Entropy-entry sprite playback through SeaRileyCardCues when card changes stance into Entropy. That existing entry replaces idle temporarily: conflicts with latest idle-under-every-effect requirement. Draft retains existing entry as an explicit disclosed exception. New code VFX do not alter sprite playback.
Immovable sets its charge and consumes it on attack; source references show no unused turn-end reset. Draft tests visual expiry synthetically without changing rules. Do not silently fix this gameplay rule.

## Checks performed locally, NOT deployed
- TypeScript noEmit passed.
- All 12 card paths completed without runtime errors or stuck presentation jobs. Scale 1.35 preserved; resting position 360,355 and origin 60/128,124/128 preserved.
- Hard alpha pixel measurements: sampled both effect textures for each cue (Embrace sampled during existing entry instead); all sampled effect alpha values were 0 or 255.
- Encore: actual existing repeat resolver invokes review-only approved contact attack bridge; Basic Slash damage occurs during contacts; one sword attack after stage sequence, ends Four Sword, HP1; no duplicated attack launch.
- Whirlwind: actual card rules FourSword→FistBlade→FourSword, visuals finish in matching idle.
- Immovable: actual enemyTurn consumed charge, HP60→60, local ring shattered. Unused fade tested with synthetic turn boundary; actual rule charge still true, explicitly not a live expiry test.
- Amp: actual Amp card followed by actual Twin Flame, doubled HP tax (60→54), flag false afterward, icon consumed, approved Entropy attack finishes. This scenario's Twin Flame rules resolve before playback; NOT production contact timing validation.
- Synthetic queue: support remained queued during approved attack and played afterward. Synthetic support→Block: Block aura begins after support completes.
- Visual screenshot inspection: full Riley visible with whirlwind and pillar behind body; Encore dim/cone legible. First screenshot was viewport-clipped; scrolled and rechecked full character without resizing.

## Not complete / not approved
- No production rileyIdleCue replacement, general stance-transition hook, real status-bar icons or global HP-cost flash wiring. Those require release approval and careful snapshot/event integration.
- Second Breath spark currently ends at a local upper-right cue location; it is not yet attached to the actual screen energy counter. DOM counter pulses work in local harness only.
- Cleanse demonstration uses synthetic debuff debris; actual debuff presence snapshot/conditional suppression is not yet wired. Healing displayed from actual rule delta.
- Crimson glints are code marks near approximate weapon positions, not tracked animated sword masks. No weapon/sprite pixels changed.
- General FourSword↔FistBlade automatic transition exclusions for Basic Slash/Knuckle Rap not implemented in live code.
- No full all-card live integration/coverage claim: only these 12 local paths are covered. Other HP-cost attacks, repeats of support/Block cards, real expiry, real HUD status icons, mobile full-screen layout and every stance/card combination remain unverified.
- The stage screenshot inspection covered three selected looks, not a frame-by-frame human review of all 12 animations.

Next: user visual review/decisions, especially approved Entropy-entry exception and discovered Immovable rule discrepancy. No permission to publish has been given.

## Follow-up local pass (user: “proceed”)
Still NOT release approval: no deploy, build entry, live import or public review release.
- Second Breath now sends a separate hard-pixel screen overlay to the measured local DOM energy counter; the counter updates/pulses on arrival. Flight is part of presentation busy state.
- Harmony debris now depends on an actual before-card status snapshot (tire/rattled/daze/enflame), not the card name. Added clean and seeded-Tire local test hooks.
- HP counters update at preflash start rather than waiting for effect peak. Counter-to-character drain particles added to Encore/Amp; local DOM status labels reflect active powers/Amp. Native code-drawn icons remain above Riley as well.
- Effect layers follow Riley's existing scale rather than introducing an independent scale. Riley's sprite is never resized by this module.
- Local general-transition hook accepts non-attack FourSword↔FistBlade switches; rejects attack-owned transitions and Entropy. NOT connected to live routing.

### Follow-up measured checks
TypeScript noEmit passes. Local browser tested 36 combinations (12 cards × 3 starting stances): no runtime errors, no stuck jobs, sprite scale always 1.35, no partially transparent effect-texture pixels in sampled frames. Non-entry/non-Encore support paths kept idle animation keys throughout sampled playback. Every card had nonempty effect pixels; not a claim of complete human visual review.
- Encore repeated Basic Slash: HP1, Clarity0, enemy HP989, ends FourSword, no errors.
- Immovable actual enemy attack: HP60→60, charge consumed, shatter path completes.
- Actual endTurn with stunned enemy (no incoming attack): ring expires visually, BUT underlying rules.negate stays true. This confirms the existing unused-charge discrepancy. No rules changed.
- Amp→Twin Flame: HP54, amp false, approved Entropy attack completes.
- Whirlwind actual card switches both directions; local generic transition accepted; attack-owned transition excluded.
- Cleanse with and without seeded Tire: resolver clears actual status; cue now gets conditional snapshot.
- Screenshot first clipped Riley below viewport; scrolled stage into view and rechecked. Captured Whirlwind at 258ms: full Riley visible with wind/sword trails; layer alphas only 0/255. A preceding mislabeled screenshot captured Blood Feud, not Whirlwind; do not count it as Whirlwind evidence.

### Remaining limitations (supersedes older bullets where changed)
No production integration or production counter/status positioning tested. Local labels are not final illustrated status-bar assets. Blood Feud glints remain approximate, not per-frame tracked sword masks. Embrace preserves existing approved 850ms entry exception (idle is temporarily replaced); this is explicitly disclosed, not a new idle-preserving recreation. Immovable unused charge is a rules decision, not fixed by visual expiry. Synthetic Block queue is not full live sequencing validation. Other Riley cards outside these 12 and repeat-support/Block combinations remain unverified. No human frame-by-frame approval of all effects, no mobile full-scene layout pass. User cannot access this local page through a public link unless separately authorizing isolated publication.
