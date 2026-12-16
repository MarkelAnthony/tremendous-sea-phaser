# Riley stance transitions — UNAPPROVED REVIEW ONLY

Read RILEY_CANON.md before work. No live integration, build, deploy or release is authorized.

Generated using animate_image with both approved idle first frames as pinned endpoints, 128x128, east-facing, 8 generated frames plus source. Actual charge: 2 + 2 = 4 generations (approved estimate 4–8). No scaling or source-art modification. Source asset receipts are recorded in review.json. Final review endpoint PNGs are copied from the approved destination idle because generator output was not RGBA-byte-identical; interior frames are unchanged. Nine review frames hold 60ms each except final 40ms, total 520ms.

1-frames.png and 2-frames.png show RAW generated contact sheets, numbered 1–9. Folder 1 and folder 2 contain exact-endpoint review sequences; raw source frames remain in synced assets unchanged.

Measured all source frames: 128x128, lowest nonempty row 123, original first frame exact. This establishes canvas/deck alignment, not perfect body-scale fidelity. Do not change gameplay scale.

Visual inspection flags:
- Four Sword -> Fist Blade: unwanted slash/smear-like motion near the later frames; does not reliably read as a restrained short form. Alpha bounds reach x=0 in two frames, so left-edge sword clipping needs human inspection.
- Fist Blade -> Four Sword: sword continuity/draw is ambiguous in middle frames; individual green and pink/red sword grabs not clearly conveyed.
- No obvious detached limbs reported by visual inspection; not a guarantee of final quality.

Not approved; no silent regeneration. User must review before integration. More expensive skeleton control cannot pin both endpoints and is not an established quality upgrade for this task. Stored Pro animation is quote-gated, not proven better. End-pinned animate_image selected to prioritize exact idle joins.

Neither transition is imported by the game. No gameplay or other-character files changed in this turn. Previous local no-effect switch changes were already committed before this turn; live deployment remains untouched.
