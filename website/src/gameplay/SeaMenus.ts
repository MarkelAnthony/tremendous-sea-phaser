// House-style full screens: oasis campfire, pause, act intro, end of voyage, crew memory,
// card removal and deck viewer. Presentation only: every button calls back into the game rules.
import { cardArt, cardFace, faceText, rich, shortName } from "./SeaCardFaces";
import { latestVoyage, openCaptainsLog, spell } from "./SeaCaptainsLog";
import "./SeaMenus.css";
import "./SeaEvents";
type Card = { name: string; cost: number; desc: string };
type G = Record<string, unknown>;
const w = window as unknown as Record<string, unknown>;
const url = (p: string) => new URL(p, document.baseURI).href;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]!));
const hud = () => document.getElementById("hud-root")!;
let screen: HTMLElement | undefined, overlay: HTMLElement | undefined, pauseBtn: HTMLButtonElement | undefined;
const stops: Array<() => void> = [];
// Phaser also listens on the window, so presses on these screens must not reach the battle behind them.
const shield = (el: HTMLElement) => { for (const t of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"]) el.addEventListener(t, e => e.stopPropagation()); };

function open(cls: string, html: string): HTMLElement {
  hideSeaMenu();
  screen = document.createElement("div"); screen.className = `sea-menu ${cls}`; screen.innerHTML = html;
  shield(screen); hud().append(screen); return screen;
}
export function hideSeaMenu(): void { stops.splice(0).forEach(f => f()); screen?.remove(); screen = undefined; }
const on = (el: HTMLElement, act: string, fn: () => void) => { const b = el.querySelector<HTMLButtonElement>(`[data-act="${act}"]`); if (b) { b.onclick = fn; if (b.classList.contains("primary")) b.focus({ preventScroll: true }); } };

/* ---------------- Oasis: the captain's silhouette by a campfire ---------------- */
const W = 500, H = 248, FIRE = { x: 312, y: 172 };
function campfire(canvas: HTMLCanvasElement, captain: string): () => void {
  const ctx = canvas.getContext("2d")!; ctx.imageSmoothingEnabled = false;
  const bg = new Image(), cap = new Image(); bg.src = url("art/arenas/oasis-camp.png"); cap.src = url(({ Branch: "art/branch-approved-redraw.png", Riley: "art/riley-approved-master.png" } as Record<string, string>)[captain] || "art/broderick/normal-master.png");
  const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let raf = 0, last = -1, lit: HTMLCanvasElement | undefined;
  const feet = [0, 0, 0]; // left, right and lowest pixel of the figure, for its shadow
  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    const f = Math.floor(now / 90); if (f === last || (still && last >= 0 && bg.complete && cap.complete && last > 20)) return; last = still ? last + 1 : f;   // ~11 fps: hand-animated feel
    ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#0d1020"; ctx.fillRect(0, 0, W, H);
    if (bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0);
    // moonlight glittering on the water
    ctx.fillStyle = "#cfe0f5";
    for (let i = 0; i < 16; i++) if ((f + i * 5) % 9 < 4) ctx.fillRect(72 + Math.floor(rnd(i) * 44), 98 + i * 3, 3 + Math.floor(rnd(i + 9) * 6), 1);
    // stepped firelight on the sand
    ctx.globalCompositeOperation = "lighter";
    const flick = Math.floor(rnd(f) * 6);
    for (const [r, c] of [[104, "#1c0c04"], [74, "#2a1206"], [46, "#3a1a08"], [24, "#4a240c"]] as Array<[number, string]>) {
      ctx.fillStyle = c; const R = r + flick;
      for (let dy = -Math.floor(R * .42); dy <= R * .42; dy += 2) { const hw = Math.floor(Math.sqrt(Math.max(0, 1 - (dy / (R * .42)) ** 2)) * R / 2) * 2; ctx.fillRect(FIRE.x - hw, FIRE.y + dy, hw * 2, 2); }
    }
    ctx.globalCompositeOperation = "source-over";
    // The captain stands on the near side of the fire: mostly shadow, with firelight along the edge that faces the flames.
    if (cap.complete && cap.naturalWidth) {
      if (!lit) {
        const cw = cap.naturalWidth, ch = cap.naturalHeight; lit = document.createElement("canvas"); lit.width = cw; lit.height = ch;
        const l = lit.getContext("2d")!; l.drawImage(cap, 0, 0); const d = l.getImageData(0, 0, cw, ch), src = new Uint8ClampedArray(d.data), solid = (x: number, y: number) => x >= 0 && x < cw && y >= 0 && y < ch && src[(y * cw + x) * 4 + 3] > 127;
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
          const i = (y * cw + x) * 4; if (!solid(x, y)) { d.data[i + 3] = 0; continue; }
          const edge = !solid(x + 1, y) ? 0 : !solid(x + 2, y) || !solid(x + 3, y) ? 1 : 2, base = edge === 2 ? .34 : .8;
          d.data[i] = edge === 0 ? 255 : src[i] * base + (edge === 1 ? 92 : 12); d.data[i + 1] = edge === 0 ? 176 : src[i + 1] * base * .84 + (edge === 1 ? 38 : 8); d.data[i + 2] = edge === 0 ? 78 : src[i + 2] * base * .8 + 16; d.data[i + 3] = 255;
        }
        l.putImageData(d, 0, 0);
        for (let y = ch - 1; y >= 0 && !feet[2]; y--) for (let x = 0; x < cw; x++) if (solid(x, y)) feet[2] = y;
        feet[0] = cw; for (let x = 0; x < cw; x++) for (let y = feet[2] - 6; y <= feet[2]; y++) if (solid(x, y)) { feet[0] = Math.min(feet[0], x); feet[1] = Math.max(feet[1], x); }
      }
      const cw = lit.width, ch = lit.height, foot = 213, cut = Math.floor(ch * .5), up = Math.floor(now / 900) % 2, x = 232 - Math.floor(cw / 2), y = foot - ch;
      ctx.fillStyle = "#6b4a2c"; for (let k = 0; k < 3; k++) ctx.fillRect(x + feet[0] - 2 + k * 3, y + feet[2] - 1 + k, feet[1] - feet[0] + 4 - k * 6, 1);
      ctx.drawImage(lit, 0, cut, cw, ch - cut, x, y + cut, cw, ch - cut); ctx.drawImage(lit, 0, 0, cw, cut + 1, x, y - up, cw, cut + 1);
    }
    // logs and flames
    ctx.fillStyle = "#1c0f0a"; ctx.fillRect(FIRE.x - 15, FIRE.y + 3, 30, 5); ctx.fillStyle = "#4a2a18"; ctx.fillRect(FIRE.x - 14, FIRE.y + 3, 28, 2); ctx.fillStyle = "#ff8a2a"; ctx.fillRect(FIRE.x - 8, FIRE.y + 4, 16, 1);
    const tongues = (half: number, tall: number, col: string, seed: number) => {
      ctx.fillStyle = col;
      for (let x = -half; x <= half; x += 2) {
        const env = 1 - (x / (half + 2)) ** 2, h = Math.round(tall * env * (.62 + rnd(x * 3 + seed + f) * .5));
        const lean = Math.round(Math.sin(f * .5 + x * .4) * 1.2);
        ctx.fillRect(FIRE.x + x, FIRE.y + 4 - Math.floor(h * .6), 2, Math.floor(h * .6)); ctx.fillRect(FIRE.x + x + lean, FIRE.y + 4 - h, 2, Math.ceil(h * .4));
      }
    };
    tongues(12, 34, "#b8320f", 1); tongues(10, 28, "#ff6a1a", 40); tongues(7, 21, "#ffae34", 90); tongues(4, 13, "#fff0a8", 130);
    for (let i = 0; i < 12; i++) { const p = ((now / 1000) * (.35 + rnd(i) * .3) + rnd(i + 3)) % 1; if (p > .85) continue; ctx.fillStyle = p < .4 ? "#ffd25a" : "#e0601c"; ctx.fillRect(FIRE.x + Math.round((rnd(i + 6) - .5) * 20 + Math.sin(p * 7 + i) * 6), FIRE.y - 18 - Math.round(p * 80), 1, 1); }
  };
  raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
}
const REST: Record<string, string[]> = {
  Branch: ["The fire listens to you for once.", "Christmas left supper wrapped in a leaf."],
  Riley: ["For one night, nobody is asking for an encore.", "Four swords in the sand. Two hands to the fire."],
  Broderick: ["Rifle clean. Boots dry. Moon behaving.", "Somewhere out there, Scrappy is snoring."],
};
function showOasis(c: { captain: string; healed: number; hp: number; maxHp: number; leave: () => void }): void {
  const lines = REST[c.captain] || [""], line = lines[c.maxHp % lines.length];
  const el = open("sea-oasis", `<canvas class="sea-menu-bg" width="${W}" height="${H}"></canvas>
    <div class="sea-oasis-top"><span class="sea-kicker">Safe harbor</span><h1>Oasis</h1></div>
    <div class="sea-oasis-bar"><p>${esc(line)}<br>${c.healed > 0 ? `<b>Healed ${c.healed} HP.</b> ` : ""}You are at ${c.hp}/${c.maxHp} HP.</p>
    <button class="sea-btn primary" data-act="go">Set Sail</button></div>`);
  stops.push(campfire(el.querySelector("canvas")!, c.captain)); on(el, "go", c.leave);
}

