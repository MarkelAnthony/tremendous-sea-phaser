import Phaser from "phaser";

type Stance = "FourSword" | "FistBlade";
const holds = [60, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 60];
const texture = (to: Stance, frame: number): string => `riley-transition-${to}-${frame}`;

export function preloadRileyTransitions(scene: Phaser.Scene): void {
  for (const to of ["FourSword", "FistBlade"] as const) {
    const folder = to === "FistBlade" ? "to-fist-final" : "to-four-final";
    holds.forEach((_, i) => scene.load.image(texture(to, i), new URL(`art/riley-stance-transitions/${folder}/${i}.png`, document.baseURI).href));
  }
}

/** Native reviewed pixels, original deck anchor and exact 520 ms timing. */
export function playRileyTransition(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, destination: string, complete: () => void): boolean {
  const from: unknown = sprite.getData("stance");
  if ((from !== "FourSword" && from !== "FistBlade") || (destination !== "FourSword" && destination !== "FistBlade") || from === destination) return false;
  if (!holds.every((_, i) => scene.textures.exists(texture(destination, i)))) return false;
  let elapsed = 0;
  let index = 0;
  let finished = false;
  const home = { x: sprite.x, y: sprite.y, sx: sprite.scaleX, sy: sprite.scaleY, ox: sprite.originX, oy: sprite.originY, flip: sprite.flipX };
  const state = { active: true, from, to: destination, frame: 0, elapsedMs: 0, durationMs: 520, completed: false };
  sprite.setData("rileyStanceTransition", state);
  sprite.anims.stop();
  sprite.setTexture(texture(destination, 0));
  const cleanup = (): void => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, tick);
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, cancel);
    sprite.off(Phaser.GameObjects.Events.DESTROY, cancel);
  };
  const cancel = (): void => {
    if (finished) return;
    finished = true;
    state.active = false;
    cleanup();
    complete();
  };
  const tick = (_time: number, delta: number): void => {
    elapsed += delta;
    state.elapsedMs = Math.min(520, elapsed);
    let end = holds[0];
    index = 0;
    while (index < holds.length - 1 && elapsed >= end) end += holds[++index];
    state.frame = index;
    sprite.setTexture(texture(destination, index));
    if (elapsed < 520) return;
    finished = true;
    state.active = false;
    state.completed = true;
    cleanup();
    complete();
    // The destination idle resumes without changing the live character's placement.
    if (sprite.active) sprite.setPosition(home.x, home.y).setScale(home.sx, home.sy).setOrigin(home.ox, home.oy).setFlipX(home.flip);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, cancel);
  sprite.once(Phaser.GameObjects.Events.DESTROY, cancel);
  return true;
}

(window as unknown as Record<string, unknown>).rileyTransitionState = () => {
  const game = (window as unknown as { game?: Phaser.Game }).game;
  const scene = game?.scene.getScenes(true)[0] as (Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite }) | undefined;
  const sprite = scene?.playerBody;
  return { transition: sprite?.getData("rileyStanceTransition") ? { ...sprite.getData("rileyStanceTransition") } : null, stance: sprite?.getData("stance"), texture: sprite?.texture.key, x: sprite?.x, y: sprite?.y, scale: sprite?.scaleX, animation: sprite?.anims.currentAnim?.key };
};
