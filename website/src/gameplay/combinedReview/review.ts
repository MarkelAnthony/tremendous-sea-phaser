import Phaser from "phaser";
import "../../styles.css";
import "../startSea";
import "../rileyPhase2/SeaCaptainArt";
import "../branchPhase4/SeaBranchSupport";
import { BRANCH_PHASE4_CAST, BRANCH_PHASE4_SUPPORT, playBranchPhase4Cast } from "../BranchPhase4Routing";

// Separate entry only: none of these overrides is imported by the live game.
const globals = window as unknown as Record<string, unknown>;
globals.Phaser = Phaser;
const errors: string[] = [];
globals.combinedReviewErrors = errors;
globals.gameErrors = { getErrors: () => errors };
window.addEventListener("error", event => errors.push(event.message));
window.addEventListener("unhandledrejection", event => errors.push(String(event.reason)));
document.body.classList.add("sea-game");
const original = globals.playSeaBranchSpecial as (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, card: { name: string }, target: number) => boolean;
globals.playSeaBranchSpecial = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, card: { name: string }, target: number) =>
  sprite.getData("captain") === "Branch" && playBranchPhase4Cast(scene, sprite, card.name) || original(scene, sprite, card, target);
globals.branchPhase4Assignments = { cast: [...BRANCH_PHASE4_CAST], support: BRANCH_PHASE4_SUPPORT };
for (const file of ["legacy/data.js", "legacy/engine.js", "reviews/combined-ui.js", "legacy/phaser-scene.js", "reviews/combined-controls.js"]) {
  if (file.includes("phaser-scene")) document.getElementById("app")!.replaceChildren();
  // Phaser boots asynchronously after script.onload. Setup must wait until the
  // scene replaces the legacy HTML render(), otherwise it removes the canvas.
  if (file.includes("combined-controls")) {
    await new Promise<void>((resolve, reject) => {
      const started = performance.now();
      const check = (): void => {
        if (globals.gameReady) resolve();
        else if (performance.now() - started > 30000) reject(new Error("Review scene did not become ready"));
        else window.setTimeout(check, 25);
      };
      check();
    });
  }
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL(file, document.baseURI).href;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Could not load ${file}`));
    document.head.append(script);
  });
}
