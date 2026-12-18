import Phaser from "phaser";
import { drawShipDeck } from "./SeaShipDeck";
import { preloadBossArenas } from "./SeaBossArena";

/** Captain-specific ship scenery. Act scenery is deliberately left for a later pass. */
export function drawCaptainShip(scene: Phaser.Scene, root: Phaser.GameObjects.Container, captain: string): void {
  drawShipDeck(scene, root, captain);

}

export function preloadCaptainShips(scene: Phaser.Scene): void {
  preloadBossArenas(scene);
  scene.load.image("howling-shell-backdrop", new URL("art/howling-shell/backdrop.png", document.baseURI).href);
  scene.load.image("howling-shell-deck", new URL("art/howling-shell/deck.png", document.baseURI).href);
  scene.load.image("riley-arena-backdrop", new URL("art/riley-arena/backdrop.png", document.baseURI).href);
  scene.load.image("riley-arena-deck", new URL("art/riley-arena/deck.png", document.baseURI).href);
  scene.load.image("branch-ship", new URL("art/branch-ship.png", document.baseURI).href);
  // Use the approved full-deck preview directly, without the old gold cleanup overlays.
  scene.load.image("kindleroot-deck", new URL("previews/branch-fairy-ship/fairy-ship.png", document.baseURI).href);
}
(window as unknown as Record<string, unknown>).shipPreview = () => {
  const game = (window as unknown as { game?: Phaser.Game }).game;
  const scene = game?.scene.getScenes(true)[0] as (Phaser.Scene & { uiRoot?: Phaser.GameObjects.Container }) | undefined;
  return { captain: scene?.uiRoot?.getData("shipCaptain"), theme: scene?.uiRoot?.getData("shipTheme"), loaded: scene?.textures.exists("branch-ship"), deckLoaded: scene?.textures.exists("kindleroot-deck"), deckArt: scene?.uiRoot?.getData("deckArt"), combatSurface: scene?.uiRoot?.getData("combatSurface") };
};
