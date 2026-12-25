/** The battle HUD: HP plates under every fighter, and a rail with energy, Enchant and the captain's own meter. Display only; the rules send it a snapshot. */
import Phaser from "phaser";
import "./SeaBattleHud.css";
import { iconUrl, statusSymbols, symbolHtml } from "./SeaCombatSymbols";
import { holdToRead } from "./SeaCardFaces";
import { gearIcon } from "./SeaGearPick";
import { isTallScreen } from "./SeaTallPhone";
import { handHeight, isWideScreen, uiScale } from "./SeaWide";
type Unit = { hp: number; max: number; block: number; alive?: boolean; veiled?: boolean };
type Snap = { captain: string; player: Unit & { status: Record<string, number | boolean> }; enemies: Array<Unit & { status: Record<string, number | boolean>; armored?: boolean }>; energy: number; enchant: [number, number]; rattled: boolean; log: string[]; gear: Array<{ id: string; name: string; desc: string }>;
  stance?: string; clarity?: [number, number]; clip?: string[]; clipMax?: number; streak?: number; linedUp?: boolean; moon?: number; wolf?: number };
type Fight = Phaser.Scene & { endTurnBtn?: Phaser.GameObjects.GameObject; playerContainer?: Phaser.GameObjects.Container; enemySprites?: Record<string, { container: Phaser.GameObjects.Container; hpBarBg: { barW: number } }> };
for (const n of ["block", "energy"]) document.documentElement.style.setProperty(`--i-${n}`, `url("${iconUrl(n)}")`);
let snap: Snap | null = null, box: HTMLElement | undefined, sign = "";
const esc = (s: string) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]!));
const ico = (n: string, cls = "") => `<img class="${cls}" src="${iconUrl(n)}" alt="">`;
const pips = (n: number, max: number, art: string) => `<span class="sea-pips">${Array.from({ length: max }, (_, i) => ico(art, i < n ? "" : "off")).join("")}</span>`;
export const RAIL = 58;

