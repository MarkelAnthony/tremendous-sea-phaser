import Phaser from "phaser";
import { publicAssetUrl } from "../pixellab/templateAssetPaths";

const sequences = {
  idle: Array.from({ length: 17 }, (_, i) => `branch-redraw-movement/idle-${i}.png`),
  shuffle: Array.from({ length: 9 }, (_, i) => `branch-redraw-movement/shuffle-${i}.png`),
  jab: [2, 1, 0, 1, 2].map(i => `branch-redraw-attacks/jab-${i}.png`),
  heavy: [0, 1, 2, 3, 4, 5, 5, 1].map(i => `branch-redraw-attacks/heavy-${i}.png`),
  fire: Array.from({ length: 17 }, (_, i) => `branch-redraw-attacks/fire-${i}.png`),
  kick: Array.from({ length: 13 }, (_, i) => `branch-defense-healing/kick-${i}.png`),
  block: Array.from({ length: 17 }, (_, i) => `branch-defense-healing/block-${i}.png`),
  heal: Array.from({ length: 17 }, (_, i) => `branch-defense-healing/heal-${i}.png`),
};
export type BranchClip = keyof typeof sequences;
const key = (clip: BranchClip, i: number): string => `branch-approved-${clip}-${i}`;

export function preloadApprovedBranchClips(scene: Phaser.Scene): void {
  scene.load.image("branch-approved-redraw", publicAssetUrl("art", "branch-approved-redraw.png"));
  for (const clip of Object.keys(sequences) as BranchClip[]) sequences[clip].forEach((path, i) => {
    scene.load.image(key(clip, i), new URL(`previews/${path}`, document.baseURI).href);
  });
}

/** A single fixed canvas anchor per sequence preserves drawn footwork, not frame-by-frame snapping. */
export function prepareApprovedBranchClip(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, clip: BranchClip): void {
  // Movement shares the preview's guard anchor and scale, so switching loops
  // preserves the model's height and the saved footwork instead of re-fitting it.
  const movement = clip === "idle" || clip === "shuffle";
  const first = scene.textures.get(key(movement ? "idle" : clip, 0)).get();
  const canvas = document.createElement("canvas");
  canvas.width = first.cutWidth; canvas.height = first.cutHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  let left = canvas.width, right = 0, top = canvas.height, bottom = 0;
  if (context) {
    context.drawImage(first.source.image as CanvasImageSource, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      if (pixels[(y * canvas.width + x) * 4 + 3] > 100) {
        left = Math.min(left, x); right = Math.max(right, x + 1);
        top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
      }
    }
  }
  const defense = clip === "kick" || clip === "block" || clip === "heal";
  // The approved studies share a 107px guard and a fixed 183px deck line.
  // Anchor to Branch, not to the wall/phoenix effect's expanding silhouette.
  sprite.setTexture(key(clip, 0)).setOrigin(defense ? (clip === "heal" ? 128 : 80) / 256 : (left + right) / 2 / canvas.width,
    defense ? 183 / 192 : bottom / canvas.height)
    .setScale(Number(sprite.getData("visibleModelHeight") || 176) / (defense ? 107 : Math.max(1, bottom - top)));
  const animation = `branch-approved-${clip}`;
  if (!scene.anims.exists(animation)) scene.anims.create({ key: animation, frameRate: 1000,
    frames: sequences[clip].map((_, i) => ({ key: key(clip, i), duration: (clip === "fire" ? 1000 / 17 : clip === "kick" ? 800 / 13 : clip === "block" ? 100 : clip === "idle" ? 85 : clip === "shuffle" || clip === "heal" ? 110 : 90) - 1 })),
    repeat: movement ? -1 : 0,
  });
  sprite.setData("approvedClip", clip);
  sprite.anims.timeScale = 1;
  sprite.play(animation);
}

