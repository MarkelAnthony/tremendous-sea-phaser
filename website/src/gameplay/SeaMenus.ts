// House-style full screens: oasis campfire, pause, act intro, end of voyage, crew memory,
// card removal and deck viewer. Presentation only: every button calls back into the game rules.
import { cardArt, cardFace, faceText, rich, shortName } from "./SeaCardFaces";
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
const W = 500, H = 248, FIRE = { x: 312, y: 172 }, SEAT = { x: 256, y: 190 };
function campfire(canvas: HTMLCanvasElement, captain: string): () => void {
  const ctx = canvas.getContext("2d")!; ctx.imageSmoothingEnabled = false;
  const bg = new Image(), cap = new Image(); bg.src = url("art/arenas/oasis-camp.png"); cap.src = url(`art/oasis/${captain.toLowerCase()}.png`);
  const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let raf = 0, last = -1;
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
    // captain: body still, shoulders rise a pixel with each breath
    if (cap.complete && cap.naturalWidth) {
      const cw = cap.naturalWidth, ch = cap.naturalHeight, x = SEAT.x - Math.floor(cw / 2), y = SEAT.y - ch, cut = Math.floor(ch * .55), up = Math.floor(now / 900) % 2;
      ctx.drawImage(cap, 0, cut, cw, ch - cut, x, y + cut, cw, ch - cut);
      ctx.drawImage(cap, 0, 0, cw, cut + 1, x, y - up, cw, cut + 1);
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
function showVoyageEnd(c: { won: boolean; captain: string; act: number; floor: number; foe: string; deck: number; gear: number; rubees: number; again: () => void }): void {
  const ship = url(`art/sail/ship-${c.captain.toLowerCase()}.png`);
  const el = open("", `<img class="sea-menu-bg" src="${url(`art/arenas/event-act${c.won ? 2 : 3}.png`)}" alt="">
    <img class="sea-end-ship ${c.won ? "sail" : "sink"}" src="${ship}" alt="" style="height:40%">
    <div class="sea-panel sea-end"><small>${c.won ? "The sea remembers" : "Lost at sea"}</small><h1>${c.won ? `${esc(c.captain)} Conquers Tremendous Sea` : "Your Voyage Ends"}</h1>
    <p>${c.won ? "The shadow is gone. The water tastes like salt again." : c.foe ? `Sunk by ${esc(c.foe)}.` : "The tide takes what it is owed."}</p>
    <div class="sea-stats"><div><b>${c.act}-${c.floor}</b><span>act and stop</span></div><div><b>${c.deck}</b><span>cards</span></div><div><b>${c.gear}</b><span>gear</span></div><div><b>${c.rubees}</b><span>Rubees</span></div></div>
    <button class="sea-btn primary" data-act="go">Return to Port</button></div>`);
  on(el, "go", c.again);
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
const WHEEL = `<svg class="sea-wheel" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true"><g fill="#c99a4a"><path d="M15 0h2v32h-2zM0 15h32v2H0z"/><path d="M4 5h2v2h2v2h2v2h2v2h-2v-2H8V9H6V7H4zM26 5h2v2h-2v2h-2v2h-2v2h-2v-2h2V9h2V7h2zM4 27v-2h2v-2h2v-2h2v-2h2v2h-2v2H8v2H6v2zM28 27h-2v-2h-2v-2h-2v-2h-2v-2h2v2h2v2h2v2h2z"/><path d="M11 6h10v2h3v3h2v10h-2v3h-3v2H11v-2H8v-3H6V11h2V8h3zm1 3v2H9v10h3v2h8v-2h3V11h-3V9z"/></g><path fill="#e0457b" d="M13 13h6v6h-6z"/></svg>`;
function openPause(): void {
  const c = pauseCtx?.(); if (!c) return;
  const el = over(`<div class="sea-panel">${WHEEL}<small>Act ${c.act}: ${esc((ACTS[c.act] || ACTS[1])[0])}</small><h1>Anchored</h1>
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