/* ---------------- Act intro ---------------- */
const ACTS: Record<number, [string, string]> = {
  1: ["Ocean of Tears", "Every captain starts somewhere."],
  2: ["Candied Ocean", "The water turns sweet. The Navy is already watching."],
  3: ["The Eternal Dark", "Something has been wearing the candy all along."],
  4: ["True Yonk's Shadow", "The coating peels away. It knew your name before you set sail."],
};
function showActIntro(act: number, go: () => void): void {
  const [name, line] = ACTS[act] || ACTS[1];
  const el = open("", `<img class="sea-menu-bg" src="${url(`art/arenas/${act === 4 ? "shadow-abyss" : `event-act${act}`}.png`)}" alt=""><div class="sea-act"><span class="sea-kicker">${act === 4 ? "The end of the sea" : `Act ${act}`}</span><h1>${esc(name)}</h1><p>${esc(line)}</p><button class="sea-btn primary" data-act="go">${act === 4 ? "Face It" : "Sail On"}</button></div>`);
  on(el, "go", go);
}

/* ---------------- End of voyage ---------------- */
function showVoyageEnd(c: { won: boolean; captain: string; act: number; floor: number; foe: string; deck: number; gear: number; rubees: number; again: () => void; sail: () => void }): void {
  const ship = url(`art/sail/ship-${c.captain.toLowerCase()}.png`), v = latestVoyage();
  const el = open("", `<img class="sea-menu-bg" src="${url(`art/arenas/event-act${c.won ? 2 : 3}.png`)}" alt="">
    <div class="sea-end-water"><img class="sea-end-ship ${c.won ? "sail" : "sink"}" src="${ship}" alt=""></div>
    <div class="sea-panel sea-end"><small>${c.won ? "The sea remembers" : "Lost at sea"}</small><h1>${c.won ? `${esc(c.captain)} Conquers Tremendous Sea` : "Your Voyage Ends"}</h1>
    <p>${c.won ? "The shadow is gone. The water tastes like salt again." : c.foe ? `Last fight: ${esc(c.foe)}.` : "The tide takes what it is owed."}</p>
    <div class="sea-stats"><div><b>Act ${c.act}</b><span>stop ${c.floor}</span></div><div><b>${c.deck}</b><span>cards</span></div><div><b>${c.gear}</b><span>gear</span></div><div><b>${c.rubees}</b><span>Rubees</span></div></div>
    ${v ? `<p class="sea-end-log">${v.rec ? `<b>Your best voyage with ${esc(c.captain)} yet!</b> ` : ""}You beat ${v.foes} ${v.foes === 1 ? "enemy" : "enemies"} in ${spell(v.ms)}. Your biggest turn dealt ${v.best} damage.</p>` : ""}
    <div class="sea-btn-row"><button class="sea-btn primary" data-act="sail">Sail Again</button><button class="sea-btn" data-act="go">Return to Port</button>${v ? `<button class="sea-btn" data-act="log">Captain's Log</button>` : ""}</div></div>`);
  on(el, "log", () => openCaptainsLog(c.captain));
  on(el, "go", c.again);
  on(el, "sail", c.sail);
}

/* ---------------- Crew memory ---------------- */
function showCrewMoment(c: { text: string; cardName: string; crew: string; act: number; go: () => void }): void {
  const el = open("", `<img class="sea-menu-bg dim" src="${url(`art/arenas/event-act${c.act}.png`)}" alt="">
    <div class="sea-panel sea-crew"><small>A memory surfaces</small>${c.crew ? `<div class="sea-crew-frame"><img src="${url(`art/crew/${c.crew}.png`)}" alt=""></div><h1>${esc(c.crew[0].toUpperCase() + c.crew.slice(1))}</h1>` : ""}
    <p>${esc(c.text)}</p><p class="sea-gain">${esc(shortName(c.cardName))} joins your deck.</p><button class="sea-btn primary" data-act="go">Continue</button></div>`);
  on(el, "go", c.go);
}

/* ---------------- Deck viewer and card removal ---------------- */
type DeckCtx = { cards: Card[]; rarity: (c: Card) => string };
function grid(c: DeckCtx, pick: boolean): string {
  const seen = new Map<string, { card: Card; n: number }>();
  for (const k of c.cards) { const s = seen.get(k.name); if (s) s.n++; else seen.set(k.name, { card: k, n: 1 }); }
  const tag = pick ? "button" : "div";
  return `<div class="sea-deck-grid">${[...seen.values()].sort((a, b) => a.card.cost - b.card.cost || a.card.name.localeCompare(b.card.name)).map(({ card, n }) =>
    `<${tag} class="sea-dcard" data-r="${esc(c.rarity(card))}" data-name="${esc(card.name)}"><i>${card.cost}</i>${n > 1 ? `<em>x${n}</em>` : ""}${cardFace(card.name) ? `<img class="sea-deck-art" src="${cardArt(cardFace(card.name)!)}" alt="">` : ""}<strong>${esc(shortName(card.name))}</strong><span>${rich(faceText(card.name, card.desc))}</span></${tag}>`).join("")}</div>`;
}
function showRemoval(c: DeckCtx & { act: number; pick: (name: string) => void }): void {
  const el = open("", `<img class="sea-menu-bg dim" src="${url(`art/arenas/event-act${c.act}.png`)}" alt=""><div class="sea-panel sea-deck"><small>Let something go</small><h1>Choose a Card to Remove</h1>${grid(c, true)}</div>`);
  el.querySelectorAll<HTMLButtonElement>("button.sea-dcard").forEach(b => { b.onclick = () => c.pick(b.dataset.name!); });
}

/* ---------------- Pause ---------------- */
type PauseCtx = DeckCtx & { captain: string; act: number; toTitle: () => void; abandon: () => void };
let pauseCtx: (() => PauseCtx | null) | undefined;
function closeOverlay(): void { overlay?.remove(); overlay = undefined; }
function over(html: string): HTMLElement { closeOverlay(); overlay = document.createElement("div"); overlay.className = "sea-menu over"; overlay.style.zIndex = "900"; overlay.innerHTML = html; shield(overlay); hud().append(overlay); return overlay; }
const WHEEL = `<img class="sea-wheel" src="${url("art/ui/icon/anchor.png")}" alt="">`;
function openPause(): void {
  const c = pauseCtx?.(); if (!c) return;
  const el = over(`<div class="sea-panel">${WHEEL}<small>Paused in Act ${c.act}</small><h1>Anchored</h1>
    <div class="sea-btn-col"><button class="sea-btn primary" data-act="resume">Resume</button><button class="sea-btn" data-act="deck">View Deck (${c.cards.length})</button><button class="sea-btn" data-act="title">Save and Quit to Title</button><button class="sea-btn danger" data-act="abandon">Abandon Run</button></div></div>`);
  on(el, "resume", closeOverlay); on(el, "deck", () => openDeck(c)); on(el, "title", () => { closeOverlay(); c.toTitle(); });
  on(el, "abandon", () => {
    const e2 = over(`<div class="sea-panel"><small>No way back</small><h1>Abandon This Run?</h1><p>Your deck, Gear, Rubees and place on the map will be lost.</p><div class="sea-btn-row"><button class="sea-btn primary" data-act="no">Keep Sailing</button><button class="sea-btn danger" data-act="yes">Abandon Run</button></div></div>`);
    on(e2, "no", openPause); on(e2, "yes", () => { closeOverlay(); c.abandon(); });
  });
}
function openDeck(c: PauseCtx): void {
  const el = over(`<div class="sea-panel sea-deck"><small>${esc(c.captain)}</small><h1>Your Deck: ${c.cards.length} cards</h1>${grid(c, false)}<button class="sea-btn primary" data-act="back">Back</button></div>`);
  on(el, "back", openPause);
}
/** Shows or hides the pause button. `ctx` is read fresh each time the menu opens. */
function setSeaPause(ctx: (() => PauseCtx | null) | null): void {
  pauseCtx = ctx ?? undefined;
  if (!ctx) { pauseBtn?.remove(); pauseBtn = undefined; closeOverlay(); return; }
  if (!pauseBtn) { pauseBtn = document.createElement("button"); pauseBtn.className = "sea-pause-open"; pauseBtn.textContent = "☰"; pauseBtn.title = "Pause (Esc)"; pauseBtn.setAttribute("aria-label", "Pause"); pauseBtn.onclick = openPause; shield(pauseBtn); hud().append(pauseBtn); }
}
window.addEventListener("keydown", e => { if (e.key !== "Escape" || !pauseCtx) return; if (overlay) closeOverlay(); else openPause(); });
Object.assign(w, { hideSeaMenu, showOasis, showActIntro, showVoyageEnd, showCrewMoment, showRemoval, setSeaPause } as G);
