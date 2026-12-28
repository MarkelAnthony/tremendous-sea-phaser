// ============ CARD HELPER ============
function C(id, name, cost, opts) {
  return Object.assign({ id, name, cost, dmg:0, dtype:null, enflame:0, bleed:0, block:0, heal:0,
    tire:0, daze:0, stun:false, healOnKill:false, selfDetonate:false, scaleBlockFromEnflame:false,
    fuelTheFire:false, bankedCoals:false, scorchKickCombo:false, furyConditional:false,
    haymakerCombo:false, detonateRate:0, energyGain:0, energyGainOnKill:0, draw:0, aoe:false, ignoresBlock:false,
    detonate:false, negate:false, cleanse:false,
    homeStance:null, locked:false, stanceSwitchTo:null, switchThreshold:0, stanceSwitchAlways:false,
    embraceChaos:false, hardenStrip:false, blockConditionalBonus:0, retaliateDmg:0, retaliateDtype:null,
    cleanseOnFullBlock:false, readIntent:false, bleedSecondTarget:false, generateClarityInEntropy:0,
    hpCost:0, hpCostElsewhereOnly:0, consumeClarityForDamage:0, consumeClarityForBlock:0, scaleWithClarity:false, hits:1, tireDuration:0, healFromFieldBleed:false,
    loadBullet:null, consumesBullets:0, autoLoadIfEmpty:null, setLinedUp:false, checksLinedUp:false, bonusMult:0,
    multiplyBullet:0, randomHits:0, hitDmg:0, overrideDtype:null,
    isClaw:false, fireSameTwice:false, dmgMult:0, secondaryMult:0, secondTargetEnflame:0, magicDrawCap:0,
    secondTargetFallbackSame:false, alwaysIgnoresBlock:false, linedUpStun:false, distributeAcrossEnemies:false, linedUpDmgBonus:0, healPctOfDamage:0,
    drawIfMagicLoaded:false, bonusIfMagicLoaded:0,
    requiresEmptyClip:false, fullMoonSweep:false, permanentHealBonus:0, permanentClipSizeBonus:0,
    fullMoonBonusDmgMult:0, fullMoonBonusHeal:0, fullMoonBonusBlock:0, fullMoonBonusStun:false, fullMoonBecomesClaw:false,
    dmgPerBulletLoaded:0, blockPerBulletLoaded:0, drawPerBulletLoadedCap:0, bonusIfClipEmpty:0, bonusIfTargetLowHp:0, exhaust:false, blockBonusIfClipEmpty:0, dazeSelf:false, bleedPerBulletLoaded:0, bonusBountyOnKill:0, drawPerEmptyClipSlot:0,
    selfEnflame:0, permanentFireDmgBonus:0, dmgFromOwnEnflame:0, blockFromOwnEnflame:0, detonateEnergyThreshold:0,
    delayedDetonateMult:0, detonateSpreadHalf:false, detonateReapplyAndAgain:0, requiresTargetEnflamed:false, enflameSpreadHalfIfPresent:false, reapplyOriginalEnflame:false, doubleDmgIfEnflamed:false,
    fireToMagicalPower:false, flameOnPower:false, cinderguardPower:false,
    doubleCashIn:false, costLessIfTargetBleeding:0, cashInSpreadHalf:false,
    retaliatePctOfBlock:0, blockPerHitBlockedThisCombat:0, dmgPerSwitchThisCombat:0, dmgPerSwitchCap:0,
    requiresSwitchedThisTurn:false, generateClarityFlat:0, bonusClarityOnNextSwitch:0,
    requiresMinClarity:0, consumeClarityMinForDamage:0, consumeClarityMinForBlock:0,
    unbrokenFocusPower:false, aboveTimePower:false, bloodFeudPower:false,
    forceRarity:null, doubleThenDetonate:false, doublesNextEntropyCard:false, repeatLastCard:false,
    blockGrantsClarityIfHit:0, loadRandomAfterFire:false, tireOnPlayRandomEnemy:false, consumesClarityCost:0,
    desc:"" }, opts || {});
}

