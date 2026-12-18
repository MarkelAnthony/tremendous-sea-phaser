# Broderick normal idle integration verification

Deployed https://tremendous-sea.pixellab.run/ and browser-tested in real combat.

- Native sheet: twenty 128x128 cells; 90ms each, 1.8-second loop, five unique poses. First and last cells exactly match the locked master. No resampling. Lower body unchanged in every frame; stable alpha bounds.
- Cloth polish: replaced spatially interleaved sampling with contiguous breathing bands. Retained the review ear-flick sequence at frames 14, 15, 16 only.
- Normal idle frames advance and repeat in the live encounter. Diagnostic frame 0 appears as null because existing playtest uses `frame.name || null`; not an absent texture.
- Normal visible height 130, originY .953125, scale 1.2149532710280373; feetY 355.
- Rifle Fire via real card and target buttons: enemy HP32 ->29, energy3 ->2.
- End turn returns to player phase, energy3; enemy intent advanced.
- Full Moon flag true selects exact approved still, visible height220 feetY355, static __BASE frame across 1.9 seconds; false resumes advancing normal idle frames.
- gameErrors remained empty.
- Visual limitation: breathing and ear flick too subtle for the browser reviewer to certify natural motion at 780x493 viewport. Do not claim anatomical perfection. Existing enemy placeholder remains a red rectangle, unrelated to this change.
- Existing unit suite remains 21 passed / 1 failed (pre-existing phase1 production-source isolation check); no unrelated repairs attempted.
- Locked masters and Character IDs note unchanged. No registration or generation charges. Riley/Branch code, combat rules and other clips untouched.
