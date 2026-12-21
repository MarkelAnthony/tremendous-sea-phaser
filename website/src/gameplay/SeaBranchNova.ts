import Phaser from "phaser";

/**
 * Nova Mix Up: Branch charges up wrapped in fire, blitzes at the target, his speed lines catch
 * and become a fire dragon (PixelLab head "nova-dragon" + a flame body drawn on a chunky pixel
 * grid), the camera punches in as the fist lands and the dragon bursts, then he jumps back home.
 */
type Battle = Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite; enemySprites?: Record<number, { container: Phaser.GameObjects.Container }> };
const P = 3;
const C = { outline: 0x4a1004, dark: 0x9a2a08, rim: 0xd9480f, outer: 0xff7a1a, mid: 0xffa62b, inner: 0xffd84a, core: 0xfff4b8, white: 0xffffff };
const W = window as unknown as Record<string, unknown>;

function battle(): Battle | undefined {
  const game = W.game as Phaser.Game | undefined;
  return game?.scene.getScenes(true)[0] as Battle | undefined;
}
function rnd(n: number): number { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const block = (g: Phaser.GameObjects.Graphics, x: number, y: number, c: number, a = 1, s = 1) =>
  g.fillStyle(c, a).fillRect(Math.round(x / P) * P, Math.round(y / P) * P, P * s, P * s);
const step = (v: number) => Math.max(0.25, Math.round(v * 4) / 4);

function fistPoint(sprite: Phaser.GameObjects.Sprite): { x: number; y: number } {
  const b = sprite.getBounds();
  return { x: b.right - b.width * 0.15, y: b.top + b.height * 0.36 };
}
function targetPoint(s: Battle, idx: number): { x: number; y: number } | null {
  const sprites = s.enemySprites;
  let c = idx >= 0 ? sprites?.[idx]?.container : undefined;
  if (!c && sprites) { const g = W.G as { combat?: { enemies: { alive: boolean }[] } } | undefined; const i = g?.combat?.enemies.findIndex((e) => e.alive) ?? -1; c = i >= 0 ? sprites[i]?.container : undefined; }
  if (!c?.active) return null;
  const m = c.getWorldTransformMatrix(); return { x: m.tx, y: m.ty - 40 };
}
function clock(s: Phaser.Scene, start: number, key: string): number {
  const t = s.time.now - start; const f = W[key];
  return typeof f === "number" ? Math.min(t, f) : t;
}

/** Flame tongues licking up all around Branch while he charges: tall at his sides, low in front. */
function fireAura(g: Phaser.GameObjects.Graphics, sprite: Phaser.GameObjects.Sprite, t: number, k: number): void {
  if (k <= 0) return;
  const b = sprite.getBounds(); const left = b.left - 24, span = b.width + 48, n = Math.floor(span / (P * 2));
  for (const layer of [0, 1]) {                                            // back layer taller and darker, front layer brighter
    for (let i = 0; i <= n; i++) {
      const x = left + i * P * 2 + layer * P;
      const edge = Math.abs(i - n / 2) / (n / 2);
      const flick = rnd(i * 3 + layer + Math.floor(t / 60));
      const h = Math.round(((layer ? 8 : 14) + (layer ? 14 : 30) * Math.pow(edge, 1.4) + flick * 9) * k);
      const w = layer ? 2 : 3;
      for (let jj = 0; jj < h; jj++) {
        const f = jj / Math.max(1, h), ww = Math.max(1, Math.round(w * (1 - f * 0.85)));
        const sway = Math.round(Math.sin(t / 90 + i + jj * 0.25) * f * 2);
        const c = layer ? (f > 0.7 ? C.core : f > 0.45 ? C.inner : f > 0.2 ? C.mid : C.outer) : (f > 0.75 ? C.inner : f > 0.45 ? C.outer : f > 0.2 ? C.rim : C.dark);
        for (let q = 0; q < ww; q++) block(g, x + (q + sway) * P, b.bottom - P - jj * P, c, (layer ? 0.9 : 0.8) * k);
      }
    }
  }
  for (let i = 0; i < 18; i++) {                                           // rising embers
    const x = b.left - 10 + rnd(i) * (b.width + 20), y = b.bottom - ((t * 0.28 + i * 23) % (b.height + 50));
    block(g, x, y, i % 2 ? C.inner : C.core, k);
  }
}
/** Speed streaks that heat from white to fire as the dash goes on (heat 0..1). */
function streaks(g: Phaser.GameObjects.Graphics, sprite: Phaser.GameObjects.Sprite, dir: number, a: number, heat: number): void {
  const b = sprite.getBounds();
  const col = heat < 0.33 ? C.white : heat < 0.66 ? C.inner : C.outer;
  for (let i = 0; i < 10; i++) {
    const y = b.top + b.height * (0.08 + 0.84 * (i + 0.5) / 10) + (rnd(i + 5) * 8 - 4), len = 60 + rnd(i) * 100;
    const x = dir > 0 ? b.left - 10 - len - rnd(i + 3) * 40 : b.right + 10 + rnd(i + 3) * 40;
    g.fillStyle(i % 3 === 0 ? C.inner : col, a * (0.5 + rnd(i + 11) * 0.45)).fillRect(Math.round(x), Math.round(y), Math.round(len), i % 3 === 0 ? 3 : 2);
  }
}
/** The dragon's flame body, a sinuous ribbon from the tail point to just behind the head. */
function dragonBody(g: Phaser.GameObjects.Graphics, tail: { x: number; y: number }, head: { x: number; y: number }, t: number, a: number): void {
  const len = head.x - tail.x; if (len < 12) return;
  const n = Math.max(6, Math.floor(len / P));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = tail.x + len * u;
    const y = tail.y + (head.y - tail.y) * u + Math.sin(u * 9 - t / 60) * 14 * (1 - u * 0.6);
    const th = Math.round(1 + 6 * Math.min(1, u * 1.6));
    for (let k = -th - 1; k <= th + 1; k++) {
      const f = Math.abs(k) / (th + 1);
      const c = f > 0.92 ? C.outline : f > 0.75 ? C.rim : f > 0.5 ? C.outer : f > 0.25 ? C.mid : C.core;
      block(g, x, y + k * P, c, a * (u < 0.15 ? u / 0.15 : 1));
    }
    if (i % 4 === Math.floor(t / 50) % 4) {
      const lick = Math.round(2 + rnd(i) * 4);
      for (let j = 1; j <= lick; j++) block(g, x - j * P * 0.6, y - (th + 1 + j) * P, j > lick - 1 ? C.inner : C.outer, a * (1 - j / (lick + 1)));
    }
  }
}

