// Title screen and captain select.
// Title: a pixel night sea with the Yellow Yonka sun on the horizon and all three
// captains' ships drifting past. Select: each captain's eyecatch close-up on their card.
import "./SeaTitle.css";
import { mountEyecatch } from "./SeaEyecatch";
type Cap = { name: string; maxHp: number; candy: string; trait: string };
type Ctx = { captains: Record<string, Cap>; hasSave: boolean; resume: () => void; start: (key: string) => void };
let el: HTMLDivElement | undefined;
const stops: Array<() => void> = [];
let stage: "title" | "select" = "title";
const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]!));
const SHIP_NAME: Record<string, string> = { Branch: "Kindleroot", Riley: "Popular Demand", Broderick: "Howling Shell" };
const ORDER = ["Branch", "Riley", "Broderick"];
const cap1 = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s;
export function hideTitle(): void { selectStops.splice(0).forEach(f => f()); stops.splice(0).forEach(f => f()); el?.remove(); el = undefined; }

// ---- title sea ----
const W = 560, H = 352, HORIZON = 206;
function seaScene(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d")!; ctx.imageSmoothingEnabled = false;
  const ships = ORDER.map(k => { const im = new Image(); im.src = new URL(`art/sail/ship-${k === "Broderick" ? "broderick" : k.toLowerCase()}.png`, document.baseURI).href; return im; });
  const stars = Array.from({ length: 70 }, (_, i) => ({ x: (i * 131) % W, y: (i * 47) % (HORIZON - 30), big: i % 9 === 0 }));
  const start = performance.now(); let raf = 0;
  const bands = ["#0d1130", "#121838", "#182044", "#1f2850", "#2a2f5a", "#3b3560", "#5a3d5e"];
  const draw = () => {
    const t = performance.now() - start;
    const bh = Math.ceil(HORIZON / bands.length);
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * bh, W, bh); });
    for (const s of stars) { if (Math.floor(t / 280 + s.x) % 6 === 0) continue; ctx.fillStyle = "#fff4d6"; ctx.fillRect(s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1); }
    // Yellow Yonka sun sitting on the horizon, with stepped rays
    const sx = 280, sy = HORIZON + 4, r = 46;
    ctx.fillStyle = "#ffcf4a33";
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + t / 9000; for (let d = r + 6; d < r + 34; d += 3) ctx.fillRect(Math.round(sx + Math.cos(a) * d), Math.round(sy + Math.sin(a) * d), 2, 2); }
    for (let dy = -r; dy <= 0; dy++) { const half = Math.floor(Math.sqrt(r * r - dy * dy)); ctx.fillStyle = dy > -r * 0.35 ? "#ffb43a" : "#ffd25a"; ctx.fillRect(sx - half, sy + dy, half * 2 + 1, 1); }
    ctx.fillStyle = "#ffe9a0"; ctx.fillRect(sx - 22, sy - 38, 10, 4);
    // sea swells
    const L = [
      { y: HORIZON, a: 1, len: 40, sp: .010, fill: "#2c4f7a", lip: "#5d82ad", foam: "" },
      { y: HORIZON + 14, a: 2, len: 52, sp: .015, fill: "#25456e", lip: "#4f78a5", foam: "" },
      { y: HORIZON + 34, a: 3, len: 66, sp: .022, fill: "#1e3b62", lip: "#416c9b", foam: "#cfe0f5" },
      { y: HORIZON + 60, a: 4, len: 84, sp: .030, fill: "#183255", lip: "#386091", foam: "#e3eefb" },
      { y: HORIZON + 92, a: 5, len: 104, sp: .040, fill: "#13294a", lip: "#2f5584", foam: "#f0f6ff" },
    ];
    ctx.fillStyle = "#2f527e"; ctx.fillRect(0, HORIZON, W, H - HORIZON);
    // sun's glitter path on the water
    for (let y = HORIZON + 3; y < H; y += 4) { const w = 30 + (y - HORIZON) * 0.6; if (Math.floor(t / 200 + y) % 3) { ctx.fillStyle = "#ffd25a"; ctx.fillRect(Math.round(sx - w / 2 + ((y * 7 + Math.floor(t / 150)) % w)), y, 4, 1); } }
    const swell = (l: typeof L[number], i: number) => {
      for (let x = 0; x < W; x += 2) {
        const ph = (x + t * l.sp * 10 + i * 37) / l.len * Math.PI * 2;
        const h = Math.round(Math.sin(ph) * l.a + Math.sin(ph * .5 + i) * l.a * .5), top = l.y - h;
        ctx.fillStyle = l.fill; ctx.fillRect(x, top, 2, H - top); ctx.fillStyle = l.lip; ctx.fillRect(x, top, 2, 2);
        if (l.foam && Math.sin(ph) > .82) { ctx.fillStyle = l.foam; ctx.fillRect(x, top - 1, 2, 2); }
      }
    };
    swell(L[0], 0); swell(L[1], 1);
    // the three ships drift slowly right, each on its own swell
    ships.forEach((im, i) => {
      if (!im.complete || !im.naturalWidth) return;
      const span = W + 220, x = Math.round(((i * span / 3 + t / 70) % span) - 190);
      const bob = Math.round(Math.sin(t / 400 + i * 2) * 2), sink = 14;
      const y = HORIZON + 30 - im.naturalHeight + sink + bob;
      ctx.drawImage(im, x, y);
    });
    swell(L[2], 2); swell(L[3], 3); swell(L[4], 4);
    raf = requestAnimationFrame(draw);
  };
  draw();
  return () => cancelAnimationFrame(raf);
}

