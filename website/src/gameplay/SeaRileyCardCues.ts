import Phaser from "phaser";
import { preloadSeaCaptain, updateSeaCaptainStance } from "./SeaCaptainArt";
import { rileyIdle } from "./SeaRileyAttacks";

type Battle = Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite };
const globals = window as unknown as Record<string, unknown>;
const entryFrames = Array.from({ length: 17 }, (_, i) => i * 2);

// Only approved existing pixels; the Phase 1 attack player remains untouched.
globals.preloadSeaCaptain = (scene: Phaser.Scene): void => {
  preloadSeaCaptain(scene);
  entryFrames.forEach(i => scene.load.image(`riley-entry-${i}`, new URL(`art/riley-entropy-forward/${i}.png`, document.baseURI).href));
};
globals.updateSeaCaptainStance = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: string): void => {
  const previous = sprite.getData("stance");
  if (previous !== stance && ["FourSword", "FistBlade"].includes(previous) && ["FourSword", "FistBlade"].includes(stance)
      && !sprite.getData("clarityAttackPlaying") && !sprite.getData("contactReviewCancel") && !globals.knuckleRapPending
      && (globals.queueRileyStanceTransition as ((scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: string, apply: () => void) => boolean) | undefined)?.(scene, sprite, stance, () => updateSeaCaptainStance(scene, sprite, stance))) return;
  updateSeaCaptainStance(scene, sprite, stance);
  if (!globals.rileyPlayingCard || stance !== "Entropy" || previous === "Entropy" || sprite.getData("clarityAttackPlaying") || sprite.getData("contactReviewCancel")) return;
  const home = { x: sprite.x, y: sprite.y, sx: sprite.scaleX, sy: sprite.scaleY, ox: sprite.originX, oy: sprite.originY };
  const key = "riley-entropy-entry";
  if (!scene.anims.exists(key)) scene.anims.create({ key, frames: entryFrames.map(i => ({ key: `riley-entry-${i}` })), frameRate: 20, repeat: 0 });
  sprite.setData("clarityAttackPlaying", true).setData("rileyCardCue", "Entropy entry · 850 ms");
  sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + key, () => {
    if (!sprite.active) return;
    sprite.setData("clarityAttackPlaying", false);
    rileyIdle(scene, sprite, "Entropy");
    sprite.setPosition(home.x, home.y).setScale(home.sx, home.sy).setOrigin(home.ox, home.oy);
  });
  sprite.play(key).setPosition(home.x, home.y).setScale(home.sx, home.sy).setOrigin(home.ox, home.oy);
};
globals.rileyIdleCue = (stance: string): void => {
  const scene = (globals.game as Phaser.Game)?.scene.getScenes(true)[0] as Battle | undefined;
  const sprite = scene?.playerBody;
  if (!scene || !sprite || sprite.getData("captain") !== "Riley" || sprite.getData("clarityAttackPlaying") || sprite.getData("contactReviewCancel")) return;
  rileyIdle(scene, sprite, stance);
  sprite.setData("rileyCardCue", `${stance} approved idle restarted in place`);
  sprite.setData("rileyCardCueCount", Number(sprite.getData("rileyCardCueCount") || 0) + 1);
};
