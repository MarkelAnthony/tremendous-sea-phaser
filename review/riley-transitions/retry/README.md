# Riley stance transitions — second pass, UNAPPROVED

Review only. No live imports, code changes, deployment or public release.
Read RILEY_CANON.md and visually compared approved endpoints to master before generation.
User authorized retry within remaining 4 generations. animate_image, 8 generated frames per direction, both approved idle endpoints supplied. Actual charge 2 + 2 = 4 generations; cumulative two passes = 8 generations (chat usage excluded).

Source receipts: review.json asset_root fields. Native 128x128, no resizing. Review first/last PNGs use exact approved idle endpoint pixels copied from prior endpoint-locked review. Generated first frames were exact, generated final frames were not exact and were replaced only in these review copies. Interior frames unmodified. 9 frames, 60ms each except last 40ms, total 520ms. Every image's bottom alpha bound is y=124 (lowest row 123), matching deck baseline. This measures canvas/baseline, not perfect bodily silhouette fidelity or seamless intermediate motion.

Sheets shown in chat with read_image: 1-frames.png and 2-frames.png.

Critical review:
- Four Sword to Fist Blade: no large slash trails reported; later poses still read as a flourish/throw rather than the requested restrained short form. Small pink marks near middle frames, sword continuity ambiguous.
- Fist Blade to Four Sword: draw is implied; lacks a clearly visible separate grasp of both green and pink/red hilts. Frame index 6 reaches source top row y=0; possible sword-tip clipping. No padding or scaling applied to conceal this.
- Both start/end on exact approved idle pixels, but this alone does not guarantee visually seamless joins; no gameplay test or approval claim.

Do not silently regenerate. Current authorized asset budget spent. Await user review, direction, and any additional cost approval. No Branch/Broderick or game logic/art-source files modified.
