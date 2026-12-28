import Phaser from "phaser";
import { LATE_ENEMY_ART } from "./SeaEnemyArtLate";

/**
 * Enemy art: replaces the placeholder rectangles for enemies that have approved art.
 * Rules live in legacy/ui.js; this module is presentation only. Every enemy action always
 * resolves exactly once, even if the battle is torn down mid-animation.
 * See docs/ENEMY_ART.md for the art rules.
 */
type Clip = { frames: number; durations: readonly number[]; contact?: number };
type Fx = "sand" | "song" | "flex" | "shard" | "spell" | "cannon" | "wail" | "tide" | "coin" | "slam" | "siren" | "aria" | "harmony" | "shell" | "claws";
/** A boss move: plays its own clip when the intent text matches. */
type Move = { when: RegExp; clip: string; fx?: Fx; lunge?: number; shake?: [number, number] };
export type EnemyArt = {
  dir: string; w: number; h: number;
  /** feet anchor inside the frame, px */
  ox: number; oy: number;
  scale: number;
  /** standing height in frame px, for the name label (defaults to a guess from the frame) */
  body?: number;
  /** how far (screen px) the enemy steps toward the captain while attacking */
  lunge: number;
  idle: Clip; attack: Clip; special?: Clip;
  /** intent text that triggers the special move instead of the normal attack */
  specialWhen?: RegExp; specialFx?: Fx; specialUsesAttack?: boolean;
  attackFx?: Fx;
  /** frame px the projectile leaves from (defaults to the front of the body) */
  muzzle?: [number, number];
  /** extra named clips (bosses), picked by `moves` */
  clips?: Record<string, Clip>; moves?: Move[];
  /** custom death clip; the enemy then sinks away */
  death?: Clip;
};

/** One art entry, or one per group member (e.g. three different Bilge Crabs). */
export /** Rejected Sirens: intents come from ui.js (only the lowest-HP sister acts). */
const SIREN_MOVES: Move[] = [
  { when: /Solo Aria/, clip: "aria", fx: "aria", shake: [260, 0.01] },
  { when: /Harmony/, clip: "harmony", fx: "harmony" },
];

/** Krabby Twins: one braces while the other attacks; Twin Fury at 30% HP. */
const KRABBY_MOVES: Move[] = [
  { when: /Twin Fury/, clip: "fury", fx: "claws", lunge: 70, shake: [300, 0.012] },
  { when: /Braces/, clip: "brace", fx: "shell" },
];