// ============ BRANCH ============
const BRANCH_STARTER = [
  C("bfj1","Flame Jab",1,{dmg:5,dtype:"Fire",enflame:2,desc:"Deal 5 dmg. Apply 2 Enflame."}),
  C("bfj0","Flame Jab",1,{dmg:5,dtype:"Fire",enflame:2,desc:"Deal 5 dmg. Apply 2 Enflame."}),
  C("bcf1","Cinder Fist",1,{dmg:8,dtype:"Blunt",dmgMultIfEnflamed:1.5,desc:"Deal 8 dmg. 1.5x damage if the target has Enflame."}),
  C("bcf2","Cinder Fist",1,{dmg:8,dtype:"Blunt",dmgMultIfEnflamed:1.5,desc:"Deal 8 dmg. 1.5x damage if the target has Enflame."}),
  C("bres1","Branch's Resolve",1,{block:6,desc:"Gain 6 Block."}),
  C("bres2","Branch's Resolve",1,{block:6,desc:"Gain 6 Block."}),
  C("bres3","Branch's Resolve",1,{block:6,desc:"Gain 6 Block."}),
  C("bsb1","Slow Burn",0,{enflame:3,escalatingCost:1,desc:"Apply 3 Enflame. Costs 1 more each time you play a Slow Burn this turn."}),
  C("bsb2","Slow Burn",0,{enflame:3,escalatingCost:1,desc:"Apply 3 Enflame. Costs 1 more each time you play a Slow Burn this turn."}),
  C("bcc1","Charred Cross",2,{dmg:11,dtype:"Fire",enflame:2,desc:"Deal 11 dmg. Apply 2 Enflame."}),
];
const BRANCH_POOL = [
  C("bfj2","Flame Jab",1,{dmg:5,dtype:"Fire",enflame:2,desc:"Deal 5 dmg. Apply 2 Enflame."}),
  C("brb","Reckless Blaze",0,{dmg:10,dtype:"Fire",dazeSelf:true,desc:"Deal 10 dmg. The next attack against you deals double."}),
  C("bsk","Scorch Kick",2,{dmg:15,dtype:"Blunt",scorchKickCombo:true,desc:"Deal 15 dmg. Costs 0 if this is your 2nd Attack card played this turn."}),
  C("bbe","Blazing Edge",2,{dmg:13,dtype:"Slashing",enflame:3,desc:"Deal 13 dmg. Apply 3 Enflame."}),
  C("bdf","Dark Flame",2,{dmg:16,dtype:"Magical",detonate:true,desc:"Deal 16 dmg. Detonate Enflame (1x)."}),
  C("bsf","Solar Flare",2,{dmg:13,dtype:"Fire",stun:true,desc:"Deal 13 dmg. Stun if it penetrates Block."}),
  C("bpf","Phoenix Straight",1,{dmg:5,dtype:"Magical",enflame:2,heal:2,healOnKill:true,desc:"Deal 5 dmg. Apply 2 Enflame. Heal 2. If this kills, also heal = dmg dealt."}),
  C("bwb","Wraithfire Bolt",3,{dmg:28,dtype:"Magical",energyGainOnKill:3,desc:"Deal 28 dmg. Gain 3 energy if this kills the target."}),
  C("bwh","Wildfire Haymaker",3,{dmg:16,dtype:"Fire",enflame:3,aoe:true,haymakerCombo:true,desc:"Deal 16 dmg to ALL. Apply 3 Enflame. Costs 2 if Flame Jab + Charred Cross played last turn."}),
  C("bbf","Branch's Fury",2,{dmg:14,dtype:"Fire",furyConditional:true,desc:"Deal 14 dmg. If target has Enflame: +10 bonus dmg AND permanent +1 Fire damage for rest of combat."}),
  C("bffa","Fireball Candy - Fafnir",3,{dmg:20,dtype:"Fire",detonateRate:2,desc:"★ Deal 20 dmg. Detonate all Enflame on target for 2x stacks as bonus damage."}),
  C("bemb","Emberfy",1,{dmg:5,dtype:"Fire",enflame:3,desc:"Deal 5 dmg. Apply 3 Enflame."}),
  C("bwl","Wildfire Lash",1,{dmg:3,dtype:"Fire",enflame:3,aoe:true,desc:"Deal 3 dmg to ALL. Apply 3 Enflame. (Cheap AoE Enflame seed.)"}),
  C("bfs","Phoenix Fire Storm",3,{dmg:11,dtype:"Magical",enflame:3,aoe:true,healOnKill:true,desc:"Deal 11 dmg to ALL. Apply 3 Enflame to all. Heal HP = dmg dealt for each enemy killed by this hit."}),
  C("bfw","Fireball Candy - Wildfire",3,{dmg:16,dtype:"Fire",enflame:5,aoe:true,desc:"★ Deal 16 dmg to ALL. Apply 5 Enflame, no decay 2 turns."}),
  C("bdu","Draft Up",1,{draw:2,desc:"Draw 2 cards."}),
  C("bsr","Sage's Remedy",2,{heal:7,cleanse:true,desc:"Heal 7. Remove all debuffs."}),
  C("bsco","Sage's Corner",1,{heal:3,healIfAnyEnflamed:3,desc:"Heal 3. Heal 3 more if any enemy has Enflame."}),
  C("bbc","Banked Coals",1,{bankedCoals:true,desc:"Remove all Enflame from target. Gain Block = stacks removed. Draw a card if any were removed."}),
  C("bft","Fuel the Fire",1,{dtype:"Fire",fuelTheFire:true,desc:"Remove all Enflame from target. Gain 2 energy if any removed. Costs 0 next draw if 5+ removed."}),
  C("bcw","Cinderwall",1,{block:0,scaleBlockFromEnflame:true,desc:"Gain Block equal to total Enflame stacks on all enemies (no consume)."}),
  C("bab","Implode",2,{dtype:"Fire",enflame:14,selfDetonate:true,desc:"Apply 14 Enflame, then immediately detonate all current stacks on target for damage equal to the total."}),
  C("bfe","Fireball Candy - Eviscerate",3,{dmg:24,dtype:"Fire",detonate:true,aoe:true,desc:"★ Deal 24 to ALL + detonate Enflame."}),
  C("brcs","Rock Candy - Stoneskin",3,{negate:true,desc:"Negate the next attack this turn."}),
  C("bcd","Christmas Dinner",1,{energyGain:2,desc:"Gain 2 energy."}),
  // ===== Self-Enflame =====
  C("bfcbi","Fireball Candy - Blood Ignite",1,{selfEnflame:4,permanentFireDmgBonus:2,desc:"Apply 4 Enflame to yourself. Gain +2 permanent Fire damage for the rest of combat."}),
  C("bfcsn","Fireball Candy - Supernova",3,{dmg:20,dtype:"Fire",selfEnflame:5,aoe:true,desc:"Deal 20 dmg to ALL. Apply 5 Enflame to yourself."}),
  C("btfi","Fire Inside",1,{selfEnflame:3,draw:3,desc:"Apply 3 Enflame to yourself. Draw 3 cards."}),
  C("bbb","Branch Bomb",2,{dmgFromOwnEnflame:3,aoe:true,dtype:"Fire",desc:"Deal damage to ALL equal to 3x your own current Enflame stacks."}),
  C("bng","Nova Guard",1,{blockFromOwnEnflame:2,desc:"Gain Block equal to 2x your own current Enflame stacks."}),
  C("bfcmt","Fireball Candy - Megaton",3,{dmg:30,dtype:"Fire",selfEnflame:8,desc:"Deal 30 dmg. Apply 8 Enflame to yourself."}),
  C("ble","Living Ember",2,{dmg:16,dtype:"Fire",enflame:3,selfEnflame:3,desc:"Deal 16 dmg. Apply 3 Enflame to the target and to yourself."}),
  // ===== Detonate variety =====
  C("bbbomb","Burn Bomb",1,{dmg:0,dtype:"Fire",detonate:true,detonateEnergyThreshold:5,desc:"Detonate target's Enflame at 1x. Gain 1 energy if it detonates for 5+."}),
  C("bfc4t","Fireball Candy - C4 Trigger",2,{delayedDetonateMult:3,desc:"Marks the target. At the start of their next turn, all their current Enflame detonates at 3x instead of ticking normally."}),
  C("bhf","Hot Flash",1,{dmg:0,dtype:"Fire",detonate:true,detonateSpreadHalf:true,desc:"Detonate target's Enflame at 1x, then apply half that amount as fresh Enflame to a second random enemy."}),
  C("bfspin","Fire Spin",2,{dmg:0,dtype:"Fire",detonate:true,reapplyOriginalEnflame:true,desc:"Detonate target's Enflame (1x), then reapply the same amount as fresh Enflame."}),
  // ===== Enflame-as-control =====
  C("blsmoke","Lung Smoke",1,{dmg:5,dtype:"Fire",requiresTargetEnflamed:true,tire:1,desc:"Deal 5 dmg. If target has Enflame, also apply Tire."}),
  C("bwg","Wildfire Gambit",2,{dmg:11,dtype:"Fire",requiresTargetEnflamed:true,enflameSpreadHalfIfPresent:true,desc:"Deal 11 dmg. If target has Enflame, spread half of it to a second random enemy."}),
  C("bhh","Hot Hand",2,{dmg:13,dtype:"Fire",requiresTargetEnflamed:true,stun:true,desc:"Deal 13 dmg. If target has Enflame, also Stun."}),
  C("bsuf","Suffocate",2,{dmg:9,dtype:"Fire",requiresTargetEnflamed:true,daze:2,desc:"Deal 9 dmg. If target has Enflame, also apply 2 Daze stacks."}),
  // ===== Powers =====
  C("bfcpa","Fireball Candy - Phoenix Awakening",2,{fireToMagicalPower:true,heal:6,exhaust:true,forceRarity:"Rare",desc:"Heal 6 HP. Exhaust. Permanent: your Fire-typed cards deal Magical damage instead."}),
  C("bfcfo","Fireball Candy - Flame On!",2,{flameOnPower:true,exhaust:true,desc:"★ Exhaust. Permanent: enemy Enflame ticks deal bonus damage equal to your own current Enflame stacks."}),
  C("bfccg","Fireball Candy - Cinderguard",2,{cinderguardPower:true,exhaust:true,desc:"★ Exhaust. Permanent: at the start of each of your turns, gain Block equal to total current Enflame on all enemies."}),
  // ===== Plain fillers =====
  C("bthb","Thistle's Boom",2,{dmg:0,dtype:"Fire",doubleThenDetonate:true,forceRarity:"Djinn",desc:"★ Double the target's current Enflame stacks, then detonate the total."}),
  C("bwps","Willow's Prone Shot",2,{dmg:12,dtype:"Fire",ignoresBlock:true,forceRarity:"Rare",desc:"Deal 12 dmg, ignores Block."}),
  C("btwst","Bark Knuckles",2,{dmg:9,dtype:"Slashing",blockFromDamage:true,desc:"Deal 9 damage. Gain Block equal to the damage that gets through."}),
  C("bmwall","Shadowboxing",2,{dmg:10,dtype:"Magical",nextAttackDiscount:1,desc:"Deal 10 damage. Your next Attack this turn costs 1 less."}),
  // ===== Magical (Enchant-granting) =====
  C("bme2","Mystic Detonation",1,{dmg:0,dtype:"Magical",detonate:true,desc:"Detonate all Enflame on target for 1x. No base damage."}),
  C("bme3","Phoenix Ward",1,{block:5,heal:3,desc:"Gain 5 Block. Heal 3."}),
  C("bme4","Phantom Punch",2,{dmg:10,dtype:"Magical",ignoresBlock:true,twiceOnSurge:true,desc:"Deal 10 damage, ignoring Block. If this makes Enchant surge, it hits twice."}),
  C("bme5","Phoenix Cascade",2,{dmg:8,dtype:"Magical",aoe:true,detonate:true,healOnKill:true,desc:"Deal 8 dmg to ALL. Detonates Enflame (1x) on any that have it. Heals on kill."}),
  C("bme6","Phantom Volley",2,{dmg:4,dtype:"Magical",randomHits:3,enflame:1,desc:"3 random hits, 4 dmg each. Each hit applies 1 Enflame."}),
  C("bme7","Smoke Break",2,{dmg:9,dtype:"Magical",tireThenStun:true,desc:"Deal 9 damage and apply Tire. If the enemy is already Tired, Stun it instead."}),
  C("bme8","Phoenix Rebirth",3,{dmg:20,dtype:"Magical",healPctOfDamage:1.0,desc:"Deal 20 dmg. Heal 100% of damage dealt."}),
  C("bme9","Fireball Candy - Arcane Immolation",3,{dmg:13,dtype:"Magical",enflame:4,aoe:true,desc:"Deal 13 dmg to ALL. Apply 4 Enflame to all."}),
  C("bme10","Fireball Candy - Phoenix Reckoning",3,{dmg:14,dtype:"Magical",enflame:5,aoe:true,heal:6,desc:"★ Deal 14 dmg to ALL. Apply 5 (heavy) Enflame to all. Heal 6 HP."}),
  // ---- Jawbreaker Boxer (Blunt combo) ----
  C("bnsj","Sweet Jab",0,{dmg:3,dtype:"Blunt",comboDmg:2,desc:"Deal 3 dmg, +2 for each Attack already played this turn."}),
  C("bnjb","Jawbreaker",1,{dmg:7,dtype:"Blunt",dazeIfAttackN:3,desc:"Deal 7 dmg. If this is your 3rd+ Attack this turn, apply 1 Daze."}),
  C("bncl","Clinch",1,{dmg:4,dtype:"Blunt",block:4,nextAttackDiscount:1,desc:"Deal 4 dmg. Gain 4 Block. Your next Attack this turn costs 1 less."}),
  C("bnup","Uppercut",2,{dmg:10,dtype:"Blunt",comboDmg:4,desc:"Deal 10 dmg, +4 for each Attack already played this turn."}),
  C("bnrh","Repeater Hand",1,{block:8,repeaterHand:true,desc:"Gain 8 Block. Your first Attack next turn hits twice."}),
  C("bncm","Corner Man Thistle",1,{draw:2,turnAttackBonus:2,desc:"Draw 2. Your Attacks deal +2 dmg per hit this turn."}),
  C("bntm","Rock Candy - Tag Me In",2,{dmg:14,dtype:"Blunt",knockoutAt:3,desc:"Deal 14 dmg. If this is your 3rd+ Attack this turn, deal triple damage and Stun."}),
  C("bnef","Fireball Candy - Ember Flurry",2,{emberFlurryPower:true,exhaust:true,desc:"★ Exhaust. Permanent: every 3rd Attack you play each turn applies 3 Enflame to its target and refunds 1 energy."}),
  // ---- support for existing builds ----
  C("bnak","Arcane Kindling",1,{dmg:6,dtype:"Magical",enflame:1,desc:"Deal 6 dmg. Apply 1 Enflame."}),
  C("bnpf","Phoenix Feather",0,{dmg:3,dtype:"Magical",returnOnSurge:true,desc:"Deal 3 dmg. If this makes Enchant surge, return it to your hand."}),
  C("bnwc","Wraithfire Conduit",2,{dmg:8,dtype:"Magical",aoe:true,enchantPerEnemyHit:true,desc:"Deal 8 dmg to ALL. Gain 1 Enchant for each enemy hit."}),
  C("bnhc","Heat Check",1,{enflame:4,dtype:"Fire",heatCheck:6,desc:"Apply 4 Enflame. If the target already had 6+ Enflame, detonate it (1x)."}),
  C("bnhd","Heat Damage",1,{enflame:2,dtype:"Fire",aoe:true,tireIfEnflameAtLeast:5,desc:"Apply 2 Enflame to ALL. Enemies with 5+ Enflame are Tired."}),
  C("bnsc","Smog Cloud",2,{dtype:"Fire",smogCloud:true,needsTarget:true,desc:"If the target has 8+ Enflame, Stun it. Otherwise apply 4 Enflame."}),
  C("bnss","Fireball Candy - Smokestack",2,{smokestackPower:true,exhaust:true,desc:"★ Exhaust. Permanent: whenever you Stun, Tire or Daze an enemy, apply 3 Enflame to it."}),
];

