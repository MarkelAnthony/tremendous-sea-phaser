/** Upright-phone battle layout: the fight sits at the top and the hand fills the space below it. */
import Phaser from "phaser";
import "./SeaTallPhone.css";

const FACE = 328 / 224, GAP = 8, MARGIN = 14, MAX_CARD = 150;
export interface TallLayout { width: number; height: number; card: (index: number) => { left: number; top: number }; end: { left: number; top: number; width: number; height: number }; floor: number }

export function isTallScreen(): boolean { return window.innerWidth <= 700 && window.innerHeight >= window.innerWidth * 1.3; }
function inBattle(game: Phaser.Game): boolean {
  const scene = game.scene.getScenes(true)[0] as (Phaser.Scene & { endTurnBtn?: Phaser.GameObjects.GameObject }) | undefined;
  return !!scene?.endTurnBtn?.active;
}

/** Pins the canvas to the top during an upright battle, and restores normal centring everywhere else. */
export function syncTallBattle(game: Phaser.Game): boolean {
  const tall = isTallScreen() && inBattle(game);
  const centre = tall ? Phaser.Scale.CENTER_HORIZONTALLY : Phaser.Scale.CENTER_BOTH;
  if (game.scale.autoCenter !== centre) {
    game.scale.autoCenter = centre;
    game.canvas.style.marginTop = "0px";
    game.scale.refresh();
    document.body.classList.toggle("sea-tall-battle", tall);
  }
  return tall;
}

/** Largest card size that fits the hand plus one cell for End Turn. Playing cards never resizes a hand of five or fewer. */
export function tallLayout(canvas: DOMRect, count: number): TallLayout {
  const cells = Math.max(5, count) + 1, top = canvas.top + canvas.height * (508 / 700);
  const wide = window.innerWidth - MARGIN * 2, high = window.innerHeight - top - 12;
  let best = { cols: 3, rows: 2, width: 0 };
  for (let cols = 2; cols <= 6; cols++) {
    const rows = Math.ceil(cells / cols);
    const width = Math.min(MAX_CARD, (wide - GAP * (cols - 1)) / cols, (high - GAP * (rows - 1)) / rows / FACE);
    if (width > best.width) best = { cols, rows, width };
  }
  const { cols, rows, width } = best, height = width * FACE;
  const left = (window.innerWidth - (cols * width + (cols - 1) * GAP)) / 2;
  const cell = (index: number) => ({ left: left + (index % cols) * (width + GAP), top: top + Math.floor(index / cols) * (height + GAP) });
  const last = cell(cols * rows - 1), endHeight = Math.min(52, height * .4);
  return { width, height, card: cell, end: { left: last.left, top: last.top + height * .3 - endHeight / 2, width, height: endHeight }, floor: canvas.bottom };
}
