import Phaser from "phaser";
/**
 * Phaser removes a sprite's animations, then fires DESTROY, and only afterwards marks it inactive.
 * Attack and effect cleanups listen for DESTROY and check `sprite.active` before restoring an idle,
 * so mid-attack they tried to animate a half-removed sprite and crashed the battle screen (and every
 * screen after it, because the broken sprite was never cleared). Mark objects inactive first.
 */
type Destroyable = { preDestroy(this: Phaser.GameObjects.GameObject): void };
for (const cls of [Phaser.GameObjects.Sprite, Phaser.GameObjects.Container]) {
  const proto = cls.prototype as unknown as Destroyable, original = proto.preDestroy;
  proto.preDestroy = function (): void { this.active = false; original.call(this); };
}
