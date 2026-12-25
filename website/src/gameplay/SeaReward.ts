// Card reward: the picks fill the screen in the house style. Presentation only; the choice buttons themselves stay in SeaReadableCombat.
import "./SeaReward.css";
import { uiScale } from "./SeaWide";
type W = { pickReward?: (i: number) => void };
const DECK: Record<string, string> = { Branch: "previews/branch-fairy-ship/fairy-ship.png", Riley: "art/riley-arena/backdrop.png", Broderick: "art/howling-shell/backdrop.png" };
export const deckBehind = () => { const p = (window as unknown as { shipPreview?: () => { captain?: string } }).shipPreview?.().captain || "Branch"; return `<img class="sea-deck-behind" src="${new URL(DECK[p] || DECK.Branch, document.baseURI).href}" alt="">`; };
let el: HTMLElement | undefined;
const HEAD = 104, FOOT = 86, FACE = 328 / 224;
const tall = () => window.innerWidth <= 700 && window.innerHeight >= window.innerWidth * 1.15;
export function placeReward(on: boolean): void {
  if (!on) { el?.remove(); el = undefined; return; }
  if (el) return;
  el = document.createElement("div"); el.className = "sea-reward";
  el.innerHTML = `${deckBehind()}<div class="sea-reward-head"><small>Spoils of the fight</small><h1>Choose a Card</h1></div><button class="sea-btn">Take Nothing</button>`;
  el.querySelector("button")!.onclick = () => (window as unknown as W).pickReward?.(-1);
  for (const t of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"]) el.addEventListener(t, e => e.stopPropagation());
  document.querySelector(".sea-readability")!.before(el);
}
/** Biggest card that fits: rows of two on an upright phone, one row anywhere else. */
export function rewardCell(i: number, n: number): { left: number; top: number; width: number } {
  const vw = window.innerWidth, vh = window.innerHeight, short = vh < 520, gap = vw < 700 ? 24 : 40, cols = tall() && n > 2 ? 2 : n, rows = Math.ceil(n / cols);
  const u = uiScale(), head = short ? 56 : HEAD * u, foot = short ? 58 : FOOT * u;
  const width = Math.min(330 * u, (vw - 28 - gap * (cols - 1)) / cols, (vh - head - foot - gap * (rows - 1)) / rows / FACE), height = width * FACE;
  const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), col = i % cols;
  const top0 = head + (vh - head - foot - rows * height - (rows - 1) * gap) / 2;
  return { width, left: (vw - inRow * width - (inRow - 1) * gap) / 2 + col * (width + gap), top: top0 + row * (height + gap) };
}
