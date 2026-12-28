import Phaser from "phaser";

import { prepareApprovedBranchClip } from "./SeaBranchApprovedClips";

/** Crosses, hooks and other big swings use the drawn full-body punch; quick shots keep the jab. */
const HEAVY = new Set(["Charred Cross", "Reckless Blaze", "Uppercut", "Hot Hand", "Phantom Punch", "Bark Knuckles", "Jawbreaker", "Rock Candy - Tag Me In"]);

/** Approved Jab, Heavy and polished Fire playback; combat rules stay untouched. */
export function playApprovedBranchAttack(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, kind: string, card: string): boolean {
  if (!sprite.getData("approvedBranchArt")) return false;
  if (sprite.getData("clarityAttackPlaying")) return false;
  sprite.setData("clarityAttackPlaying", true);
  const counter = kind === "punch" ? "branchPunchCount" : kind === "burn" ? "branchBurnCount" : "branchSpecialCount";
  sprite.setData(counter, Number(sprite.getData(counter) || 0) + 1);
  sprite.setData(kind === "punch" ? "branchPunchCard" : kind === "burn" ? "branchBurnCard" : "branchSpecialCard", card);
  if (kind !== "punch" && kind !== "burn") sprite.setData("branchSpecialKind", kind);
  const clip = /kick/i.test(card) || kind === "kick" ? "kick" : kind === "punch" ? (HEAVY.has(card) ? "heavy" : "jab") : kind === "burn" || kind === "blast" || kind === "eruption" ? "fire" : "heavy";
  const old = sprite.getData("branchAttackDone") as (() => void) | undefined;
  if (old) sprite.off(Phaser.Animations.Events.ANIMATION_COMPLETE, old);
  const done = (): void => {
    if (!sprite.active) return;
    sprite.setData("branchAttackDone", undefined).setData("branchTail", undefined);
    sprite.setData("clarityAttackPlaying", false);
    prepareApprovedBranchClip(scene, sprite, "idle");
  };
  sprite.setData("branchAttackDone", done).once(Phaser.Animations.Events.ANIMATION_COMPLETE, done);
  prepareApprovedBranchClip(scene, sprite, clip);
  // The approved Fire frames contain the complete flame wave; do not overlay
  // the old procedural projectile on top of the newly drawn blast.
  return true;
}
