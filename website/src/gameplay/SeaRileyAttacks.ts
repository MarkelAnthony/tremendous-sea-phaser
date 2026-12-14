import Phaser from "phaser";
import { PHASE1_TIMING } from "./approvedCombat/Timing";

type Stance = "FourSword" | "FistBlade" | "Entropy";
type Battle = Phaser.Scene & { enemySprites?: Record<number, { container: Phaser.GameObjects.Container; label?: Phaser.GameObjects.Text }> };
type Clip = { frames: string[]; durations: number[] };
const key = (stance: Stance, idle: boolean, i: number): string => `riley-approved-${stance}-${idle ? "idle" : "attack"}-${i}`;
// Approved Phase 1 contact playback. Artwork, size and deck anchors stay locked.
export const rileySwords = (stance: string): { held: string[]; floating: string[] } => stance === "FourSword"
  ? { held: ["red", "green"], floating: ["gold", "blue"] }
  : { held: [], floating: stance === "Entropy" ? ["gold", "gold", "gold", "gold"] : ["red", "green", "blue", "gold"] };

export function preloadRileyAttacks(scene: Phaser.Scene): void {
  for (const stance of ["FourSword", "FistBlade", "Entropy"] as Stance[]) {
    const url = new URL(`art/riley-${stance === "FourSword" ? "four-sword-attack-cleaned" : stance === "Entropy" ? "phase3-retry" : "fistblade-attack"}.json`, document.baseURI).href;
    // Queue dynamic images during the existing loader, before its completion event.
    scene.load.json(`riley-${stance}-manifest`, url);
    scene.load.once(`filecomplete-json-riley-${stance}-manifest`, (_key: string, _type: string, clip: Clip) => {
      clip.frames.forEach((path, i) => scene.load.image(key(stance, false, i), new URL(path, document.baseURI).href));
    });
    if (stance === "Entropy") continue;
    const count = stance === "FourSword" ? 33 : 17;
    for (let i = 0; i < count; i++) scene.load.image(key(stance, true, i), new URL(stance === "FourSword" ? `art/riley-smooth-idle/${i}.png` : `assets/images/9084b021-f2cd-5215-a73f-8e4c66f2e445/frames/${i}.png`, document.baseURI).href);
  }
  // Entropy floating-sword idle: the same frame sequence as the Entropy review preview.
  ENTROPY_IDLE_FRAMES.forEach((frame, i) => scene.load.image(`riley-approved-Entropy-idle-${i}`, new URL(`assets/images/31ed9ac0-dce1-5d80-bebd-68aec8d58ddb/frames/${frame}.png`, document.baseURI).href));
}
const ENTROPY_IDLE_FRAMES = [0, 1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];

export function rileyIdle(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: string): boolean {
  if (stance !== "FourSword" && stance !== "FistBlade" && stance !== "Entropy") return false;
  if (stance === "Entropy" && !scene.textures.exists("riley-approved-Entropy-idle-0")) return false;
  const anim = `riley-approved-idle-${stance}`;
  const count = stance === "FourSword" ? 33 : stance === "Entropy" ? ENTROPY_IDLE_FRAMES.length : 17;
  if (!scene.anims.exists(anim)) scene.anims.create({ key: anim, frames: Array.from({ length: count }, (_, i) => ({ key: `riley-approved-${stance}-idle-${i}` })), frameRate: 10, repeat: -1 });
  sprite.setOrigin(60 / 128, 124 / 128).setScale(1.35).play(anim);
  sprite.setData("stance", stance).setData("approvedRileyArt", true).setData("swords", rileySwords(stance));
  return true;
}

