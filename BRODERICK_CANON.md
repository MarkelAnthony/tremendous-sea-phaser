# Broderick — locked canon (the ONLY Broderick)

The user chose normal option 2 with a monocle and Full Moon option B (battle-ready), then approved locking both with “proceed”. All future Broderick art MUST start from the exact approved master for the appropriate form below. Do not use other drafts or the former gold placeholder as references.

## Identity
Normal: very short grey wolf captain, stern and disciplined, soldier first. Blue musket-era French soldier uniform with gold trim, no hat, golden rifle, gold-rimmed monocle with a fine chain. East-facing side view.
Full Moon: the SAME individual enlarged, pink fur, stretched uniform, rifle slung on his back, exposed claws; approved battle-ready option B. Preserve the selected image, not an alternate silhouette.

## Locked masters
- Normal option 2 + monocle: `website/public/art/broderick/normal-master.png`
  - Exact copy of `assets/images/f1f21037-7618-5f99-9c12-0b5409197c9c/image.png`.
  - Gallery asset ID: `f1f21037-7618-5f99-9c12-0b5409197c9c`.
  - Native canvas: 128×128.
  - SHA-256: `9e26cc152246ebb3a199454cd0701a16fed35379fbfe007ccfcb95b395aee570`.
- Full Moon option B: `website/public/art/broderick/fullmoon-master.png`
  - Exact copy of `assets/images/06a4ba1a-6719-500d-bcf7-e412853ab788/image.png`.
  - Gallery asset ID: `06a4ba1a-6719-500d-bcf7-e412853ab788`.
  - Native canvas: 192×192.
  - SHA-256: `26dd5a2be836aec8f956a969c7957711943e0581b873e0d82da1aecaca8c619b`.

## Character IDs
Neither still is a registered character yet. Character IDs: **not created** for both forms. The gallery asset IDs above are NOT character IDs. Do not invent IDs or generate rotations to fill this section. Registering characters/rotations is a separate priced, approval-gated step; the still implementation needs neither.

## Approved keep-list
1. Normal master above, including its approved monocle as drawn.
2. Full Moon B master above.
Only these two stills are approved. No animations, alternate designs, or new retouching are approved. Do not silently redraw the subtle monocle or any other approved detail.

## Fight placement
- Normal visible height: 130 px, versus unchanged Riley about 158 px and Branch 176 px.
- Normal alpha bounds (alpha >100): left 6, top 15, right-exclusive 117, bottom-exclusive 122.
- Origin: (61.5/128, 122/128); display scale: 130/107. Local boots y=75 within the existing combat container gives deck y=355.
- Full Moon intended visible height: 220 px (allowed target 210–230). Feet must share deck y=355 when separately authorized for integration. Full Moon remains source art only, not an active swap.

## Release boundaries
The normal still replacement is prepared in source only. No deployment or new published version is authorized. Riley, Branch, combat rules, generic deck and arenas remain unchanged. Arena Step 2 requires its own cost disclosure and approval before generation. Crew art remains deferred; no crew characters or dogs are to be placed on the ship.

## Before future generation
Show the correct locked master, state the cost before spending, and obtain approval for that step. No new work may start from other Broderick art.

## Integration authorized
The user approved the Howling Shell draft and requested all approved art be added to the game. Normal option 2 and Full Moon B now use the exact locked stills; the existing `fullMoonActive` combat flag selects the form (130/220 px, shared feet at y=355). No new animations, retouching, crew or dogs. Howling Shell uses the approved separate 1000×494 backdrop/deck copied from `reviews/howling-shell/` into `website/public/art/howling-shell/`. This approval supersedes the earlier source-only release boundary and Full Moon source-only restriction. Riley, Branch and combat rules remain unchanged.


## Pending approval: rifle shot + claw swipe redo
New `shot.png` (180x128 frames) and `claw.png` replace the earlier clips on branch `claude/broderick-shot-claw` only. Generated from the locked normal master; see `reviews/broderick-shot-claw/NOTES.md`. Not approved until the user says so.
