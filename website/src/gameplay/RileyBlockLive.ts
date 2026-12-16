import Phaser from "phaser";
import { RileyBlockAura, type RileyStance } from "./RileyBlockAura";

/**
 * Live wiring for the approved Riley Block aura. Presentation only: the rules
 * preserve calculated Block and restrictions; this queues the grant with a separate rear-layer effect and a
 * "+N Block" pop at the aura's peak. Never draws on or alters Riley's sprite.
 */
type Battle = Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite };
const globals = window as unknown as Record<string, unknown>;
let pending: { amount: number; apply: (() => void)[] } | null = null;
let auraCounter: number = 0;
let bursts: number = 0;
let lastAmount: number = -1;

function activeScene(): Battle | undefined {
  return (globals.game as Phaser.Game | undefined)?.scene.getScenes(true)[0] as Battle | undefined;
}
function busy(sprite: Phaser.GameObjects.Sprite): boolean {
  return !!(sprite.getData("clarityAttackPlaying") || sprite.getData("contactReviewCancel") || globals.knuckleRapPending || (globals.rileySupportBusy as (() => boolean) | undefined)?.());
}

function ensureAura(scene: Battle, sprite: Phaser.GameObjects.Sprite): RileyBlockAura {
  let aura = sprite.getData("rileyBlockAura") as RileyBlockAura | undefined;
  if (aura && aura.image.active) return aura;
  aura = new RileyBlockAura(scene, `riley-block-aura-live-${++auraCounter}`, sprite.x, sprite.y);
  const parent = sprite.parentContainer;
  // Behind her: insert just below the body in its container (render order = list order).
  if (parent) { parent.addAt(aura.image, parent.getIndex(sprite)); }
  else aura.image.setDepth(sprite.depth - 1);
  sprite.setData("rileyBlockAura", aura);
  const tick = (_time: number, delta: number): void => {
    if (!sprite.active || !aura!.image.active) { scene.events.off(Phaser.Scenes.Events.UPDATE, tick); return; }
    if (pending && !aura!.state.active && !busy(sprite) && sprite.getData("captain") === "Riley") {
      const job = pending; const amount = job.amount; pending = null;
      const stance = (sprite.getData("stance") as RileyStance) || "FourSword";
      aura!.start(stance, () => { job.apply.forEach(apply => apply()); popBlock(scene, sprite, amount); });
      bursts += 1; lastAmount = amount;
    }
    aura!.image.setPosition(sprite.x, sprite.y);
    if (aura!.state.active || aura!.image.visible) aura!.update(delta);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
  sprite.once(Phaser.GameObjects.Events.DESTROY, () => { scene.events.off(Phaser.Scenes.Events.UPDATE, tick); pending = null; aura!.image.destroy(); });
  return aura;
}

function popBlock(scene: Battle, sprite: Phaser.GameObjects.Sprite, amount: number): void {
  const parent = sprite.parentContainer;
  const text = scene.add.text(sprite.x, sprite.y - 150, `+${amount} Block`, { fontFamily: "sans-serif", fontSize: 18, fontStyle: "bold", color: "#7ea6c9" }).setOrigin(0.5);
  if (parent) parent.add(text); else text.setDepth(200);
  scene.tweens.add({ targets: text, y: text.y - 34, alpha: 0, duration: 700, onComplete: () => text.destroy() });
}

/** Called from gainBlock for the player. Only card-granted Riley Block plays it (Honed Clarity awaits approval). */
globals.noteRileyBlockGain = (_before: number, amount: number, apply: () => void): boolean => {
  if (!globals.rileyCardBlockContext || globals.rileyHonedClarityBlock) return false;
  const scene = activeScene();
  const sprite = scene?.playerBody;
  if (!scene || !sprite || sprite.getData("captain") !== "Riley") return false;
  ensureAura(scene, sprite);
  // Several grants from one card before the burst starts share one burst.
  const value = Math.max(0, Math.round(Number(amount) || 0));
  if (pending) { pending.amount += value; pending.apply.push(apply); } else pending = { amount: value, apply: [apply] };
  return true;
};

globals.rileyBlockAuraState = () => {
  const sprite = activeScene()?.playerBody;
  const aura = sprite?.getData("rileyBlockAura") as RileyBlockAura | undefined;
  return { pending: pending?.amount ?? null, bursts, lastAmount, aura: aura?.state ?? null, stance: sprite?.getData("stance"), scale: sprite?.scaleX };
};

// Keep the 700 ms presentation atomic: another card/turn must not interrupt its grant.
globals.rileyBlockPresentationBusy = () => {
  const aura = activeScene()?.playerBody?.getData("rileyBlockAura") as RileyBlockAura | undefined;
  return !!pending || !!aura?.state.active;
};