/** Event enemies borrow a random elite's behaviour: their power-up clip plays on any non-attack turn. */
const EVENT_SPECIAL = /\(0 dmg/;

const ENEMY_ART: Record<string, EnemyArt | EnemyArt[]> = {
  "Grunt Pirate": { dir: "grunt", w: 224, h: 146, ox: 126.5, oy: 121, scale: 1.2, lunge: 60, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 11, durations: [60, 60, 90, 100, 80, 60, 60, 60, 60, 60, 60], contact: 210 } },
  "Reef Crab": { dir: "reef-crab", w: 135, h: 139, ox: 96.5, oy: 118, scale: 1.2, lunge: 50, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 12, durations: [60, 60, 60, 90, 100, 80, 60, 60, 60, 60, 60, 60], contact: 270 } },
  "Squabbling Gull": { dir: "gull", w: 111, h: 78, ox: 77.5, oy: 76, scale: 1.2, lunge: 60, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 11, durations: [60, 60, 60, 60, 60, 90, 100, 80, 60, 60, 60], contact: 390 } },
  "Sand Viper Fish": { dir: "sand-viper", w: 168, h: 119, ox: 123.5, oy: 117, scale: 1.2, lunge: 55, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 9, durations: [60, 60, 90, 100, 80, 60, 60, 60, 60], contact: 210 }, specialWhen: /Tire \(0 dmg\)/, specialFx: "sand", specialUsesAttack: true },
  "Drowned Sailor": { dir: "drowned-sailor", w: 185, h: 119, ox: 131.0, oy: 117, scale: 1.2, lunge: 45, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 10, durations: [60, 60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 210 } },
  "Mermaid Enchantress": { dir: "mermaid", w: 157, h: 144, ox: 59.0, oy: 120, scale: 1.2, lunge: 40, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 11, durations: [60, 60, 60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 270 }, special: { frames: 10, durations: [60, 60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 210 }, specialWhen: /Rattled/, specialFx: "song" },
  "Bilge Crab Swarm": [
    { dir: "bilge-a", w: 91, h: 42, ox: 61.5, oy: 39, scale: 1.2, lunge: 40, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 9, durations: [60, 60, 60, 60, 90, 100, 80, 60, 60], contact: 330 } },
    { dir: "bilge-b", w: 78, h: 59, ox: 65.0, oy: 57, scale: 1.2, lunge: 40, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 9, durations: [60, 60, 60, 90, 100, 80, 60, 60, 60], contact: 270 } },
    { dir: "bilge-c", w: 108, h: 72, ox: 94.0, oy: 68, scale: 1.2, lunge: 40, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 9, durations: [60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 150 } },
  ],
  "Middle Class Merman": { dir: "merman", w: 234, h: 141, ox: 148.0, oy: 135, scale: 1.2, lunge: 60, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 10, durations: [60, 60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 210 }, special: { frames: 10, durations: [60, 60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 210 }, specialWhen: /Building Fury/, specialFx: "flex" },
  "Rock Candy Brute": { dir: "rock-brute", w: 173, h: 156, ox: 98.0, oy: 141, scale: 1.2, lunge: 40, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 9, durations: [60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 150 }, special: { frames: 11, durations: [60, 60, 60, 60, 90, 100, 80, 60, 60, 60, 60], contact: 330 }, specialWhen: /Shell Fragments/, specialFx: "shard" },
  "Reef Witch": { dir: "reef-witch", w: 175, h: 148, ox: 99.0, oy: 145, scale: 1.2, lunge: 40, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 9, durations: [60, 60, 60, 90, 100, 80, 60, 60, 60], contact: 270 }, special: { frames: 12, durations: [60, 60, 60, 60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 330 }, specialWhen: /\(0 dmg\)/, specialFx: "spell" },
  "Iron-Hulled Coast Bandit": { dir: "coast-bandit", w: 238, h: 129, ox: 133.5, oy: 125, scale: 1.2, lunge: 0, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 13, durations: [60, 60, 60, 60, 60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 390 }, attackFx: "cannon", muzzle: [33, 37] },
  "Drowned Choir": { dir: "choir", w: 116, h: 120, ox: 83.0, oy: 116, scale: 1.2, lunge: 15, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 12, durations: [60, 60, 60, 60, 90, 100, 80, 60, 60, 60, 60, 60], contact: 330 }, attackFx: "wail", specialWhen: /Singing/, specialUsesAttack: true, specialFx: "harmony" },
  "Anchor Brothers": [
    { dir: "bro-a", w: 221, h: 149, ox: 130.5, oy: 119, scale: 1.2, lunge: 40, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 11, durations: [60, 60, 90, 100, 80, 60, 60, 60, 60, 60, 60], contact: 210 } },
    { dir: "bro-b", w: 232, h: 147, ox: 125.5, oy: 120, scale: 1.2, lunge: 40, idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] }, attack: { frames: 13, durations: [60, 60, 60, 90, 100, 80, 60, 60, 60, 60, 60, 60, 60], contact: 270 } },
  ],
  "Rejected Sirens": [
    { dir: "siren-shriek", w: 158, h: 131, ox: 89.0, oy: 125, scale: 1.3, lunge: 30, attackFx: "siren",
      idle: { frames: 8, durations: [130, 130, 130, 130, 130, 130, 130, 130] },
      attack: { frames: 15, durations: [70, 70, 70, 70, 70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70], contact: 600 },
      clips: { harmony: { frames: 16, durations: [70, 70, 70, 70, 70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70, 70], contact: 600 }, aria: { frames: 16, durations: [70, 70, 70, 70, 70, 70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70], contact: 670 } },
      moves: SIREN_MOVES,
      death: { frames: 15, durations: [90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 400] } },
    { dir: "siren-lead", w: 185, h: 128, ox: 101.0, oy: 123, scale: 1.3, lunge: 30, attackFx: "siren",
      idle: { frames: 8, durations: [130, 130, 130, 130, 130, 130, 130, 130] },
      attack: { frames: 16, durations: [70, 70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70, 70, 70, 70, 70], contact: 390 },
      clips: { harmony: { frames: 11, durations: [70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70], contact: 320 }, aria: { frames: 16, durations: [70, 70, 70, 70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70, 70, 70], contact: 530 } },
      moves: SIREN_MOVES,
      death: { frames: 12, durations: [90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 400] } },
    { dir: "siren-feral", w: 158, h: 132, ox: 93.0, oy: 125, scale: 1.3, lunge: 30, attackFx: "siren",
      idle: { frames: 8, durations: [130, 130, 130, 130, 130, 130, 130, 130] },
      attack: { frames: 12, durations: [70, 110, 120, 90, 70, 70, 70, 70, 70, 70, 70, 70], contact: 180 },
      clips: { harmony: { frames: 16, durations: [70, 70, 70, 70, 70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70, 70], contact: 600 }, aria: { frames: 13, durations: [70, 70, 70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70], contact: 460 } },
      moves: SIREN_MOVES,
      death: { frames: 17, durations: [90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 400] } },
  ],
  "Krabby Twins": [
    { dir: "krabby-red", w: 186, h: 126, ox: 93.5, oy: 120, scale: 1.3, lunge: 50,
      idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] },
      attack: { frames: 10, durations: [60, 60, 60, 60, 100, 120, 90, 60, 60, 60], contact: 340 },
      clips: { brace: { frames: 14, durations: [60, 60, 60, 60, 60, 110, 80, 80, 80, 80, 80, 80, 80, 80], contact: 300 }, fury: { frames: 13, durations: [60, 60, 60, 60, 100, 120, 90, 60, 60, 60, 60, 60, 60], contact: 340 } },
      moves: KRABBY_MOVES,
      death: { frames: 15, durations: [90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 400] } },
    { dir: "krabby-blue", w: 173, h: 131, ox: 92.5, oy: 124, scale: 1.3, lunge: 50,
      idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] },
      attack: { frames: 15, durations: [60, 60, 60, 60, 60, 60, 60, 100, 120, 90, 60, 60, 60, 60, 60], contact: 520 },
      clips: { brace: { frames: 16, durations: [60, 60, 60, 60, 60, 60, 60, 110, 80, 80, 80, 80, 80, 80, 80, 80], contact: 420 }, fury: { frames: 10, durations: [60, 60, 100, 120, 90, 60, 60, 60, 60, 60], contact: 220 } },
      moves: KRABBY_MOVES,
      death: { frames: 14, durations: [90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 400] } },
  ],
  "Sugarplum Cyclops": { dir: "ev-cyclops", w: 171, h: 157, ox: 107.0, oy: 138, scale: 1.2, lunge: 40,
    idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] },
    attack: { frames: 13, durations: [60, 60, 100, 120, 90, 60, 60, 60, 60, 60, 60, 60, 60], contact: 220 },
    special: { frames: 11, durations: [60, 60, 100, 120, 90, 60, 60, 60, 60, 60, 60], contact: 220 }, specialWhen: EVENT_SPECIAL, specialFx: "flex" },
  "Gingerbread Man": { dir: "ev-ginger", w: 218, h: 147, ox: 115.0, oy: 135, scale: 1.2, lunge: 40,
    idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] },
    attack: { frames: 10, durations: [60, 60, 60, 100, 120, 90, 60, 60, 60, 60], contact: 280 },
    special: { frames: 11, durations: [60, 60, 60, 100, 120, 90, 60, 60, 60, 60, 60], contact: 280 }, specialWhen: EVENT_SPECIAL, specialFx: "flex" },
  "Choir's Herald": { dir: "ev-herald", w: 159, h: 129, ox: 91.5, oy: 126, scale: 1.2, lunge: 40, attackFx: "wail",
    idle: { frames: 8, durations: [120, 120, 120, 120, 120, 120, 120, 120] },
    attack: { frames: 12, durations: [60, 60, 100, 120, 90, 60, 60, 60, 60, 60, 60, 60], contact: 220 },
    special: { frames: 12, durations: [60, 100, 120, 90, 60, 60, 60, 60, 60, 60, 60, 60], contact: 160 }, specialWhen: EVENT_SPECIAL, specialFx: "flex" },
  "Failed Dread Pirate Scott": { dir: "scott", w: 250, h: 171, ox: 121.0, oy: 155, scale: 1.6, lunge: 60,
    idle: { frames: 8, durations: [130, 130, 130, 130, 130, 130, 130, 130] },
    attack: { frames: 13, durations: [70, 70, 110, 120, 90, 70, 70, 70, 70, 70, 70, 70, 70], contact: 250 },
    clips: {
      tide: { frames: 15, durations: [70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70, 70, 70, 70, 70], contact: 320 },
      toll: { frames: 15, durations: [70, 70, 70, 70, 70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70], contact: 600 },
      laststand: { frames: 13, durations: [70, 70, 70, 70, 70, 110, 120, 90, 70, 70, 70, 70, 70], contact: 460 },
    },
    moves: [
      { when: /Last Stand/, clip: "laststand", fx: "slam", lunge: 80, shake: [280, 0.012] },
      { when: /TOLL/, clip: "toll", fx: "coin" },
      { when: /Rising Tide/, clip: "tide", fx: "tide" },
    ],
    death: { frames: 12, durations: [90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 90, 400] },
  },
};

