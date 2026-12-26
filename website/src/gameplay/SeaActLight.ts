import Phaser from "phaser";
/** Each act lights the scenery in its own color, so fighters stand out and the sea changes as you sail (docs/style/COLOR_GUIDE.md).
 *  Darks stay dark, lamps stay lit, and a pool of light falls where the fighters stand. The source art is never touched. */
declare const G: { act?: number } | undefined;
const LIGHT: Record<number, [number, number, number]> = { 1: [.52, .67, .94], 2: [.70, .54, .92], 3: [.52, .52, .68] };
const actNow = (): number => { try { return Math.min(3, Math.max(1, G?.act || 1)); } catch { return 1; } };
/** A yellow sky turns mustard under teal, so the cove gets dusk instead. */
const OWN: Record<string, [number, number, number]> = { "arena-krabby-cove": [.80, .56, .80] };
/** `strength` below 1 keeps more of the picture's own color (boss arenas already have a mood of their own). */
export function actLit(scene: Phaser.Scene, key: string, strength = 1): string {
  const act = actNow(), name = `${key}-lit-${act}`;
  if (key === "kindleroot-deck" && act === 1) return key;   // the user prefers Kindleroot's original colors in Act 1
  if (scene.textures.exists(name)) return name;
  if (!scene.textures.exists(key)) return key;
  try {
    const src = scene.textures.get(key).getSourceImage() as HTMLImageElement, w = src.width, h = src.height, canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!; ctx.drawImage(src, 0, 0);
    const im = ctx.getImageData(0, 0, w, h), p = im.data, own = OWN[key], tint = own || LIGHT[act].map(v => 1 - (1 - v) * strength), sat = 1 - .08 * strength, step = 1 - .26 * strength, sx = 1000 / w, sy = 494 / h, grain = Math.max(1, Math.round(w / 500));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!p[i + 3]) continue;
      const g = (p[i] + p[i + 1] + p[i + 2]) / 3, lamp = Math.min(1, Math.max(0, (g - 150) / 50)) * .45, Y = (y * sy - 300) / 120;
      const near = Math.max(1 - Math.hypot((x * sx - 220) / 150, Y), 1 - Math.hypot((x * sx - 680) / 150, Y), 0);
      const pool = 1 + .42 * Math.floor(near * 4 + (((x / grain | 0) + (y / grain | 0)) & 1) * .5) / 4;
      for (let c = 0; c < 3; c++) { const v = p[i + c], q = ((v * sat + g * (1 - sat)) * tint[c] - 40) * step + 40 - 2 * strength; p[i + c] = Math.max(0, Math.min(255, Math.round((q * (1 - lamp) + v * .85 * lamp) * pool / 5) * 5)); }
    }
    ctx.putImageData(im, 0, 0); scene.textures.addCanvas(name, canvas);
    return name;
  } catch { return key; }
}
