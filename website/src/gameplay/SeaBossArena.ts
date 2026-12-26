import Phaser from "phaser";
import { actLit } from "./SeaActLight";

/**
 * Boss arenas: replace the captain's own ship for a boss fight.
 * Presentation only; the rules in legacy/ui.js are untouched.
 */
type Arena = {
  key: string; file: string; theme: string; surface: string;
  /** where the captain stands on this deck (screen x) */
  playerX?: number;
  /** screen x range the enemies are spread across */
  enemyZone?: [number, number];
  /** flooding: cumulative reveal stages drawn in the arena's own style, shown as the boss loses HP */
  flood?: { dir: string; stages: number };
};

const ARENAS: Record<string, Arena> = {
  "Failed Dread Pirate Scott": {
    key: "arena-scott-flagship",
    file: "art/arenas/scott-flagship.png",
    theme: "Scott's oversized flagship, half-sunk and tilting",
    surface: "Flooding flagship deck beneath fighters at y=355",
    playerX: 280,
    flood: { dir: "art/arenas/scott-flood", stages: 10 },
  },
  "Krabby Twins": {
    key: "arena-krabby-cove",
    file: "art/arenas/krabby-cove.png",
    theme: "A tidepool cove at low tide; the twins' candy-shell home behind",
    surface: "Wet sand and flat rock beneath fighters at y=355",
    playerX: 220,
    enemyZone: [480, 730],
  },
  "Rejected Sirens": {
    key: "arena-sirens-outcrop",
    file: "art/arenas/sirens-outcrop.png",
    theme: "A moonlit rock outcrop at sea, a cracked ledge for a stage",
    surface: "Cracked rock ledge beneath fighters at y=355",
    playerX: 200,
    enemyZone: [440, 860],
  },
  "Admiral Aflam": { key: "arena-aflam-flagship", file: "art/arenas/aflam-flagship.png", theme: "Flag deck of the Navy flagship", surface: "Floor beneath fighters at y=355", playerX: 220, enemyZone: [680, 680] },
  "University of Fish": { key: "arena-fish-lecture-hall", file: "art/arenas/fish-lecture-hall.png", theme: "A sunken coral lecture hall", surface: "Floor beneath fighters at y=355", playerX: 170, enemyZone: [430, 850] },
  "Armored Tentacle": { key: "arena-tentacle-whirlpool", file: "art/arenas/tentacle-whirlpool.png", theme: "A candy raft over a syrup whirlpool", surface: "Floor beneath fighters at y=355", playerX: 220, enemyZone: [680, 680] },
  "King in Green": { key: "arena-king-vault", file: "art/arenas/king-vault.png", theme: "The Emporium's back vault", surface: "Floor beneath fighters at y=355", playerX: 190, enemyZone: [680, 680] },
  "Concept of Sweet": { key: "arena-sweet-plaza", file: "art/arenas/sweet-plaza.png", theme: "A plaza too perfect and too still", surface: "Floor beneath fighters at y=355", playerX: 200, enemyZone: [680, 680] },
  "Yellow Yonka": { key: "arena-yonka-factory", file: "art/arenas/yonka-factory.png", theme: "The confectionery factory floor", surface: "Floor beneath fighters at y=355", playerX: 200, enemyZone: [680, 680] },
  "Hours That Pass": { key: "arena-hours-clocktower", file: "art/arenas/hours-clocktower.png", theme: "Inside the wax clock tower", surface: "Floor beneath fighters at y=355", playerX: 200, enemyZone: [680, 680] },
  "True Yonk's Shadow": { key: "arena-shadow-abyss", file: "art/arenas/shadow-abyss.png", theme: "The factory collapsing into the dark", surface: "Floor beneath fighters at y=355", playerX: 200, enemyZone: [680, 680] },
};

const g = window as unknown as Record<string, unknown>;
const floodKey = (a: Arena, k: number) => `${a.key}-flood-${k}`;

const EVENT_BACKDROPS: Record<number, string> = { 1: "art/arenas/event-act1.png", 2: "art/arenas/event-act2.png", 3: "art/arenas/event-act3.png" };

export function preloadBossArenas(scene: Phaser.Scene): void {
  for (const [act, file] of Object.entries(EVENT_BACKDROPS)) scene.load.image(`event-backdrop-act${act}`, new URL(file, document.baseURI).href);
  for (const a of Object.values(ARENAS)) {
    scene.load.image(a.key, new URL(a.file, document.baseURI).href);
    if (a.flood) for (let k = 1; k <= a.flood.stages; k++) scene.load.image(floodKey(a, k), new URL(`${a.flood.dir}/${String(k).padStart(2, "0")}.png`, document.baseURI).href);
  }
}