Object.assign(ENEMY_ART, LATE_ENEMY_ART);

const g = window as unknown as Record<string, unknown>;
const artFor = (name: string, member = 0): EnemyArt | undefined => {
  const a = ENEMY_ART[name]; if (!a) return undefined;
  return Array.isArray(a) ? a[member % a.length] : a;
};
const key = (art: EnemyArt, clip: string) => `enemy-${art.dir}-${clip}`;
const clipOf = (art: EnemyArt, clip: string): Clip | undefined =>
  clip === "idle" ? art.idle : clip === "attack" ? art.attack : clip === "special" ? art.special : clip === "death" ? art.death : art.clips?.[clip];
const clipNames = (art: EnemyArt): string[] => ["idle", "attack", "special", "death", ...Object.keys(art.clips ?? {})].filter((c) => clipOf(art, c));

/** The first standing pose of an enemy, for pictures outside of fights. */
export function enemyPortrait(name: string): { src: string; w: number; h: number } | undefined {
  const a = artFor(name); return a && { src: new URL(`art/enemies/${a.dir}/idle.png`, document.baseURI).href, w: a.w, h: a.h };
}

export function preloadSeaEnemies(scene: Phaser.Scene): void {
  for (const entry of Object.values(ENEMY_ART)) {
    for (const art of Array.isArray(entry) ? entry : [entry]) {
      for (const clip of clipNames(art)) {
        scene.load.spritesheet(key(art, clip), new URL(`art/enemies/${art.dir}/${clip}.png`, document.baseURI).href, { frameWidth: art.w, frameHeight: art.h });
      }
    }
  }
}