type Dash = { sprite: Phaser.GameObjects.Sprite; home: number; homeY: number; dx: number };
let dash: Dash | null = null;
let dragon: { head: Phaser.GameObjects.Image; body: Phaser.GameObjects.Graphics; tail: { x: number; y: number }; tick: () => void } | null = null;

const CHARGE = 650, DASH = 230;
export function playNovaIntro(done: () => void): boolean {
  const s = battle(); const sprite = s?.playerBody;
  if (!s || !sprite || !sprite.active || !s.textures.exists("nova-dragon")) return false;
  W.novaIntroPlaying = true;
  const G = W.G as { combat?: { enemies: { alive: boolean }[] } } | undefined;
  const tIdx = typeof W.novaTargetIdx === "number" && (W.novaTargetIdx as number) >= 0 ? (W.novaTargetIdx as number) : (G?.combat?.enemies.findIndex((e) => e.alive) ?? 0);
  const target = targetPoint(s, tIdx);
  const cam = s.cameras.main;
  const tint = s.add.rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0xff7a1a, 0).setScrollFactor(0).setDepth(1490);
  const g = s.add.graphics().setDepth(1500);
  const scale = sprite.parentContainer ? sprite.parentContainer.getWorldTransformMatrix().scaleX : 1;
  dash = { sprite, home: sprite.x, homeY: sprite.y, dx: target ? Math.max(0, (target.x - 120 - sprite.getWorldTransformMatrix().tx) / scale) : 0 };
  const startFist = fistPoint(sprite);
  const head = s.add.image(0, 0, "nova-dragon").setDepth(1502).setVisible(false);
  const body = s.add.graphics().setDepth(1501);
  const start = s.time.now; let fired = false;
  cam.shake(CHARGE, 0.0035);
  const tick = () => {
    const t = clock(s, start, "freezeNovaAt"); g.clear();
    tint.setAlpha(t < CHARGE ? 0.22 * Math.min(1, t / 150) : 0.22 * Math.max(0, 1 - (t - CHARGE) / DASH));
    if (t < CHARGE) {
      fireAura(g, sprite, t, Math.min(1, t / 200));
      sprite.setX(dash!.home + ((Math.floor(t / 40) % 2) ? 1 : -1));
    } else if (t < CHARGE + DASH) {
      const u = (t - CHARGE) / DASH, e = 1 - Math.pow(1 - u, 3);
      sprite.setX(Math.round(dash!.home + dash!.dx * e));
      fireAura(g, sprite, t, Math.max(0, 1 - u * 3));
      streaks(g, sprite, 1, 1 - u * 0.3, u * 1.6);
      const f = fistPoint(sprite);
      if (u > 0.25) {
        const k = Math.min(1, (u - 0.25) / 0.35);
        body.clear(); dragonBody(body, { x: startFist.x - 40, y: startFist.y + 6 }, { x: f.x + 6, y: f.y }, t, k);
        head.setVisible(true).setPosition(Math.round(f.x + 40 * step(1.5 * k) / 1.5), Math.round(f.y - 4)).setScale(step(0.5 + 1.0 * k));
      }
    } else if (!fired) {
      fired = true;
      sprite.setX(Math.round(dash!.home + dash!.dx));
      s.events.off("update", tick); g.destroy(); tint.destroy();
      const dTick = () => {
        if (!head.active) return;
        const f = fistPoint(sprite), tt = s.time.now;
        body.clear(); dragonBody(body, { x: startFist.x - 40, y: startFist.y + 6 }, { x: f.x + 6, y: f.y }, tt, 1);
        head.setPosition(Math.round(f.x + 40), Math.round(f.y - 4 + ((Math.floor(tt / 80) % 2) ? 1 : 0) * P));
      };
      s.events.on("update", dTick);
      dragon = { head, body, tail: { x: startFist.x - 40, y: startFist.y + 6 }, tick: dTick };
      W.novaIntroPlaying = false;
      s.time.delayedCall(1800, () => { if (dragon && dragon.head === head) { burstDragon(s, null); jumpHome(s); } });
      done();
    }
  };
  s.events.on("update", tick);
  return true;
}

