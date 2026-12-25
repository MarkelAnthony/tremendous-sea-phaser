// Gear pick screen: three treasures laid out on pedestals, in the house style
// (dark gold-edged panels, bold Georgia, pixel icons on a rarity glow).
import "./SeaGearPick.css";
import { uiScale } from "./SeaWide";
import { deckBehind } from "./SeaReward";
type Gear = { id: string; name: string; desc: string; rarity?: string; captainOnly?: string };
let overlay: HTMLDivElement | undefined;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]!));
export function gearIcon(id: string): string { return new URL(`art/gear/${id}.png`, document.baseURI).href; }
const FALLBACK = () => new URL("art/map/icon-shop.png", document.baseURI).href;
export function hideGearPick(): void { overlay?.remove(); overlay = undefined; }
export function showGearPick(choices: Gear[], pick: (i: number) => void, title = "Choose Gear"): void {
  hideGearPick();
  overlay = document.createElement("div"); overlay.className = "sea-gear";
  overlay.innerHTML = `${deckBehind()}<div class="sea-gear-head"><small>Spoils of the sea</small><h1>${esc(title)}</h1></div>
    <div class="sea-gear-row">${choices.map((g, i) => {
      const r = (g.rarity || "Common").toLowerCase();
      return `<button class="sea-gear-item" data-rarity="${r}" data-i="${i}">
        <span class="sea-gear-rarity">${esc(g.rarity || "Common")}${g.captainOnly ? ` · ${esc(g.captainOnly)}` : ""}</span>
        <span class="sea-gear-pedestal"><img src="${gearIcon(g.id)}" alt="" onerror="this.onerror=null;this.src='${FALLBACK()}'"></span>
        <span class="sea-gear-name">${esc(g.name)}</span>
        <span class="sea-gear-desc">${esc(g.desc)}</span>
        <span class="sea-gear-take">Take it</span>
      </button>`;
    }).join("")}</div>
    <button class="sea-gear-skip">Leave Them All</button>`;
  overlay.querySelectorAll<HTMLButtonElement>(".sea-gear-item").forEach(b => b.onclick = () => { const i = Number(b.dataset.i); hideGearPick(); pick(i); });
  (overlay.querySelector(".sea-gear-skip") as HTMLButtonElement).onclick = () => { hideGearPick(); pick(-1); };
  document.getElementById("hud-root")!.append(overlay);
}
Object.assign(window as unknown as Record<string, unknown>, { showGearPick, hideGearPick, gearIcon });

// Gear bar tooltip: HTML so it sits above the HTML intent badges during fights.
let tipEl: HTMLDivElement | undefined;
export function showGearTip(name: string, desc: string, gameX: number, gameY: number): void {
  const canvas = document.querySelector("canvas"); if (!canvas) return;
  const r = canvas.getBoundingClientRect(), sx = r.width / 1000, sy = r.height / 700;
  if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "sea-gear-tip"; document.body.append(tipEl); }
  tipEl.innerHTML = `<b>${esc(name)}</b>${esc(desc)}`;
  const z = uiScale(); tipEl.style.left = `${(r.left + gameX * sx) / z}px`; tipEl.style.top = `${(r.top + gameY * sy) / z}px`; tipEl.hidden = false;
}
export function hideGearTip(): void { if (tipEl) tipEl.hidden = true; }
Object.assign(window as unknown as Record<string, unknown>, { showGearTip, hideGearTip });
