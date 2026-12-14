import Phaser from "phaser";
import "../../styles.css";
import "../startSea";
import "../approvedCombat/BranchContact";
import { playRileyAttack } from "../SeaRileyAttacks";
import { updateSeaCaptainStance } from "../SeaCaptainArt";
const globals = window as unknown as Record<string, unknown>;
globals.Phaser = Phaser;
globals.playContactReviewAttack = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: "FourSword" | "FistBlade" | "Entropy", target: number, contact: (index: number, final: boolean) => void) =>
  playRileyAttack(scene, sprite, stance, target, next => updateSeaCaptainStance(scene, sprite, next), undefined, contact);
const errors: string[] = [];
globals.gameErrors = { getErrors: () => errors };
window.addEventListener("error", event => errors.push(event.message));
window.addEventListener("unhandledrejection", event => errors.push(String(event.reason)));
document.body.classList.add("sea-game");
for (const file of ["legacy/data.js", "legacy/engine.js", "reviews/phase1-ui.js", "reviews/phase1-scene.js", "reviews/phase1-controls.js", "reviews/phase1-parity.js", "reviews/phase1-validation.js"]) {
  if (file.includes("phase1-scene")) document.getElementById("app")!.replaceChildren();
  if (file.includes("controls")) await new Promise<void>((resolve, reject) => {
    const start = performance.now();
    const check = (): void => {
      if (globals.gameReady) resolve();
      else if (performance.now() - start > 30000) reject(new Error("Review scene boot timeout"));
      else setTimeout(check, 25);
    }; check();
  });
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL(file, document.baseURI).href;
    script.onload = () => resolve(); script.onerror = () => reject(new Error(`Load failed: ${file}`));
    document.head.append(script);
  });
}
