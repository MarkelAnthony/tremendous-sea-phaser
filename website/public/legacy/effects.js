// Everything that is working on the captain right now besides the status icons, for the "What is affecting you" panel. Reads only.
window.seaEffects = () => {
  const c = G && G.combat, p = G && G.player, out = []; if (!c || !p) return out;
  const power = (on, card) => { if (on) out.push({kind:"power", card, n:on === true ? 1 : on}); };
  const now = (on, art, name, text) => { if (on) out.push({kind:"now", art, name, text}); };
  power(p.flameOnActive, "Fireball Candy - Flame On!"); power(p.cinderguardActive, "Fireball Candy - Cinderguard");
  power(c.emberFlurry, "Fireball Candy - Ember Flurry"); power(c.smokestack, "Fireball Candy - Smokestack");
  power(p.unbrokenFocusActive, "Unbroken Focus"); power(p.aboveTimeActive, "Above Time"); power(p.bloodFeudActive, "Four Sword Style - Blood Feud");
  power(c.popularDemand, "Popular Demand"); power(c.choreography, "Choreography"); power(c.packLeader, "Wolf Candy - Pack Leader");
  if (isRiley()){
    if (p.stance === "FourSword") now(true, "swords", "Four Swords", `Four Sword cards hit 50% harder, and each hit that hurts an enemy builds 1 Clarity.`);
    if (p.stance === "FistBlade") now(true, "swords", "Fist Blade", `Fist Blade cards are 50% stronger. Being attacked builds 1 Clarity, and each Clarity adds 1 to your max HP.`);
    if (p.stance === "Entropy") now(true, "clarity", "One With Entropy", `Entropy cards are 50% stronger and some cost HP. It ends after ${p.aboveTimeActive ? "2 Entropy cards" : "1 Entropy card"}, and all your Clarity is spent.`);
  }
  now(c.immovableCharge && c.immovableCharge.on, "block", "Negate", "The next attack against you does nothing. It fades when your next turn starts.");
  now(c.pendingRetaliate, "attack", "Retaliate", "The next enemy to attack you is hit back.");
  now(c.repeaterQueued, "attack", "Repeater Hand", "Your first Attack next turn hits twice.");
  now(c.repeaterReady, "attack", "Repeater Hand", "Your first Attack this turn hits twice.");
  now(c.nextEntropyCardDoubled, "clarity", "Amp's Feedback", "Your next Entropy card this turn deals double damage and costs double HP.");
  now(c.nextEntropyFree, "energy", "Free Entropy card", "Your next Entropy card costs 0 energy.");
  now(c.nextAttackDiscount, "energy", "Cheaper Attack", `Your next Attack this turn costs ${c.nextAttackDiscount} less energy.`);
  now(c.turnAttackBonus, "attack", "Attack bonus", `Your Attacks deal ${c.turnAttackBonus} more damage this turn.`);
  now(c.echoNext, "card", "Echo", c.echoNext > 1 ? `Your next card is Echoed ${c.echoNext} times.` : "Your next card is Echoed.");
  now(c.echoNextAttack, "card", "Echo", c.echoNextAttack > 1 ? `Your next Attack is Echoed ${c.echoNextAttack} times.` : "Your next Attack is Echoed.");
  now(p.fireDamageBonus, "enflame", "Fire bonus", `Your Fire cards deal ${p.fireDamageBonus} more damage for the rest of the fight.`);
  now(c.linedUp, "bullet", "Lined Up", "Your next Kill Shot is stronger.");
  now(p.signMarked, "enflame", "The sign's mark", `You accepted the Sugarcoated Sign's mark. Every fight starts with ${SIGN_MARK_ENFLAME} Enflame on you.`);
  return out;
};