function anim(scene: Phaser.Scene, art: EnemyArt, clip: string): string {
  const k = key(art, clip), cfg = clipOf(art, clip)!;
  if (!scene.anims.exists(k) && scene.textures.exists(k)) {
    const frames = scene.anims.generateFrameNumbers(k, { start: 0, end: cfg.frames - 1 });
    frames.forEach((f, i) => { f.duration = cfg.durations[i]; });
    scene.anims.create({ key: k, frames, frameRate: 10, repeat: clip === "idle" ? -1 : 0 });
  }
  return k;
}

/** Strip a rank suffix like " (Coral Justicar)" so variants share art. */
function baseName(name: string): string { return name.replace(/\s*\(.*\)\s*$/, ""); }

/** Returns a sprite with its feet at (0, feetY) in the enemy container, or null if this enemy has no art yet. */
export function createSeaEnemyArt(scene: Phaser.Scene, enemyName: string, feetY: number, memberIndex = 0): Phaser.GameObjects.Sprite | null {
  const name = baseName(enemyName), art = artFor(name, memberIndex);
  if (!art || !scene.textures.exists(key(art, "idle"))) return null;
  const sprite = scene.add.sprite(0, feetY, key(art, "idle"), 0)
    .setOrigin(art.ox / art.w, art.oy / art.h).setScale(art.scale)
    .setData("baseOriginX", art.ox / art.w);
  if (art.body) sprite.setData("bodyTop", (art.body + (art.oy - art.h > 0 ? art.oy - art.h : 0)) * art.scale);
  sprite.setData("enemyArt", name).setData("enemyMember", memberIndex);
  sprite.play({ key: anim(scene, art, "idle"), startFrame: (memberIndex * 3) % art.idle.frames });
  // Members that share one design get a slight colour shift so they read as individuals.
  const shared = !Array.isArray(ENEMY_ART[name]);
  const tint = shared ? [0xffffff, 0xf2e6da, 0xe2ecf5, 0xf5ead2][memberIndex % 4] : 0xffffff;
  sprite.setData("memberTint", tint);
  if (tint !== 0xffffff) sprite.setTint(tint);
  return sprite;
}

