import Phaser from "phaser";
import { playSeaBranchSpecial } from "../SeaBranchSpecial";
import { playSeaBranchPunch } from "../SeaCaptainArt";
import { playSeaBranchBurn } from "../SeaBranchBurn";
import { playApprovedBranchAttack } from "../SeaApprovedBranch";

import { playBranchHaymaker } from "./Phase1SeaBranchHaymaker";
import { playBranchMegaton } from "./Phase1SeaBranchMegaton";
import { EVISCERATE_FINAL_IMPACT_MS, playBranchEviscerate } from "./Phase1SeaBranchEviscerate";
import { playBranchFury } from "./Phase1SeaBranchFury";
import { playWraithfireBolt } from "./Phase1SeaWraithfireBolt";

type Card = { name: string; dmg?: number; enflame?: number };
/** Isolated contact adapter. All original Branch clips and their clocks are unchanged. */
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
    || playApprovedBranchAttack(scene, sprite, "heavy", card.name);
  if (!launched) return false;
  const clip = String(sprite.getData("approvedClip"));
  const special = String(sprite.getData("branchSpecialKind"));
  const name = card.name;
  const points = name === "Wildfire Haymaker" ? [11000 / 12]
    : name === "Fireball Candy - Megaton" ? [2000]
    : name === "Fireball Candy - Eviscerate" ? [EVISCERATE_FINAL_IMPACT_MS]
    : name === "Branch's Fury" ? [3220]
    : name === "Wraithfire Bolt" ? [660]
    : clip === "kick" ? [510] : clip === "jab" ? [180] : clip === "fire" ? [800] : [360];
  let next = 0;
  const update = (): void => {
    reviewElapsed += (scene.time.now - reviewPrevious) * scene.time.timeScale;
    reviewPrevious = scene.time.now;
    if (!sprite.active) { cleanup(); return; }
    while (next < points.length && reviewElapsed >= points[next]) {
      const index = next++, final = next === points.length;
      sprite.setData("phase1BranchContact", { clip, special, sourceMs: points[index], index, final });
      if (final) sprite.setData("clarityAttackPlaying", false);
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
