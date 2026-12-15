import Phaser from "phaser";
import { prepareApprovedBranchClip } from "../SeaBranchApprovedClips";
import { paintFury } from "../SeaBranchFuryPainter";

const url = (folder: string, file: string): string => new URL(`previews/${folder}/${file}`, document.baseURI).href;
export function preloadBranchFury(scene: Phaser.Scene): void {
  for (let i = 0; i < 17; i++) {
    scene.load.image(`fury-charge-${i}`, url("branch-fury", `body-${i}.png`));
    scene.load.image(`fury-release-${i}`, url("branch-fury-release", `release-${i}.png`));
  }
}
function frameImage(scene: Phaser.Scene, release: boolean, index: number): CanvasImageSource {
  return scene.textures.get(`fury-${release ? "release" : "charge"}-${index}`).getSourceImage() as CanvasImageSource;
}
export function playBranchFury(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite): boolean {
  if (sprite.getData("clarityAttackPlaying")) return false;
  const key = `fury-effect-${scene.time.now}`;
  const texture = scene.textures.createCanvas(key, 1000, 400);
  if (!texture) return false;
  const scale = Number(sprite.getData("visibleModelHeight") || 176) / 212;
  const feetX = sprite.x + (sprite.parentContainer?.x || 0);
  const feetY = (sprite.parentContainer?.y || 0) + 75;
  const image = scene.add.image(feetX - 250 * scale, feetY - 342 * scale, key).setOrigin(0).setScale(scale).setDepth(100);
  sprite.anims.stop(); sprite.setVisible(false).setData("clarityAttackPlaying", true);
  sprite.setData("branchSpecialCount", Number(sprite.getData("branchSpecialCount") || 0) + 1);
  sprite.setData("branchSpecialCard", "Branch's Fury").setData("branchSpecialKind", "fury");
  let reviewElapsed = 0, reviewPrevious = scene.time.now;
  let cleaned = false;
  const cleanup = (): void => {
    if (cleaned) return;
    cleaned = true; scene.events.off("update", tick); image.destroy(); scene.textures.remove(key);
    if (sprite.active) {
      sprite.setData("phase1BranchCancel", undefined);
      sprite.setVisible(true).setData("clarityAttackPlaying", false);
      prepareApprovedBranchClip(scene, sprite, "idle");
      sprite.emit(Phaser.Animations.Events.ANIMATION_COMPLETE);
    }
  };
  const tick = (): void => {
    reviewElapsed += (scene.time.now - reviewPrevious) * scene.time.timeScale;
    reviewPrevious = scene.time.now;
    const t = reviewElapsed * (4800 / 2500);
    if (!sprite.active || t >= 4800) { cleanup(); return; }
    const release = t >= 2400;
    const index = release ? Math.min(16, Math.floor((t - 2400) / 2400 * 17)) : Math.min(12, Math.floor(t / 2400 * 13));
    paintFury(texture.context, frameImage(scene, release, index), t, false);
    texture.refresh();
  };
  sprite.setData("phase1BranchCancel", cleanup);
  scene.events.on("update", tick);
  scene.events.once("shutdown", cleanup);
  tick();
  return true;
}