/** Visible bounds of an art sprite relative to its container, for clicks and hover. */
export function enemyArtBounds(sprite: Phaser.GameObjects.Sprite): Phaser.Geom.Rectangle {
  const b = sprite.getBounds(), c = sprite.parentContainer;
  const left = c ? b.x - c.x : b.x, top = c ? b.y - c.y : b.y;
  // Trim the empty margins of the frame a little so neighbours don't steal clicks.
  return new Phaser.Geom.Rectangle(left + b.width * 0.15, top + b.height * 0.1, b.width * 0.7, b.height * 0.9);
}

type Battle = Phaser.Scene & {
  enemySprites?: Record<number, { container: Phaser.GameObjects.Container; body: Phaser.GameObjects.GameObject; art?: Phaser.GameObjects.Sprite }>;
  playerContainer?: Phaser.GameObjects.Container;
  playerBody?: Phaser.GameObjects.Sprite;
};

const FX_COLORS: Record<string, number> = { shell: 0xfff1f1, claws: 0xfff1f1, siren: 0x6ff3ff, aria: 0x6ff3ff, harmony: 0x6ff3ff, sand: 0xe8c36a, song: 0xff7ad9, wail: 0xbfe4ff, shard: 0xffa833, tire: 0x6fb7ff, rattled: 0xc78bff, flex: 0xffe066, cannon: 0x2b2b2b };