// ============ RILEY ============
const RILEY_STARTER = [
  C("rbs1","Basic Slash",1,{dmg:4,dtype:"Slashing",bleed:2,homeStance:"FourSword",stanceSwitchTo:"FourSword",switchThreshold:0,desc:"Deal 4 dmg. Apply 2 Bleed. Switches you into Four Sword Style."}),
  C("rbs2","Basic Slash",1,{dmg:4,dtype:"Slashing",bleed:2,homeStance:"FourSword",stanceSwitchTo:"FourSword",switchThreshold:0,desc:"Deal 4 dmg. Apply 2 Bleed. Switches you into Four Sword Style."}),
  C("rbs3","Basic Slash",1,{dmg:4,dtype:"Slashing",bleed:2,homeStance:"FourSword",stanceSwitchTo:"FourSword",switchThreshold:0,desc:"Deal 4 dmg. Apply 2 Bleed. Switches you into Four Sword Style."}),
  C("rgu1","Guard Up",0,{block:6,homeStance:"FistBlade",stanceSwitchTo:"FourSword",switchThreshold:0,desc:"Gain 6 Block. Switches you into Four Sword Style."}),
  C("rbs4","Basic Slash",1,{dmg:4,dtype:"Slashing",bleed:2,homeStance:"FourSword",stanceSwitchTo:"FourSword",switchThreshold:0,desc:"Deal 4 dmg. Apply 2 Bleed. Switches you into Four Sword Style."}),
  C("rwf1","Whirlwind Focus",0,{stanceSwitchAlways:true,desc:"Switch to the other main stance (Four Sword <-> Fist Blade)."}),
  C("eclipse0","One With Entropy - Eclipse",2,{dmg:38,dtype:"Magical",homeStance:"Entropy",locked:true,hpCost:5,desc:"★🔒 Consume all Clarity. Deal 38+ dmg. Entropy-exclusive. Costs 5 HP."}),
  C("rfc1","Flicker Cut",0,{dmg:3,dtype:"Slashing",homeStance:"FourSword",desc:"Deal 3 dmg."}),
  C("rkr0","Knuckle Rap",1,{dmg:5,dtype:"Blunt",blockConditionalBonus:3,homeStance:"FistBlade",stanceSwitchTo:"FistBlade",switchThreshold:0,desc:"Deal 5 dmg (+3 if you have Block). Switches you into Fist Blade Style. Fist Blade's basic attack."}),
  C("rwf","Whirlwind Focus",0,{stanceSwitchAlways:true,desc:"Switch to the other main stance (Four Sword <-> Fist Blade)."}),
  C("rrs0","Read the Strike",1,{block:6,homeStance:"FistBlade",readIntent:true,desc:"Gain 6 Block. Double Block if enemy's telegraphed intent is an Attack."}),
];