/** The dragon slams into the target and breaks apart into fire. */
function burstDragon(s: Phaser.Scene, p: { x: number; y: number } | null): void {
  const d = dragon; if (!d) return; dragon = null;
  s.events.off("update", d.tick);
  const start = s.time.now, at = p ?? { x: d.head.x, y: d.head.y }, tail = d.tail;
  const tick = () => {
    const t = clock(s, start, "freezeNovaImpactAt"), u = Math.min(1, t / 420);
    d.body.clear();
    dragonBody(d.body, { x: tail.x + (at.x - tail.x) * u * 0.9, y: tail.y }, { x: at.x - 30, y: at.y }, s.time.now, 1 - u);
    d.head.setPosition(Math.round(at.x), Math.round(at.y - 6)).setScale(step(1.5 + 1.25 * Math.min(1, t / 140))).setAlpha(Math.max(0, 1 - Math.max(0, t - 140) / 260));
    if (typeof W.freezeNovaImpactAt !== "number" && t >= 440) { s.events.off("update", tick); d.body.destroy(); d.head.destroy(); }
  };
  s.events.on("update", tick);
}
/** Branch hops back to his spot in an arc. */
function jumpHome(s: Phaser.Scene): void {
  const d = dash; if (!d || !d.sprite.active) return; dash = null;
  const from = d.sprite.x, start = s.time.now, D = 360;
  const tick = () => {
    const u = Math.min(1, (s.time.now - start) / D), e = u * u * (3 - 2 * u);
    d.sprite.setX(Math.round(from + (d.home - from) * e)).setY(Math.round(d.homeY - Math.sin(Math.PI * u) * 46));
    if (u >= 1) { s.events.off("update", tick); d.sprite.setPosition(d.home, d.homeY); }
  };
  s.events.on("update", tick);
}