export function playRileyAttack(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: Stance, targetIndex = 0, restore?: (stance: string) => void, onComplete?: () => void, onContact?: (index: number, final: boolean) => void): boolean {
  const cancelReturn = sprite.getData("contactReviewCancel") as (() => void) | undefined;
  if (sprite.getData("clarityAttackPlaying") || !scene.textures.exists(key(stance, false, 0))) return false;
  const entries = (scene as Battle).enemySprites || {};
  const target = entries[targetIndex];
  if (!target) return false;
  // Finish the previous return before capturing this attack's home position.
  // Invalid card/target attempts must not interrupt a return already in progress.
  cancelReturn?.();
  const home = { x: sprite.x, y: sprite.y, flip: sprite.flipX, depth: sprite.depth };
  // Child depth cannot lift the attacker above a sibling enemy container.
  const captainLayer = sprite.parentContainer;
  const captainDepth = captainLayer?.depth;
  const arenaLayer = captainLayer?.parentContainer;
  const captainIndex = captainLayer && arenaLayer ? arenaLayer.getIndex(captainLayer) : -1;
  captainLayer?.setDepth(100);
  // Container children render in list order, not depth order.
  if (captainLayer && arenaLayer) arenaLayer.bringToTop(captainLayer);
  // Hide overhead target labels while the sword silhouettes cross that zone.
  // Health/block readouts remain visible below the feet throughout.
  const labels = Object.values(entries).flatMap(entry => entry.label ? [{ node: entry.label, visible: entry.label.visible }] : []);
  const intents = Object.values(entries).map(entry => ({ node: entry.container, info: entry.container.getData("readableInfo") as unknown }));
  labels.forEach(({ node }) => node.setVisible(false));
  intents.forEach(({ node }) => node.setData("readableInfo", null));
  const world = target.container.getWorldTransformMatrix().transformPoint(45, 0);
  const local = sprite.parentContainer ? sprite.parentContainer.getWorldTransformMatrix().applyInverse(world.x, world.y) : world;
  const sign = local.x >= home.x ? 1 : -1;
  const scale = 1.35;
  const strikeX = local.x - sign * (stance === "FourSword" ? 82 : 60) * scale;
  const plan = PHASE1_TIMING[stance];
  const contacts = plan.contacts.map(source => (plan.frames as readonly number[]).indexOf(source) );
  let reviewElapsed = 0, reviewPrevious = scene.time.now;
  const durations: readonly number[] = plan.durations;
  const total = durations.reduce((sum, ms) => sum + ms, 0);
  let hits = 0, ended = false;
  sprite.anims.stop();
  sprite.setFlipX(sign < 0).setDepth(100).setData("clarityAttackPlaying", true).setData("afterAttackStance", stance);
  const counter = stance === "FourSword" ? "clarityAttackCount" : stance === "Entropy" ? "entropyAttackCount" : "fistAttackCount";
  sprite.setData(counter, Number(sprite.getData(counter) || 0) + 1);
  const smooth = (t: number): number => { const v = Phaser.Math.Clamp(t, 0, 1); return v * v * (3 - 2 * v); };
  const cleanup = (): void => {
    if (ended) return;
    ended = true;
    scene.events.off(Phaser.Scenes.Events.UPDATE, update);
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    sprite.off(Phaser.GameObjects.Events.DESTROY, cleanup);
    labels.forEach(({ node, visible }) => { if (node.active) node.setVisible(visible); });
    intents.forEach(({ node, info }) => { if (node.active && node.alpha > 0.5) node.setData("readableInfo", info); });
    if (captainLayer?.active && captainDepth !== undefined) {
      captainLayer.setDepth(captainDepth);
      if (arenaLayer?.active && captainIndex >= 0) arenaLayer.moveTo(captainLayer, Math.min(captainIndex, arenaLayer.length - 1));
    }
    if (!sprite.active) return;
    sprite.setData("contactReviewCancel", undefined);
    sprite.setPosition(home.x, home.y).setFlipX(home.flip).setDepth(home.depth).setData("clarityAttackPlaying", false);
    const next = String(sprite.getData("afterAttackStance") || stance);
    sprite.setData("stance", undefined);
    if (restore) restore(next); else rileyIdle(scene, sprite, next);
    // Stance restoration can reposition the body. The pre-attack deck anchor wins.
    sprite.setPosition(home.x, home.y).setFlipX(home.flip).setDepth(home.depth);
    sprite.setData("rileyAttack", { active: false, stance, hits, returnedHome: true, home, x: sprite.x, y: sprite.y });
    sprite.emit(Phaser.Animations.Events.ANIMATION_COMPLETE);
    if (scene.sys.isActive()) onComplete?.();
  };
  const update = (): void => {
    reviewElapsed += (scene.time.now - reviewPrevious) * scene.time.timeScale;
    reviewPrevious = scene.time.now;
    const elapsed = Math.min(total - 0.001, reviewElapsed);
    if (!sprite.active) { cleanup(); return; }
    let frame = 0, frameEnd = durations[0];
    while (frame < durations.length - 1 && elapsed >= frameEnd) frameEnd += durations[++frame];
    const first = durations.slice(0, contacts[0]).reduce((a, b) => a + b, 0);
    const last = durations.slice(0, contacts[contacts.length - 1]).reduce((a, b) => a + b, 0);
    const amount = smooth(elapsed / first) * (1 - smooth((elapsed - last) / (total - last)));
    sprite.setX(Phaser.Math.Linear(home.x, strikeX, amount));
    const ax = stance === "FourSword" ? 100 : 60, ay = stance === "FourSword" ? 172 : 124;
    sprite.setTexture(key(stance, false, plan.frames[frame] - 1)).setOrigin(ax / sprite.width, ay / sprite.height).setScale(scale);
    const reached = contacts.filter(f => f <= frame).length;
    if (reached > hits) {
      while (hits < reached) {
        const contact = hits++;
        const final = hits === contacts.length;
        sprite.setData("rileyAttack", { active: true, stance, targetIndex, frame: plan.frames[contacts[contact]], hits, home, x: sprite.x, scale, returnedHome: false });
        if (final) sprite.setData("clarityAttackPlaying", false);
        onContact?.(contact, final);
        if (!sprite.active) return;
      }
      const burst = scene.add.graphics().setDepth(150).lineStyle(3, 0xffe59b);
      const hitWorld = target.container.getWorldTransformMatrix().transformPoint(45, -45);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; burst.lineBetween(hitWorld.x + Math.cos(a) * 7, hitWorld.y + Math.sin(a) * 7, hitWorld.x + Math.cos(a) * 22, hitWorld.y + Math.sin(a) * 22); }
      scene.tweens.add({ targets: burst, alpha: 0, duration: 180, onComplete: () => burst.destroy() });
    }
    sprite.setData("rileyAttack", { active: true, stance, targetIndex, frame: plan.frames[frame], hits, home, x: sprite.x, targetX: local.x, scale, returnedHome: false });
    if (reviewElapsed >= total) cleanup();
  };
  sprite.setData("contactReviewCancel", cleanup);
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
  sprite.once(Phaser.GameObjects.Events.DESTROY, cleanup);
  update();
  return true;
}