/** Code-drawn pixel effects. Returns the extra delay (ms) before the hit lands. */
function playFx(scene: Battle, fx: Fx, sprite: Phaser.GameObjects.Sprite, art: EnemyArt, intent: string): number {
  const gfx = scene.add.graphics().setDepth(1000);
  const target = scene.playerBody?.active ? (() => { const b = scene.playerBody!.getBounds(); return { x: b.centerX, y: b.centerY }; })() : { x: 200, y: 300 };
  const sb = sprite.getBounds();
  let from = { x: sb.left + sb.width * 0.2, y: sb.top + sb.height * 0.4 };
  if (art.muzzle) { const m = sprite.getWorldTransformMatrix(); const p = new Phaser.Math.Vector2(); m.transformPoint(art.muzzle[0] - sprite.displayOriginX, art.muzzle[1] - sprite.displayOriginY, p); from = { x: p.x, y: p.y }; }
  const color = fx === "spell" ? (/Rattled/.test(intent) ? FX_COLORS.rattled : FX_COLORS.tire) : FX_COLORS[fx];
  const travel = fx === "flex" || fx === "tide" || fx === "slam" || fx === "harmony" || fx === "shell" || fx === "claws" ? 0 : fx === "aria" ? 300 : fx === "cannon" ? 180 : fx === "coin" ? 320 : 220;
  const life = travel + (fx === "tide" || fx === "slam" || fx === "harmony" ? 900 : fx === "aria" ? 420 : fx === "shell" ? 700 : fx === "claws" ? 520 : 260);
  if (fx === "coin") from = { x: sb.left + sb.width * 0.3, y: sb.top + sb.height * 0.45 };
  if (fx === "tide") (g.bossArenaSurge as ((n: number) => void) | undefined)?.(36);
  if (fx === "slam") (g.bossArenaSurge as ((n: number) => void) | undefined)?.(40);
  const start = scene.time.now;
  const sq = (x: number, y: number, s: number, c: number, a: number) => gfx.fillStyle(c, a).fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.round(s), Math.round(s));
  const tick = () => {
    if (!gfx.active) return;
    const t = scene.time.now - start; gfx.clear();
    if (t > life) { gfx.destroy(); scene.events.off(Phaser.Scenes.Events.UPDATE, tick); return; }
    const k = Math.min(1, t / Math.max(1, travel)), x = from.x + (target.x - from.x) * k, y = from.y + (target.y - from.y) * k;
    const fade = t < travel ? 1 : 1 - (t - travel) / 260;
    if (fx === "tide") {
      // Gold flecks rise from the water around his boots as he hardens.
      const a = t < 200 ? 1 : Math.max(0, 1 - (t - 200) / (life - 200));
      for (let i = 0; i < 22; i++) {
        const px = sb.left + sb.width * (0.2 + ((i * 37) % 60) / 100), rise = ((t * 0.16 + i * 19) % 130);
        const s = i % 3 ? 6 : 8, py = sb.bottom - 14 - rise;
        sq(px, py, s + 2, 0x3a2408, a * 0.9); sq(px, py, s, i % 2 ? 0xe8b23a : 0xfff1a8, a);
      }
      return;
    }
    if (fx === "slam") {
      // Seawater bursts up where the blade hits the deck.
      const ox = sb.left + sb.width * 0.12, oy = sb.bottom - 8, e = t / 1000;
      for (let i = 0; i < 18; i++) {
        const vx = ((i % 9) - 4) * 55, vy = -260 - (i % 5) * 60;
        const px = ox + vx * e, py = oy + vy * e + 900 * e * e;
        if (py > oy + 4) continue;
        sq(px, py, i % 4 ? 6 : 8, i % 3 ? 0x3c8eb7 : 0xc8f2fa, Math.max(0, 1 - t / life));
      }
      return;
    }
    if (fx === "coin") {
      // A gold-foil chocolate coin flicked in an arc at the captain.
      if (t < travel) { const cy = y - Math.sin(k * Math.PI) * 70; sq(x, cy, 12, 0x2a1a08, 1); sq(x, cy, 8, 0xe8b23a, 1); sq(x - 2, cy - 2, 3, 0xfff1a8, 1); }
      else for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = 6 + (t - travel) / 10; sq(target.x + Math.cos(a) * r, target.y + Math.sin(a) * r, 4, i % 2 ? 0xe8b23a : 0xfff1a8, fade); }
      return;
    }
    if (fx === "shell") {
      // The shell snaps shut: candy-gloss glints flash across it.
      const a0 = Math.max(0, 1 - t / life);
      for (let i = 0; i < 9; i++) {
        const px = sb.left + sb.width * (0.25 + ((i * 29) % 55) / 100), py = sb.top + sb.height * (0.2 + ((i * 41) % 50) / 100);
        const tw = ((t / 90 + i) % 3) < 1.5 ? 1 : 0.4;
        sq(px, py, i % 3 ? 4 : 6, i % 2 ? 0xfff1f1 : 0xffd0dc, a0 * tw);
        if (i % 3 === 0) { sq(px - 6, py, 3, 0xffffff, a0 * tw); sq(px + 6, py, 3, 0xffffff, a0 * tw); sq(px, py - 6, 3, 0xffffff, a0 * tw); sq(px, py + 6, 3, 0xffffff, a0 * tw); }
      }
      return;
    }
    if (fx === "claws") {
      // Twin Fury: three raking slashes across the captain.
      const a0 = Math.max(0, 1 - t / life), n = Math.min(3, Math.floor(t / 90) + 1);
      for (let k = 0; k < n; k++) for (let j = 0; j < 7; j++) {
        const px = target.x - 24 + k * 16 + j * 5, py = target.y - 30 + j * 9;
        sq(px, py, 6, 0x2a0a0a, a0); sq(px, py, 4, k === 1 ? 0xff6b6b : 0xfff1f1, a0);
      }
      return;
    }
    if (fx === "harmony") {
      // The Siren hums a low harmony: cyan glints circle her like a shell of sound.
      const a0 = t < 150 ? t / 150 : Math.max(0, 1 - (t - 150) / (life - 150));
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + t / 260, r = sb.width * 0.42;
        sq(sb.centerX + Math.cos(a) * r, sb.top + sb.height * 0.5 + Math.sin(a) * r * 0.55, i % 3 ? 4 : 6, i % 2 ? 0x6ff3ff : 0xdffcff, a0);
      }
      return;
    }
    if (fx === "flex") {
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + t / 200, r = 18 + t / 6; sq(sb.centerX + Math.cos(a) * r, sb.top + sb.height * 0.35 + Math.sin(a) * r * 0.7, 5, color, 1 - t / life); }
      return;
    }
    if (fx === "cannon" || fx === "shard") {
      if (t < travel) { sq(x, y - Math.sin(k * Math.PI) * 24, fx === "cannon" ? 10 : 8, 0x000000, 1); sq(x, y - Math.sin(k * Math.PI) * 24, fx === "cannon" ? 8 : 6, color, 1); }
      else for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = 6 + (t - travel) / 12; sq(target.x + Math.cos(a) * r, target.y + Math.sin(a) * r, 4, fx === "cannon" ? 0xd8d4cc : color, fade); }
      return;
    }
    if (fx === "spell") {
      if (t < travel) { sq(x, y, 12, 0x000000, 0.9); sq(x, y, 9, color, 1); sq(x, y, 4, 0xffffff, 1); for (let i = 1; i <= 3; i++) sq(x + (from.x - target.x) * 0.06 * i, y + (from.y - target.y) * 0.06 * i, 6 - i, color, 0.8 - i * 0.2); }
      else for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + t / 120, r = 14; sq(target.x + Math.cos(a) * r, target.y + Math.sin(a) * r, 5, color, fade); }
      return;
    }
    // wave effects (sand, song, wail): three arcs of pixel squares rolling toward the captain
    const waves = fx === "aria" ? 5 : 3, big = fx === "aria" ? 1.7 : 1;
    for (let w = 0; w < waves; w++) {
      const kk = Math.min(1, Math.max(0, (t - w * 70) / Math.max(1, travel)));
      if (kk <= 0 || kk >= 1 && t > travel + 200) continue;
      const cx = from.x + (target.x - from.x) * kk, cy = from.y + (target.y - from.y) * kk;
      for (let i = -3; i <= 3; i++) {
        const ang = i * 0.28, r = (14 + w * 6) * big;
        const px = cx - Math.cos(ang) * r * 0.5, py = cy + Math.sin(ang) * r;
        sq(px, py, fx === "sand" ? 4 : fx === "aria" ? 7 : 5, color, fade * (fx === "sand" ? 0.95 : 0.85));
        if ((fx === "song" || fx === "siren" || fx === "aria") && i === 0) sq(px - 6, py - 10, fx === "aria" ? 6 : 4, 0xffffff, fade);
      }
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
  gfx.once(Phaser.GameObjects.Events.DESTROY, () => scene.events.off(Phaser.Scenes.Events.UPDATE, tick));
  return travel;
}

