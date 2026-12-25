/** `art` is a picture in art/ui/icon; `n` is the number shown beside it. */
export interface CombatSymbol { art: string; n: string; label: string }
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
export function statusSymbols(status: Record<string, number | boolean> = {}, armored = false): CombatSymbol[] {
  const descriptions: Record<string, string> = {
    harden: "Harden: strengthens the enemy's defenses.", enflame: "Enflame: burning damage over time.",
    bleed: "Bleed: bleeding damage over time.", tire: "Tire: attacks are weakened.",
    daze: "Daze: disrupts actions.", rattled: "Rattled: cards cost more energy.",
    muted: "Muted: you can only play Common cards.", corrosion: "Corrosion: erodes defenses.",
    undertow: "Undertow: a tidal status effect.", noAttack: "Cannot attack.", noHeal: "Cannot heal.",
    noBlock: "Cannot gain Block.", energyDrain: "Energy drain: less energy next turn.",
    scent: "Scent: every 5 Scent marks this enemy.", marked: "Marked: the next hit on this enemy deals double damage."
  };
  const result = Object.entries(status).filter(([, value]) => !!value).map(([key, value]) => ({
    art: /^no/.test(key) ? "ban" : effects.find(([pattern]) => pattern.test(key))?.[1] || "special", n: typeof value === "number" ? String(value) : "",
    label: `${descriptions[key] || key}${typeof value === "number" ? ` (${value})` : ""}`
  }));
  if (armored) result.push({art: "block", n: "", label: "Armored: protected by armor."});
  return result;
}
export const iconUrl = (name: string) => new URL(`art/ui/icon/${name}.png`, document.baseURI).href;
export const symbolHtml = (list: CombatSymbol[]) => list.map(s => `<span class="sea-sym"><img src="${iconUrl(s.art)}" alt="">${s.n ? `<b>${s.n}</b>` : ""}</span>`).join("");
