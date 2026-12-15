import type Phaser from "phaser";
import { playApprovedBranchAttack } from "./SeaApprovedBranch";
import type { BranchClip } from "./SeaBranchApprovedClips";

/** Approved Phase 4 assignments. Promoted to live gameplay after user release approval. */
export const BRANCH_PHASE4_CAST = new Set([
  "Solar Flare", "Arcane Cinder", "Mystic Detonation", "Piercing Hex", "Dark Flame",
  "Phoenix Rebirth", "Phoenix Cascade", "Wraith's Grasp", "Burn Bomb", "Lung Smoke",
  "Suffocate", "Thistle's Boom", "Willow's Prone Shot",
]);
export const BRANCH_PHASE4_SUPPORT: Readonly<Record<string, BranchClip>> = {
  "Draft Up": "fire", "Banked Coals": "block", "Fuel the Fire": "fire",
  "Cinderwall": "block", "Rock Candy - Stoneskin": "block", "Christmas Dinner": "heal",
  "Nova Guard": "block", "Fireball Candy - C4 Trigger": "fire",
  "Fireball Candy - Flame On!": "fire", "Fireball Candy - Cinderguard": "block",
};

/** Explicit spell routing overrides the generic fallback, leaving real punches alone. */
export function playBranchPhase4Cast(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, card: string): boolean {
  return BRANCH_PHASE4_CAST.has(card) && playApprovedBranchAttack(scene, sprite, "burn", card);
}
