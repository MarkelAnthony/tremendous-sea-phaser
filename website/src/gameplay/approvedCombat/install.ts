import type Phaser from "phaser";
import "./BranchContact";
import { playRileyAttack } from "../SeaRileyAttacks";
import { updateSeaCaptainStance } from "../SeaCaptainArt";
const globals = window as unknown as Record<string, unknown>;
globals.playContactReviewAttack = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: "FourSword" | "FistBlade" | "Entropy", target: number, contact: (index: number, final: boolean) => void) =>
  playRileyAttack(scene, sprite, stance, target, next => updateSeaCaptainStance(scene, sprite, next), undefined, contact);
