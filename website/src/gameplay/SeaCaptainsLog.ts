// The Captain's Log: every voyage this player has sailed, their totals, their nemesis and their favorite card.
// The numbers come from legacy/records.js. Everything stays on the player's own device.
import "./SeaCaptainsLog.css";
import { cardArt, cardFace, shortName } from "./SeaCardFaces";
import { enemyPortrait } from "./SeaEnemyArt";
type Fight = [act: number, kind: string, foe: string, won: number, from: number, to: number, max: number, turns: number];
type Voyage = { cap: string; res: "won" | "lost" | "left"; t: number; ms: number; act: number; stop: number; fin: number; foe: string; deck: string[]; gear: string[]; f: Fight[]; dmg: number; best: number; foes: number; rec: number };
type Life = { n: number; won: number; lost: number; left: number; act: number; stop: number; fin?: number; reach: number; ms: number; dmg: number; best: number; foes: number; sunk: Record<string, number>; played: Record<string, number> };
type Log = { runs: Voyage[]; life: Record<string, Life> };
const book = () => (window as unknown as { seaLog?: { read: () => Log; share: () => string; gearId: (n: string) => string | undefined } }).seaLog;
const CAPS = ["Branch", "Riley", "Broderick"];
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]!));
const url = (p: string) => new URL(p, document.baseURI).href;
const many = (n: number, one: string, more = one + "s") => `${n.toLocaleString()} ${n === 1 ? one : more}`;
export const spell = (ms: number) => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? many(m, "minute") : `${many(Math.floor(m / 60), "hour")}${m % 60 ? ` and ${many(m % 60, "minute")}` : ""}`; };
const short = (ms: number) => { const m = Math.round(ms / 60000); return m < 60 ? `${m}m` : m < 600 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${Math.floor(m / 60)}h`; };
const top = (o: Record<string, number>): [string, number] | undefined => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
const place = (v: { act: number; stop: number; fin?: number }) => v.fin ? "the last fight" : `Act ${v.act}, stop ${v.stop}`;
export const latestVoyage = (): Voyage | undefined => book()?.read().runs[0];

const face = (cap: string) => `<i class="sea-clog-face" data-cap="${esc(cap)}" style="background-image:url('${url(`art/eyecatch/${cap === "Broderick" ? "brod" : cap.toLowerCase()}-common_idle.png`)}')"></i>`;
function portrait(name: string): string {
  const p = enemyPortrait(name); if (!p) return "";
  const s = Math.min(1.5, 104 / p.h, 150 / p.w);
  return `<span class="sea-clog-foe" style="width:${Math.round(p.w * s)}px;height:${Math.round(p.h * s)}px;background-image:url('${p.src}');background-size:auto ${Math.round(p.h * s)}px"></span>`;
}
function total(lives: Life[]): Life {
  const t: Life = { n: 0, won: 0, lost: 0, left: 0, act: 1, stop: 1, fin: 0, reach: 0, ms: 0, dmg: 0, best: 0, foes: 0, sunk: {}, played: {} };
  for (const l of lives) {
    for (const k of ["n", "won", "lost", "left", "ms", "dmg", "foes"] as const) t[k] += l[k];
    t.best = Math.max(t.best, l.best); if ((l.reach || 0) > t.reach) Object.assign(t, { reach: l.reach, act: l.act, stop: l.stop, fin: l.fin });
    for (const k of ["sunk", "played"] as const) for (const n in l[k]) t[k][n] = (t[k][n] || 0) + l[k][n];
  }
  return t;
}
const HEADLINE = (v: Voyage) => v.res === "won" ? "Conquered Tremendous Sea" : v.res === "left" ? "Turned back" : v.foe ? `Sunk by ${shortFoe(v.foe)}` : "Lost at sea";
const shortFoe = (n: string) => n.replace("Failed Dread Pirate ", "");
function voyageDetail(v: Voyage): string {
  const bars = v.f.map(([act, kind, foe, won, from, to, max], i) => `<li data-kind="${esc(kind)}"${won ? "" : " data-lost"} title="${esc(foe)}: ${from} to ${to} HP"><b style="height:${Math.max(won ? 4 : 0, Math.round(100 * to / Math.max(1, max)))}%"></b><em>${i && v.f[i - 1][0] === act ? "" : `Act ${act}`}</em></li>`).join("");
  const worst = [...v.f].filter(f => f[3]).sort((a, b) => (b[4] - b[5]) - (a[4] - a[5]))[0], n: Record<string, number> = {};
  v.deck.forEach(d => { n[d] = (n[d] || 0) + 1; });
  const tile = (src: string | undefined, name: string, x = 1) => `<li>${src ? `<img src="${src}" alt="" loading="lazy">` : ""}${x > 1 ? `<i>x${x}</i>` : ""}<span>${esc(name)}</span></li>`;
  return `<div class="sea-clog-more">${bars ? `<p class="sea-clog-cap">HP left after each fight</p><ol class="sea-clog-hp">${bars}</ol><p class="sea-clog-key"><i data-kind="common"></i>Common<i data-kind="elite"></i>Elite<i data-kind="boss"></i>Boss</p>` : ""}
    ${worst && worst[4] > worst[5] ? `<p>The hardest fight you won was ${esc(worst[2])}. It cost you ${worst[4] - worst[5]} HP.</p>` : ""}
    <p>Your biggest turn dealt ${v.best} damage.</p>
    <p class="sea-clog-cap">Deck, ${many(v.deck.length, "card")}</p><ul class="sea-clog-deck">${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, x]) => tile(cardFace(k) && cardArt(cardFace(k)!), shortName(k), x)).join("")}</ul>
    ${v.gear.length ? `<p class="sea-clog-cap">Gear, ${many(v.gear.length, "piece")}</p><ul class="sea-clog-gear">${v.gear.map(g => tile(book()?.gearId(g) && url(`art/gear/${book()!.gearId(g)}.png`), g)).join("")}</ul>` : ""}</div>`;
}

let el: HTMLElement | undefined;
export function closeCaptainsLog(): void { el?.remove(); el = undefined; }
export function openCaptainsLog(start = "All"): void {
  closeCaptainsLog(); const b = book(); if (!b) return;
  const log = b.read(); let tab = log.life[start] ? start : "All", open = -1;
  el = document.createElement("div"); el.className = "sea-clog"; const box = el; box.style.setProperty("--deck", `url("${url("art/arenas/event-act1.png")}")`);
  for (const t of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"]) box.addEventListener(t, e => e.stopPropagation());
  document.getElementById("hud-root")!.append(box);
  const draw = () => {
    const lives = (tab === "All" ? CAPS : [tab]).map(c => log.life[c]).filter(Boolean), L = total(lives), runs = log.runs.filter(v => tab === "All" || v.cap === tab);
    const nem = top(L.sunk), fav = top(L.played), art = fav && cardFace(fav[0]);
    const tabs = `<div class="sea-clog-tabs" role="tablist">${["All", ...CAPS].map(c => `<button role="tab" data-tab="${c}" aria-selected="${c === tab}">${c === "All" ? "" : face(c)}<span>${c === "All" ? "All" : c}</span></button>`).join("")}</div>`;
    const body = !L.n ? `<div class="sea-clog-empty"><img src="${url(`art/sail/ship-${tab === "All" ? "branch" : tab.toLowerCase()}.png`)}" alt=""><p>${tab === "All" ? "No voyages yet. Set sail, and every fight will be written down here." : `${tab} hasn't finished a voyage yet.`}</p></div>` : `
      <div class="sea-clog-sum">
        <div class="sea-clog-nums"><div><b>${L.n}</b><span>${L.n === 1 ? "voyage" : "voyages"}</span></div><div><b>${L.won}</b><span>won</span></div><div><b>${L.foes.toLocaleString()}</b><span>enemies beaten</span></div><div><b>${L.ms < 3600000 ? short(L.ms) : `${Math.round(L.ms / 3600000)}h`}</b><span>at sea</span></div></div>
        <p class="sea-clog-far">${L.won ? `You have conquered Tremendous Sea ${L.won === 1 ? "once" : `${L.won} times`}.` : `The farthest you have sailed is ${place(L)}.`}</p>
        <div class="sea-clog-marks">
          <div><small>Nemesis</small><div class="sea-clog-pic">${nem ? portrait(nem[0]) : ""}</div><b>${nem ? esc(shortFoe(nem[0])) : "Nobody yet"}</b><span>${nem ? `Sunk you ${nem[1] === 1 ? "once" : `${nem[1]} times`}` : "You are still afloat"}</span></div>
          <div><small>Favorite card</small><div class="sea-clog-pic">${art ? `<img src="${cardArt(art)}" alt="">` : ""}</div><b>${fav ? esc(shortName(fav[0])) : "None yet"}</b><span>${fav ? `Played ${many(fav[1], "time")}` : ""}</span></div>
          <div><small>Biggest turn</small><div class="sea-clog-pic"><strong>${L.best}</strong></div><b>Damage</b><span>${L.dmg.toLocaleString()} in total</span></div>
        </div>
      </div>
      <div class="sea-clog-list"><h2>${runs.length < L.n ? "Latest voyages" : "Voyages"}</h2>${runs.map((v, i) => `<div class="sea-clog-run" data-res="${v.res}"><button data-run="${i}" aria-expanded="${i === open}">${face(v.cap)}<span><b>${esc(HEADLINE(v))}</b><em>${v.res === "won" ? "" : `${place(v)[0].toUpperCase()}${place(v).slice(1)}. `}${many(v.deck.length, "card")}, ${v.gear.length} gear, ${short(v.ms)}</em></span><time>${new Date(v.t).toLocaleDateString(undefined, { month: "short", day: "numeric" })}<u></u></time></button>${i === open ? voyageDetail(v) : ""}</div>`).join("")}</div>`;
    const keep = box.querySelector(".sea-clog-body")?.scrollTop || 0;
    box.innerHTML = `<header style="background-image:linear-gradient(#150d1c66,#150d1ccc),url('${url("art/arenas/event-act1.png")}')"><h1>Captain's Log</h1>${tabs}</header><div class="sea-clog-body">${body}</div><footer><button class="sea-title-back" data-act="close">Back</button>${log.runs.length ? `<button class="sea-btn" data-act="copy">Copy My Results</button>` : `<button class="sea-btn primary" data-act="sail">Set Sail</button>`}</footer>`;
    box.querySelector(".sea-clog-body")!.scrollTop = keep;
    box.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach(t => { t.onclick = () => { tab = t.dataset.tab!; open = -1; box.querySelector(".sea-clog-body")!.scrollTop = 0; draw(); }; });
    box.querySelectorAll<HTMLButtonElement>("[data-run]").forEach(r => { r.onclick = () => { const i = Number(r.dataset.run); open = open === i ? -1 : i; draw(); }; });
    box.querySelector<HTMLButtonElement>("[data-act=close]")!.onclick = closeCaptainsLog;
    const sail = box.querySelector<HTMLButtonElement>("[data-act=sail]"); if (sail) sail.onclick = () => { closeCaptainsLog(); document.querySelector<HTMLButtonElement>('.sea-title-menu [data-act="new"]')?.click(); };
    const copy = box.querySelector<HTMLButtonElement>("[data-act=copy]"); if (copy) copy.onclick = async () => {
      const text = b.share(); let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch { const a = document.createElement("textarea"); a.value = text; box.append(a); a.select(); try { ok = document.execCommand("copy"); } catch { /* not allowed here */ } a.remove(); }
      copy.textContent = ok ? "Copied" : "Could Not Copy"; setTimeout(() => { copy.textContent = "Copy My Results"; }, 2200);
    };
  };
  draw();
}
