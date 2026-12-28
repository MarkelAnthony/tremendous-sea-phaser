/** `art` is a picture in art/ui/icon; `n` is the number shown beside it. */
export interface CombatSymbol { art: string; n: string; label: string; name?: string; text?: string }
const effects: [RegExp, string, string][] = [
  [/harden/i, "harden", "Harden"], [/block|armored/i, "block", "Block / armor"],
  [/bleed/i, "bleed", "Bleed"], [/fire|enflame|burn/i, "enflame", "Fire"],
  [/tire/i, "tire", "Tire"], [/daze/i, "daze", "Daze"], [/rattl/i, "rattled", "Rattled"],
  [/muted|mute/i, "muted", "Muted"], [/corrosion/i, "corrosion", "Corrosion"],
  [/scent/i, "scent", "Scent"], [/marked/i, "marked", "Marked"],
    [/undertow/i, "undertow", "Undertow"], [/stun/i, "stun", "Stun"],
  [/lock.*energy/i, "lock", "Energy lock"], [/drain|energyDrain/i, "drain", "Energy drain"],
  [/heal/i, "heal", "Healing"], [/steal.*rubee/i, "rubee", "Steal Rubees"],
  [/devour.*card|seize.*card|scrambl|curs/i, "card", "Card disruption"],
  [/silence|noAttack|noHeal|noBlock/i, "ban", "Silence / action restriction"],
  [/per card you play/i, "hush", "Hush: hits harder for every card you play this turn"],
  [/summon|schoolmate/i, "support", "Support"], [/wrath|becomes|huge dmg/i, "special", "Special attack"]
];
export function intentSymbols(text: string): CombatSymbol[] {
  const song = text.match(/Singing: .*?(\+\d+) damage/);
  if (song) return [{ art: "song", n: `Sings ${song[1]}`, label: "Song:" }];
  const symbols: CombatSymbol[] = [];
  const attack = /attack|strike|[1-9]\d* dmg|huge dmg/i.test(text);
  if (attack) {
    const amount = text.match(/(?:attack\s+|strike:\s*)(\d+(?:\+\d+)?)/i)?.[1] || text.match(/(\d+) dmg/i)?.[1] || "";
    const repeat = text.match(/x\d+/i)?.[0] || "";
    symbols.push({art: "attack", n: `${amount}${repeat ? ` ${repeat}` : ""}`.trim(), label: "Attack"});
  }
  effects.forEach(([pattern, art, label]) => { if (pattern.test(text)) symbols.push({art, n: "", label}); });
  if (!symbols.length) symbols.push({art: "special", n: "", label: "Special action"});
  // A lone plan that is not an attack gets its name, so nobody has to guess the picture.
  if (symbols.length === 1 && !attack) symbols[0].n = symbols[0].label.split(/ [/:]|:/)[0].replace(" action", "").replace("Card disruption", "Cards").replace("Silence", "Silence");
  return symbols;
}
const NAMES: Record<string, string> = { enflame: "Enflame", bleed: "Bleed", tire: "Tired", daze: "Dazed", rattled: "Rattled", stun: "Stunned", harden: "Harden", corrosion: "Corrosion", undertow: "Undertow",
  noAttack: "No attacking", noHeal: "No healing", noBlock: "No Block", energyDrain: "Energy drain", muted: "Muted", scent: "Scent", marked: "Marked" };
/** What each effect does, checked against engine.js. `mine` is the captain; otherwise an enemy. */
function explain(key: string, n: number, mine: boolean): string {
  const turns = (k: number) => k === 1 ? "this turn" : `for ${k} turns`, burn = Math.floor(n / 2);
  switch (key) {
    case "enflame": return mine ? `${burn ? `Burns you for ${burn} damage` : "Goes out"} when you end your turn, then drops by 1.` : `Burns for ${burn} damage at the start of the enemy's turn, then drops by 1. Some cards set it all off at once.`;
    case "bleed": return mine ? "You lose 1 HP when you end your turn, then it drops by 1." : `The next hit that hurts deals ${n} more damage and uses it up. Until then the enemy loses 1 HP a turn and 1 Bleed.`;
    case "tire": return mine ? `Your attacks deal half damage ${turns(n)}.` : `Its attacks deal half damage. It wears off by 1 each turn.`;
    case "daze": return `The next ${n === 1 ? "hit" : `${n} hits`} against ${mine ? "you deal" : "it deal"}${n === 1 ? "s" : ""} double damage. It drops by 1 each turn.`;
    case "rattled": return mine ? `Your cards cost 1 more energy ${turns(n)}.` : "It has lost its footing.";
    case "stun": return "It skips its next turn.";
    case "harden": return mine ? "" : `Its attacks deal ${n} more damage.`;
    case "corrosion": return mine ? `You lose ${n} HP when you end your turn, then it drops by 1.` : `It loses ${n} HP each turn, then it drops by 1.`;
    case "undertow": return "You lose 1 HP every turn until the fight ends.";
    case "noAttack": return "Your attacks deal no damage this turn.";
    case "noHeal": return "Nothing can heal you this turn.";
    case "noBlock": return "You cannot gain Block this turn.";
    case "energyDrain": return `You start your next turn with ${n} less energy.`;
    case "muted": return `You can only play Common cards ${turns(n)}.`;
    case "scent": return "At 5 Scent this enemy becomes Marked.";
    case "marked": return "The next hit against it deals double damage.";
  }
  return "";
}
export function statusSymbols(status: Record<string, number | boolean> = {}, armored = false, mine = false): CombatSymbol[] {
  const result = Object.entries(status).filter(([key, value]) => !!value && !!NAMES[key]).map(([key, value]) => {
    const n = typeof value === "number" ? value : 0, name = NAMES[key];
    return { art: /^no/.test(key) ? "ban" : effects.find(([pattern]) => pattern.test(key))?.[1] || "special", n: n ? String(n) : "", name, text: explain(key, n || 1, mine), label: `${name}${n ? ` ${n}` : ""}: ${explain(key, n || 1, mine)}` };
  });
  if (armored) result.push({art: "block", n: "", name: "Armored", text: "Bleed only bursts on every second hit.", label: "Armored: Bleed only bursts on every second hit."});
  return result;
}
export const iconUrl = (name: string) => new URL(`art/ui/icon/${name}.png`, document.baseURI).href;
export const symbolHtml = (list: CombatSymbol[]) => list.map(s => `<span class="sea-sym"><img src="${iconUrl(s.art)}" alt="">${s.n ? `<b>${s.n}</b>` : ""}</span>`).join("");