/* ---- Flooding (Scott): seawater creeps across the planks as he weakens ---- */
type Flood = { scene: Phaser.Scene; layers: Phaser.GameObjects.Image[]; stage: number; boss: string; surging: boolean };
let flood: Flood | null = null;
let current: Arena | null = null;

function showStage(f: Flood, stage: number): void {
  stage = Math.max(0, Math.min(f.layers.length, stage));
  if (stage === f.stage) return;
  f.layers.forEach((img, i) => {
    const on = i < stage;
    if (!img.active) return;
    f.scene.tweens.killTweensOf(img);
    if (on && !img.visible) { img.setVisible(true).setAlpha(0); f.scene.tweens.add({ targets: img, alpha: 1, duration: 700, ease: "Sine.easeOut" }); }
    else if (on) img.setAlpha(1);
    else if (img.visible) f.scene.tweens.add({ targets: img, alpha: 0, duration: 500, onComplete: () => img.setVisible(false) });
  });
  f.stage = stage;
}

/** Draws the boss arena if one of these enemies has one. Returns false to fall back to the captain's ship. */
export function drawBossArena(scene: Phaser.Scene, root: Phaser.GameObjects.Container, captain: string, enemyNames?: string[]): boolean {
  current = null; flood = null;
  const boss = enemyNames?.map((n) => n.replace(/\s*\(.*\)\s*$/, "").replace(/: True Form$/, "")).find((n) => ARENAS[n]);
  if (!boss) return false;
  const a = ARENAS[boss];
  if (!scene.textures.exists(a.key)) return false;
  root.add(scene.add.image(0, 0, actLit(scene, a.key, .55)).setOrigin(0).setScale(2));
  root.setData("shipCaptain", captain);
  root.setData("shipTheme", a.theme);
  root.setData("combatSurface", a.surface);
  root.setData("deckArt", a.key);
  current = a;
  if (a.flood && scene.textures.exists(floodKey(a, 1))) {
    const layers: Phaser.GameObjects.Image[] = [];
    for (let k = 1; k <= a.flood.stages; k++) {
      const img = scene.add.image(0, 0, actLit(scene, floodKey(a, k), .55)).setOrigin(0).setScale(2).setVisible(false);
      root.add(img); layers.push(img);
    }
    const f: Flood = { scene, layers, stage: 0, boss, surging: false };
    flood = f;
    layers[0].once(Phaser.GameObjects.Events.DESTROY, () => { if (flood === f) flood = null; });
  }
  return true;
}

/** Called on every combat redraw: the flood follows the boss's missing HP. */
function updateBossArena(_scene: Phaser.Scene, enemies: { name: string; hp: number; maxHp: number; alive: boolean }[]): void {
  const f = flood;
  if (!f || f.surging) return;
  const boss = enemies?.find((e) => e.name === f.boss);
  if (!boss || !boss.alive) return;
  const missing = 1 - Math.max(0, boss.hp) / Math.max(1, boss.maxHp);
  showStage(f, Math.round(missing * f.layers.length));
}

/** A brief swell (Rising Tide, Last Stand, his death): the water surges a stage forward, then settles. */
function bossArenaSurge(px: number): void {
  const f = flood;
  if (!f || f.surging) return;
  const base = f.stage, extra = px >= 36 ? 2 : 1;
  f.surging = true;
  showStage(f, base + extra);
  f.scene.time.delayedCall(900, () => { f.surging = false; if (flood === f) showStage(f, base); });
}

/** Screen x where the captain should stand on the current arena, if it says. */
g.seaArenaPlayerX = () => current?.playerX;
/** Texture key of this act's event backdrop, if it has one and it loaded. */
g.seaEventBackdrop = (scene: Phaser.Scene, act: number) => { const k = `event-backdrop-act${act}`; return scene.textures.exists(k) ? k : null; };
/** Screen x range for the enemies on the current arena, if it says. */
g.seaArenaEnemyZone = () => current?.enemyZone;
g.seaInArena = () => !!current;
g.updateBossArena = updateBossArena;
g.bossArenaSurge = bossArenaSurge;
g.bossArenaWater = () => (flood ? { stage: flood.stage, of: flood.layers.length } : null);
