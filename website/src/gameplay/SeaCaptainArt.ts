import Phaser from "phaser";
import { preloadBroderickStill, createBroderickStill } from "./SeaBroderickStill";
import { preloadRileyTransitions } from "./RileyStanceTransitions";
import { preloadRileyAttacks, rileyIdle, playRileyAttack, rileySwords } from "./SeaRileyAttacks";
import { preloadWraithfireBolt } from "./SeaWraithfireBolt";
import { preloadBranchFury } from "./SeaBranchFury";
import "./SeaGearPick";
import "./SeaShop";
import "./SeaSafeTeardown";
import "./SeaTitle";
import "./SeaMenus";
import "./SeaBranchNova";
import { preloadBranchHaymaker } from "./SeaBranchHaymaker";
import { preloadBranchMegaton } from "./SeaBranchMegaton";
import { assetUrl } from "../pixellab/templateAssetPaths";
import { playApprovedBranchAttack } from "./SeaApprovedBranch";
import { preloadApprovedBranchClips, prepareApprovedBranchClip, watchApprovedBranchMovement } from "./SeaBranchApprovedClips";
const APPROVED_BRANCH = "a0a63217-752b-5178-b8fb-719193036490";
import { preloadCaptainShips } from "./SeaShipBackdrop";
import { preloadCharacterAtlas, characterManifest, characterAtlasKey, selectCharacterState } from "../shared/animation";