function plate(u: Unit, x: number, y: number, w: number, mine: boolean, status = ""): string {
  const pct = Math.max(0, Math.min(1, u.hp / u.max)) * 100;
  return `<div class="sea-plate${mine ? " mine" : ""}${pct <= 30 ? " low" : ""}" style="left:${x / uiScale()}px;top:${y / uiScale()}px;width:${w / uiScale()}px"><div class="sea-plate-bar"><i style="width:${pct}%"></i><b>${Math.max(0, u.hp)}${u.veiled ? "?" : ""}<small>/${u.max}</small></b></div>${u.block > 0 ? `<em class="sea-plate-block">${u.block}</em>` : ""}${status}</div>`;
}
function rail(s: Snap): string {
  let own = "";
  if (s.captain === "Riley" && s.clarity) {
    const name = s.stance === "FourSword" ? "Four Swords" : s.stance === "FistBlade" ? "Fist Blade" : "Entropy";
    own = `<div class="sea-meter" data-tip="clarity"><label>${name} · Clarity</label>${s.clarity[1] <= 9 ? pips(s.clarity[0], s.clarity[1], "clarity") : `<span class="sea-pips">${ico("clarity")}<b>${s.clarity[0]}/${s.clarity[1]}</b></span>`}</div>`;
  } else if (s.captain === "Broderick") {
    const clip = s.clip || [], n = Math.max(s.clipMax || 4, clip.length), wolf = (s.wolf || 0) > 0;
    own = `<div class="sea-meter" data-tip="clip"><label>${s.linedUp ? "Lined Up" : `Shot ${s.streak || 0}/4`}</label><span class="sea-pips clip">${Array.from({ length: n }, (_, i) => ico("bullet", clip[i] ? clip[i].toLowerCase() : "off")).join("")}</span></div>
      <div class="sea-meter" data-tip="moon"><label>${wolf ? "Wolf" : "Moon"}</label><span class="sea-pips">${ico("moon")}<b>${wolf ? `${s.wolf} left` : `${s.moon || 0}/7`}</b></span></div>`;
  }
  return `<div class="sea-energy" data-tip="energy"><b>${s.energy}</b><span>Energy</span></div>
    <div class="sea-meter" data-tip="enchant"><label>Enchant</label>${pips(s.enchant[0], s.enchant[1], "enchant")}</div>${own}`;
}
const TIPS: Record<string, [string, string]> = {
  energy: ["Energy", "Playing a card spends its energy cost. It refills at the start of your turn."],
  enchant: ["Enchant", "Magical damage builds Enchant. Fill the row to gain 1 energy."],
  clarity: ["Clarity", "Your cards build Clarity. When the row is full, Riley breaks into Entropy and gains 2 energy."],
  clip: ["The clip", "These are your loaded bullets. Every 4th shot in a row deals double damage. Reloading starts the count again."],
  moon: ["Moonlight", "Claw attacks fill the moon. After 7, Broderick turns into a wolf for 2 turns. It happens once each fight."],
};
export function mountBattleHud(game: Phaser.Game): void {
  game.events.on("poststep", () => {
    const scene = game.scene.getScenes(true)[0] as Fight | undefined, me = scene?.playerContainer;
    if (!snap || !scene?.endTurnBtn?.active || !me?.active) { if (box) { box.remove(); box = undefined; sign = ""; } return; }
    const r = game.canvas.getBoundingClientRect(), k = r.width / 1000, s = snap, phone = isTallScreen(), u = uiScale(), wide = isWideScreen();
    const foes = s.enemies.map((e, i) => ({ e, c: scene.enemySprites?.[i]?.container, w: scene.enemySprites?.[i]?.hpBarBg.barW ?? 130 })).filter(f => f.c?.active && f.e.alive);
    const next = JSON.stringify([u, wide, s, r.left, r.top, k, phone, Math.round(me.x), foes.map(f => Math.round(f.c!.x))]);
    if (next === sign && box?.isConnected) return; sign = next;
    if (!box?.isConnected) { box = document.createElement("div"); box.className = "sea-hud"; document.querySelector(".sea-readability")!.before(box); }
    const y = r.top + (me.y + 82) * k, at = (x: number, w: number) => Math.max(4, Math.min(window.innerWidth - w - 4, r.left + x * k - w / 2));
    const mineW = Math.max(84, 130 * k), mineStatus = statusSymbols(s.player.status);
    box.innerHTML = plate(s.player, at(me.x, mineW), y, mineW, true, mineStatus.length ? `<div class="sea-plate-status">${symbolHtml(mineStatus)}</div>` : "")
      + foes.map(f => { const w = Math.max(56, f.w * k); const st = statusSymbols(f.e.status, f.e.armored); return plate(f.e, at(f.c!.x, w), y, w, false, st.length ? `<div class="sea-plate-status" data-foe="${esc(st.map(x => x.label).join("\n"))}">${symbolHtml(st)}</div>` : ""); }).join("")
      + `<div class="sea-rail" style="${phone ? `left:0;width:100%;top:${r.top + 494 * k}px;height:${RAIL}px` : wide ? `left:14px;bottom:${(handHeight() / u - 210) / 2 + 12}px` : `left:${Math.max(0, r.left) + 14}px;top:${r.top + 490 * k - 62}px`}">${rail(s)}</div>`
      + (s.gear.length ? `<div class="sea-gearbar${s.gear.length > 8 ? " many" : ""}" style="left:${Math.max(0, r.left) / u + 10}px;top:${Math.max(0, r.top) / u + 8}px">${s.gear.map((g, i) => `<button data-gear="${i}" aria-label="${esc(g.name)}"><img src="${gearIcon(g.id)}" alt=""></button>`).join("")}</div>` : "")
      + (phone ? "" : `<div class="sea-log" style="right:${Math.max(0, window.innerWidth - r.right) / u + 14}px;top:${Math.max(0, r.top) / u + 10}px">${s.log.slice(0, 3).map(l => `<p>${esc(l.replace(/\p{Extended_Pictographic}\uFE0F?|☀|⚡|-{2,}/gu, "").trim())}</p>`).join("")}</div>`);
    box.querySelectorAll<HTMLElement>("[data-tip]").forEach(e => { const t = TIPS[e.dataset.tip!]; holdToRead(e, t[0], t[1]); e.title = `${t[0]}\n${t[1]}`; });
    box.querySelectorAll<HTMLElement>("[data-gear]").forEach(e => { const g = s.gear[Number(e.dataset.gear)]; holdToRead(e, g.name, g.desc); e.title = `${g.name}\n${g.desc}`; });
    box.querySelectorAll<HTMLElement>("[data-foe]").forEach(e => { holdToRead(e, "On this enemy", e.dataset.foe!); e.title = e.dataset.foe!; });
    if (mineStatus.length) { const e = box.querySelector<HTMLElement>(".mine .sea-plate-status")!; holdToRead(e, "On you", mineStatus.map(m => m.label).join("\n")); e.title = mineStatus.map(m => m.label).join("\n"); }
  });
}
Object.assign(window as unknown as Record<string, unknown>, { setSeaBattle: (s: Snap | null) => { snap = s; } });
