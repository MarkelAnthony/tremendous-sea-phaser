/** Branch's Heat: burn damage fills it, and a full meter turns his next punch into Nova Mix Up. It only appears while heat is being added. Display only. */
import Phaser from "phaser";
import "./SeaHeatMeter.css";
import { holdToRead } from "./SeaCardFaces";
import { uiScale } from "./SeaWide";

type Heat = { heat: number; max: number; ready: boolean };
const SHOW_MS = 2400, SHOW_FULL_MS = 3400;
let state: Heat | null = null;
let el: HTMLElement | undefined, last = -1, wasReady = false, timer = 0, held = false;
const FLAME = `<svg viewBox="0 0 13 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="#150d1c" d="M6 0h2v1h1v2h1v1h1v2h1v2h1v5h-1v1h-1v1h-1v1H3v-1H2v-1H1v-1H0V8h1V6h1V5h1v1h1V4h1V2h1z"/><path fill="#e8431f" d="M7 2h1v2h1v2h1v2h1v5h-1v1H9v1H4v-1H3v-1H1V9h1V7h1v1h1V6h1V4h1V3h1z"/><path fill="#ff9a2e" d="M6 6h1v2h1v2h1v3H8v1H4v-1H3v-2h1V9h1V8h1z"/><path fill="#ffe27a" d="M6 10h1v3H5v-2h1z"/></svg>`;

function hide(): void { clearTimeout(timer); el?.classList.remove("on"); }
function linger(ms: number): void { clearTimeout(timer); timer = window.setTimeout(() => { if (held) linger(500); else hide(); }, ms); }

function build(): HTMLElement {
  const box = document.createElement("div");
  box.className = "sea-heat";
  box.setAttribute("role", "status");
  box.innerHTML = `${FLAME}<div class="sea-heat-body"><div class="sea-heat-label"><b></b><span></span></div><div class="sea-heat-bar"><i></i></div></div>`;
  holdToRead(box, "Heat", "Every point of Enflame damage your enemies burn for adds 1 Heat. When it is full you Overheat, and your next punch becomes Nova Mix Up: 15 more damage, plus 3 for each Enflame on the target.");
  box.addEventListener("pointerdown", () => { held = true; });
  window.addEventListener("pointerup", () => { held = false; }, true);
  document.getElementById("hud-root")!.append(box);
  return box;
}

function show(game: Phaser.Game, from: number, now: Heat): void {
  el ??= build();
  const r = game.canvas.getBoundingClientRect(), k = r.width / 1000;
  const u = uiScale(); el.style.left = `${Math.max(8, r.left + 245 * k) / u}px`; el.style.top = `${(r.top + (k < .6 ? 448 : 440) * r.height / 700) / u}px`;
  el.style.width = `${Math.max(150, Math.min(290, 270 * k))}px`;
  const bar = el.querySelector<HTMLElement>("i")!, pct = (n: number) => `${Math.min(100, n / now.max * 100)}%`;
  if (!el.classList.contains("on")) { bar.style.transition = "none"; bar.style.width = pct(from); void bar.offsetWidth; bar.style.transition = ""; }
  el.dataset.ready = String(now.ready);
  el.querySelector("b")!.textContent = now.ready ? "Overheat" : "Heat";
  el.querySelector("span")!.textContent = now.ready ? "" : `${now.heat} / ${now.max}`;
  el.classList.add("on");
  bar.style.width = now.ready ? "100%" : pct(now.heat);
  el.animate([{ transform: "translateY(-50%) scale(1.09)" }, { transform: "translateY(-50%) scale(1)" }], { duration: 260, easing: "steps(4)" });
  linger(now.ready ? SHOW_FULL_MS : SHOW_MS);
}

export function mountHeatMeter(game: Phaser.Game): void {
  game.events.on("poststep", () => {
    const scene = game.scene.getScenes(true)[0] as (Phaser.Scene & { endTurnBtn?: Phaser.GameObjects.GameObject }) | undefined;
    if (!state || !scene?.endTurnBtn?.active) { if (last !== -1) { hide(); last = -1; wasReady = false; } return; }
    const { heat, ready } = state;
    // The first look at a fight only sets the starting point, so reloading a save does not flash the meter.
    if (last >= 0 && (heat > last || (ready && !wasReady))) show(game, last, state);
    else if (heat < last) hide();
    last = heat; wasReady = ready;
  });
}
(window as unknown as Record<string, unknown>).setSeaHeat = (s: Heat | null) => { state = s; };