/** After a hit lands the next card may be played at once, but the drawn follow-through keeps showing until something replaces it. */
export function branchTailPlaying(sprite: Phaser.GameObjects.Sprite): boolean {
  const tail = sprite.getData("branchTail") as string | undefined;
  if (!tail) return false;
  if (sprite.anims.isPlaying && sprite.anims.currentAnim?.key === tail) return true;
  sprite.setData("branchTail", undefined);
  return false;
}

/** Follow actual on-deck travel without changing its timing or combat behavior. */
export function watchApprovedBranchMovement(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite): void {
  let previousX: number | undefined;
  let lastTravel: number = -Infinity;
  const update = (): void => {
    if (!sprite.active) return;
    const x = sprite.x + (sprite.parentContainer?.x || 0);
    if (previousX !== undefined && Math.abs(x - previousX) > 0.001) lastTravel = scene.time.now;
    const moving = scene.time.now - lastTravel < 120;
    previousX = x;
    if (sprite.getData("clarityAttackPlaying") || branchTailPlaying(sprite)) return;
    const clip = moving ? "shuffle" : "idle";
    if (sprite.getData("approvedClip") !== clip) prepareApprovedBranchClip(scene, sprite, clip);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  sprite.once(Phaser.GameObjects.Events.DESTROY, () => scene.events.off(Phaser.Scenes.Events.UPDATE, update));
  const globals = window as unknown as Record<string, unknown>;
  globals.branchMovementState = () => ({ clip: sprite.getData("approvedClip"), frame: sprite.anims.currentFrame?.index,
    playing: sprite.anims.isPlaying, attackPlaying: !!sprite.getData("clarityAttackPlaying"), x: sprite.x, y: sprite.y });
}

export function launchApprovedBranchBlast(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite): void {
  const direction = sprite.flipX ? -1 : 1;
  const scale = Math.abs(sprite.scaleX);
  // Match the hand location in the saved Fire preview (55% of its canvas).
  const x = sprite.x + direction * (sprite.frame.realWidth * 0.55 - sprite.displayOriginX) * scale;
  const y = sprite.y + (sprite.frame.realHeight * 0.55 - sprite.displayOriginY) * scale;
  const burst = scene.add.container(x, y).setDepth(sprite.depth + 2).setScale(direction * scale, scale);
  sprite.parentContainer?.add(burst);
  const flash = scene.add.graphics().fillStyle(0xfff4ce, 1);
  flash.fillPoints([new Phaser.Math.Vector2(-10, 0), new Phaser.Math.Vector2(-3, -3), new Phaser.Math.Vector2(0, -10), new Phaser.Math.Vector2(3, -3), new Phaser.Math.Vector2(10, 0), new Phaser.Math.Vector2(3, 3), new Phaser.Math.Vector2(0, 10), new Phaser.Math.Vector2(-3, 3)], true);
  burst.add(flash);
  scene.tweens.add({ targets: flash, alpha: 0, scale: 0.25, duration: 65 });
  const flame = scene.add.graphics();
  flame.fillStyle(0xe84a19).fillTriangle(-24, -10, 18, 0, -24, 10);
  flame.fillStyle(0xffad32).fillEllipse(-2, 0, 30, 14);
  flame.fillStyle(0xfff2ba).fillEllipse(4, 0, 15, 7);
  flame.x = 20; burst.add(flame);
  scene.tweens.add({ targets: flame, x: 78, alpha: 0, duration: 230 });
  for (let i = 0; i < 10; i++) {
    const ember = scene.add.rectangle(14, 0, 2, 2, i % 3 ? 0xff9d2e : 0xffe391);
    burst.add(ember);
    scene.tweens.add({ targets: ember, x: 72 + i * 4, y: (i % 2 ? 1 : -1) * (10 + i % 4 * 4) + 8, alpha: 0, scale: 0.5, duration: 300, delay: i * 11 });
  }
  sprite.setData("branchBurnEffectCount", Number(sprite.getData("branchBurnEffectCount") || 0) + 1);
  scene.time.delayedCall(420, () => burst.destroy());
}