const RILEY_POOL = [
  // ===== FOUR SWORD (flexible unless locked) =====
  C("res","Ember Slash",1,{dmg:6,dtype:"Fire",bleed:4,homeStance:"FourSword",desc:"Deal 6 Fire dmg. Apply 4 Bleed (off-type Slashing answer)."}),
  C("rcs","Crippling Strike",1,{dmg:7,dtype:"Slashing",stun:true,hardenStrip:true,homeStance:"FourSword",desc:"Deal 7 dmg. Stun if it penetrates Block. Remove 1 Harden if any."}),
  C("rpb","Purging Blade",1,{dmg:5,dtype:"Slashing",cleanse:true,homeStance:"FourSword",desc:"Deal 5 dmg. Remove Tire, Daze, and Enflame."}),
  C("rps2","Precision Strike",2,{dmg:14,alwaysClarity:true,dtype:"Slashing",stun:true,homeStance:"FourSword",desc:"Deal 14 dmg. Always generates Clarity, even if blocked. Stun if it penetrates Block."}),
  C("rbd","Blade Dance",2,{dmg:8,dtype:"Slashing",bleed:2,aoe:true,homeStance:"FourSword",desc:"Deal 8 to ALL. Apply 2 Bleed."}),
  C("row","Overwhelm",3,{dmg:24,dtype:"Slashing",ignoresBlock:true,homeStance:"FourSword",desc:"Deal 24 dmg, ignores Block."}),
  C("rrfb","Riff's Fifth Blade",2,{dmg:13,bonusClarityOnHit:1,dtype:"Slashing",homeStance:"FourSword",desc:"Deal 13 dmg. Generates 1 bonus Clarity when it lands."}),
  C("rfl","Riley's Flourish",2,{dmg:5,dtype:"Slashing",aoe:true,scaleWithClarity:true,homeStance:"FourSword",desc:"★ Deal 5 + current Clarity damage to ALL enemies (does not consume Clarity). Generates 1 Clarity per enemy hit."}),
  C("rfso","Four Swords As One",3,{dtype:"Slashing",consumeClarityForDamage:5,homeStance:"FourSword",desc:"★ Consume all Clarity. Deal 5x Clarity consumed as damage."}),
  C("rembr","Embrace the Chaos",4,{homeStance:"FourSword",embraceChaos:true,hpCost:3,desc:"Costs 3 HP. Switch to One With Entropy. Clarity unaffected."}),
  // LOCKED to Four Sword only
  C("rce","Consume the Edge",2,{dtype:"Slashing",bleed:3,bleedSecondTarget:true,consumeClarityForDamage:4,homeStance:"FourSword",locked:true,desc:"🔒 Consume all Clarity. Deal 4x Clarity consumed as damage. Apply 3 Bleed to a 2nd enemy."}),
  C("rff","Fourfold Fury",2,{dmg:4,dtype:"Slashing",bleed:2,hits:4,homeStance:"FourSword",locked:true,desc:"🔒 Deal 4 dmg, 4 separate hits. Apply 2 Bleed per hit. Bleed only cashes in on the final hit."}),
  C("rtb","Telekinetic Barrage",3,{dmg:7,dtype:"Slashing",bleed:2,hits:2,aoe:true,homeStance:"FourSword",locked:true,desc:"🔒 Deal 7 dmg to ALL, 2 separate hits each. Apply 2 Bleed per hit. Bleed only cashes in on the final hit."}),

  // ===== FIST BLADE (flexible unless locked) =====
  C("rkr","Knuckle Rap",1,{dmg:5,dtype:"Blunt",blockConditionalBonus:3,homeStance:"FistBlade",stanceSwitchTo:"FistBlade",switchThreshold:0,desc:"Deal 5 dmg (+3 if you have Block). Switches you into Fist Blade Style."}),
  C("rps","Parry Step",1,{block:6,homeStance:"FistBlade",desc:"Gain 6 Block. If hit, generate Clarity."}),
  C("rag","Arcane Guard",1,{block:5,retaliateDmg:3,retaliateDtype:"Magical",homeStance:"FistBlade",desc:"Gain 5 Block. If hit, deal 3 Magical dmg back."}),
  C("rrt","Retaliate",2,{block:8,retaliateDmg:5,retaliateDtype:"Blunt",homeStance:"FistBlade",desc:"Gain 8 Block. If hit, deal 5 Blunt dmg back."}),
  C("rog","Overwhelming Guard",3,{block:16,homeStance:"FistBlade",desc:"Gain 16 Block."}),
  C("rrb","Riley's Bulwark",2,{block:14,clarityHalfBlock:true,homeStance:"FistBlade",desc:"★ Gain 14 Block. Generates Clarity = half Block."}),
  C("rimm","Immovable",3,{negate:true,homeStance:"FistBlade",desc:"★ Negate the next attack this turn."}),
  C("rhl","Harmony's Lecture",1,{heal:7,cleanse:true,homeStance:"FistBlade",desc:"Heal 7 HP. Remove all debuffs."}),
  C("rctm","Clear the Mind",1,{block:5,cleanse:true,homeStance:"FistBlade",desc:"Remove Tire, Daze, and Enflame. Gain 5 Block."}),
  C("rsb","Second Breath",0,{energyGain:1,desc:"Gain 1 energy. (Stance-agnostic.)"}),
  // LOCKED to Fist Blade only
  C("rip","Iron Perimeter",2,{block:10,cleanseOnFullBlock:true,homeStance:"FistBlade",locked:true,desc:"🔒 Gain 10 Block. If it fully absorbs the hit, also cleanse 1 debuff."}),
  C("rcsh","Clarity's Shield",3,{consumeClarityForBlock:5,homeStance:"FistBlade",locked:true,desc:"🔒 Consume all Clarity. Gain Block = 5x Clarity consumed."}),

  // ===== ONE WITH ENTROPY (dual-mode: full in Entropy, halved elsewhere) =====
  C("ebe","Bleeding Edge",2,{dmg:10,dtype:"Slashing",bleed:4,homeStance:"Entropy",hpCostElsewhereOnly:3,desc:"Deal 10 dmg + 4 Bleed (20 dmg + 8 Bleed in Entropy). Costs 2, drops to 1 in Entropy. Free HP cost in Entropy; 3 HP elsewhere."}),
  C("etf","Twin Flame",2,{dmg:7,dtype:"Fire",hits:2,homeStance:"Entropy",hpCost:3,desc:"Deal 7 dmg, 2 separate hits (14 total; 28 in Entropy). Costs 2, drops to 1 in Entropy. Costs 3 HP."}),
  C("ecat","Cataclysm",3,{dmg:12,dtype:"Fire",aoe:true,homeStance:"Entropy",hpCost:3,desc:"Deal 12 Fire dmg to ALL (24 in Entropy). Costs 3, drops to 2 in Entropy. Costs 3 HP."}),
  C("emoc","Moment of Clarity",0,{generateClarityInEntropy:2,homeStance:"Entropy",hpCost:10,desc:"Generate 2 Clarity (the one Entropy exception, doesn't end Entropy). Costs 10 HP."}),
  C("encore","Encore for the Captain",1,{repeatLastCard:true,homeStance:"Entropy",forceRarity:"Djinn",desc:"★ Set your HP to 1. Remove all Clarity. Repeat the last card played this turn."}),
  C("eclipse","One With Entropy - Eclipse",2,{dmg:38,dtype:"Magical",homeStance:"Entropy",locked:true,hpCost:5,desc:"★🔒 Consume all Clarity. Deal 38+ dmg. Entropy-exclusive. Costs 5 HP."}),
  // ===== Magical (Enchant-granting, stance-neutral) =====
  C("rme1","Amp's Feedback",2,{doublesNextEntropyCard:true,consumesClarityCost:4,forceRarity:"Djinn",desc:"★ Costs 4 Clarity. Doubles the HP cost and damage of the next Entropy card played this turn."}),
  C("rme2","Phase Strike",1,{dmg:4,dtype:"Magical",ignoresBlock:true,desc:"Deal 4 dmg, ignores Block."}),
  C("rme3","Belt's Backup",2,{block:10,blockGrantsClarityIfHit:2,forceRarity:"Rare",desc:"Gain 10 Block. If hit while blocked, generate 2 Clarity."}),
  C("rme4","Arcane Barrage",2,{dmg:7,dtype:"Magical",bleed:1,aoe:true,desc:"Deal 7 dmg to ALL. Apply 1 Bleed to all."}),
  C("rme5","Chaos Bolt",2,{dmg:4,dtype:"Magical",randomHits:3,desc:"3 random hits, 4 dmg each."}),
  C("rme6","Arcane Focus",2,{dmg:14,dtype:"Magical",heal:3,desc:"Deal 14 dmg. Heal 3."}),
  C("rme7","Spectral Guard",2,{block:12,desc:"Gain 12 Block, full value regardless of stance."}),
  C("rme8","Piercing Truth",2,{dmg:12,dtype:"Magical",ignoresBlock:true,desc:"Deal 12 dmg, ignores Block."}),
  C("rme9","Arcane Reckoning",1,{dmg:3,dtype:"Magical",scaleWithClarity:true,desc:"Deal 3 + current Clarity as damage (reads, doesn't consume), unconditional regardless of stance."}),
  C("rme10","Convergence",3,{dmg:10,dtype:"Magical",aoe:true,desc:"★ Deal 10 dmg to ALL. Cashes in Bleed on every enemy hit for bonus damage."}),
  // ===== Bleed identity =====
  C("rfe","Fraying Edge",1,{dmg:0,bleed:6,dtype:"Slashing",desc:"Apply 6 Bleed. No direct damage. Pure setup."}),
  C("runr","Unraveling",2,{dmg:8,dtype:"Slashing",doubleCashIn:true,desc:"Deal 8 dmg. If this triggers a Bleed cash-in, the bonus is doubled."}),
  C("rcic","Clarity in Chaos",2,{dmg:9,dtype:"Slashing",costLessIfTargetBleeding:1,desc:"Deal 9 dmg. Costs 1 less if the target is already Bleeding."}),
  C("rcw","Cascading Wound",2,{dmg:8,dtype:"Slashing",bleed:2,cashInSpreadHalf:true,desc:"Deal 8 dmg. Apply 2 Bleed. On cash-in, half the cashed-in amount spreads as fresh Bleed to a second random enemy."}),
  // ===== Fist Blade identity =====
  C("rmr","Measured Response",2,{block:8,retaliatePctOfBlock:1.0,homeStance:"FistBlade",desc:"Gain 8 Block. If hit while Blocked, retaliate with your full current Block as damage."}),
  C("rush","Unshaken",2,{block:6,blockPerHitBlockedThisCombat:2,homeStance:"FistBlade",desc:"Gain 6 Block + 2 more per hit you've blocked so far this combat."}),
  // ===== Switch-triggered =====
  C("rmedge","Momentum's Edge",1,{dmg:5,dtype:"Slashing",dmgPerSwitchThisCombat:1,dmgPerSwitchCap:8,desc:"Deal 5 dmg + 1 per stance switch performed this combat (capped at +8)."}),
  C("rbf","Between Forms",2,{dmg:14,dtype:"Slashing",ignoresBlock:true,requiresSwitchedThisTurn:true,desc:"Playable only the same turn you've switched stances. Deal 14 dmg, ignores Block."}),
  C("rct","Clarity's Turn",0,{generateClarityFlat:1,bonusClarityOnNextSwitch:1,hpCost:5,desc:"Generate 1 Clarity. Your next stance switch this turn also generates 1 bonus Clarity. Costs 5 HP."}),
  // ===== Clarity-payoff =====
  C("rcritm","Critical Mass",3,{dtype:"Slashing",consumeClarityMinForDamage:4,requiresMinClarity:8,desc:"Requires 8+ Clarity. Consume all Clarity, deal 4x consumed as damage."}),
  C("rfbar","Focused Barrier",2,{consumeClarityMinForBlock:3,requiresMinClarity:8,desc:"Requires 8+ Clarity. Consume all Clarity, gain 3x consumed as Block."}),
  // ===== Powers =====
  C("rufoc","Unbroken Focus",3,{unbrokenFocusPower:true,exhaust:true,desc:"★ Exhaust. Permanent: generate Clarity in every stance. While active, the Entropy auto-trigger threshold rises to 12."}),
  C("rabtm","Above Time",3,{aboveTimePower:true,exhaust:true,desc:"★ Exhaust. Permanent: Entropy lasts 2 cards instead of ending after the first."}),
  C("rfsbf","Four Sword Style - Blood Feud",3,{bloodFeudPower:true,exhaust:true,homeStance:"FourSword",desc:"★ Exhaust. Permanent: all Bleed you apply is doubled; all other damage you deal is halved."}),
  // ---- Popular Demand (Echo) ----
  C("rnfc","Fan Chant",1,{dmg:6,dtype:"Slashing",homeStance:"FourSword",echoSelf:true,desc:"Deal 6 dmg. Add an Echo of this card to your hand. (Echo: free copy that Exhausts.)"}),
  C("rnlc","Lightstick Combo",0,{dmg:3,dtype:"Magical",aoe:true,desc:"Deal 3 dmg to ALL."}),
  C("rnbs","Belt's Bass Solo",1,{block:5,draw:1,drawIfEcho:1,homeStance:"FistBlade",desc:"Gain 5 Block. Draw 1. Draw 2 instead if you played an Echo this turn."}),
  C("rnhb","Harmony's Backtrack",1,{block:6,echoNext:1,desc:"Gain 6 Block. Echo the next card you play this turn."}),
  C("rnrr","Riff Release",2,{dmg:4,hits:3,dtype:"Slashing",homeStance:"FourSword",bonusHitsIfEcho:2,desc:"Deal 4 dmg, 3 hits. +2 hits if you played an Echo this turn."}),
  C("rna11","Amp to 11",2,{echoNextAttack:2,desc:"Your next Attack this turn is Echoed twice."}),
  C("rnsod","Sold Out Dates",3,{dmg:4,dtype:"Slashing",aoe:true,dmgPerCardThisTurn:true,desc:"Deal 4 dmg to ALL for each card played this turn (this one included)."}),
  C("rnpd","Popular Demand",3,{popularDemandPower:true,exhaust:true,desc:"★ Exhaust. Permanent: the first card you play each turn is Echoed."}),
  // ---- support for existing builds ----
  C("rnsb","Steady Breath",1,{block:5,clarityGain:1,homeStance:"FourSword",desc:"Gain 5 Block. Generate 1 Clarity."}),
  C("rnec","Edge of Clarity",1,{dmg:6,dtype:"Slashing",homeStance:"FourSword",clarityHalfBonus:true,desc:"Deal 6 dmg, +1 for every 2 Clarity (doesn't consume it)."}),
  C("rnss","Deep Cut",1,{dmg:5,dtype:"Slashing",bleed:3,desc:"Deal 5 dmg. Apply 3 Bleed."}),
  C("rnqc","Quick Change",0,{block:3,stanceSwitchAlways:true,desc:"Switch between Four Sword and Fist Blade. Gain 3 Block."}),
  C("rngh","Golden Hour",1,{hpCost:4,nextEntropyFree:true,desc:"Costs 4 HP. Your next Entropy card this combat costs 0."}),
  C("rncf","Crimson Finale",2,{dtype:"Slashing",crimsonFinale:true,needsTarget:true,desc:"Cash in the target's Bleed twice (deals double its Bleed, then removes it)."}),
  // ===== Drinking Bleed (2026-12-28): no home stance, so a stance never doubles the healing =====
  C("rvrn","Red Note",1,{dmg:4,dtype:"Slashing",drinkBleed:1,drinkCap:6,desc:"Deal 4 dmg. Heal 1 for each Bleed on the target, up to 6."}),
  C("rvhr","Harmony's Refrain",1,{drinkAllBleed:1,drinkCap:8,desc:"Heal 1 for each Bleed on all enemies, up to 8. The Bleed stays."}),
  C("rvcc","Curtain Call",2,{dmg:9,dtype:"Slashing",bleed:3,drinkBleed:1,drinkCap:10,desc:"Deal 9 dmg. Heal 1 for each Bleed on the target, up to 10. Then apply 3 Bleed."}),
  C("rnch","Choreography",1,{choreographyPower:true,exhaust:true,desc:"Exhaust. Permanent: whenever you switch stances, deal 1 dmg to a random enemy. Stacks if played again."}),
];

