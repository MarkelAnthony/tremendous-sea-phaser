/** Approved Phase 1 timing. Source frame numbers are one-based; source pixels are unchanged. */
export const PHASE1_TIMING = {
  FourSword: {
    frames: Array.from({ length: 21 }, (_, i) => i + 5),
    durations: Array.from({ length: 21 }, (_, i) => i === 20 ? 100 : 40),
    contacts: [9, 13, 17, 21],
    removed: [1, 2, 3, 4, 26, 27, 28, 29, 30, 31, 32, 33],
  },
  FistBlade: {
    frames: Array.from({ length: 17 }, (_, i) => i + 1),
    durations: Array.from({ length: 17 }, (_, i) => i === 16 ? 160 : 40),
    contacts: [8],
    removed: [],
  },
  Entropy: {
    frames: Array.from({ length: 17 }, (_, i) => i + 1),
    durations: [40, 40, 40, 40, 40, 40, 100, 66, 66, 66, 66, 66, 66, 66, 66, 66, 66],
    contacts: [7],
    removed: [],
  },
} as const;