export function showTitle(c: Ctx): void {
  hideTitle();
  el = document.createElement("div"); el.className = "sea-title";
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; canvas.className = "sea-title-stage";
  el.append(canvas); stops.push(seaScene(canvas));
  el.insertAdjacentHTML("beforeend", `
    <div class="sea-title-logo"><small>A candy-pirate roguelite</small><h1>Tremendous Sea</h1></div>
    <div class="sea-title-menu">
      ${c.hasSave ? `<button class="sea-title-btn primary" data-act="resume">Continue Voyage</button>` : ""}
      <button class="sea-title-btn ${c.hasSave ? "" : "primary"}" data-act="new">Set Sail</button>
    </div>`);
  el.querySelector<HTMLButtonElement>('[data-act="new"]')!.onclick = () => openSelect(c);
  const r = el.querySelector<HTMLButtonElement>('[data-act="resume"]'); if (r) r.onclick = () => { hideTitle(); c.resume(); };
  document.getElementById("hud-root")!.append(el);
  if (stage === "select") openSelect(c);
}
// Captain select floats over the live title scene (the sea keeps rolling behind it).
const selectStops: Array<() => void> = [];
function closeSelect(): void {
  selectStops.splice(0).forEach(f => f());
  el?.querySelector(".sea-select")?.remove(); el?.classList.remove("selecting"); stage = "title";
}
function openSelect(c: Ctx): void {
  if (!el || el.querySelector(".sea-select")) return;
  stage = "select"; el.classList.add("selecting");
  const box = document.createElement("div"); box.className = "sea-select";
  box.innerHTML = `
    <div class="sea-select-head"><small>Choose your captain</small><h1>Who sails the sea?</h1></div>
    <div class="sea-select-row">${ORDER.filter(k => c.captains[k]).map(k => { const cap = c.captains[k]; const [pName, ...rest] = cap.trait.split(": "); return `
      <button class="sea-select-card" data-cap="${k}">
        <span class="sea-select-stage"></span>
        <span class="sea-select-plate">
          <span class="sea-select-name">${esc(cap.name)}</span>
          <span class="sea-select-meta">${esc(cap.candy)} · ❤ ${cap.maxHp} · ⛵ ${esc(SHIP_NAME[k] || "")}</span>
          <span class="sea-select-trait"><b>${esc(pName)}</b>${esc(cap1(rest.join(": ")))}</span>
          <span class="sea-select-go">Set sail as ${esc(cap.name)} ⟶</span>
        </span>
      </button>`; }).join("")}</div>
    <button class="sea-title-back">⟵ Back</button>`;
  el.append(box);
  box.querySelectorAll<HTMLButtonElement>(".sea-select-card").forEach(b => {
    const key = b.dataset.cap!, host = b.querySelector<HTMLElement>(".sea-select-stage")!;
    let stop = mountEyecatch(host, key, "common"); selectStops.push(() => stop());
    b.onmouseenter = () => { stop(); stop = mountEyecatch(host, key, "elite"); };
    b.onclick = () => {
      b.classList.add("chosen"); box.classList.add("leaving");
      setTimeout(() => { closeSelect(); hideTitle(); c.start(key); }, 520);
    };
  });
  box.querySelector<HTMLButtonElement>(".sea-title-back")!.onclick = closeSelect;
}
Object.assign(window as unknown as Record<string, unknown>, { showTitle, hideTitle });