// ============ BRODERICK ============
const BRODERICK_STARTER = [
  C("bsc1","Savage Claw",1,{dmg:4,dtype:"Slashing",heal:2,bleed:1,isClaw:true,desc:"Deal 4 dmg. Heal 2. Apply 1 Bleed."}),
  C("bsc2","Savage Claw",1,{dmg:4,dtype:"Slashing",heal:2,bleed:1,isClaw:true,desc:"Deal 4 dmg. Heal 2. Apply 1 Bleed."}),
  C("bsc3","Savage Claw",1,{dmg:4,dtype:"Slashing",heal:2,bleed:1,isClaw:true,desc:"Deal 4 dmg. Heal 2. Apply 1 Bleed."}),
  C("blb1","Load Bullet",1,{loadBullet:"Plain",loadCount:2,desc:"Load 2 Plain bullets (4 dmg + 4 Block each when fired). Replaces the oldest if the clip is full."}),
  C("blbf1","Load Flame Bullet",1,{loadBullet:"Fire",loadCount:2,desc:"Load 2 Fire bullets (5 dmg + 1 Enflame each when fired). Replaces the oldest if the clip is full."}),
  C("brf1","Rifle Fire",1,{consumesBullets:1,autoLoadIfEmpty:"Plain",linedUpDmgBonus:0.5,desc:"Fire your last loaded bullet (+50% if Lined Up). Empty clip: loads a Plain bullet instead."}),
  C("brf2","Rifle Fire",1,{consumesBullets:1,autoLoadIfEmpty:"Plain",linedUpDmgBonus:0.5,desc:"Fire your last loaded bullet (+50% if Lined Up). Empty clip: loads a Plain bullet instead."}),
  C("bid1","Iron Discipline",1,{block:6,desc:"Gain 6 Block."}),
  C("bid2","Iron Discipline",1,{block:6,desc:"Gain 6 Block."}),
  C("bid3","Iron Discipline",1,{block:6,desc:"Gain 6 Block."}),
];
const BRODERICK_POOL = [
  C("bfm","Feral Maw",2,{dmg:13,dtype:"Slashing",heal:8,bleed:1,isClaw:true,desc:"Deal 13 dmg. Heal 8. Apply 1 Bleed."}),
  C("brc","Rending Claws",2,{dmg:7,dtype:"Slashing",hits:2,bleed:1,isClaw:true,desc:"Deal 7 dmg, 2 separate hits (14 total). Apply 1 Bleed per hit."}),
  C("bas","Wolf Barrage",3,{dmg:7,dtype:"Slashing",randomHits:4,bleed:1,isClaw:true,desc:"Deal 7 dmg, 4 random hits (28 total). Apply 1 Bleed per hit."}),
  C("bpo","Pounce",1,{dmg:6,dtype:"Slashing",bleed:3,isClaw:true,desc:"Deal 6 dmg. Apply 3 Bleed (heavy)."}),
  C("bca","Coordinated Assault",2,{dmg:13,dtype:"Slashing",daze:1,bleed:1,isClaw:true,desc:"Deal 13 dmg. Apply 1 Daze stack (your next hit on this target deals double). Apply 1 Bleed."}),
  C("bbd","Bite Down",2,{dmg:13,dtype:"Slashing",bleed:3,stun:true,isClaw:true,desc:"Deal 13 dmg. Apply 3 Bleed. Stun if it penetrates Block."}),
  C("bdt","Double Tap",1,{consumesBullets:1,fireSameTwice:true,stun:true,desc:"Fire your last bullet twice (dmg doubles, secondary effect once). Stun if it penetrates Block."}),
  C("bss","Snap Shot",1,{dmg:4,dtype:"Fire",enflame:2,detonate:true,desc:"Deal 4 dmg + 2 Enflame. Detonate if target already has Enflame."}),
  C("bef","Ember Fang",1,{dmg:7,dtype:"Fire",enflame:2,desc:"Deal 7 dmg. Apply 2 Enflame."}),
  C("bts","Trick Shot",1,{consumesBullets:1,secondTargetEnflame:2,secondTargetFallbackSame:true,desc:"Fire your last bullet at one enemy. A second enemy (or the same, if solo) gets 2 Enflame."}),
  C("blbm","Load Magic Bullet",1,{loadBullet:"Magic",loadCount:2,desc:"Load 2 Magic bullets (2 dmg + draw 1 each when fired). Replaces the oldest if the clip is full."}),
  C("blbf2","Load Flame Bullet",1,{loadBullet:"Fire",loadCount:2,desc:"Load 2 Fire bullets (5 dmg + 1 Enflame each when fired). Replaces the oldest if the clip is full."}),
  C("blbf3","Load Flame Bullet",1,{loadBullet:"Fire",loadCount:2,desc:"Load 2 Fire bullets (5 dmg + 1 Enflame each when fired). Replaces the oldest if the clip is full."}),
  C("bsa","Steady Aim",1,{loadBullet:"Fire",setLinedUp:true,desc:"Load a Fire bullet. Lines up your next shot. Rifle Fire +50% dmg, or Kill Shot costs 1 less and Stuns."}),
  C("bks","Kill Shot",2,{consumesBullets:1,checksLinedUp:true,bonusMult:1.5,alwaysIgnoresBlock:true,linedUpStun:true,bonusBountyOnKill:8,desc:"Fire your last bullet at 1.5x, ignoring Block. If Lined Up: costs 1 less and Stuns. Kills grant +8 Rubees."}),
  C("bbh","Bullet Hell",2,{consumesBullets:1,randomHits:4,hitDmg:3,desc:"Fire the most recent bullet as 4 random 3-dmg hits (its secondary effect applies once, capped)."}),
  C("bar","Alpha's Roar",3,{dmg:18,dtype:"Slashing",bleed:3,aoe:true,isClaw:true,desc:"★ Deal 18 to ALL. Apply 3 Bleed."}),
  C("bmd","Mag Dump",3,{consumesBullets:99,distributeAcrossEnemies:true,desc:"★ Fire every loaded bullet, each at a different enemy (up to 4)."}),
  C("bps","Prone Shot",3,{consumesBullets:1,dmgMult:5,secondaryMult:3,magicDrawCap:1,desc:"★ Fire your last bullet at 5x dmg, 3x secondary effect (Magic draw capped at 1)."}),
  C("yellerwall","Screaming Candy - Yeller's Wall",3,{block:20,tireOnPlayRandomEnemy:true,forceRarity:"Djinn",desc:"★ Gain 20 Block. Apply Tire to a random enemy."}),
  C("bfd","Field Dressing",1,{heal:7,cleanse:true,desc:"Heal 7. Remove 1 debuff."}),
  C("lassietk","Lassie's Toolkit",1,{draw:1,drawPerEmptyClipSlot:1,energyGain:1,forceRarity:"Rare",desc:"Draw 1 card, plus 1 more for each empty slot in your clip. Gain 1 energy."}),
  C("bmf","Moonlit Fury",2,{dmg:10,dtype:"Slashing",fullMoonBonusDmgMult:1.5,fullMoonBecomesClaw:true,desc:"Deal 10 dmg. If Full Moon is active: becomes a Claw attack and deals +50% damage."}),
  C("bsm","Silver Moon",3,{dmg:16,dtype:"Slashing",heal:5,healPerTargetBleed:1,desc:"Deal 16 dmg. Heal 5, plus 1 for each Bleed on the target."}),
  C("badr","Adrenaline",0,{energyGain:1,desc:"Gain 1 energy."}),
  C("bsw","Second Wind",1,{draw:2,desc:"Draw 2 cards."}),
  C("brf3","Rifle Fire",1,{consumesBullets:1,autoLoadIfEmpty:"Plain",linedUpDmgBonus:0.5,desc:"Fire your last loaded bullet (+50% if Lined Up). Empty clip: loads a Plain bullet instead."}),
  // ===== Magical (Enchant-granting, standalone) =====
  C("plutoshuffle","Pluto's Shuffle",1,{consumesBullets:1,autoLoadIfEmpty:"Plain",loadRandomAfterFire:true,forceRarity:"Uncommon",desc:"Fire the most recently loaded bullet. Then load a random bullet type into the clip."}),
  C("bme2","Ricochet Shot",1,{dmg:3,dtype:"Magical",randomHits:2,desc:"2 random hits, 3 dmg each."}),
  C("bme3","Ghost Load",1,{dmg:4,dtype:"Magical",drawIfMagicLoaded:true,desc:"Deal 4 dmg. Draws a card if a Magic bullet is currently loaded."}),
  C("bme4","Etherfall",2,{dmg:7,dtype:"Magical",enflame:1,aoe:true,desc:"Deal 7 dmg to ALL. Apply 1 Enflame to all."}),
  C("bme5","Arcane Takedown",2,{dmg:11,dtype:"Magical",stun:true,desc:"Deal 11 dmg. Stun if it penetrates Block."}),
  C("bme6","Spectral Rounds",2,{dmg:9,dtype:"Magical",ignoresBlock:true,desc:"Deal 9 dmg, ignores Block."}),
  C("bme7","Ether Charm",2,{dmg:8,dtype:"Magical",bonusIfMagicLoaded:5,desc:"Deal 8 dmg. If a Magic bullet is loaded, consumes it for +5 bonus dmg."}),
  C("bme8","Wraith Barrage",2,{dmg:3,dtype:"Magical",randomHits:4,desc:"4 random hits, 3 dmg each."}),
  C("bme9","Ether Storm",3,{dmg:12,dtype:"Magical",stun:true,aoe:true,desc:"★ Deal 12 dmg to ALL. Stun on each target it penetrates Block against."}),
  C("bme10","Ether Reckoning",3,{dmg:22,dtype:"Magical",energyGainOnKill:2,desc:"★ Deal 22 dmg. Gain 2 energy if this kills the target."}),
  // ===== Wolf Candy: Full Moon win-condition shift =====
  C("bwcfm","Wolf Candy - Full Moon",2,{requiresEmptyClip:true,fullMoonSweep:true,exhaust:true,desc:"★ Exhaust. Requires empty clip. Wolf form for the rest of the fight: heal 6, howl for 8 to all, every bullet card becomes Savage Claw, Claws +3 and heal every hit."}),
  C("bwcbb","Wolf Candy - Bloodlust Blessing",2,{permanentHealBonus:0.5,exhaust:true,desc:"★ Exhaust. Permanent: all healing you receive is increased by 50%."}),
  C("bem","Extended Mag",2,{permanentClipSizeBonus:2,exhaust:true,desc:"Exhaust. Permanent: max clip size increases from 4 to 6."}),
  // ===== Clip-scaling =====
  C("bwew","Well Equipped Wolf",1,{dmgPerBulletLoaded:2,bleedPerBulletLoaded:1,dtype:"Blunt",desc:"Deal 2 dmg per bullet currently loaded. Apply 1 Bleed per bullet loaded. Doesn't consume them."}),
  C("bfc","Full Chamber",1,{blockPerBulletLoaded:3,desc:"Gain 3 Block per bullet currently loaded (doesn't consume them)."}),
  C("bac","Ammo Cache",2,{drawPerBulletLoadedCap:3,desc:"Draw 1 card per bullet loaded, capped at 3 (doesn't consume them)."}),
  // ===== Full Moon payoffs =====
  C("blr","Lycan Round",2,{dmg:8,dtype:"Blunt",fullMoonBonusHeal:5,fullMoonBecomesClaw:true,desc:"Deal 8 dmg. If Full Moon: also heal 5 and count as a Claw attack."}),
  C("bww","Werewolf's Ward",2,{block:8,fullMoonBonusBlock:6,desc:"Gain 8 Block. If Full Moon: gain 14 total instead."}),
  C("bhs","Howling Strike",2,{dmg:9,dtype:"Blunt",fullMoonBonusStun:true,desc:"Deal 9 dmg. If Full Moon: also applies Stun."}),
  C("bwcli","Wolf Candy - Lycan Instinct",1,{dmg:5,dtype:"Slashing",isClaw:true,bonusIfClipEmpty:4,desc:"Deal 5 dmg. +4 bonus damage if your clip is currently empty."}),
  // ===== Plain fillers =====
  C("bbrace","Brace",2,{block:9,cleanse:true,desc:"Gain 9 Block. Remove 1 debuff."}),
  C("brb2","Rending Bite",2,{dmg:11,dtype:"Slashing",bleed:1,isClaw:true,desc:"Deal 11 dmg. Apply 1 Bleed."}),
  C("bsfin","Savage Finisher",3,{dmg:18,dtype:"Slashing",isClaw:true,bonusIfTargetLowHp:6,desc:"Deal 18 dmg. +6 bonus if target is below 30% HP."}),
  C("bwcec","Wolf Candy - Ember Claw",3,{dmg:20,dtype:"Slashing",enflame:3,isClaw:true,desc:"Deal 20 dmg. Apply 3 Enflame."}),
  // ===== Healing & Defense =====
  C("cerberusbite","Cerberus's Bite",2,{dmg:15,dtype:"Slashing",enflame:2,isClaw:true,forceRarity:"Rare",desc:"Deal 15 dmg. Apply 2 Enflame."}),
  C("bds","Defensive Stance",2,{block:10,blockBonusIfClipEmpty:4,desc:"Gain 10 Block. +4 more if your clip is currently empty."}),
  C("bwcsc","Scrappy's Second Chance",2,{dmg:8,dtype:"Slashing",heal:4,isClaw:true,desc:"Deal 8 dmg. Heal 4."}),
  C("bih","Iron Hide",2,{block:12,cleanse:true,desc:"Gain 12 Block. Remove 1 debuff."}),
  C("bfmed","Field Medic",2,{heal:12,desc:"Heal 12."}),
  C("brp","Retaliation Plating",2,{block:7,retaliateDmg:5,retaliateDtype:"Blunt",desc:"Gain 7 Block. If hit while Blocked, deal 5 dmg back."}),
  C("bwctf","Wolf Candy - Thick Fur",1,{block:6,fullMoonBonusBlock:4,desc:"Gain 6 Block. If Full Moon is active, gain 10 total instead."}),
  // ---- Pack Hunt (Scent) ----
  C("dnps","Pick Up the Scent",1,{scent:2,draw:1,needsTarget:true,desc:"Apply 2 Scent. Draw 1. (Every 5 Scent marks the enemy: the next hit on it deals double.)"}),
  C("dnab","Scrappy's Ankle Bite",0,{dmg:3,dtype:"Slashing",bleed:1,scent:1,crew:true,desc:"Deal 3 dmg. Apply 1 Bleed and 1 Scent."}),
  C("dnpf","Pluto's Fetch",1,{dmg:6,dtype:"Blunt",scent:1,fetch:true,crew:true,desc:"Deal 6 dmg. Apply 1 Scent. Return the last card in your discard pile to your hand."}),
  C("dnla","Lassie's Alarm",1,{block:7,scentAll:1,crew:true,desc:"Gain 7 Block. Apply 1 Scent to ALL enemies."}),
  C("dnct","Cerberus's Three Heads",2,{dmg:5,hits:3,dtype:"Fire",enflame:1,scent:1,isClaw:true,crew:true,desc:"Claw. Deal 5 dmg, 3 hits. Apply 1 Enflame per hit and 1 Scent."}),
  C("dnyh","Yeller's Howl",1,{tireScented:true,crew:true,desc:"Tire every enemy that has Scent."}),
  C("dnse","Sic 'Em",2,{dmg:6,dtype:"Slashing",sicEm:6,crew:true,desc:"★ Spend all Scent on the target. Deal 6 dmg, +6 per Scent spent."}),
  C("dnpl","Wolf Candy - Pack Leader",2,{packLeaderPower:true,exhaust:true,desc:"★ Exhaust. Permanent: whenever you play a crew card, apply 1 Scent to a random enemy and gain 2 Block."}),
  // ---- support for existing builds ----
  C("dngr","Gumball Rounds",1,{loadBullet:"Random",loadCount:3,desc:"Load 3 random bullets."}),
  C("dnls","Lucky Scope",1,{setLinedUpOnly:true,draw:1,desc:"Line up your next shot. Draw 1."}),
  C("dnsr","Spectral Reload",1,{dmg:5,dtype:"Magical",reloadBullet:"Magic",desc:"Deal 5 dmg. Load a Magic bullet."}),
  C("dnmr","Moonrise",1,{consumesBullets:99,distributeAcrossEnemies:true,drawIfClipEmptyAfter:1,desc:"Fire every loaded bullet, spread across enemies. Draw 1 if your clip is now empty."}),
  C("dnhm","Howl at the Moon",0,{requiresEmptyClip:true,energyGain:1,drawIfFullMoon:1,desc:"Requires an empty clip. Gain 1 energy. Draw 1 if Full Moon is active."}),
  C("dngp","Gachapon",2,{consumesBullets:99,blockPerPlainFired:2,desc:"Fire every loaded bullet at one target. Each Plain bullet also gives 2 Block."}),
  C("dnff","Feeding Frenzy",2,{dmg:6,hits:3,dtype:"Slashing",isClaw:true,healPerTargetBleed:1,desc:"Claw. Deal 6 dmg, 3 hits. Heal 1 for each Bleed on the target."}),
];