/**
 * Plays an enemy's action. `apply` runs the real rules at the contact frame (or when a projectile lands);
 * `done` continues the enemy turn. Returns false (and does nothing) when there is nothing to play,
 * so the caller resolves instantly as before.
 */
function playEnemyAction(index: number, kind: string, apply: () => void, done: () => void, intent = ""): boolean {
  const scene = (g.game as Phaser.Game | undefined)?.scene.getScenes(true)[0] as Battle | undefined;
  const entry = scene?.enemySprites?.[index];
  const sprite = entry?.art;
  if (!scene || !entry || !sprite?.active) return false;
  const name = sprite.getData("enemyArt") as string, art = artFor(name, sprite.getData("enemyMember") as number ?? 0);
  if (!art) return false;
  const isSpecial = !!art.specialWhen && art.specialWhen.test(intent);
  const move = art.moves?.find((m) => m.when.test(intent));
  let clipName: string; let fx: Fx | undefined; let lunge = art.lunge; let shake: [number, number] | undefined;
  if (move && scene.textures.exists(key(art, move.clip))) { clipName = move.clip; fx = move.fx; lunge = move.lunge ?? 0; shake = move.shake; }
  else if (isSpecial) {
    clipName = art.specialUsesAttack || !art.special ? "attack" : "special";
    fx = art.specialFx; if (clipName === "special") lunge = 0;
  } else if (kind === "attack") { clipName = "attack"; fx = art.attackFx; }
  else return false;
  const clip = clipOf(art, clipName)!;
  const container = entry.container, homeX = container.x;
  const total = clip.durations.reduce((a, b) => a + b, 0), contactAt = clip.contact ?? total / 2;
  let applied = false, finished = false;
  const doApply = () => { if (applied) return; applied = true; try { apply(); } catch (err) { console.error(err); } };
  const finish = () => {
    if (finished) return; finished = true;
    if (sprite.active && sprite.anims) { container.x = homeX; sprite.play(anim(scene, art, "idle")); }
    // Resolve and continue outside of any teardown that may be in progress (never re-enter render).
    setTimeout(() => { doApply(); done(); }, 0);
  };
  sprite.play(anim(scene, art, clipName));
  const towardPlayer = (scene.playerContainer?.x ?? 0) < homeX ? -1 : 1;
  if (lunge) scene.tweens.add({ targets: container, x: homeX + towardPlayer * lunge, duration: contactAt, ease: "Quad.easeOut" });
  scene.time.delayedCall(contactAt, () => {
    const delay = fx && sprite.active ? playFx(scene, fx, sprite, art, intent) : 0;
    if (delay) scene.time.delayedCall(delay, () => { doApply(); scene.cameras.main.shake(90, 0.002); });
    else { doApply(); if (shake) scene.cameras.main.shake(shake[0], shake[1]); else if (kind === "attack") scene.cameras.main.shake(90, 0.002); }
  });
  if (lunge) scene.time.delayedCall(contactAt + 140, () => {
    if (container.active) scene.tweens.add({ targets: container, x: homeX, duration: Math.max(120, total - contactAt - 140), ease: "Quad.easeInOut" });
  });
  sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
    // Wait for any projectile to land before handing the turn on.
    const waitMore = applied ? 0 : 260;
    if (waitMore) scene.time.delayedCall(waitMore, finish); else finish();
  });
  sprite.once(Phaser.GameObjects.Events.DESTROY, finish);
  // Watchdog: the turn must never stall, whatever happens to the scene.
  setTimeout(finish, total + 1200);
  return true;
}