const RILEY = "b872b214-8d45-4f34-b202-a5ca77f2e210";
const BRANCH = "76af08a0-4d26-40fc-b346-558313f02bcb";
export function preloadSeaCaptain(scene: Phaser.Scene): void {
  preloadBroderickStill(scene);
  preloadCaptainShips(scene);
  preloadRileyAttacks(scene);
  preloadRileyTransitions(scene);
  preloadApprovedBranchClips(scene);
  preloadWraithfireBolt(scene);
  preloadBranchFury(scene);
  preloadBranchHaymaker(scene);
  preloadBranchMegaton(scene);
  preloadCharacterAtlas(scene, RILEY);
  preloadCharacterAtlas(scene, BRANCH);
  scene.load.image("branch-approved-guard", assetUrl("images", APPROVED_BRANCH, "image.png"));
  scene.load.image("riley-readable-fist", new URL("art/riley-readable-fist.png", document.baseURI).href);
}
export function createSeaCaptain(scene: Phaser.Scene, captain: string): Phaser.GameObjects.Sprite | null {
  if (captain === "Broderick") return createBroderickStill(scene);
  if (captain === "Branch") {
    if (!scene.textures.exists("branch-approved-guard")) return null;
    const sprite = scene.add.sprite(0, 75, "branch-approved-guard");
    sprite.setData("approvedBranchArt", true);
    // Fit the visible model, not its animation canvas: transparent padding used
    // to leave Branch floating above the deck and distort his relative size.
    const frame = sprite.frame;
    const canvas = document.createElement("canvas");
    canvas.width = frame.cutWidth;
    canvas.height = frame.cutHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    let top = 0, bottom = frame.cutHeight;
    if (context) {
      context.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY,
        frame.cutWidth, frame.cutHeight, 0, 0, frame.cutWidth, frame.cutHeight);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      top = canvas.height;
      bottom = 0;
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
        if (pixels[(y * canvas.width + x) * 4 + 3] > 100) {
          top = Math.min(top, y);
          bottom = Math.max(bottom, y + 1);
        }
      }
    }
    // Atlas frames are trimmed, but sprite origins use the untrimmed canvas.
    const trim = (frame as Phaser.Textures.Frame & { data: { spriteSourceSize: { x: number; y: number } } }).data.spriteSourceSize;
    sprite.setOrigin((trim.x + frame.cutWidth / 2) / frame.realWidth,
      (trim.y + bottom) / frame.realHeight)
      .setScale(176 / Math.max(1, bottom - top));
    sprite.setData("deckFeetY", 355);
    sprite.setData("visibleModelHeight", 176);
    sprite.setData("captain", "Branch");
    sprite.setData("artAsset", APPROVED_BRANCH);
    prepareApprovedBranchClip(scene, sprite, "idle");
    watchApprovedBranchMovement(scene, sprite);
    return sprite;
  }
  if (captain !== "Riley") return null;
  const sprite = scene.add.sprite(0, 75, "riley-approved-FourSword-idle-0");
  sprite.setData("captain", "Riley");
  rileyIdle(scene, sprite, "FourSword");
  return sprite;
}
/** Play each approved stance's own idle loop; Four Swords retains its original clip. */
export function updateSeaCaptainStance(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: string): void {
  if (sprite.getData("clarityAttackPlaying") || sprite.getData("contactReviewCancel")) {
    sprite.setData("afterAttackStance", stance);
    return;
  }
  if (sprite.getData("stance") === stance) return;
  if (rileyIdle(scene, sprite, stance)) return;
  const manifest = characterManifest(scene, RILEY);
  const stateId = stance === "FistBlade" ? "b15bd612-59f4-4175-915d-0b777cfb835b" : stance === "Entropy" ? "86587070-efce-4ef8-b513-e5a10a41dc6c" : RILEY;
  const state = manifest.states.find((candidate) => candidate.id === stateId);
  if (!state) return;
  // Preserve Fist Blade's extended-arm, closed-fist pose throughout the gentle sway.
  const previousSway = sprite.getData("fistSway") as Phaser.Tweens.Tween | undefined;
  if (previousSway) {
    previousSway.stop();
    sprite.setX(sprite.getData("fistRestX") as number).setAngle(sprite.getData("fistRestAngle") as number);
    sprite.setData("fistSway", undefined);
  }
  if (stance === "FistBlade") {
    // Hand-only pixel repair: squared knuckles and a tucked-thumb crease.
    if (!scene.textures.exists("riley-readable-fist")) return;
    sprite.anims.stop();
    sprite.setTexture("riley-readable-fist");
    sprite.setData("fistRestX", sprite.x);
    sprite.setData("fistRestAngle", sprite.angle);
    sprite.setData("fistSway", scene.tweens.add({
      targets: sprite, x: sprite.x + 0.7, angle: sprite.angle + 0.45,
      duration: 1300, ease: "Sine.easeInOut", yoyo: true, repeat: -1,
    }));
  }
  else if (stateId === RILEY) sprite.play(`${characterAtlasKey(RILEY)}-sea-idle`);
  else {
    const clipName = "Entropy idle";
    const selection = selectCharacterState(manifest, { state: state.id, preferredClips: [clipName] });
    const clip = selection.state.animations.find((candidate) =>
      (candidate as typeof candidate & { display_name?: string }).display_name === clipName && candidate.directions.includes("east"));
    if (!clip) return;
    const key = characterAtlasKey(RILEY);
    const pattern = (clip as typeof clip & { atlas_frame_pattern: string }).atlas_frame_pattern;
    const frames = Array.from({ length: clip.frame_count }, (_, index) => ({
      key, frame: pattern.replace("{direction}", "east").replace("{frame}", String(index).padStart(3, "0")),
    }));
    if (frames.some(({ frame }) => !scene.textures.get(key).has(frame))) return;
    const animationKey = `${key}-sea-${stance}-idle`;
    if (!scene.anims.exists(animationKey)) scene.anims.create({ key: animationKey, frames, frameRate: 6, repeat: -1 });
    sprite.play(animationKey);
  }
  sprite.setData("stance", stance);
  sprite.setData("swords", rileySwords(stance));
}
/** Explicit approved Four Sword attack; Clarity gains no longer trigger animation. */
export function playSeaClarityAttack(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, targetIndex = 0): void {
  if (sprite.getData("stance") === "FistBlade") return;
  playRileyAttack(scene, sprite, "FourSword", targetIndex, stance => updateSeaCaptainStance(scene, sprite, stance));
}
const globals = window as unknown as Record<string, unknown>;
globals.preloadSeaCaptain = preloadSeaCaptain;
globals.createSeaCaptain = createSeaCaptain;
globals.updateSeaCaptainStance = updateSeaCaptainStance;

globals.playSeaClarityAttack = playSeaClarityAttack;

