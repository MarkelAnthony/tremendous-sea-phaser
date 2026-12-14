import Phaser from "phaser";
import "../../styles.css";
import "../startSea";
import "./SeaCaptainArt";

const globals = window as unknown as Record<string, unknown>;
globals.Phaser = Phaser;
globals.gameErrors = { getErrors: () => [] };
document.body.classList.add("sea-game");
for (const name of ["data", "engine", "ui", "phaser-scene", "controls"]) {
  if (name === "phaser-scene") document.getElementById("app")!.replaceChildren();
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL(name === "ui" || name === "controls" ? `reviews/riley-phase2/${name}.js` : `legacy/${name}.js`, document.baseURI).href;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Could not load ${name}`));
    document.head.append(script);
  });
}
const banner = document.createElement("div");
banner.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:9999;background:#172735;color:#e2e8f0;padding:8px;text-align:center;font:13px sans-serif";
banner.textContent = "PHASE 2 · ISOLATED REVIEW ONLY · Live game unchanged · Four Sword 1.297s / Fist Blade 1.105s · Entropy attack not added";
document.body.append(banner);
const slow = document.createElement("button");
slow.textContent = "Slow motion: off";
slow.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:9999;padding:10px;cursor:pointer";
let slowed = false;
slow.onclick = () => {
  const game = globals.game as Phaser.Game;
  const scene = game.scene.getScenes(true)[0];
  if (!scene) return;
  slowed = !slowed;
  scene.time.timeScale = slowed ? 0.25 : 1;
  scene.anims.globalTimeScale = slowed ? 0.25 : 1;
  slow.textContent = `Slow motion: ${slowed ? "on (¼ speed)" : "off"}`;
};
document.body.append(slow);
window.addEventListener("error", event => { banner.textContent = `Review error: ${event.message}`; });
window.addEventListener("unhandledrejection", event => { banner.textContent = `Review error: ${String(event.reason)}`; });