export function playNovaImpact(idx: number): void {
  const s = battle(); if (!s) return;
  const p = targetPoint(s, idx); if (!p) return;
  const cam = s.cameras.main, mid = { x: cam.midPoint.x, y: cam.midPoint.y }, z0 = cam.zoom;
  const Z = z0 * 1.35, hw = cam.width / (2 * Z), hh = cam.height / (2 * Z);
  const fx = Math.min(Math.max(p.x - 40, hw), cam.width - hw), fy = Math.min(Math.max(p.y, hh), cam.height - hh);
  cam.pan(fx, fy, 90, "Cubic.easeOut", true); cam.zoomTo(Z, 90, "Cubic.easeOut", true);
  s.time.delayedCall(520, () => { cam.pan(mid.x, mid.y, 280, "Sine.easeInOut", true); cam.zoomTo(z0, 280, "Sine.easeInOut", true); });
  s.time.delayedCall(560, () => jumpHome(s));
  cam.shake(360, 0.013);
  burstDragon(s, p);
  const flash = s.add.rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0xfff0c8, 0.8).setScrollFactor(0).setDepth(1490);
  const g = s.add.graphics().setDepth(1503);
  const start = s.time.now, D = 800;
  const tick = () => {
    const t = clock(s, start, "freezeNovaImpactAt"); g.clear();
    flash.setAlpha(Math.max(0, 0.8 * (1 - t / 110)));
    if (t < 520) {
      const R = Math.round(12 + t / 8), a = 1 - t / 520;
      for (let k = 0; k < 56; k++) { const an = k * Math.PI / 28; for (const dr of [0, 1]) block(g, p.x + Math.cos(an) * (R + dr) * P, p.y + Math.sin(an) * (R + dr) * P, dr ? C.outer : C.inner, a); }
    }
    if (t < 260) {
      const h = Math.round(18 * Math.min(1, t / 80) * (1 - t / 260));
      for (let i = -5; i <= 5; i++) for (let j = 0; j < h - Math.abs(i); j++) block(g, p.x + i * P * 2, p.y - j * P * 2, j > h - Math.abs(i) - 3 ? C.inner : Math.abs(i) > 3 ? C.rim : C.outer, 1 - t / 300, 2);
    }
    for (let i = 0; i < 34; i++) {
      const an = rnd(i) * Math.PI * 2, sp = 0.2 + rnd(i + 40) * 0.38;
      const x = p.x + Math.cos(an) * sp * t, y = p.y + Math.sin(an) * sp * t + t * t / 2400, a = Math.max(0, 1 - t / D);
      block(g, x - P, y - P, C.outline, a * 0.7); block(g, x, y, i % 3 ? C.inner : C.core, a);
    }
    if (typeof W.freezeNovaImpactAt !== "number" && t >= D) { s.events.off("update", tick); g.destroy(); flash.destroy(); }
  };
  s.events.on("update", tick);
}

W.playNovaIntro = playNovaIntro;
W.playNovaImpact = playNovaImpact;
