// Sailing interlude between map ports: the captain's own ship crossing a pixel sea.
// Everything is painted on one small canvas (420x264) scaled up with pixelated rendering,
// so sky, clouds, islands, waves, wake and ship share a single chunky pixel grid,
// the same way the eyecatch cards and the sea chart are built.
import "./SeaSailing.css";

type Sky = { bands: string[]; orb?: { x: number; y: number; r: number; light: string; shade: string }; stars?: boolean; cloud: string; cloudShade: string; isle: string; isleShade: string };
type ShipDef = { file: string; name: string; sink: number; sky: Sky };

const NIGHT_BANDS = ["#0f1433", "#141a40", "#1a2150", "#222a5e", "#2b346b"];
const SHIPS: Record<string, ShipDef> = {
  Branch: {
    file: "ship-branch", name: "Kindleroot", sink: 16,
    sky: { bands: ["#3b2f5c", "#6b3f63", "#a5525d", "#d9774f", "#f2a65a"], orb: { x: 330, y: 96, r: 18, light: "#ffe08a", shade: "#ffc35a" },
      cloud: "#f6c9a0", cloudShade: "#d99a7e", isle: "#5a3a52", isleShade: "#45304a" },
  },
  Riley: {
    file: "ship-riley", name: "Popular Demand", sink: 12,
    sky: { bands: NIGHT_BANDS, stars: true, cloud: "#39427a", cloudShade: "#2c3468", isle: "#1b1f3e", isleShade: "#151833" },
  },
  Broderick: {
    file: "ship-broderick", name: "Howling Shell", sink: 14,
    sky: { bands: NIGHT_BANDS, stars: true, orb: { x: 318, y: 52, r: 20, light: "#fff6d8", shade: "#f1e2b0" },
      cloud: "#3d4680", cloudShade: "#2f376c", isle: "#1b1f3e", isleShade: "#151833" },
  },
};
export function shipName(captain: string): string { return SHIPS[captain]?.name || "The ship"; }

const CW = 420, CH = 264, SEA_Y = 168;
const images: Record<string, HTMLImageElement> = {};
function img(file: string): HTMLImageElement {
  if (!images[file]) { const im = new Image(); im.src = new URL(`art/sail/${file}.png`, document.baseURI).href; images[file] = im; }
  return images[file];
}
export function preloadSailing(): void { for (const s of Object.values(SHIPS)) img(s.file); }

