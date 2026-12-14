# Phase 4 approved routing — isolated implementation

User approved the audit assignments. The isolated entry `branch-phase4-playback.html` uses a review-only support controller and spell routing override. Live `startSea`, UI, card effects, clip art and timings remain unchanged. No Riley files changed.

13 spell fallback cards now use fire/cast in the review. Ten support cards use their approved block/heal/fire gestures, including at zero heat or full health. Actual effect-driven block/heal follow-ups remain; a support card's matching primary gesture is not duplicated. Christmas Dinner still grants energy only. Physical punches and dedicated specials retain existing routing.

Removed unused SeaApprovedBranchTiming.ts after confirming its constant has no source consumers. The active 17-frame fire clip retains its existing 1700 ms timing.

Review controls load real cards into an isolated two-target battle, play through the existing card resolver, expose measured animation state and support quarter-speed playback. Static inventory and duration comparison remain at branch-phase4-review.html.

Release gate: review only; no live integration approved or performed.

Browser verification: all 23 changed card assignments passed the measured playback audit with no mismatches. Phoenix Straight, Twin Strike and Hot Hand retained jab. At zero heat Banked Coals played block with Block remaining zero; at full HP Christmas Dinner played heal with HP remaining 75 and energy increasing to 100. The real slow-motion button set scene, animation and tween scales to 0.25. No runtime errors reported. Reviewed playback visually at normal speed as well as the accelerated routing audit.
