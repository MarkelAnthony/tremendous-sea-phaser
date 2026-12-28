// Captain select: one captain fills the screen, with their powers in plain sentences and the cards they start with.
// Tabs, arrows, swipes and the arrow keys change captain. Nothing starts until the player presses Set Sail.
import "./SeaCaptainSelect.css";
import { cardArt, cardFace, faceText, holdToRead, plain, shortName } from "./SeaCardFaces";
type Card = { name: string; desc: string };
export type Cap = { name: string; maxHp: number; starter?: Card[] };
export const ORDER = ["Branch", "Riley", "Broderick"];
type Power = [name: string, text: string];
const ABOUT: Record<string, { ship: string; candy: string; line: string; powers: Power[]; shows: string[]; deck: string[] }> = {
  Branch: { ship: "Kindleroot", candy: "Power: Fireball Candy", line: "Set them on fire. Then swing.", deck: ["previews/branch-fairy-ship/fairy-ship.png"], shows: ["Flame Jab", "Slow Burn", "Cinder Fist", "Charred Cross"],
    powers: [["Overheat", "Every burn on an enemy heats Branch up. When he Overheats, his next punch becomes Nova Mix Up, a far bigger hit."],
      ["Flame Body", "The first enemy to attack him each fight takes 3 Enflame. When an Enflamed enemy dies, he heals 1 HP."]] },
  Riley: { ship: "Popular Demand", candy: "Power: Clarity, no candy", line: "Perfect control, until she lets go.", deck: ["art/riley-arena/backdrop.png", "art/riley-arena/deck.png"], shows: ["Whirlwind Focus", "Basic Slash", "Knuckle Rap", "One With Entropy - Eclipse"],
    powers: [["Entropy", "Her cards build Clarity. At 6 she breaks into Entropy, with 2 more energy and her strongest cards."],
      ["Honed Clarity", "She fights with four swords or a fist blade, and gains 1 Block every time she switches."]] },
  Broderick: { ship: "Howling Shell", candy: "Power: Wolf Candy", line: "Load. Fire. Howl.", deck: ["art/howling-shell/backdrop.png", "art/howling-shell/deck.png"], shows: ["Rifle Fire", "Load Bullet", "Savage Claw", "Iron Discipline"],
    powers: [["Last Round", "Every 4th shot in a row deals double damage. Reloading restarts the count."],
      ["Moonlight", "After 7 Claw attacks he heals 6 HP and goes full wolf for 2 turns, once each fight."],
      ["Lunar Longevity", "His 2nd Claw attack each turn heals 3 HP."]] },
};
const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]!));
const url = (p: string) => new URL(p, document.baseURI).href;
const MASTER: Record<string, string> = { Branch: "art/branch-approved-redraw.png", Riley: "art/riley-approved-master.png", Broderick: "art/broderick/normal-master.png" };
let lastPicked = "Branch";

export function mountCaptainSelect(host: HTMLElement, captains: Record<string, Cap>, start: (key: string) => void, back: () => void): () => void {
  const keys = ORDER.filter(k => captains[k]);
  let at = Math.max(0, keys.indexOf(lastPicked)), gone = false;
  const box = document.createElement("div"); box.className = "sea-cs look-deck"; host.append(box);
  const tabs = () => `<div class="sea-cs-tabs" role="tablist">${keys.map((k, i) => `<button role="tab" data-tab="${i}" data-cap="${k}" aria-selected="${i === at}"><i style="background-image:url('${url(`art/eyecatch/${k === "Broderick" ? "brod" : k.toLowerCase()}-common_idle.png`)}')"></i><span>${esc(captains[k].name)}</span></button>`).join("")}</div>`;
  const draw = (dir = 0) => {
    const key = keys[at], c = captains[key], a = ABOUT[key]; lastPicked = key; box.dataset.cap = key;
    const own = c.starter || [], cards = a.shows.filter(n => cardFace(n) && (!own.length || own.some(x => x.name === n)));
    box.innerHTML = `
      <div class="sea-cs-stage" data-dir="${dir}">${a.deck.map(d => `<img class="sea-cs-deck" src="${url(d)}" alt="">`).join("")}<img class="sea-cs-body" src="${url(MASTER[key])}" alt="">
        <div class="sea-cs-title"><h1>${esc(c.name)}</h1><p class="sea-cs-line">${esc(a.line)}</p></div></div>
      ${tabs()}
      <div class="sea-cs-info">
        <p class="sea-cs-facts"><span><img src="${url("art/ui/icon/heal.png")}" alt="">${c.maxHp} HP</span><span>${esc(a.candy)}</span><span>Ship: ${esc(a.ship)}</span></p>
        <dl>${a.powers.map(([n, t]) => `<div><dt>${esc(n)}</dt><dd>${esc(t)}</dd></div>`).join("")}</dl>
        <div class="sea-cs-cards">${cards.map(n => `<button data-card="${esc(n)}"><img src="${cardArt(cardFace(n)!)}" alt=""><span>${esc(shortName(n))}</span></button>`).join("")}</div>
      </div>
      <div class="sea-cs-go"><button class="sea-title-back" aria-label="Back to the title">Back</button><button class="sea-btn primary" data-act="sail">Set Sail as ${esc(c.name)}</button></div>`;
    box.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach(b => { b.onclick = () => go(Number(b.dataset.tab)); });
    box.querySelectorAll<HTMLButtonElement>("[data-card]").forEach(b => { const n = b.dataset.card!, d = own.find(x => x.name === n)?.desc || ""; holdToRead(b, shortName(n), plain(faceText(n, d))); });
    box.querySelector<HTMLButtonElement>(".sea-title-back")!.onclick = back;
    box.querySelector<HTMLButtonElement>("[data-act=sail]")!.onclick = () => { if (gone) return; gone = true; box.classList.add("leaving"); setTimeout(() => start(key), 420); };
  };
  const go = (i: number) => { if (gone) return; const n = (i + keys.length) % keys.length; if (n === at) return; const d = i > at ? 1 : -1; at = n; draw(d); };
  let x0 = 0, y0 = 0;
  box.addEventListener("pointerdown", e => { x0 = e.clientX; y0 = e.clientY; });
  box.addEventListener("pointerup", e => { const dx = e.clientX - x0; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - y0) * 1.5) go(at + (dx < 0 ? 1 : -1)); });
  const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(at + 1); else if (e.key === "ArrowLeft") go(at - 1); };
  window.addEventListener("keydown", key); draw();
  return () => { window.removeEventListener("keydown", key); box.remove(); };
}