export function mountSailing(host: HTMLElement, captain: string, durationMs: number): () => void {
  const def = SHIPS[captain] || SHIPS.Branch;
  const canvas = document.createElement("canvas");
  canvas.width = CW; canvas.height = CH; canvas.className = "sea-sail-stage"; canvas.dataset.captain = captain;
  host.prepend(canvas);
  const ctx = canvas.getContext("2d")!; ctx.imageSmoothingEnabled = false;
  const start = performance.now(); let raf = 0;
  const sky = def.sky;
  // Fixed star field and cloud layout so every voyage looks the same for a captain.
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % CW, y: (i * 53) % (SEA_Y - 20), big: i % 7 === 0 }));
  const clouds = [{ x: 30, y: 34, w: 64 }, { x: 170, y: 60, w: 48 }, { x: 290, y: 26, w: 72 }, { x: 420, y: 70, w: 56 }];

  const blob = (x: number, y: number, w: number) => {
    // Chunky cloud: three stacked flat bars with a darker underside.
    ctx.fillStyle = sky.cloud; ctx.fillRect(x + 8, y, w - 16, 4); ctx.fillRect(x + 2, y + 4, w - 4, 6); ctx.fillRect(x, y + 10, w, 6);
    ctx.fillStyle = sky.cloudShade; ctx.fillRect(x + 2, y + 16, w - 4, 3);
  };
  const isle = (x: number, w: number, h: number) => {
    for (let i = 0; i < h; i++) { const half = Math.round((w / 2) * Math.sqrt(1 - (i / h) ** 2)); ctx.fillStyle = i < 3 ? sky.isleShade : sky.isle; ctx.fillRect(x - half, SEA_Y - 1 - i, half * 2, 1); }
  };

  const draw = () => {
    const t = performance.now() - start;
    // Sky: flat stair-stepped bands.
    const bh = Math.ceil(SEA_Y / sky.bands.length);
    sky.bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * bh, CW, bh); });
    if (sky.stars) for (const s of stars) {
      if (Math.floor(t / 300 + s.x) % 5 === 0) continue;
      ctx.fillStyle = "#fff4d6"; ctx.fillRect(s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1);
    }
    if (sky.orb) {
      const { x, y, r, light, shade } = sky.orb;
      for (let dy = -r; dy <= r; dy++) {
        const half = Math.floor(Math.sqrt(r * r - dy * dy));
        ctx.fillStyle = light; ctx.fillRect(x - half, y + dy, half * 2 + 1, 1);
        ctx.fillStyle = shade; ctx.fillRect(x + Math.floor(half * 0.45), y + dy, Math.ceil(half * 0.55) + 1, 1);
      }
    }
    // Clouds drift slowly left; distant islands a little faster (parallax).
    for (const c of clouds) blob(Math.round(((c.x - t / 90) % (CW + 100) + CW + 100) % (CW + 100) - 80), c.y, c.w);
    const ix = ((t / 40) % (CW + 160));
    isle(Math.round(CW + 60 - ix), 90, 14); isle(Math.round(CW + 220 - ix), 60, 9);
    // Sea: rolling swell layers, back to front. Each layer is a stair-stepped sine crest with a
    // lighter lip, and the nearer layers are taller, faster and carry white foam on their peaks.
    const LAYERS = [
      { y: 170, a: 1, len: 38, sp: 0.010, fill: "#2f6f93", lip: "#5d9cbd", foam: "" },
      { y: 180, a: 2, len: 46, sp: 0.014, fill: "#28648a", lip: "#4f8fb4", foam: "" },
      { y: 192, a: 2, len: 54, sp: 0.018, fill: "#22587d", lip: "#4486ad", foam: "#cfe9f5" },
      { y: 206, a: 3, len: 64, sp: 0.024, fill: "#1c4c70", lip: "#3b7ba3", foam: "#e3f4fb" },
      { y: 222, a: 4, len: 76, sp: 0.031, fill: "#163f60", lip: "#336f97", foam: "#eef9ff" },
      { y: 240, a: 5, len: 92, sp: 0.040, fill: "#113452", lip: "#2d638a", foam: "#f6fcff" },
    ];
    ctx.fillStyle = "#357aa0"; ctx.fillRect(0, SEA_Y, CW, CH - SEA_Y);
    ctx.fillStyle = "#a9d6ea"; ctx.fillRect(0, SEA_Y, CW, 1);                       // horizon glint line
    const swell = (L: typeof LAYERS[number], i: number) => {
      for (let x = 0; x < CW; x += 2) {                                             // 2px columns: chunky steps
        const ph = (x + t * L.sp * 10 + i * 37) / L.len * Math.PI * 2;
        const h = Math.round(Math.sin(ph) * L.a + Math.sin(ph * 0.5 + i) * (L.a * 0.5));
        const top = L.y - h;
        ctx.fillStyle = L.fill; ctx.fillRect(x, top, 2, CH - top);
        ctx.fillStyle = L.lip; ctx.fillRect(x, top, 2, 2);
        if (L.foam && Math.sin(ph) > 0.82) { ctx.fillStyle = L.foam; ctx.fillRect(x, top - 1, 2, 2); }
      }
    };
    // glints on the far water that blink on and off
    const glint = (layer: number) => {
      for (let i = 0; i < 10; i++) {
        const gx = (i * 83 + layer * 29) % CW, gy = LAYERS[layer].y + 3 + (i % 3) * 3;
        if (Math.floor(t / 220 + i * 1.7) % 4 === 0) { ctx.fillStyle = "#e8f6ff"; ctx.fillRect(gx, gy, 3, 1); }
      }
    };
    swell(LAYERS[0], 0); glint(0); swell(LAYERS[1], 1); glint(1); swell(LAYERS[2], 2);
    // Ship rides between the swells: the nearer layers roll in front of the hull's waterline.
    const ship = img(def.file);
    let wakeY = 206, sx = 0, sw = 0;
    if (ship.complete && ship.naturalWidth) {
      sx = Math.round(CW / 2 - ship.naturalWidth / 2 - 30); sw = ship.naturalWidth;
      const bob = Math.round(Math.sin(t / 360) * 2);
      const sy = SEA_Y + 34 - ship.naturalHeight + def.sink + bob;
      wakeY = sy + ship.naturalHeight - def.sink;
      ctx.drawImage(ship, sx, sy);
    }
    swell(LAYERS[3], 3);
    if (sw) {
      // wake: foam curls peeling off the stern and drifting back
      ctx.fillStyle = "#eef9ff";
      for (let i = 0; i < 8; i++) {
        const d = (t / 20 + i * 28) % 220, wx = Math.round(sx + 8 - d), wy = wakeY + 3 + (i % 3) * 2;
        const w = Math.max(2, 12 - Math.floor(d / 22));
        ctx.fillRect(wx, wy, w, 2);
      }
      ctx.fillRect(sx + sw - 14 + (Math.floor(t / 150) % 2) * 2, wakeY - 1, 12, 2);    // bow spray
      ctx.fillRect(sx + sw - 8, wakeY - 3 - (Math.floor(t / 150) % 2), 4, 2);
    }
    swell(LAYERS[4], 4); swell(LAYERS[5], 5);
    const p = Math.min(1, t / durationMs);
    host.style.setProperty("--sail-progress", String(p));
    raf = requestAnimationFrame(draw);
  };
  draw();
  return () => { cancelAnimationFrame(raf); canvas.remove(); };
}
