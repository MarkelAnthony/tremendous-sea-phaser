import "./SeaEyecatch.css";
// Victory eyecatches: an anime-style "eyecatch" card that plays when a fight is won.
// The captain plays a short to-camera move (intro), then settles into an idle loop that keeps
// running behind the victory panel for as long as the panel is open. One per fight tier.
//
// Everything is drawn on a small low-res canvas (320x200) that the browser scales up with
// pixelated rendering, so the background, effects and sprite share one chunky pixel grid.

export type EyecatchTier = "common" | "elite" | "boss";
type Clip = { file: string; w: number; h: number; frames: number; stillX: number; stillY: number; ms: number };
type Sword = { file: string; x: number; y: number };
type Captain = {
  clips: Record<EyecatchTier, { intro: Clip; idle: Clip }>;
  stillBottom: number;   // row where the still is cropped at the waist
  centerX: number;       // body centre inside the still
  // Floating weapons drawn behind the captain on their own layer (fixed count, never redrawn by AI).
  swords?: Sword[]; sparks?: Sword[];
  moon?: boolean;        // a full moon hangs in the sky on boss cards
  colors: { warm: string; warmDot: string; band: string; cool: string; coolDot: string; ray: string; spark: string[] };
  line: Record<EyecatchTier, string>;
};

const clip = (file: string, w: number, h: number, frames: number, stillX: number, stillY: number, ms: number): Clip =>
  ({ file, w, h, frames, stillX, stillY, ms });

const CAPTAINS: Record<string, Captain> = {
  Branch: {
    clips: {
      common: { intro: clip("branch-common_intro", 143, 152, 15, -12, -8, 70), idle: clip("branch-common_idle", 130, 143, 8, -22, -17, 120) },
      elite: { intro: clip("branch-elite_intro", 135, 150, 16, -17, -10, 70), idle: clip("branch-elite_idle", 135, 141, 8, -17, -19, 120) },
      boss: { intro: clip("branch-boss_intro", 149, 152, 16, -11, -8, 75), idle: clip("branch-boss_idle", 140, 145, 8, -14, -15, 120) },
    },
    stillBottom: 160, centerX: 85,
    colors: { warm: "#f07a2a", warmDot: "#d9601d", band: "#ffc04a", cool: "#2a1530", coolDot: "#3a1d40", ray: "#ffd77a", spark: ["#ffe9a0", "#ffb03a", "#ff7a2a"] },
    line: { common: "Branch’s fire burns victorious.", elite: "Not even close. Branch flexes on ’em.", boss: "Champion of the sea! The belt stays with Branch!" },
  },
  Riley: {
    clips: {
      common: { intro: clip("riley-common_intro", 127, 123, 16, 0, -5, 70), idle: clip("riley-common_idle", 114, 121, 8, -11, -7, 150) },
      elite: { intro: clip("riley-elite_intro", 100, 128, 16, -18, -1, 75), idle: clip("riley-elite_idle", 98, 123, 8, -18, -5, 150) },
      boss: { intro: clip("riley-boss_intro", 139, 148, 16, 10, 10, 75), idle: clip("riley-boss_idle", 124, 137, 8, 2, 5, 110) },
    },
    stillBottom: 128, centerX: 64,
    // Her four swords, cut from her sprite: gold + green on one side, red + blue on the other.
    swords: [{ file: "riley-gold", x: -20, y: 4 }, { file: "riley-green", x: 2, y: -14 }, { file: "riley-red", x: 102, y: -14 }, { file: "riley-blue", x: 124, y: 4 }],
    sparks: [{ file: "riley-spark_gold", x: -30, y: 0 }, { file: "riley-spark_cyan", x: -8, y: -20 }, { file: "riley-spark_gold", x: 116, y: -22 }, { file: "riley-spark_cyan", x: 146, y: -4 }],
    colors: { warm: "#d93d78", warmDot: "#bd2d64", band: "#ffd25a", cool: "#191d4d", coolDot: "#252a66", ray: "#ffe7a8", spark: ["#fff4c2", "#ffd25a", "#ff9ad0"] },
    line: { common: "Riley takes a bow. The crowd goes wild.", elite: "Encore! Riley sends her love.", boss: "Entropy unleashed. Riley stands golden." },
  },
  Broderick: {
    clips: {
      common: { intro: clip("brod-common_intro", 149, 138, 16, -12, 2, 70), idle: clip("brod-common_idle", 148, 129, 8, -13, -7, 150) },
      elite: { intro: clip("brod-elite_intro", 157, 137, 16, -9, 1, 75), idle: clip("brod-elite_idle", 145, 129, 8, -21, -7, 130) },
      boss: { intro: clip("brod-boss_intro", 133, 129, 16, -22, -7, 80), idle: clip("brod-boss_idle", 128, 114, 8, -24, -22, 130) },
    },
    stillBottom: 136, centerX: 88,
    colors: { warm: "#4c9a52", warmDot: "#3d8544", band: "#ffd25a", cool: "#1a2147", coolDot: "#262e5e", ray: "#fff2c4", spark: ["#fffbe0", "#ffe9a8", "#cfe0ff"] },
    moon: true,
    line: { common: "Broderick salutes. Good boy, good fight.", elite: "Broderick puffs up proud. Who’s a good captain?", boss: "The moon is full. Broderick howls in victory!" },
  },
};

