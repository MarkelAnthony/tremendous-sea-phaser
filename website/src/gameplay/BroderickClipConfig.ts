/** Broderick-only presentation timings. Contact callbacks apply the unchanged rules. */
export const BRODERICK_CLIPS = {
  reload: { size: 128, frames: 13, duration: 700, contact: 0.72 },
  // Shot: 180px-wide frames so the level barrel and baked muzzle flash fit. Flash on frame 6 (320 ms);
  // damage lands when the code-drawn tracer reaches the target, 90 ms later.
  shot: { size: 128, width: 180, frames: 10, duration: 670, contact: 410 / 670, flash: 320, durations: [60, 60, 70, 70, 60, 80, 80, 70, 60, 60] },
  // Claw: claws out, overhead rake; strike frame starts at 240 ms.
  claw: { size: 128, frames: 12, duration: 605, contact: 240 / 605, durations: [40, 40, 50, 50, 60, 50, 70, 60, 50, 45, 45, 45] },
  bite: { size: 128, frames: 9, duration: 580, contact: 0.48 },
  block: { size: 128, frames: 9, duration: 720, contact: 0.50 },
  transform: { size: 192, frames: 13, duration: 1100, contact: 0.50 },
  'moon-idle': { size: 192, frames: 13, duration: 1800, contact: 0 },
  rake: { size: 192, frames: 9, duration: 760, contact: 0.48 },
  'moon-block': { size: 192, frames: 9, duration: 760, contact: 0.50 },
} as const;
export type BroderickClipCfg = { size: number; frames: number; duration: number; contact: number; width?: number; flash?: number; durations?: readonly number[] };
export type BroderickClip = keyof typeof BRODERICK_CLIPS;
