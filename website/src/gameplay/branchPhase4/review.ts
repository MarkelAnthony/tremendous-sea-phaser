import Phaser from "phaser";
import "../../styles.css";
import "../startSea";
import "./SeaBranchSupport";
import { BRANCH_PHASE4_CAST, BRANCH_PHASE4_SUPPORT, playBranchPhase4Cast } from "../BranchPhase4Routing";

const globals = window as unknown as Record<string, unknown>;
globals.Phaser = Phaser;
globals.gameErrors = { getErrors: () => [] };
document.body.classList.add("sea-game");
const original = globals.playSeaBranchSpecial as (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, card: {name: string}, target: number) => boolean;
globals.playSeaBranchSpecial = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, card: {name: string}, target: number) =>
  sprite.getData("captain") === "Branch" && playBranchPhase4Cast(scene, sprite, card.name) || original(scene, sprite, card, target);
globals.branchPhase4Assignments = { cast: [...BRANCH_PHASE4_CAST], support: BRANCH_PHASE4_SUPPORT };
for (const name of ["data", "engine", "ui", "phaser-scene", "controls"]) {
  if (name === "phaser-scene") document.getElementById("app")!.replaceChildren();
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL(name === "controls" ? "reviews/branch-phase4/controls.js" : `legacy/${name}.js`, document.baseURI).href;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Could not load ${name}`));
    document.head.append(script);
  });
}
