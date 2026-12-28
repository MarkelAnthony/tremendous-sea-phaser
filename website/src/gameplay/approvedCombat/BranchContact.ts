import Phaser from "phaser";
import { playSeaBranchSpecial } from "../SeaBranchSpecial";
import { playSeaBranchPunch } from "../SeaCaptainArt";
import { playSeaBranchBurn } from "../SeaBranchBurn";
import { playApprovedBranchAttack } from "../SeaApprovedBranch";

import { playBranchHaymaker } from "./SeaBranchHaymaker";
import { playBranchMegaton } from "./SeaBranchMegaton";
import { EVISCERATE_FINAL_IMPACT_MS, playBranchEviscerate } from "./SeaBranchEviscerate";
import { playBranchFury } from "./SeaBranchFury";
import { playWraithfireBolt } from "./SeaWraithfireBolt";

type Card = { name: string; dmg?: number; enflame?: number };
/** Approved contact clocks: rescale playback only; all approved frames are retained. */
function play(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, card: Card, target: number, contact: (index: number, final: boolean) => void): boolean {
  if (sprite.getData("clarityAttackPlaying")) return false;
  (sprite.getData("phase1BranchCancel") as (() => void) | undefined)?.();
  let reviewElapsed = 0, reviewPrevious = scene.time.now;
  const custom: Record<string, () => boolean> = {
    "Wildfire Haymaker": () => playBranchHaymaker(scene, sprite, target),
    "Fireball Candy - Megaton": () => playBranchMegaton(scene, sprite, target),
    "Fireball Candy - Eviscerate": () => playBranchEviscerate(scene, sprite),
    "Branch's Fury": () => playBranchFury(scene, sprite),
    "Wraithfire Bolt": () => playWraithfireBolt(scene, sprite, target),
  };
  const launched = (custom[card.name]?.() ?? playSeaBranchSpecial(scene, sprite, card, target))
    || playSeaBranchPunch(scene, sprite, card.name)
    || playSeaBranchBurn(scene, sprite, card)
    || playApprovedBranchAttack(scene, sprite, "punch", card.name);
  if (!launched) return false;
  const clip = String(sprite.getData("approvedClip"));
  const special = String(sprite.getData("branchSpecialKind"));
  const name = card.name;
  // Generic clips keep their approved pixels and fixed anchor. Only playback changes.
  if (!custom[name]) sprite.anims.timeScale = 1;
  const points = name === "Wildfire Haymaker" ? [11 * 1800 / 33]
    : name === "Fireball Candy - Megaton" ? [24 * 1800 / 32]
    : name === "Fireball Candy - Eviscerate" ? [EVISCERATE_FINAL_IMPACT_MS]
    : name === "Branch's Fury" ? [3220 * 2500 / 4800]
    : name === "Wraithfire Bolt" ? [660]
    : clip === "kick" ? [3 * 800 / 13] : clip === "jab" ? [180] : clip === "fire" ? [11 * 1000 / 17] : clip === "heavy" ? [5 * 90] : [360];
  let next = 0;
  const update = (): void => {
    reviewElapsed += (scene.time.now - reviewPrevious) * scene.time.timeScale;
    reviewPrevious = scene.time.now;
    if (!sprite.active) { cleanup(); return; }
    while (next < points.length && reviewElapsed >= points[next]) {
      const index = next++, final = next === points.length;
      sprite.setData("phase1BranchContact", { clip, special, sourceMs: points[index], index, final });
      if (final) {
        if (!custom[name]) sprite.setData("branchTail", `branch-approved-${clip}`);
        sprite.setData("clarityAttackPlaying", false);
      }
      contact(index, final);

    }
    if (next === points.length) cleanup();
  };
  const cleanup = (): void => { scene.events.off("update", update); scene.events.off("shutdown", cleanup); };
  scene.events.on("update", update);
  scene.events.once("shutdown", cleanup);
  return true;
}
(window as unknown as Record<string, unknown>).playPhase1BranchAttack = play;
