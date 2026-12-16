import Phaser from "phaser";

/** Exact approved normal option 2 + monocle and Full Moon B stills. */
export function preloadBroderickStill(scene: Phaser.Scene): void {
  scene.load.image("broderick-approved-normal", new URL("art/broderick/normal-master.png", document.baseURI).href);
  scene.load.image("broderick-approved-fullmoon", new URL("art/broderick/fullmoon-master.png", document.baseURI).href);
}

export function createBroderickStill(scene: Phaser.Scene): Phaser.GameObjects.Sprite | null {
  if (!scene.textures.exists("broderick-approved-normal")) return null;
  // Native alpha bounds >100: [6,15,117,122]. Visible boots land at local y=75;
  // the combat container's deck anchor then places them at world y=355.
  const sprite = scene.add.sprite(0, 75, "broderick-approved-normal");
  sprite.setOrigin(61.5 / 128, 122 / 128).setScale(130 / 107);
  sprite.setData("captain", "Broderick");
  sprite.setData("deckFeetY", 355);
  sprite.setData("visibleModelHeight", 130);
  sprite.setData("artAsset", "f1f21037-7618-5f99-9c12-0b5409197c9c");
  return sprite;
}

/** Presentation follows the existing Full Moon combat flag; no rules are changed. */
export function updateBroderickForm(sprite: Phaser.GameObjects.Sprite, fullMoon: boolean): void {
  if (sprite.getData("captain") !== "Broderick" || sprite.getData("fullMoonArt") === fullMoon) return;
  sprite.setTexture(fullMoon ? "broderick-approved-fullmoon" : "broderick-approved-normal");
  // Full Moon alpha >100 bounds [6,4,157,186]; preserve the common boot anchor.
  sprite.setOrigin(fullMoon ? 81.5 / 192 : 61.5 / 128, fullMoon ? 186 / 192 : 122 / 128);
  sprite.setScale(fullMoon ? 220 / 182 : 130 / 107);
  sprite.setData("fullMoonArt", fullMoon);
  sprite.setData("visibleModelHeight", fullMoon ? 220 : 130);
  sprite.setData("artAsset", fullMoon ? "06a4ba1a-6719-500d-bcf7-e412853ab788" : "f1f21037-7618-5f99-9c12-0b5409197c9c");
}
(window as unknown as Record<string, unknown>).updateBroderickForm = updateBroderickForm;
