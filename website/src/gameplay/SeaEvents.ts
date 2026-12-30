// Event screens: a scene that matches the story, big readable text, choices with their costs and gains spelled out,
// and a short ending after you choose. Presentation only: every choice calls back into the game rules.
import "./SeaEvents.css";
type Ev = { actEvent?: string; effect?: string; crewData?: { id: string }; text: string; choiceA: string; choiceB: string; choiceC?: string | null; lock?: Record<string, string> };
type Ctx = { ev: Ev; act: number; captain: string; hp: number; maxHp: number; rubees: number; choose: (c: "A" | "B" | "C") => void };
/** [title, place, creature or gear icon standing in it, dim the place, "x y": where its feet stand in the scene, as shares of the picture] */
type Scene = [string, string, string?, boolean?, string?];
const SCENES: Record<string, Scene> = {
  // act events
  wrecked_raft: ["The Broken Raft", "event-act1", "events/raft", false, ".42 .74"], message_buoy: ["The Ringing Buoy", "sirens-outcrop", "gear/g8"], deck_brawl: ["Who Robs You First", "scott-flagship", "enemies/coast-bandit"],
  navy_inspection: ["Routine Inspection", "aflam-flagship", "enemies/gum-marine"], syrup_spring: ["The Syrup Spring", "event-act2", "enemies/gull"], candy_auction: ["The Masked Auction", "king-vault", "gear/gboss8"],
  still_town: ["The Still Town", "sweet-plaza", undefined, true], recipe_page: ["The First Ingredient", "yonka-factory", "enemies/recipe-card"], hollow_mirror: ["The Late Reflection", "event-act3", "mirror"],
  // events of any act
  bottle: ["The Taffy-Sealed Letter", "event-act1", "gear/g30"], siren: ["The Siren's Toll", "sirens-outcrop", "enemies/siren-lead"], cyclops: ["The Cyclops's Hoard", "krabby-cove", "enemies/ev-cyclops"],
  gull: ["The Gambling Gull", "event-act1", "enemies/gull"], confection_yellow: ["A Confection in Yellow", "yonka-factory", "gear/gboss10"], wrong_candy: ["The Wrong Color", "oasis-camp", "events/wrong-color", false, ".622 .714"],
  gingerbread: ["More House Inside", "sweet-plaza", undefined, true], deep_choir: ["The Deep Choir", "fish-lecture-hall", "enemies/ev-herald"], dreaming_gumdrop: ["The Dreaming Gumdrop", "event-act2", "gear/gboss3"],
  sugarcoated_sign: ["The Sugarcoated Sign", "event-act3", "events/sigil", false, ".625 .93"],
  // crew memories
  pine: ["The Rock Candy Guard", "krabby-cove", "enemies/rock-brute"], christmas: ["Warm Sand", "oasis-camp", "gear/gb1"], sage: ["The Murmuring Fog", "sirens-outcrop", undefined, true],
  thistle_setup: ["The Smoking Crater", "krabby-cove", "events/crater", false, ".5 .94"], thistle_payoff: ["Something Is Ticking", "krabby-cove", "events/ticking", false, ".5 .94"], willow: ["A Glint on the Ridge", "oasis-camp"],
  belt: ["The Beat Below Deck", "scott-flagship"], riff: ["Steel on Steel", "sirens-outcrop", "gear/g7"], encore_setup: ["The Taffy Coast", "tentacle-whirlpool"], encore_payoff: ["The Echoes Sing", "tentacle-whirlpool"],
  harmony: ["Slightly Off-Key", "event-act1", "gear/g17"], amp_setup: ["A Charge in the Air", "event-act3"], amp_payoff: ["The Candy Storm", "sirens-outcrop", "enemies/mermaid"],
  pluto: ["Gunfire, No One There", "krabby-cove"], yeller_setup: ["A Scream Far Off", "event-act3"], yeller_payoff: ["The Scream Returns", "event-act3", "enemies/drowned-sailor"],
  lassie: ["Tracks to Nowhere", "event-act2"], cerberus: ["Past the Treeline", "oasis-camp", undefined, true], scrappy: ["A Tiny Whimper", "event-act1"],
};
const url = (p: string) => new URL(p, document.baseURI).href;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]!));
const hud = () => document.getElementById("hud-root")!;
const shield = (el: HTMLElement) => { for (const t of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"]) el.addEventListener(t, e => e.stopPropagation()); };
let litAct = 1;
let screen: HTMLElement | undefined, showing: Ev | undefined, scene: Scene = SCENES.bottle, resized: (() => void) | undefined;

const keyOf = (ev: Ev) => ev.actEvent || ev.effect || ev.crewData?.id || "";
function picture(captain: string, act: number): string {
  const [, place, who, dim, up] = scene;
  let subject = "";
  if (who === "mirror") subject = `<div class="sea-ev-mirror"><img src="${url(`art/oasis/${captain.toLowerCase()}.png`)}" alt=""></div>`;
  else if (/^(enemies|events)\//.test(who ?? "")) subject = `<div class="sea-ev-who"${up ? ` data-at="${up}"` : ""} ${who!.startsWith("events/") ? ' style="filter:none"' : ""} data-src="${url(`art/${who}/idle.png`)}"></div>`;
  else if (who) subject = `<img class="sea-ev-thing" src="${url(`art/${who}.png`)}" alt="">`;
  return `<div class="sea-ev-pic act${act} at-${place}"><img class="sea-ev-place${dim ? " dim" : ""}" src="${url(`art/arenas/${place}.png`)}" alt=""><i class="sea-ev-light"></i>${subject}</div>`;
}
/** Creature sheets are eight frames side by side; size one frame to the scene's own pixels. */
function placeCreature(): void {
  const who = screen?.querySelector<HTMLElement>(".sea-ev-who"); if (!who) return;
  const sheet = new Image();
  sheet.onload = () => {
    const pic = who.parentElement!, box = pic.clientHeight, at = who.dataset.at?.split(" ").map(Number);
    // The scene is 500 by 248 and fills the picture from 50% 60%, so a prop can be pinned to a spot in it at the scene's own pixel size.
    const cover = Math.max(pic.clientWidth / 500, box / 248), k = at ? cover : Math.min(box * .8 / sheet.naturalHeight, box / 248 * 1.05);
    if (at) {
      // Wide screens crop the scene hard, so slide the crop until the whole prop is in view.
      const seen = box / cover, foot = at[1] * 248, spare = 248 - seen;
      const top = Math.max(0, Math.min(spare, Math.max(foot + 5 - seen, Math.min(spare * .6, foot - sheet.naturalHeight - 3))));
      pic.querySelector<HTMLElement>(".sea-ev-place")!.style.objectPosition = `50% ${spare > .5 ? top / spare * 100 : 60}%`;
      who.style.left = `${(pic.clientWidth - 500 * cover) * .5 + at[0] * 500 * cover}px`; who.style.bottom = `${box - (foot - top) * cover}px`;
    }
    who.style.width = `${sheet.naturalWidth / 8 * k}px`; who.style.height = `${sheet.naturalHeight * k}px`;
    who.style.backgroundImage = `url("${sheet.src}")`;
  };
  sheet.src = who.dataset.src!;
}
const LOSS = /^-|^lose|^fight|^wakes|less|from now on|^it wakes/i, GAIN = /^\+|^gain|^heal|^choose|^earn|^remove/i;
function choice(id: string, label: string, lock?: string): string {
  const m = /^(.*?)\s*\(([^()]*)\)$/.exec(label), name = m ? m[1] : label;
  if (lock) return `<button class="sea-ev-choice" data-c="${id}" disabled><b>${esc(name)}</b><span><em class="bad">${esc(lock)}</em></span></button>`;
  const chips = m ? m[2].split(/[,/]\s*/).map(s => s.trim().replace(/^-/, "−")).map(s => `<em class="${LOSS.test(s.replace("−", "-")) ? "bad" : GAIN.test(s) ? "good" : ""}">${esc(s[0].toUpperCase() + s.slice(1))}</em>`).join("") : "";
  return `<button class="sea-ev-choice" data-c="${id}"><b>${esc(name)}</b>${chips ? `<span>${chips}</span>` : ""}</button>`;
}
function mount(html: string): HTMLElement {
  screen?.remove();
  screen = document.createElement("div"); screen.className = "sea-ev"; screen.innerHTML = html; shield(screen); hud().append(screen);
  placeCreature();
  if (!resized) { resized = placeCreature; window.addEventListener("resize", resized); }
  return screen;
}
export function showEvent(c: Ctx): void {
  if (screen && showing === c.ev) return;
  showing = c.ev; scene = SCENES[keyOf(c.ev)] || ["Something in the Water", `event-act${Math.min(3, c.act)}`];
  const el = mount(`${picture(c.captain, litAct = c.act)}<div class="sea-ev-body"><div class="sea-ev-purse"><i>♥ ${c.hp}/${c.maxHp}</i><i>${c.rubees} Rubees</i></div>
    <h1>${esc(scene[0])}</h1><p>${esc(c.ev.text)}</p><div class="sea-ev-choices">${choice("A", c.ev.choiceA, c.ev.lock?.A)}${choice("B", c.ev.choiceB, c.ev.lock?.B)}${c.ev.choiceC ? choice("C", c.ev.choiceC, c.ev.lock?.C) : ""}</div></div>`);
  let done = false;
  el.querySelectorAll<HTMLButtonElement>("[data-c]").forEach(b => { b.onclick = () => { if (done) return; done = true; c.choose(b.dataset.c as "A"); }; });
}
/** What came of it. The next screen is already waiting underneath. */
export function showEventEnding(text: string, captain: string): void {
  showing = undefined;
  const el = mount(`${picture(captain, litAct)}<div class="sea-ev-body end"><h1>${esc(scene[0])}</h1><p>${esc(text.replace(/−/g, "-"))}</p><div class="sea-ev-choices"><button class="sea-ev-choice go"><b>Continue</b></button></div></div>`);
  const go = el.querySelector<HTMLButtonElement>(".go")!; go.onclick = hideSeaEvent; go.focus({ preventScroll: true });
}
export function hideSeaEvent(): void { showing = undefined; screen?.remove(); screen = undefined; }
Object.assign(window as unknown as Record<string, unknown>, { showSeaEvent: showEvent, showSeaEventEnding: showEventEnding, hideSeaEvent });
