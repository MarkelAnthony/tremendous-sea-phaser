# Phase 2 isolated review

Status: user authorized publishing the isolated review page. Live game entry points and routing remain unchanged.

Scope: full Riley card coverage using approved stance attacks and idle cues; Fraying Edge uses an attack without added damage; shortened Entropy entry under one second; canon sword metadata. Preserve Phase 1 timing, original pixels, scale, anchors and choreography. No generation.

The review must import current live implementations before applying review-only hooks. Historical Phase 2 copies must not replace approved Phase 1 attacks.

## Implementation and local verification

- Entry: `riley-phase2-review.html` → `review.ts`; loads live approved modules, isolated `phase2-ui.js`, live scene, and isolated `phase2-controls.js`. No live import routes changed.
- All 66 card entries listed and selectable; existing attacks retain Phase 1 playback. Fraying Edge uses existing attack, zero direct damage, final-contact Bleed.
- Non-attacks restart destination/current stance idle in place. Encore retains repeat routing.
- Entropy entry: source displayed frames 1,3,5,...,33, each 50 ms (850 ms). Original 128×128 pixels, 1.35 scale and existing origin/position.
- Metadata is review-only: Four Sword held red/green, floating gold/blue; Entropy four floating gold; Fist Blade no weapons.
- Normal/quarter speed control, full mapping and 17-frame Entropy attack sheet. Local storage is isolated in memory.
- TypeScript and JS syntax checks passed. Local browser audit of all 66 entries: zero runtime errors; scale 1.35 and deck anchor y=75 retained after playback; no stuck busy state. This is coverage/anchor validation, not a full card-effect parity audit.
- Selected checks: Guard Up idle cue/Block; stance switch; Fraying Edge HP unchanged and 6 Bleed applied; Entropy entry; Fist Blade attack and corrected metadata after return.
- Screenshot check: toolbar separated from battle, Riley feet meet deck. Existing encounter-label clutter is not changed in this phase.
- Entropy sheet visually shows four blades restored by frame 13 through 17; frames 2–3 obscure Riley during merge, frame 6 partly obscures her during slash. Drawn foot jitter remains. No artwork/polish applied; fixed anchors do not remove source-art jitter.

Published review URL: https://tremendous-sea.pixellab.run/riley-phase2-review.html. Publication is review-only; Phase 2 is not integrated into live battles.
