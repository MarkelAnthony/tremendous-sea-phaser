/** Upright-phone battle layout: the fight sits at the top and the hand fills the space below it. */
import Phaser from "phaser";
import "./SeaTallPhone.css";
import { isWideScreen, wideStage } from "./SeaWide";

const FACE = 328 / 224, GAP = 8, MARGIN = 14, MAX_CARD = 150;
export interface TallLayout { width: number; height: number; card: (index: number) => { left: number; top: number }; end: { left: number; top: number; width: number; height: number }; floor: number }

export function isTallScreen(): boolean { return window.innerWidth <= 700 && window.innerHeight >= window.innerWidth * 1.3; }
function inBattle(game: Phaser.Game): boolean {
  const scene = game.scene.getScenes(true)[0] as (Phaser.Scene & { endTurnBtn?: Phaser.GameObjects.GameObject }) | undefined;
  return !!scene?.endTurnBtn?.active;
}

/** Pins the canvas to the top during an upright battle, and restores normal centring everywhere else. */
export function syncTallBattle(game: Phaser.Game): boolean {
  const fighting = inBattle(game), tall = isTallScreen() && fighting, wide = !tall && isWideScreen() && fighting;
  const centre = tall || wide ? Phaser.Scale.NO_CENTER : Phaser.Scale.CENTER_BOTH;
  if (game.scale.autoCenter !== centre) {
    game.scale.autoCenter = centre;
    game.canvas.style.marginTop = game.canvas.style.marginLeft = "0px";
    game.scale.refresh();
      }
  document.body.classList.toggle("sea-tall-battle", tall);
  zoom(game, tall, wide);
  return tall;
}
/** An upright phone shows only the part of the ship the fighters stand on, so everyone is drawn as large as the fight allows. */
function zoom(game: Phaser.Game, tall: boolean, full: boolean): void {
  let want = "", place = "";
  const scene = game.scene.getScenes(true)[0] as (Phaser.Scene & { playerContainer?: Phaser.GameObjects.Container; enemySprites?: Record<string, { container: Phaser.GameObjects.Container }> }) | undefined;
  if (tall && scene?.playerContainer?.active) {
    if (home !== scene.playerContainer) { home = scene.playerContainer; span = null; }
    const foes = Object.values(scene.enemySprites || {}).filter(f => f.container.active).map(f => f.container.x);
    // Measured when the fighters take their places; lunges during a move must not shift the view.
    if (!span || span[2] !== foes.length) span = [home.x - 105, Math.max(home.x + 300, ...foes) + 95, foes.length];
    const vw = window.innerWidth, room = (window.innerHeight - 90 - 2 * FACE * Math.min(MAX_CARD, (vw - MARGIN * 2 - GAP * 2) / 3)) / 494,
      // The hand comes first: the ship only grows into space that two rows of full-width cards do not need.
      k = Math.max(vw / 1000, Math.min(1.5 * vw / 1000, vw / (span[1] - span[0]), room)), wide = 1000 * k;
    const left = Math.max(vw - wide, Math.min(0, vw / 2 - (span[0] + span[1]) / 2 * k));
    want = `translateX(${Math.round(left)}px) scale(${(wide / vw).toFixed(4)})`; place = "0 0";
  }
  if (full) { const s = wideStage(), w = parseFloat(game.canvas.style.width) || game.canvas.offsetWidth; want = `translate(${Math.round(s.left)}px,${Math.round(s.top)}px) scale(${(1000 * s.k / w).toFixed(4)})`; place = "0 0"; }
  const st = game.canvas.style; if (st.transform !== want) { st.transformOrigin = place; st.transform = want; game.scale.refresh(); }
}
let home: Phaser.GameObjects.Container | undefined, span: [number, number, number] | null = null;

/** Largest card size that fits the hand plus one cell for End Turn. Playing cards never resizes a hand of five or fewer. */
export function tallLayout(canvas: DOMRect, count: number): TallLayout {
  const cells = Math.max(5, count) + 1, top = canvas.top + canvas.height * (494 / 700) + 58 + 12;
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
  return { width, height, card: cell, end: { left: last.left, top: last.top + height * .3 - endHeight / 2, width, height: endHeight }, floor: canvas.top + canvas.height * (494 / 700) };
}
