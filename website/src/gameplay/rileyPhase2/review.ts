import Phaser from "phaser";
import "../../styles.css";
// Load the actual approved live modules. Historical review art/routing is not imported.
import "../startSea";
import { preloadSeaCaptain, updateSeaCaptainStance } from "../SeaCaptainArt";
import { rileyIdle } from "../SeaRileyAttacks";

type FighterScene = Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite };
const globals = window as unknown as Record<string, unknown>;
const errors: string[] = [];
globals.Phaser = Phaser;
globals.gameErrors = { getErrors: () => errors };
window.addEventListener("error", event => errors.push(event.message));
window.addEventListener("unhandledrejection", event => errors.push(String(event.reason)));
document.body.classList.add("sea-game");
// Browser storage for this draft is isolated from the player's live save.
const draftStorage = new Map<string, string>();
Storage.prototype.getItem = function(key: string): string | null { return draftStorage.get(key) ?? null; };
Storage.prototype.setItem = function(key: string, value: string): void { draftStorage.set(key, String(value)); };
Storage.prototype.removeItem = function(key: string): void { draftStorage.delete(key); };
const entryFrames = Array.from({ length: 17 }, (_, i) => i * 2);
globals.phase2EntryFrames = entryFrames.map(i => i + 1);
globals.preloadSeaCaptain = (scene: Phaser.Scene): void => {
  preloadSeaCaptain(scene);
  entryFrames.forEach(i => scene.load.image(`phase2-entry-${i}`, new URL(`art/riley-entropy-forward/${i}.png`, document.baseURI).href));
};
function metadata(sprite: Phaser.GameObjects.Sprite, stance: string): void {
  sprite.setData("swords", { held: stance === "FourSword" ? ["red", "green"] : [], floating: stance === "FourSword" ? ["gold", "blue"] : stance === "Entropy" ? ["gold", "gold", "gold", "gold"] : [] });
}
function entry(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite): void {
  sprite.getData("contactReviewCancel")?.();
  const home = { x: sprite.x, y: sprite.y, scaleX: sprite.scaleX, scaleY: sprite.scaleY, ox: sprite.originX, oy: sprite.originY };
  const key = "phase2-entropy-entry";
  if (!scene.anims.exists(key)) scene.anims.create({ key, frames: entryFrames.map(i => ({ key: `phase2-entry-${i}` })), frameRate: 20, repeat: 0 });
  sprite.setData("clarityAttackPlaying", true).setData("phase2Cue", "Entropy entry · 850 ms");
  sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + key, () => {
    if (!sprite.active) return;
    sprite.setData("clarityAttackPlaying", false);
    rileyIdle(scene, sprite, "Entropy");
    sprite.setPosition(home.x, home.y).setScale(home.scaleX, home.scaleY).setOrigin(home.ox, home.oy);
    metadata(sprite, "Entropy");
  });
  sprite.play(key).setPosition(home.x, home.y).setScale(home.scaleX, home.scaleY).setOrigin(home.ox, home.oy);
}
globals.updateSeaCaptainStance = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: string): void => {
  const previous = sprite.getData("stance");
  updateSeaCaptainStance(scene, sprite, stance);
  metadata(sprite, String(sprite.getData("stance") || stance));
  if (globals.phase2PlayingCard && stance === "Entropy" && previous !== "Entropy" && !sprite.getData("clarityAttackPlaying") && !sprite.getData("contactReviewCancel")) entry(scene, sprite);
};
globals.phase2IdleCue = (stance: string): void => {
  const scene = (globals.game as Phaser.Game)?.scene.getScenes(true)[0] as FighterScene;
  const sprite = scene?.playerBody;
  if (!sprite || sprite.getData("clarityAttackPlaying") || sprite.getData("contactReviewCancel")) return;
  // Restart the existing approved loop in place. No invented support motion.
  rileyIdle(scene, sprite, stance);
  metadata(sprite, stance);
  sprite.setData("phase2Cue", `${stance} approved idle restarted in place`);
  sprite.setData("phase2CueCount", Number(sprite.getData("phase2CueCount") || 0) + 1);
};
for (const file of ["legacy/data.js", "legacy/engine.js", "reviews/riley-phase2/phase2-ui.js", "legacy/phaser-scene.js", "reviews/riley-phase2/phase2-controls.js"]) {
  if (file.includes("phaser-scene")) document.getElementById("app")!.replaceChildren();
  if (file.includes("phase2-controls")) await new Promise<void>((resolve, reject) => {
    const start = performance.now();
    const check = (): void => { if (globals.gameReady) resolve(); else if (performance.now() - start > 30000) reject(new Error("Review boot timeout")); else setTimeout(check, 25); }; check();
  });
  if (file.includes("phase2-controls")) {
    const scene = (globals.game as Phaser.Game).scene.getScenes(true)[0] as FighterScene;
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      if (scene.playerBody?.getData("captain") === "Riley") metadata(scene.playerBody, String(scene.playerBody.getData("stance")));
    });
  }
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script"); script.src = new URL(file, document.baseURI).href;
    script.onload = () => resolve(); script.onerror = () => reject(new Error(`Load failed: ${file}`)); document.head.append(script);
  });
}