export function hasEyecatch(captain: string | undefined): boolean {
  return !!captain && !!CAPTAINS[captain];
}
export function eyecatchLine(captain: string, tier: EyecatchTier): string {
  return CAPTAINS[captain]?.line[tier] || "The spoils are yours.";
}

const CW = 336, CH = 212;
// An upright phone shows only a narrow slice of the picture. There the captain is centred in it and stands higher, clear of the panel.
const TALL = 52;
const images: Record<string, HTMLImageElement> = {};
function img(file: string): HTMLImageElement {
  if (!images[file]) {
    const im = new Image();
    im.src = new URL(`art/eyecatch/${file}.png`, document.baseURI).href;
    images[file] = im;
  }
  return images[file];
}
export function preloadEyecatches(): void {
  for (const cap of Object.values(CAPTAINS))
    for (const t of Object.values(cap.clips)) { img(t.intro.file); img(t.idle.file); }
  for (const cap of Object.values(CAPTAINS)) for (const w of [...(cap.swords || []), ...(cap.sparks || [])]) img(w.file);
}

// Mounts the eyecatch stage into `host` and returns a stop function.
export function mountEyecatch(host: HTMLElement, captain: string, tier: EyecatchTier): () => void {
  const cap = CAPTAINS[captain];
  const canvas = document.createElement("canvas");
  canvas.width = CW; canvas.height = CH; canvas.className = "sea-eyecatch-stage";
  canvas.dataset.captain = captain; canvas.dataset.tier = tier;
  host.append(canvas);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const { intro, idle } = cap.clips[tier];
  const introMs = intro.frames * intro.ms;
  const start = performance.now();
  const baseX = 86 - cap.centerX, baseY = CH - cap.stillBottom + 2; // still's top-left: body centred in the left third
  let raf = 0;
  // Embers for the boss card: fixed seeds, recycled as they rise.
  const embers = Array.from({ length: 26 }, (_, i) => ({ x: (i * 53) % CW, y: (i * 97) % CH, v: 8 + (i * 7) % 14, c: i % 3 }));

  const tall = (): boolean => window.innerHeight > window.innerWidth;
  const background = (t: number): void => {
    const c = cap.colors;
    // Stair-stepped diagonal split: warm on the left, cool on the right, a gold band between.
    for (let y = 0; y < CH; y++) {
      const split = Math.round(176 + (CH - y) * 0.42);
      ctx.fillStyle = c.warm; ctx.fillRect(0, y, split, 1);
      ctx.fillStyle = c.band; ctx.fillRect(split, y, 6, 1);
      ctx.fillStyle = c.cool; ctx.fillRect(split + 6, y, CW - split - 6, 1);
    }
    // Halftone dots drifting slowly down-right, 2x2 pixels, darker than their field.
    const off = Math.floor(t / 90) % 8;
    for (let y = -8; y < CH; y += 8)
      for (let x = -8; x < CW; x += 8) {
        const px = x + off + ((y / 8) % 2 ? 4 : 0), py = y + off;
        const split = Math.round(176 + (CH - py) * 0.42);
        ctx.fillStyle = px < split ? c.warmDot : c.coolDot;
        if (px > split - 2 && px < split + 8) continue;
        ctx.fillRect(px, py, 2, 2);
      }
    if (tier !== "common") {
      // Speed rays fanning out from behind the captain, turning slowly.
      const cx = 86, cy = 104, n = tier === "boss" ? 14 : 10, spin = t / (tier === "boss" ? 2600 : 4200);
      ctx.fillStyle = c.ray;
      for (let i = 0; i < n; i++) {
        const a = spin + (i / n) * Math.PI * 2;
        for (let r = 40; r < 220; r += 3) {
          const w = Math.max(1, Math.floor(r / 34));
          ctx.globalAlpha = tier === "boss" ? 0.5 : 0.32;
          ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), w, w);
        }
      }
      ctx.globalAlpha = 1;
    }
    if (tier === "boss" && cap.moon) {
      // Pixel full moon (stair-stepped circle with two craters) above the howl.
      const mx = tall() ? 112 : 148, my = 34, r = 22;
      for (let y = -r; y <= r; y++) {
        const half = Math.floor(Math.sqrt(r * r - y * y));
        ctx.fillStyle = "#fff6d8"; ctx.fillRect(mx - half, my + y, half * 2 + 1, 1);
        ctx.fillStyle = "#f1e2b0"; ctx.fillRect(mx + Math.floor(half * 0.45), my + y, Math.ceil(half * 0.55) + 1, 1);
      }
      ctx.fillStyle = "#e6d39c"; ctx.fillRect(mx - 10, my - 8, 6, 5); ctx.fillRect(mx + 4, my + 6, 8, 6); ctx.fillRect(mx - 4, my + 12, 4, 3);
    }
    if (tier === "boss") {
      for (const e of embers) {
        const y = Math.round((e.y - (t / 1000) * e.v * 3) % CH + CH) % CH;
        const x = Math.round(e.x + Math.sin((t / 600) + e.x) * 3);
        ctx.fillStyle = c.spark[e.c]; ctx.fillRect(x, y, e.c === 0 ? 1 : 2, e.c === 0 ? 1 : 2);
      }
    }
  };

  const draw = (): void => {
    const t = performance.now() - start, up = tall() ? TALL : 0;
    canvas.classList.toggle("tall", !!up);
    ctx.clearRect(0, 0, CW, CH);
    background(t);
    const playingIntro = t < introMs;
    const cl = playingIntro ? intro : idle;
    const f = playingIntro ? Math.floor(t / intro.ms) : Math.floor((t - introMs) / idle.ms) % idle.frames;
    // Floating swords: fly in from off-screen during the first half-second, then bob gently,
    // each on its own phase. Sparkles twinkle on and off.
    (cap.swords || []).forEach((w, i) => {
      const sw = img(w.file); if (!sw.complete || !sw.naturalWidth) return;
      if (up && (i === 0 || i === 3)) return;   // only the near pair fits an upright phone
      const k = Math.min(1, t / 520); const ease = 1 - Math.pow(1 - k, 3);
      const fromY = -sw.naturalHeight - 20 - i * 14;
      const bob = Math.round(Math.sin(t / 420 + i * 1.7) * 2);
      const y = Math.round(fromY + (baseY + w.y - fromY) * ease) + (k >= 1 ? bob : 0);
      ctx.drawImage(sw, baseX + w.x + (up ? (i === 1 ? 14 : -5) : 0), y - up);
    });
    (cap.sparks || []).forEach((w, i) => {
      const sp = img(w.file); if (!sp.complete || !sp.naturalWidth || t < 520) return;
      if (Math.floor(t / 260 + i * 1.3) % 3 === 2) return;
      ctx.drawImage(sp, baseX + w.x, baseY + w.y - up);
    });
    const im = img(cl.file);
    if (im.complete && im.naturalWidth) ctx.drawImage(im, f * cl.w, 0, cl.w, cl.h, baseX - cl.stillX, baseY - cl.stillY - up, cl.w, cl.h);
    canvas.dataset.phase = playingIntro ? "intro" : "idle";
    canvas.dataset.frame = String(f);
    raf = requestAnimationFrame(draw);
  };
  draw();
  return () => { cancelAnimationFrame(raf); canvas.remove(); };
}