/** Explicit approved Fist Blade attack, including fully blocked attack cards. */
export function playSeaFistBladeAttack(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, targetIndex = 0, onComplete?: () => void): boolean {
  return playRileyAttack(scene, sprite, "FistBlade", targetIndex, stance => updateSeaCaptainStance(scene, sprite, stance), onComplete);
}
globals.playSeaFistBladeAttack = playSeaFistBladeAttack;

/** Keyword routing keeps current and future punching cards on Branch's punch clip. */
export function playSeaBranchPunch(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, attackName: string): boolean {
  if (sprite.getData("captain") !== "Branch" || !/\b(punch(?:es|ing)?|jabs?|fists?|cross|crosses|uppercuts?|haymakers?|hooks?)\b/i.test(attackName)) return false;
  if (sprite.getData("clarityAttackPlaying")) return false;
  if (sprite.getData("approvedBranchArt")) return playApprovedBranchAttack(scene, sprite, "punch", attackName);
  const selection = selectCharacterState(characterManifest(scene, BRANCH), { state: BRANCH, preferredClips: ["Branch punch"] });
  const clip = selection.state.animations.find((candidate) =>
    (candidate as typeof candidate & { display_name?: string }).display_name === "Branch punch" && candidate.directions.includes("east"));
  if (!clip) return false;
  const key = characterAtlasKey(BRANCH);
  const pattern = (clip as typeof clip & { atlas_frame_pattern: string }).atlas_frame_pattern;
  const frames = Array.from({ length: clip.frame_count }, (_, index) => ({
    key, frame: pattern.replace("{direction}", "east").replace("{frame}", String(index).padStart(3, "0")),
  }));
  if (frames.some(({ frame }) => !scene.textures.get(key).has(frame))) return false;
  const animationKey = `${key}-sea-branch-punch`;
  if (!scene.anims.exists(animationKey)) scene.anims.create({ key: animationKey, frames, frameRate: 10, repeat: 0 });
  // Reuse the finishing-hit gate so victory cannot interrupt Branch's last punch.
  sprite.setData("clarityAttackPlaying", true);
  sprite.setData("branchPunchCount", (Number(sprite.getData("branchPunchCount")) || 0) + 1);
  sprite.setData("branchPunchCard", attackName);
  sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
    if (!sprite.active) return;
    sprite.setData("clarityAttackPlaying", false);
    sprite.play(`${key}-sea-branch-idle`);
  });
  sprite.play(animationKey);
  return true;
}
globals.playSeaBranchPunch = playSeaBranchPunch;
globals.previewBranchAttack = (attackName: string) => {
  const game = globals.game as Phaser.Game | undefined;
  const scene = game?.scene.getScenes(true)[0] as (Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite }) | undefined;
  return !!scene?.playerBody && playSeaBranchPunch(scene, scene.playerBody, attackName);
};

globals.playSeaRileyDefaultAttack = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: string, targetIndex: number, onComplete?: () => void) => {
  if (stance === "FistBlade") return playSeaFistBladeAttack(scene, sprite, targetIndex, onComplete);
  if (stance === "FourSword" || stance === "Entropy") return playRileyAttack(scene, sprite, stance, targetIndex, next => updateSeaCaptainStance(scene, sprite, next), onComplete);
  return false;
};
globals.previewRileyAttack = (stance: string, targetIndex = 0) => {
  const scene = (globals.game as Phaser.Game | undefined)?.scene.getScenes(true)[0] as (Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite }) | undefined;
  if (!scene?.playerBody || scene.playerBody.getData("captain") !== "Riley" || (stance !== "FourSword" && stance !== "FistBlade" && stance !== "Entropy")) return false;
  updateSeaCaptainStance(scene, scene.playerBody, stance);
  return playRileyAttack(scene, scene.playerBody, stance, targetIndex, next => updateSeaCaptainStance(scene, scene.playerBody!, next));
};
globals.rileyAttackState = () => {
  const scene = (globals.game as Phaser.Game | undefined)?.scene.getScenes(true)[0] as (Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite }) | undefined;
  const sprite = scene?.playerBody;
  return { ...sprite?.getData("rileyAttack"), x: sprite?.x, y: sprite?.y, scale: sprite?.scaleX, stance: sprite?.getData("stance"), busy: !!sprite?.getData("clarityAttackPlaying") };
};
