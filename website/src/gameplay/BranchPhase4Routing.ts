import type Phaser from "phaser";
import { playApprovedBranchAttack } from "./SeaApprovedBranch";
import type { BranchClip } from "./SeaBranchApprovedClips";

/** Approved Phase 4 assignments. Promoted to live gameplay after user release approval. */
export const BRANCH_PHASE4_CAST = new Set([
  "Solar Flare", "Mystic Detonation", "Dark Flame",
  "Phoenix Rebirth", "Phoenix Cascade", "Smoke Break", "Burn Bomb", "Lung Smoke",
  "Suffocate", "Thistle's Boom", "Willow's Prone Shot",
]);
export const BRANCH_PHASE4_SUPPORT: Readonly<Record<string, BranchClip>> = {
  "Draft Up": "fire", "Banked Coals": "block", "Fuel the Fire": "fire",
  "Cinderwall": "block", "Rock Candy - Stoneskin": "block", "Christmas Dinner": "heal",
  "Nova Guard": "block", "Fireball Candy - C4 Trigger": "fire",
  "Fireball Candy - Flame On!": "fire", "Fireball Candy - Cinderguard": "block",
  "Fireball Candy - Phoenix Awakening": "heal", "Fireball Candy - Ember Flurry": "fire",
  "Fireball Candy - Smokestack": "fire", "Smog Cloud": "fire", "Corner Man Thistle": "jab",
};

/** Explicit spell routing overrides the generic fallback, leaving real punches alone. */
export function playBranchPhase4Cast(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, card: string): boolean {
  return BRANCH_PHASE4_CAST.has(card) && playApprovedBranchAttack(scene, sprite, "burn", card);
}
