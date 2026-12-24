/** The approved card faces: a picture of the action, full-sentence text and a type tag.
 *  Data comes from docs/cards/build_faces.py. Rules stay in legacy/data.js; this only changes what is shown. */
import FACES from "./seaCardFaces.json";
import "./SeaCardFaces.css";

export interface CardFace { name: string; art: string; text: string; kind: string }
const faces = FACES as Record<string, CardFace>;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export function cardFace(name: string | undefined): CardFace | undefined { return name && Object.prototype.hasOwnProperty.call(faces, name) ? faces[name] : undefined; }
export const cardArt = (f: CardFace) => new URL(`art/cards/${f.art}?v=2`, document.baseURI).href;
export const shortName = (name: string) => cardFace(name)?.name ?? name;
/** *Numbers and key words* become highlighted text. */
export const rich = (text: string) => esc(text).replace(/\*(.+?)\*/g, "<b>$1</b>");
export const plain = (text: string) => text.replace(/\*/g, "");

/** The game's own full wording, tidied into plain words, for holding or hovering a card. */
export function fullWording(desc: string): string {
  return desc.replace(/[★🔒☀]\s*/gu, "").replace(/\bdmg\b/g, "damage").replace(/\bto ALL\b/g, "to all enemies").replace(/\s+/g, " ").trim();
}

/** Card text for right now: wolf form, Nova Mix Up and free echoes change what a card does, so they change the words too. */
export function faceText(name: string, desc: string, shown = desc): string {
  const face = cardFace(name);
  if (!face) return fullWording(shown);
  let text = face.text;
  const nova = /supercharged: \+(\d+) dmg plus ([\d.]+)x/.exec(shown);
  if (nova) text = `*+${nova[1]}* damage, plus *${nova[2]}* for each *Enflame* on the target, which is used up. ${text}`;
  else if (shown !== desc && /Wolf: heal/.test(shown)) {
    const hit = /Deal (\d+) dmg/.exec(shown);
    text = text.split(/(?<=\.)\s+/).filter(s => !/Full Moon/.test(s)).join(" ");
    if (hit) text = text.replace(/\*\d+\*(?= damage)/, `*${hit[1]}*`);
    text += " Heal *3* HP on every hit.";
  }
  if (/^Echo: free, Exhausts\./.test(desc)) text = `Free echo. ${text.replace(/\s*\*Exhaust\*\.$/, "")} *Exhaust*.`;
  return text;
}

/** Hold a card on a phone, or hover it, to read the full rules without playing it. */
export function holdToRead(el: HTMLElement, title: string, body: string): void {
  let timer = 0, held = false;
  // The game canvas has its own invisible card underneath; keep presses from reaching it, or a hold would also play the card.
  for (const type of ["mousedown", "mouseup", "touchstart", "touchend", "pointerdown", "pointerup"]) el.addEventListener(type, e => e.stopPropagation());
  const hide = () => { clearTimeout(timer); document.querySelector(".sea-card-full")?.remove(); };
  el.addEventListener("pointerdown", () => {
    held = false; hide();
    timer = window.setTimeout(() => {
      held = true;
      const box = document.createElement("div");
      box.className = "sea-card-full";
      box.innerHTML = `<strong>${esc(title)}</strong><span>${esc(body)}</span>`;
      document.getElementById("hud-root")!.append(box);
    }, 420);
  });
  for (const type of ["pointerup", "pointerleave", "pointercancel"]) el.addEventListener(type, hide);
  el.addEventListener("contextmenu", e => e.preventDefault());
  el.addEventListener("click", e => { if (held) { held = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

/** Pictures load once up front, so a redrawn hand never flickers. */
const kept: HTMLImageElement[] = [];
export function preloadFaces(): void {
  if (kept.length) return;
  for (const f of new Map(Object.values(faces).map(f => [f.art, f])).values()) { const i = new Image(); i.src = cardArt(f); kept.push(i); }
}