// Gear, reworked 2026-12-24 (see docs/gear/GEAR.md). Every item should change how you play, not add a few HP.
function loseMaxHpShare(p, share){
  p.maxHp = Math.max(1, Math.round(p.maxHp*(1-share))); p.hp = Math.min(p.hp, p.maxHp);
  if (p.baseMaxHp!==undefined) p.baseMaxHp = Math.max(1, Math.round(p.baseMaxHp*(1-share)));
}
const RELIC_POOL = [
  // ===== Common =====
  {id:"g7", name:"Chipped Cutlass", desc:"Your first attack each turn hits a second time for half damage.", rarity:"Common", hook:"cutlass"},
  {id:"g1", name:"Rusty Hook", desc:"If you end your turn with no Block, gain 5 Block.", rarity:"Common", hook:"rustyHook", val:5},
  {id:"g9", name:"Crab Shell Fragment", desc:"If you play no attacks on your turn, gain 8 Block.", rarity:"Common", hook:"crabShell", val:8},
  {id:"g14", name:"Moldy Hardtack", desc:"While you are below half HP, your attacks deal 3 more damage.", rarity:"Common", hook:"hardtack", val:3},
  {id:"g13", name:"Salted Twine", desc:"When your turn ends, the rightmost card in your hand stays there for your next turn.", rarity:"Common", hook:"saltedTwine"},
  {id:"g6", name:"Cursed Doubloon", desc:"The first debuff put on you each fight goes back to the enemy who sent it.", rarity:"Common", hook:"doubloon"},
  {id:"g15", name:"Fool's Gold Tooth", desc:"Win a fight within 3 turns to earn 15 extra Rubees.", rarity:"Common", hook:"goldTooth", val:15},
  // ===== Uncommon =====
  {id:"g23", name:"Moonstone Shard", desc:"Hitting a Stunned enemy in the back deals double damage.", rarity:"Uncommon", hook:"moonstone"},
  {id:"g12", name:"Bent Fishhook", desc:"When an enemy dies, its Enflame and Bleed jump to another enemy.", rarity:"Uncommon", hook:"fishhook"},
  {id:"g16", name:"Kraken's Signet Ring", desc:"Enemies with 2 or more different debuffs take 3 more damage from every hit.", rarity:"Uncommon", hook:"signetRing", val:3},
  {id:"g21", name:"Sharpened Focus", desc:"Every 3rd attack you play in a turn also applies 1 Daze.", rarity:"Uncommon", hook:"sharpenedFocus"},
  {id:"g26", name:"Void-Touched Pearl", desc:"The first time your hand is empty each turn, draw 2 cards.", rarity:"Uncommon", hook:"voidPearl"},
  {id:"g11", name:"Tidepool Marble", desc:"Every 3rd turn, gain 2 extra energy.", rarity:"Uncommon", hook:"tidepool", val:2},
  {id:"g19", name:"Snarled Netting", desc:"The first enemy to hit you each turn becomes Tired.", rarity:"Uncommon", hook:"netting"},
  {id:"g27", name:"Rotten Figurehead", desc:"The strongest enemy starts every fight Dazed and Tired.", rarity:"Uncommon", hook:"figurehead"},
  {id:"g17", name:"Hollow Conch", desc:"Enchant pays out at 4 stacks instead of 5, and also draws a card.", rarity:"Uncommon", hook:"conch"},
  {id:"g22", name:"Witch-Light Lantern", desc:"Bleed and Enflame you apply deal their first tick right away.", rarity:"Uncommon", hook:"instantFirstTick"},
  {id:"g18", name:"Sea Witch's Bead", desc:"The first time you would die, survive at 1 HP instead. The bead breaks when it saves you.", rarity:"Uncommon", hook:"deathSave"},
  {id:"g18b", name:"Broken Sea Witch's Bead", desc:"You start every fight with 2 Bleed.", rarity:"Common", hook:"brokenSeaWitchBead", hiddenFromDraft:true},
  // ===== Rare =====
  {id:"g20", name:"Cracked Hourglass", desc:"Every 4th card you play in a turn is free.", rarity:"Rare", hook:"crackedHourglass"},
  {id:"g5", name:"Frayed Knot", desc:"Up to 2 unspent energy carries over to your next turn.", rarity:"Rare", hook:"frayedKnot", val:2},
  {id:"g33", name:"Leviathan's Eye", desc:"Any enemy you leave below 12% HP dies at once.", rarity:"Rare", hook:"executeThreshold", val:0.12},
  {id:"g34", name:"Bloodmoon Shard", desc:"Bleed and Enflame deal half again as much damage each tick.", rarity:"Rare", hook:"tickDamageBonus", val:0.5},
  {id:"g30", name:"Kraken's Bargain", desc:"Gain 25% more max HP. Your first turn of every fight has 1 less energy.", rarity:"Rare", hook:"krakensBargain", apply:(p)=>{const bonus=Math.round(p.maxHp*0.25); p.maxHp+=bonus; p.hp+=bonus; if(p.baseMaxHp!==undefined) p.baseMaxHp+=bonus;}},
  {id:"g31", name:"Ferryman's Toll", desc:"Once per voyage, instead of dying, lose all your Rubees and survive at 25% of your max HP.", rarity:"Rare", hook:"ferrymanToll"},
  {id:"g36", name:"Honeydew Hammock", desc:"Resting at an Oasis heals 75% of your max HP instead of 50%.", rarity:"Rare", hook:"oasisHammock", val:0.75},
  // ===== Djinn =====
  {id:"g29", name:"Deep Licorice", desc:"Lose half your max HP. All your damage is doubled.", rarity:"Djinn", hook:"deepLicorice", apply:(p)=>loseMaxHpShare(p, 0.5)},
  {id:"g28", name:"Plunderer's Taffy", desc:"Every Elite you beat gives all your attacks 1 more damage for the rest of the voyage.", rarity:"Djinn", hook:"plunderersTaffy"},
  {id:"g32", name:"Sugarplum Sextant", desc:"Card and Gear rewards always offer 1 more choice.", rarity:"Djinn", hook:"abyssalCompass"},
  {id:"g37", name:"Djinn's Canteen", desc:"Resting at an Oasis heals you fully, and your next fight starts with 2 extra energy.", rarity:"Djinn", hook:"oasisFullEnergy"},
  // ===== Branch: Heat and burning =====
  {id:"gb4", name:"Flamebound Talon", desc:"You Overheat at 20 Heat instead of 30.", rarity:"Uncommon", hook:"flameTalon", captainOnly:"Branch"},
  {id:"gb1", name:"Djinn's Kindling", desc:"Whenever you Enflame yourself, the strongest enemy gets the same amount.", rarity:"Uncommon", hook:"djinnsKindling", captainOnly:"Branch"},
  {id:"gb3", name:"Phoenix Down Charm", desc:"Every card you Exhaust gives you 5 Heat.", rarity:"Rare", hook:"phoenixCharm", val:5, captainOnly:"Branch"},
  {id:"gb5", name:"Hotstreak Gumball", desc:"After Nova Mix Up, your next 2 punches are free.", rarity:"Djinn", hook:"hotstreak", captainOnly:"Branch"},
  {id:"gb2", name:"Marked Man's Ledger", desc:"Your first detonation each fight does not use up the Enflame.", rarity:"Djinn", hook:"markedLedger", captainOnly:"Branch"},
  // ===== Riley: switching and Clarity =====
  {id:"gr2", name:"Chaos-Bound Locket", desc:"Entering Entropy deals 8 damage to every enemy.", rarity:"Uncommon", hook:"chaosLocket", val:8, captainOnly:"Riley"},
  {id:"gr3", name:"Crimson Tally", desc:"When Bleed pays out, half of it spreads to another enemy.", rarity:"Uncommon", hook:"crimsonTally", captainOnly:"Riley"},
  {id:"gr5", name:"Fractured Hourglass", desc:"The first card you play after switching stances costs 1 less.", rarity:"Rare", hook:"fracturedHourglass", captainOnly:"Riley"},
  {id:"gr1", name:"Weaver's Thread", desc:"Every 3rd stance switch in a fight draws 2 cards.", rarity:"Djinn", hook:"weaversThread", captainOnly:"Riley"},
  {id:"gr4", name:"Clarity Bandana", desc:"You start every fight with 2 Clarity, and Clarity no longer fades.", rarity:"Djinn", hook:"clarityBandana", captainOnly:"Riley"},
  // ===== Broderick: bullets and the wolf =====
  {id:"gd4", name:"FireWolf Soul", desc:"Shooting an enemy that is already on fire loads a free plain bullet.", rarity:"Uncommon", hook:"fireWolf", captainOnly:"Broderick"},
  {id:"gd1", name:"Extra Clip", desc:"Your clip holds 2 more bullets, and you start every fight with 2 loaded.", rarity:"Rare", hook:"extraClip", captainOnly:"Broderick"},
  {id:"gd5", name:"Utility Jacket", desc:"Your first Load card each turn is free.", rarity:"Rare", hook:"utilityJacket", captainOnly:"Broderick"},
  {id:"gd2", name:"Pocket Moon", desc:"Adds Full Moon to your deck, and you can play it with bullets loaded. Whenever you turn into a wolf, they all fire.", rarity:"Djinn", hook:"pocketMoon", captainOnly:"Broderick", apply:()=>{ const c = BRODERICK_POOL.find(x=>x.fullMoonSweep); if (c && !G.deck.all.some(x=>x.id===c.id)){ G.deck.all.push({...c}); G.pool = G.pool.filter(x=>x.id!==c.id); } }},
  {id:"gd3", name:"Lycan Blood Wine", desc:"In wolf form, your first Savage Claw each turn is free.", rarity:"Djinn", hook:"lycanBloodWine", captainOnly:"Broderick"},
];
const BOSS_RELIC_POOL = [
  {id:"gboss1", name:"Sugarblood Crown", desc:"Your attacks deal 40% more damage. Lose 25% of your max HP.", rarity:"Djinn", hook:"sugarbloodCrown", apply:(p)=>loseMaxHpShare(p, 0.25)},
  {id:"gboss2", name:"Bittersweet Heart", desc:"Your attacks deal 1 more damage for every turn a fight has lasted. Healing is cut in half.", rarity:"Djinn", hook:"bittersweetHeart"},
  {id:"gboss3", name:"One Last Gumdrop", desc:"Once per fight, survive death with 25% of your HP. You start every fight Rattled for 2 turns.", rarity:"Djinn", hook:"oneLastGumdrop"},
  {id:"gboss4", name:"Bottomless Candy Bag", desc:"Draw 2 more cards and gain 1 more energy every turn. You can never gain Block.", rarity:"Djinn", hook:"bottomlessCandyBag"},
  {id:"gboss5", name:"Rock Candy Curse", desc:"Every debuff you apply is doubled. Every debuff put on you is doubled too.", rarity:"Djinn", hook:"rockCandyCurse"},
  {id:"gboss6", name:"Greedy Djinn's Jar", desc:"Triple all Bounty you earn. King in Green guards the shop, and you must beat him every time you visit.", rarity:"Djinn", hook:"greedyDjinnsJar"},
  {id:"gboss7", name:"Candy Corn Crown", desc:"Gain 2 extra energy every turn. Every fight costs you 7% of your max HP for good.", rarity:"Djinn", hook:"candyCornCrown"},
  {id:"gboss8", name:"Sugar Rush Satchel", desc:"Cards that Exhaust are free, and you gain 1 more energy every turn. You can only hold 4 cards.", rarity:"Djinn", hook:"sugarRushSatchel"},
  {id:"gboss9", name:"Wishing Gumball", desc:"Any enemy you leave below 25% HP dies at once. Lose 25% of your max HP.", rarity:"Djinn", hook:"wishingGumball", apply:(p)=>loseMaxHpShare(p, 0.25)},
  {id:"gboss10", name:"Two-Faced Toffee", desc:"Deal 50% more damage. Take 25% more damage.", rarity:"Djinn", hook:"twoFacedToffee"},
];
function applyRelicHooks(hookName, ctx){
  if (!G.player.relics) return;
  for (const r of G.player.relics){
    if (r.hook === hookName){
      switch(hookName){
        case "combatStartHeal": G.player.hp = Math.min(G.player.maxHp, G.player.hp + r.val); pushLogQuiet(`${r.name} heals ${r.val} HP.`); break;
        case "combatStartTire": { const alive = G.combat.enemies.filter(e=>e.alive); if(alive.length){ applyTire(alive[Math.floor(Math.random()*alive.length)]); pushLogQuiet(`${r.name} applies Tire.`);} break; }
        case "onKillHeal": G.player.hp = Math.min(G.player.maxHp, G.player.hp + r.val); break;
      }
    }
  }
}
function hasRelicHook(hookName){ return (G.player.relics||[]).some(r=>r.hook===hookName); }
function relicVal(hookName){ const r=(G.player.relics||[]).find(r=>r.hook===hookName); return r?r.val:0; }
function relicHookCount(hookName){ return (G.player.relics||[]).filter(r=>r.hook===hookName).length; }
const CAPTAINS = {
  Branch: { name:"Branch", maxHp:75, starter:BRANCH_STARTER, pool:BRANCH_POOL, candy:"Fireball Candy",
            trait:"Flame Body: first attacker each combat is Enflamed; heal 1 HP whenever an Enflamed enemy dies.",
            color:"var(--fire)" },
  Riley: { name:"Riley", maxHp:60, starter:RILEY_STARTER, pool:RILEY_POOL, candy:"No Candy (Clarity)",
            trait:"Honed Clarity: gain 1 Block whenever you switch stances (Four Sword, Fist Blade, or Entropy).",
            color:"var(--slash)" },
  Broderick: { name:"Broderick", maxHp:80, starter:BRODERICK_STARTER, pool:BRODERICK_POOL, candy:"Wolf Candy",
            trait:"Last Round: every 4th shot in a row deals double; any reload breaks the streak. Moonlight: 7 Claw attacks turn him wolf for 2 turns, once per fight (howl for 8 to all, Claws +3 and heal every hit). Lunar Longevity: heal 3 on your 2nd Claw attack each turn. Always Armed: load a Plain bullet when a turn starts with an empty clip.",
            color:"var(--blunt)" },
};

