import type Phaser from "phaser";
import { playSeaBranchSpecial } from "../SeaBranchSpecial";
import { playBranchHaymaker } from "./Phase1SeaBranchHaymaker";
import { playBranchMegaton } from "./Phase1SeaBranchMegaton";
import { playBranchEviscerate } from "./Phase1SeaBranchEviscerate";
import { playBranchFury } from "./Phase1SeaBranchFury";
import { playWraithfireBolt } from "./Phase1SeaWraithfireBolt";

// Baseline keeps production durations, frames and immediate damage resolution.
// Only its special animation clocks use the same slow-motion control as the draft.
const specials: Record<string, (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, target: number) => boolean> = {
  "Wildfire Haymaker": playBranchHaymaker,
  "Fireball Candy - Megaton": playBranchMegaton,
  "Fireball Candy - Eviscerate": playBranchEviscerate,
  "Branch's Fury": playBranchFury,
  "Wraithfire Bolt": playWraithfireBolt,
};
(window as unknown as Record<string, unknown>).playSeaBranchSpecial = (
  scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, card: { name: string }, target: number = 0,
): boolean => specials[card.name]?.(scene, sprite, target) ?? playSeaBranchSpecial(scene, sprite, card, target);
