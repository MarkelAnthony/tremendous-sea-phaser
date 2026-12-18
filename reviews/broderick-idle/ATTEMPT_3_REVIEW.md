# Normal idle — third attempt and precision study

Review-only work. No deployment, runtime wiring, game version, or canon changes. Riley and Branch untouched.

Direct-from-locked-master V3 job 6d3d2fd9-e42a-40b8-bae9-dc0371d785eb, saved image asset a6e01572-d919-5305-940a-ecdac0e2abe6. Estimated 4–6, charged 4 generations. 16 generated frames plus input. Rejected: visible rifle/stance drift. See attempt-3-sheet.png and attempt-3.json. No scaling performed.

Precision study: build-precision-idle.py derives frames directly from locked normal master. Its SHA-256 is asserted before work. Native 128×128 and alpha silhouette exactly unchanged in every frame. Only 22 interior blue cloth pixels differ in the inhale pose; all other RGBA pixels frozen, including rifle, monocle, boots and feet. 18 frames at 100 ms = 1800 ms, with exact-master holds across seam. GIF encodes repeated identical poses as holds. No generation-tool cost for this manual study.

LIMITATIONS: this is a two-pose cloth-shading study, not a finished breathing-and-ear-twitch animation. No ear twitch or code glint. Not called flawless. Image inspection cannot verify temporal smoothness (only one GIF frame viewed). No real-fight tests, because integration is not authorized. No next clip started.