// ============ ENEMIES ============
function E(name, hp, atk, opts) {
  return Object.assign({ name, hp, atk, resist:{}, weak:{}, armored:false, tag:null, count:1 }, opts||{});
}
const ACT1_COMMONS = [
  E("Grunt Pirate",40,7,{weak:{Blunt:0.10}}),
  E("Reef Crab",34,6,{resist:{Slashing:0.20},weak:{Blunt:0.15},tag:"shield8"}),
  E("Squabbling Gull",18,5,{weak:{Fire:0.10},tag:"pair",count:2}),
  E("Sand Viper Fish",30,6,{tag:"tire_alt"}),
  E("Drowned Sailor",44,7,{resist:{Magical:0.10},tag:"harden_grow"}),
  E("Mermaid Enchantress",32,6,{tag:"daze_open"}),
  E("Bilge Crab Swarm",12,3,{resist:{Slashing:0.10},tag:"swarm3",count:3}),
];
const ACT1_ELITES = [
  E("Middle Class Merman",130,17,{tag:"burst_buff",bounty:32}),
  E("Rock Candy Brute",136,12,{resist:{Slashing:0.20},weak:{Blunt:0.15},tag:"shield25",bounty:35}),
  E("Reef Witch",124,14,{tag:"tire_atk_daze",bounty:30}),
  E("Iron-Hulled Coast Bandit",143,12,{tag:"sea_legs",bounty:28}),
  E("Drowned Choir",52,5,{tag:"trio_harden",count:3,bounty:25}),
  E("Anchor Brothers",91,8,{tag:"duo_block_share",count:2,bounty:26}),
];
const ACT1_BOSSES = [
  E("Failed Dread Pirate Scott",260,24,{tag:"rising_tide_boss",bounty:70}),
  E("Rejected Sirens",78,11,{tag:"trio_lowest_first",count:3,bounty:65}),
  E("Krabby Twins",117,12,{tag:"twins",count:2,bounty:65}),
];
const ACT2_COMMONS = [
  E("Scurvy Gum Marine",72,10,{weak:{Blunt:0.10}}),
  E("Taffy Tongue Spectre",70,9,{resist:{Magical:0.10},tag:"undertow_open"}),
  E("Gummy Bear Golem",78,9,{resist:{Slashing:0.10},tag:"harden_grow"}),
  E("Lobster Bisque Knight",72,9,{resist:{Slashing:0.25},weak:{Blunt:0.15},tag:"shield20"}),
  E("Chocolate Wraith",80,10,{tag:"corrosion"}),
  E("Deadly Kendo Mermaid",84,11,{tag:"bleed_applier"}),
  E("Flame Dolphins",30,5,{tag:"enflame_mutual",count:3}),
  E("Flying Fish Marine Unit",25,5,{weak:{Fire:0.10},tag:"flying",count:3}),
];
const ACT2_ELITES = [
  E("Sea Floor Boss Man",165,12,{tag:"undertow_open",bounty:30}),
  E("Gummy Worm Disciple",155,9,{resist:{Slashing:0.25,Fire:0.10},weak:{Blunt:0.15},tag:"shield25_corrosion",bounty:34}),
  E("Caramel Crust Soldier",168,12,{tag:"corrosion",bounty:34}),
  E("Nepo Baby Merman",82,7,{tag:"duo_harden_share",count:2,bounty:28}),
  E("Sour Zoina",165,11,{tag:"bleed_applier_rage",bounty:36}),
  E("Flying Fish Fathers",50,5,{tag:"flying",count:3,bounty:32}),
  E("Giant Inferno Shark",175,13,{tag:"enflame_mutual",bounty:40}),
];
const ACT2_BOSSES = [
  E("Admiral Aflam",300,18,{tag:"aflam",bounty:100}),
  E("University of Fish",80,7,{resist:{Slashing:0.25},weak:{Fire:0.10},tag:"uof",count:3,bounty:75}),
  E("Armored Tentacle",212,16,{resist:{Slashing:0.30,Fire:0.10},weak:{Blunt:0.15},armored:true,tag:"tentacle",bounty:85}),
];
const KING_IN_GREEN = E("King in Green",400,22,{tag:"king_in_green",bounty:120});
const ACT3_BOSSES = [
  E("Concept of Sweet",290,15,{tag:"concept_of_sweet",bounty:140}),
  E("Yellow Yonka",350,16,{tag:"yellow_yonka",bounty:150}),
  E("Hours That Pass",290,12,{tag:"hours_that_pass",bounty:160}),
  E("True Yonk's Shadow",370,16,{tag:"true_yonk_shadow",bounty:200}),
];
const ACT3_COMMONS = [
  E("Melting Smile",130,10,{tag:"corrosion"}),
  E("Sugarplum Eye",120,9,{tag:"daze_open"}),
  E("Wrong Number Nougat",130,9,{tag:"harden_grow"}),
  E("Static Gumdrop",125,10,{tag:"tire_alt"}),
  E("Please Stop Smiling",135,9,{tag:"shield25"}),
  E("Aftertaste",130,10,{tag:"enflame_mutual"}),
  E("Torn Recipe Card",125,10,{tag:"bleed_applier_rage"}),
  E("Too-Sweet Choir",66,7,{tag:"duo_harden_share",count:2}),
];
const ACT3_ELITES = [
  E("Silence Wearing a Smile",140,11,{tag:"muted_source",bounty:55}),
  E("Uncounted Veil",185,16,{tag:"uncounted_veil",bounty:58}),
  E("Wax-Sealed Choir",56,6,{tag:"wax_sealed_choir",count:3,bounty:60}),
  E("Unbounded Truth",140,8,{tag:"unbounded_truth",bounty:57}),
  E("Returnal Scion",160,13,{tag:"returnal_scion",bounty:62}),
  E("Djinnball Jar",150,12,{tag:"djinnball_jar",bounty:60}),
  E("Double Scoop",104,8,{tag:"double_scoop",bounty:55}),
  E("Appetite Concept",185,14,{tag:"appetite_concept",bounty:58}),
];

