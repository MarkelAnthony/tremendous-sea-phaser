/** PC and TV layout: the ship fills the whole width, the hand sits in the middle, meters on the left and End Turn on the right. */
import "./SeaWide.css";
import type { TallLayout } from "./SeaTallPhone";
const FACE = 328 / 224;
export const isWideScreen = (): boolean => window.innerWidth >= 1000 && window.innerHeight >= 560 && window.innerWidth >= window.innerHeight * 1.45;
/** How much bigger than a 1280 by 720 window this screen is. Lettering and buttons grow by the same amount, so a TV reads like a laptop. */
export const uiScale = (): number => isWideScreen() ? Math.max(1, Math.min(3, window.innerWidth / 1280, window.innerHeight / 720)) : 1;
const setScale = () => { document.documentElement.style.setProperty("--u", uiScale().toFixed(3)); document.documentElement.classList.toggle("sea-wide", isWideScreen()); };
setScale(); window.addEventListener("resize", setScale);
const SIDE = 236;   // room kept for the meters on the left and End Turn on the right, before scaling
export const handHeight = (): number => Math.min(window.innerHeight * .36, (window.innerWidth - 2 * SIDE * uiScale() - 40) / 5 * FACE);
/** Where the battle picture goes: as wide as the window, slid up just enough that the fighters' health stays above the hand. */
export function wideStage(): { k: number; left: number; top: number } {
  const u = uiScale(), vw = window.innerWidth, handTop = window.innerHeight - handHeight() - 14 * u, k = Math.min(vw / 1000, (handTop - 10 * u) / 330);
  return { k, left: (vw - 1000 * k) / 2, top: -Math.max(0, Math.min(700 * k - window.innerHeight, 424 * k - handTop + 8 * u)) };
}
export function wideLayout(count: number): TallLayout {
  const u = uiScale(), vw = window.innerWidth, room = vw - 2 * SIDE * u, height = handHeight(), full = height / FACE, n = Math.max(1, count), gap = 10 * u;
  // More than a comfortable hand overlaps like held cards; the cards themselves never shrink.
  const step = n > 1 ? Math.min(full + gap, (room - full) / (n - 1)) : 0, left = (vw - (n - 1) * step - full) / 2, top = window.innerHeight - height - 12 * u;
  return { width: full, height, card: i => ({ left: left + i * step, top }), end: { left: vw - (SIDE - 14) * u, top: top + height * .3, width: (SIDE - 34) * u, height: 58 * u }, floor: window.innerHeight };
}
