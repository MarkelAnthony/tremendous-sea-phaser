import Phaser from "phaser";
import "../../styles.css";
import "../startSea";
import "./BaselineBranch";
import { playRileyAttack } from "./BaselineRiley";
import { updateSeaCaptainStance } from "../SeaCaptainArt";


const globals = window as unknown as Record<string, unknown>;
globals.Phaser = Phaser;
// Override only this review document's globals; production imports stay untouched.
globals.playSeaRileyDefaultAttack = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: "FourSword" | "FistBlade" | "Entropy", target: number, complete?: () => void) =>
  playRileyAttack(scene, sprite, stance, target, next => updateSeaCaptainStance(scene, sprite, next), complete);
globals.playSeaClarityAttack = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, target: number) =>
  playRileyAttack(scene, sprite, "FourSword", target, next => updateSeaCaptainStance(scene, sprite, next));
globals.playSeaFistBladeAttack = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, target: number, complete?: () => void) =>
  playRileyAttack(scene, sprite, "FistBlade", target, next => updateSeaCaptainStance(scene, sprite, next), complete);
// Freeze the old generic clocks independently from the newly approved production clips.
const timer = window.setInterval(() => {
  const game = globals.game as Phaser.Game | undefined;
  if (!game) return;
  for (const clip of ["fire", "kick"] as const) {
    const animation = game.anims.get(`branch-approved-${clip}`);
    if (animation) animation.frames.forEach(frame => { frame.duration = (clip === "fire" ? 100 : 85) - 1; });
  }
}, 20);
window.addEventListener("pagehide", () => clearInterval(timer));
const errors: string[] = [];
globals.gameErrors = { getErrors: () => errors };
window.addEventListener("error", event => errors.push(event.message));
window.addEventListener("unhandledrejection", event => errors.push(String(event.reason)));
document.body.classList.add("sea-game");
for (const file of ["legacy/data.js", "legacy/engine.js", "reviews/phase1-baseline-ui.js", "reviews/pre-phase1-scene.js", "reviews/phase1-controls.js"]) {
  if (file.includes("phaser-scene")) document.getElementById("app")!.replaceChildren();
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