// ============ HAND-PICKED RARITY ============
// Rarity is a design choice, not a cost formula: Common = simple and efficient,
// Uncommon = a rider or build piece, Rare = a payoff, Djinn = build-defining power.
const RARITY_BY_CAPTAIN = {
  Branch: {
    Common:["Flame Jab","Emberfy","Wildfire Lash","Draft Up","Lung Smoke","Shadowboxing","Phoenix Ward","Sage's Corner","Sweet Jab","Jawbreaker","Clinch","Arcane Kindling","Heat Check"],
    Rare:["Phoenix Straight","Wraithfire Bolt","Wildfire Haymaker","Branch's Fury","Fireball Candy - Fafnir","Phoenix Fire Storm","Fireball Candy - Wildfire","Rock Candy - Stoneskin","Fireball Candy - Supernova","Fireball Candy - Megaton","Fireball Candy - C4 Trigger","Thistle's Boom","Willow's Prone Shot","Phoenix Rebirth","Fireball Candy - Arcane Immolation","Fireball Candy - Phoenix Reckoning","Rock Candy - Tag Me In","Wraithfire Conduit","Smog Cloud"],
    Djinn:["Fireball Candy - Eviscerate","Fireball Candy - Phoenix Awakening","Fireball Candy - Flame On!","Fireball Candy - Cinderguard","Fireball Candy - Ember Flurry","Fireball Candy - Smokestack"],
  },
  Riley: {
    Common:["Purging Blade","Red Note","Riff's Fifth Blade","Knuckle Rap","Parry Step","Arcane Guard","Clear the Mind","Phase Strike","Spectral Guard","Fraying Edge","Unshaken","Momentum's Edge","Fan Chant","Lightstick Combo","Belt's Bass Solo","Steady Breath","Edge of Clarity","Deep Cut","Quick Change"],
    Rare:["Overwhelm","Riley's Flourish","Four Swords As One","Embrace the Chaos","Consume the Edge","Fourfold Fury","Telekinetic Barrage","Riley's Bulwark","Immovable","Clarity's Shield","Cataclysm","Belt's Backup","Convergence","Critical Mass","Amp to 11","Sold Out Dates","Crimson Finale"],
    Djinn:["Encore for the Captain","One With Entropy - Eclipse","Amp's Feedback","Unbroken Focus","Above Time","Four Sword Style - Blood Feud","Popular Demand"],
  },
  Broderick: {
    Common:["Pounce","Snap Shot","Ember Fang","Load Magic Bullet","Load Flame Bullet","Steady Aim","Field Dressing","Second Wind","Rifle Fire","Ricochet Shot","Ghost Load","Wolf Candy - Lycan Instinct","Brace","Rending Bite","Defensive Stance","Scrappy's Second Chance","Pick Up the Scent","Scrappy's Ankle Bite","Pluto's Fetch","Gumball Rounds"],
    Rare:["Wolf Barrage","Alpha's Roar","Mag Dump","Prone Shot","Screaming Candy - Yeller's Wall","Lassie's Toolkit","Silver Moon","Ether Storm","Ether Reckoning","Savage Finisher","Wolf Candy - Ember Claw","Cerberus's Bite","Sic 'Em","Gachapon","Feeding Frenzy"],
    Djinn:["Wolf Candy - Full Moon","Wolf Candy - Bloodlust Blessing","Extended Mag","Wolf Candy - Pack Leader"],
  },
};
(function applyRarity(){
  const pools = {Branch:BRANCH_POOL, Riley:RILEY_POOL, Broderick:BRODERICK_POOL};
  // Starter cards count as Common (so Muted never locks your basics) unless they are hand-picked higher.
  const starters = {Branch:BRANCH_STARTER, Riley:RILEY_STARTER, Broderick:BRODERICK_STARTER};
  for (const cap of Object.keys(starters)) for (const c of starters[cap]){
    c.forceRarity = ["Rare","Djinn"].find(t => RARITY_BY_CAPTAIN[cap][t].includes(c.name)) || "Common";
  }
  for (const cap of Object.keys(pools)){
    const map = RARITY_BY_CAPTAIN[cap];
    for (const c of pools[cap]){
      let r = "Uncommon";
      for (const tier of ["Common","Rare","Djinn"]) if (map[tier].includes(c.name)) r = tier;
      c.forceRarity = r;
      if (cap === "Broderick" && /^(Pluto|Scrappy|Lassie|Cerberus)|Yeller/.test(c.name)) c.crew = true;
    }
  }
})();