let deathsPlaying = 0;
/** Custom boss death: plays the death clip, holds, then the body sinks away. Returns false if this enemy has none. */
function playEnemyDeath(scene: Battle, entry: { container: Phaser.GameObjects.Container; art?: Phaser.GameObjects.Sprite }): boolean {
  const sprite = entry?.art;
  if (!sprite?.active) return false;
  const art = artFor(sprite.getData("enemyArt") as string, (sprite.getData("enemyMember") as number) ?? 0);
  if (!art?.death || !scene.textures.exists(key(art, "death"))) return false;
  if (sprite.getData("customDeath")) return true;
  sprite.setData("customDeath", true);
  deathsPlaying++;
  let ended = false;
  const end = () => { if (!ended) { ended = true; deathsPlaying = Math.max(0, deathsPlaying - 1); } };
  sprite.once(Phaser.GameObjects.Events.DESTROY, end);
  setTimeout(end, clipOf(art, "death")!.durations.reduce((a, b) => a + b, 0) + 2600);
  entry.container.setAlpha(1);
  sprite.play(anim(scene, art, "death"));
  const sink = () => {
    if (!entry.container.active) return;
    (g.bossArenaSurge as ((n: number) => void) | undefined)?.(30);
    scene.tweens.add({ targets: entry.container, y: entry.container.y + 26, alpha: 0, duration: 1400, ease: "Quad.easeIn", onComplete: end });
  };
  sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, sink);
  return true;
}

/** Art name for an enemy's current form (some change shape mid-fight). */
g.seaEnemyForm = (e: { name: string; tag?: string; veilBroken?: boolean; phase4Active?: boolean }) =>
  e.tag === "uncounted_veil" && e.veilBroken ? `${baseName(e.name)}: True Form` : e.tag === "true_yonk_shadow" && e.phase4Active ? `${baseName(e.name)}: True Form` : e.name;
g.preloadSeaEnemies = preloadSeaEnemies;
g.playEnemyDeath = playEnemyDeath;
/** True while a boss death is still on screen (the victory screen waits for it). */
g.seaDeathPending = () => deathsPlaying > 0;
/** True if any of these enemies has its own death animation. */
g.seaHasCustomDeath = (enemies: { name: string }[]) => (enemies || []).some((e) => { const a = artFor(baseName(e.name)); return !!a?.death; });
g.createSeaEnemyArt = createSeaEnemyArt;
g.enemyArtBounds = enemyArtBounds;
g.playEnemyAction = playEnemyAction;
