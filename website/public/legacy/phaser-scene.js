// ============================================================
// PHASER RENDERING LAYER
// This file is the ONLY place that knows about Phaser. Every rule,
// every card, every enemy AI pattern lives untouched in data.js /
// engine.js / ui.js exactly as built all session. We reuse ui.js's
// full orchestration (playCard, endTurn, resolveEnemyPhase, shop
// logic, event logic, Gear hooks — all of it) by simply REDEFINING
// what render() does: instead of writing HTML, it now syncs a
// Phaser scene and plays animations for whatever changed.
// ============================================================

const PALETTE = {
  bg: 0x081c29, panel: 0x153c4b, accent: 0xf0c575,
  hp: 0x6fbf6f, enemyHp: 0xd9534f, block: 0x7ea6c9, text: 0xeef3f7, dim: 0x93a6b8,
  captain: { Branch: 0xd9534f, Riley: 0x7ea6c9, Broderick: 0xc9962c },
};

// Damage type a card will deal right now (Phoenix Awakening turns Fire into Magical;
// Broderick's bullet cards take the type of the bullet they will fire).
function cardDtype(card){
  if (!card) return "";
  if (!card.dtype && typeof isBroderick==="function" && isBroderick() && /Fire (your|the|every)|bullet/i.test(card.desc||"") && /Fire (your|the|every)|Bullet Hell|Double Tap|Trick Shot/i.test((card.desc||"")+" "+card.name)){
    if (card.consumesBullets >= 99 || card.loadBullet === "Random") return "Bullet";
    const clip = G.combat && G.player.clip;
    if (clip && clip.length){ const t = clip[clip.length-1]; return t==="Fire"?"Fire":t==="Magic"?"Magical":"Blunt"; }
    return "Bullet";
  }
  if (!card.dtype) return "";
  if (typeof isBranch==="function" && isBranch() && G.player.fireToMagical && card.dtype==="Fire") return "Magical";
  return card.dtype;
}
window.cardDtype = cardDtype;
// In wolf form Claw cards hit harder and heal every hit, so their text shows the real numbers.
function novaShown(card){ return G.combat && typeof isBranch==="function" && isBranch() && G.combat.novaReady && typeof isNovaPunch==="function" && isNovaPunch(card); }
function cardDisplayName(card){ return novaShown(card) ? "Nova Mix Up" : card.name; }
window.cardDisplayName = cardDisplayName;
function cardDisplayDesc(card){
  const desc = card.desc || "";
  if (novaShown(card)) return `☀ ${card.name}, supercharged: +${NOVA_BONUS} dmg plus ${NOVA_ENFLAME_MULT}x the target's Enflame (used up). ${desc}`;
  if (!G.combat || typeof isBroderick !== "function" || !isBroderick() || !G.player.fullMoonActive || typeof isClawCard !== "function" || !isClawCard(card)) return desc;
  const bonus = (typeof WOLF_CLAW_BONUS === "number") ? WOLF_CLAW_BONUS : 3;
  const mult = card.fullMoonBonusDmgMult || 1;
  let out = desc.replace(/\s*If Full Moon[^.]*\.?/i, "").trim();
  let done = false;
  out = out.replace(/Deal (\d+) dmg/, (m, n) => { done = true; return `Deal ${Math.round(+n * mult) + bonus} dmg`; });
  if (!done && card.dmg) out = `Deal ${Math.round(card.dmg * mult) + bonus} dmg. ` + out;
  const heals = (typeof WOLF_HEAL_EVERY_HIT === "undefined" || WOLF_HEAL_EVERY_HIT);
  return out + (heals ? " Wolf: heal 3 on every hit." : "");
}
window.cardDisplayDesc = cardDisplayDesc;
function stripTags(html){
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function rarityBadgeChar(rarity){
  return {Common:"C", Uncommon:"U", Rare:"R", Djinn:"★"}[rarity] || "C";
}
function rarityColor(rarity){
  return {Common:"#9a9a9a", Uncommon:"#3b9bd6", Rare:"#c9962c", Djinn:"#b83bd6"}[rarity] || "#9a9a9a";
}
const STATUS_COLORS = {
  enflame:"#ff8c42", bleed:"#e5484d", tire:"#9b8cff", daze:"#f4d35e", rattled:"#f4d35e",
  muted:"#8fa3b3", harden:"#7ea6c9", corrosion:"#6bbf6b", undertow:"#4fb3d9",
  noAttack:"#ff6b6b", noHeal:"#ff6b6b", noBlock:"#ff6b6b", energyDrain:"#e8a33d", armored:"#7ea6c9",
};
function statusChipList(c){
  const s = c.status; const chips = [];
  if (s.enflame) chips.push(["🔥"+s.enflame, STATUS_COLORS.enflame]);
  if (s.bleed) chips.push(["🩸"+s.bleed, STATUS_COLORS.bleed]);
  if (s.tire) chips.push(["🌀Tire", STATUS_COLORS.tire]);
  if (s.daze) chips.push(["⚡Daze x"+s.daze, STATUS_COLORS.daze]);
  if (s.rattled) chips.push(["😵Rattled", STATUS_COLORS.rattled]);
  if (s.muted) chips.push(["🔇Muted x"+s.muted, STATUS_COLORS.muted]);
  if (s.harden) chips.push(["📈"+s.harden, STATUS_COLORS.harden]);
  if (s.corrosion) chips.push(["☠️"+s.corrosion, STATUS_COLORS.corrosion]);
  if (s.undertow) chips.push(["🌊Undertow", STATUS_COLORS.undertow]);
  if (s.scent) chips.push(["🐾"+s.scent, "#d9a066"]);
  if (s.marked) chips.push(["🎯Marked", "#ffc46b"]);
  if (s.noAttack) chips.push(["🚫⚔️", STATUS_COLORS.noAttack]);
  if (s.noHeal) chips.push(["🚫❤️", STATUS_COLORS.noHeal]);
  if (s.noBlock) chips.push(["🚫🛡️", STATUS_COLORS.noBlock]);
  if (s.energyDrain) chips.push(["🌀-"+s.energyDrain+"⚡next", STATUS_COLORS.energyDrain]);
  if (c.armored) chips.push(["🛡️Armored", STATUS_COLORS.armored]);
  return chips;
}

class MainScene extends Phaser.Scene {
  constructor(){ super("MainScene"); }

  preload(){
    window.preloadSeaCaptain(this); window.preloadSeaEnemies?.(this);
    this.load.image("nova-dragon", "art/fx/nova-dragon.png");
    // Gear icons (one 48px pixel icon per item).
    const gear = [...(typeof RELIC_POOL !== "undefined" ? RELIC_POOL : []), ...(typeof BOSS_RELIC_POOL !== "undefined" ? BOSS_RELIC_POOL : [])];
    for (const r of gear) this.load.image("gear-" + r.id, new URL("art/gear/" + r.id + ".png", document.baseURI).href);
  }

  makeBar(x, y, w, h, pct, fillColor, bgColor){
    bgColor = bgColor !== undefined ? bgColor : 0x1a2733;
    const container = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, w, h, bgColor).setStrokeStyle(1, 0x334455);
    const fillW = Math.max(0, Math.min(1, pct)) * w;
    const fill = this.add.rectangle(-w/2 + fillW/2, 0, fillW, h, fillColor);
    container.add([bg, fill]);
    container.barW = w; container.barFill = fill;
    return container;
  }

  // Each name stays inside its own enemy's space: it wraps to two lines, then shrinks. Larger on an upright phone.
  fitEnemyName(label){
    const phone = document.body.classList.contains("sea-tall-battle"), room = Math.min(170, label.getData("spacing") - 10);
    const key = `${phone}|${label.text}`;
    if (label.getData("fitKey") === key) return;
    label.setData("fitKey", key).setOrigin(0.5, 1).setY(label.getData("bottom") + (phone ? 10 : 0)).setWordWrapWidth(room);
    if (phone) label.setStroke("#0b1420", 5);
    for (let size = phone ? 22 : 17; size >= 9; size--){
      label.setFontSize(size);
      if (label.width <= room + 6 && label.getWrappedText(label.text).length <= 2) break;
    }
  }

  updateBar(barContainer, pct, fillColor){
    const w = barContainer.barW;
    const fillW = Math.max(0, Math.min(1, pct)) * w;
    barContainer.barFill.width = fillW;
    barContainer.barFill.x = -w/2 + fillW/2;
    if (fillColor !== undefined) barContainer.barFill.setFillStyle(fillColor);
  }

  // lays out small colored status badges in a wrapping row, centered under x/y, returns total height used
  layoutStatusChips(container, chips, centerX, startY, maxWidth){
    let cx = centerX - maxWidth/2, cy = startY, rowH = 16;
    for (const [label, color] of chips){
      const t = this.add.text(0, 0, label, {fontFamily:"sans-serif", fontSize:11, fontStyle:"bold", color}).setOrigin(0, 0);
      const w = t.width + 10;
      if (cx + w > centerX + maxWidth/2){ cx = centerX - maxWidth/2; cy += rowH; }
      t.setPosition(cx, cy);
      container.add(t);
      cx += w;
    }
    return cy + rowH - startY;
  }

  create(){
    this.cameras.main.setBackgroundColor(PALETTE.bg);
    this.uiRoot = this.add.container(0, 0);
    this.enemySprites = {}; // id-keyed, so we can diff/reuse across renders
    this.prevSnapshot = null;

    // Redefine the global render() — everything else in ui.js is untouched.
    const scene = this;
    render = function(){
      if (window.seaResolvingVictory) return;
      try {
        window.seaLog?.watch();
        if (G && !G.over) saveGame();
        if (G && G.over) clearSave();
        // Resolve combat immediately, but keep the finishing hit on screen until
        // its actual clip completes. Never rebuild/destroy its sprite mid-strike.
        const captainBusy = () => scene.playerBody?.active && (scene.playerBody.getData?.("clarityAttackPlaying") || scene.playerBody.getData?.("contactReviewCancel") || scene.playerBody.getData?.("phase1BranchCancel"));
        const bossDeathAhead = G?.combat?.over && G.combat.win && !scene.bossDeathShown && window.seaHasCustomDeath?.(G.combat.enemies);
        if (G?.combat?.over && !scene.victoryWaitDone && scene.playerBody?.active && (captainBusy() || bossDeathAhead)) {
          if (bossDeathAhead) scene.bossDeathShown = true;
          if (!scene.finishingAttackPending) {
            scene.finishingAttackPending = true;
            scene.updateCombatDisplay(true);
            const disableControls = (object) => {
              if (object.input) object.disableInteractive();
              if (Array.isArray(object.list)) object.list.forEach(disableControls);
            };
            disableControls(scene.uiRoot);
            // Watchdog: whatever an animation does, the victory must never be held back for good.
            const waitStarted = Date.now();
            const giveUp = () => Date.now() - waitStarted > 7000;
            let finished = false;
            const proceed = () => {
              if (finished) return; finished = true;
              scene.time.delayedCall(150, () => { scene.finishingAttackPending = false; scene.victoryWaitDone = true; render(); });
            };
            setTimeout(() => { if (!finished && scene.finishingAttackPending) { finished = true; scene.finishingAttackPending = false; scene.victoryWaitDone = true; render(); } }, 9000);
            const waitForSequence = () => {
              // A healing/block follow-up may start on the same completion event.
              scene.time.delayedCall(30, () => {
                if (finished) return;
                if (captainBusy() && !giveUp()) {
                  scene.playerBody.once(Phaser.Animations.Events.ANIMATION_COMPLETE, waitForSequence);
                  scene.time.delayedCall(1500, waitForSequence);   // in case the clip never reports completion
                  return;
                }
                // A boss's own death animation plays out before the victory screen.
                if (window.seaDeathPending?.() && !giveUp()) { scene.time.delayedCall(100, waitForSequence); return; }
                proceed();
              });
            };
            if (captainBusy()) scene.playerBody.once(Phaser.Animations.Events.ANIMATION_COMPLETE, waitForSequence);
            else waitForSequence();
          }
          return;
        }
        if (scene.finishingAttackPending) return;
        if (!G || !G.combat || G.combat.over) scene.combatBuilt = false;
        scene.syncFromState();
      } catch(err){
        scene.showFatalError(err);
      }
    };

    render();
    window.gameReady = true;
  }

  showFatalError(err){
    this.clearRoot();
    this.uiRoot.add(this.add.text(500, 200, "⚠️ Something went wrong", {fontFamily:"sans-serif", fontSize:22, color:"#ff6b6b"}).setOrigin(0.5));
    this.uiRoot.add(this.add.text(500, 250, String(err && err.message || err), {fontFamily:"sans-serif", fontSize:13, color:"#eef3f7", wordWrap:{width:700}, align:"center"}).setOrigin(0.5, 0));
    console.error(err);
  }

  clearRoot(enemyNames){
    if (window.hideGearPick) window.hideGearPick();
    if (window.hideShop) window.hideShop();
    if (window.hideTitle) window.hideTitle();
    window.hideSeaMenu?.();
    window.hideGearTip?.();
    this.uiRoot.removeAll(true);
    this.enemySprites = {};
    window.decorateSeaScreen(this, this.uiRoot, G?.captainKey, enemyNames);
  }

  // ---- top-level dispatch, mirrors the old renderX() functions in ui.js ----
  syncFromState(){
    window.hideSeaChart();
    window.setSeaPause?.(G && !G.over ? () => G && !G.over ? {cards:G.deck.all, rarity:cardRarity, captain:G.captainKey, act:G.act||1, toTitle:()=>{ saveGame(); G = null; render(); }, abandon:()=>restart()} : null : null);
    if (!G){ window.hideSeaVictory(); this.drawCaptainSelect(); return; }
    if (G.pendingVictory){
      this.clearRoot();
      window.showSeaVictory(this, G.pendingVictory, () => { G.pendingVictory = null; render(); });
      return;
    }
    window.hideSeaVictory();
    if (G.over){ this.drawEndScreen(); return; }
    if (G.pendingRestartConfirm){ this.drawRestartConfirmScreen(); return; }
    if (G.pendingActIntro && window.showActIntro){ this.clearRoot(); window.showActIntro(G.pendingActIntro, ()=>leaveActIntro()); return; }
    if (G.pendingOasis && window.showOasis){ this.clearRoot(); window.showOasis({captain:G.captainKey, healed:G.pendingOasis.healed||0, hp:G.player.hp, maxHp:G.player.maxHp, leave:()=>leaveOasis()}); return; }
    if (G.pendingCrewMoment && window.showCrewMoment){
      const cm = G.pendingCrewMoment, ev = (CREW_EVENTS[G.captainKey]||[]).find(e=>e.cardName===cm.cardName);
      this.clearRoot(); window.showCrewMoment({text:cm.text, cardName:cm.cardName, crew:ev ? ev.id.split("_")[0] : "", act:G.act||1, go:()=>continueCrewMoment()}); return;
    }
    if (G.pendingCrewMoment){ this.drawTextScreen("A Memory Surfaces", G.pendingCrewMoment.text, [{label:"Continue", onClick:()=>continueCrewMoment()}]); return; }
    if (G.pendingEvent){ this.drawEventScreen(); return; }
    if (G.pendingShop){ this.drawShopScreen(); return; }
    if (G.pendingRelicChoice){ this.drawRelicScreen(); return; }
    if (G.pendingRemoval){ this.drawRemovalScreen(); return; }
    if (G.pendingReward){ this.drawRewardScreen(); return; }
    if (G.combat && !G.combat.over){ this.drawCombat(); return; }
    if (G.combat && G.combat.over){ this.drawCombatResult(); return; }
    this.drawMapScreen();
  }

  drawRestartConfirmScreen(){
    this.drawTextScreen("⚠️ Abandon this run?", "All progress (deck, Gear, Rubees, and map position) will be lost.", [
      {label:"Cancel", onClick:()=>cancelRestart()},
      {label:"Yes, Abandon Run", onClick:()=>restart()},
    ]);
  }

  drawRemovalScreen(){
    this.clearRoot();
    if (window.showRemoval){ window.showRemoval({cards:G.deck.all, rarity:cardRarity, act:G.act||1, pick:(name)=>removeCardByName(name)}); return; }
    this.addTitle("Choose a card to remove");
    const counts = {};
    const example = {};
    for (const c of G.deck.all){ counts[c.name] = (counts[c.name]||0)+1; example[c.name] = c; }
    const uniqueNames = Object.keys(counts);
    uniqueNames.forEach((name, i)=>{
      this.uiRoot.add(this.makeButton(400, 140 + i*46, 500, 40, `${name} (x${counts[name]})`, PALETTE.panel, ()=>removeCardByName(name)));
    });
  }

  drawCombatResult(){
    this.combatBuilt = false; // force a fresh skeleton next time combat starts
    const win = G.combat.win;
    if (win) { afterCombatContinue(); return; }
    this.clearRoot();
    this.addTitle(win ? "🏆 Victory!" : "💀 Defeated...");
    this.uiRoot.add(this.add.text(400, 110, G.log.slice(0,6).join("\n"), {fontFamily:"sans-serif", fontSize:13, color:"#93a6b8", align:"center", wordWrap:{width:600}}).setOrigin(0.5, 0));
    if (win){
      this.uiRoot.add(this.makeButton(400, 340, 220, 50, "Continue", PALETTE.accent, ()=>afterCombatContinue()));
    } else {
      this.uiRoot.add(this.makeButton(400, 340, 260, 50, "Return to Captain Select", PALETTE.accent, ()=>restart()));
    }
  }

  // ---- simple functional screens (not this pass's animation priority) ----
  drawCaptainSelect(){
    this.clearRoot();
    // Title screen + captain select (HTML overlay in the house style).
    if (window.showTitle){
      window.showTitle({captains:CAPTAINS, hasSave:hasSavedGame(), resume:()=>resumeGame(), start:(key)=>startGame(key)});
      return;
    }
    this.addTitle("Tremendous Sea");
    this.uiRoot.add(this.add.text(400, 76, "CHOOSE YOUR CAPTAIN  ·  CHART YOUR LEGEND", {fontFamily:"sans-serif", fontSize:11, color:"#8bd5ce", letterSpacing:3}).setOrigin(0.5));
    Object.keys(CAPTAINS).forEach((key, i)=>{
      const cap = CAPTAINS[key];
      const x = 150 + i*250;
      const container = this.add.container(x, 260);
      const bg = this.add.rectangle(0, 0, 220, 300, PALETTE.panel, 0.9).setStrokeStyle(3, PALETTE.captain[key]);
      const name = this.add.text(0, -120, cap.name, {fontFamily:"sans-serif", fontSize:20, fontStyle:"bold", color: "#" + PALETTE.captain[key].toString(16).padStart(6,"0")}).setOrigin(0.5);
      const candy = this.add.text(0, -90, cap.candy, {fontFamily:"sans-serif", fontSize:12, color:"#93a6b8"}).setOrigin(0.5);
      const hp = this.add.text(0, -55, `Max HP: ${cap.maxHp}`, {fontFamily:"sans-serif", fontSize:14, color:"#eef3f7"}).setOrigin(0.5);
      const trait = this.add.text(0, 0, cap.trait, {fontFamily:"sans-serif", fontSize:12, color:"#93a6b8", wordWrap:{width:190}, align:"center"}).setOrigin(0.5, 0.5);
      bg.setInteractive();
      bg.on("pointerover", ()=>bg.setStrokeStyle(4, PALETTE.accent));
      bg.on("pointerout", ()=>bg.setStrokeStyle(3, PALETTE.captain[key]));
      bg.on("pointerdown", ()=>startGame(key));
      const crest = this.add.text(0, 94, {Branch:"✦", Riley:"⚔", Broderick:"❖"}[key], {fontFamily:"serif", fontSize:40, color:"#f0c575"}).setOrigin(0.5);
      const rule = this.add.rectangle(0, -72, 165, 1, PALETTE.accent, 0.4);
      const foot = this.add.text(0, 128, "SET SAIL  →", {fontFamily:"sans-serif", fontSize:11, fontStyle:"bold", color:"#8bd5ce", letterSpacing:2}).setOrigin(0.5);
      container.add([bg, name, candy, hp, trait, rule, crest, foot]);
      this.uiRoot.add(container);
    });
    if (hasSavedGame()){
      this.uiRoot.add(this.makeButton(400, 470, 280, 46, "▶ Continue Voyage in Progress", PALETTE.accent, ()=>resumeGame()));
    }
  }

  drawTextScreen(title, body, buttons){
    this.clearRoot();
    this.addTitle(title);
    this.uiRoot.add(this.add.text(400, 220, body, {fontFamily:"sans-serif", fontSize:16, color:"#eef3f7", wordWrap:{width:700}, align:"center"}).setOrigin(0.5));
    buttons.forEach((b,i)=>{
      this.uiRoot.add(this.makeButton(400, 400 + i*60, 300, 50, b.label, PALETTE.accent, b.onClick));
    });
  }

  drawEventScreen(){
    const ev = G.pendingEvent;
    if (window.showSeaEvent){
      this.clearRoot();
      window.showSeaEvent({ev, act:G.act||1, captain:G.captainKey, hp:G.player.hp, maxHp:G.player.maxHp, rubees:G.rubees, choose:(pick)=>{
        // Keep the line that tells how it ended, so it can be read instead of vanishing into the log.
        const said = [], log = pushLogQuiet; pushLogQuiet = (m)=>{ said.push(m); log(m); };
        window.hideSeaEvent();
        try { resolveEvent(pick); } finally { pushLogQuiet = log; }
        if (said.length && G && !G.pendingEvent && !(G.combat && !G.combat.over)) window.showSeaEventEnding(said[0], G.captainKey);
      }});
      return;
    }
    const buttons = [{label:ev.choiceA, onClick:()=>resolveEvent("A")}, {label:ev.choiceB, onClick:()=>resolveEvent("B")}];
    if (ev.choiceC) buttons.push({label:ev.choiceC, onClick:()=>resolveEvent("C")});
    const bgKey = window.seaEventBackdrop?.(this, G.act || 1);
    if (!bgKey){ this.drawTextScreen("❓ Event", ev.text, buttons); return; }
    // Act event backdrop: the scene full width, the story on a dark panel, choices centred below.
    this.clearRoot();
    this.uiRoot.add(this.add.image(0, 0, bgKey).setOrigin(0).setScale(2));
    this.addTitle("❓ Event", 500);
    const body = this.add.text(500, 0, ev.text, {fontFamily:"Georgia, serif", fontSize:17, color:"#f6ead2", wordWrap:{width:600}, align:"center", lineSpacing:4}).setOrigin(0.5);
    const panelH = Math.max(90, body.height + 36), panelY = 92 + panelH/2;
    body.setY(panelY);
    const panel = this.add.rectangle(500, panelY, 660, panelH, 0x150d1c, 0.78).setStrokeStyle(2, 0xe8c36a, 0.85);
    this.uiRoot.add([panel, body]);
    const firstY = panelY + panelH/2 + 44;
    buttons.forEach((b,i)=>{
      this.uiRoot.add(this.makeButton(500, firstY + i*58, 460, 48, b.label, PALETTE.accent, b.onClick));
    });
  }

  makeCardPanel(x, y, w, h, name, desc, rarity, priceLabel, onClick){
    const container = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, w, h, 0x000000, 0).setStrokeStyle(2, 0x79512f, 0);
    const parchment = window.drawParchmentCard(this, 0, 0, w, h, 0x65422b, name);
    const parts = [parchment, bg];
    let cursorY = -h/2 + 14;
    if (rarity){
      const rarityText = this.add.text(0, cursorY, rarity.toUpperCase(), {fontFamily:"Georgia, serif", fontSize:10, fontStyle:"bold", color:({Common:"#645442", Uncommon:"#245568", Rare:"#825c1e", Djinn:"#69386d"}[rarity] || "#645442")}).setOrigin(0.5);
      parts.push(rarityText);
      cursorY += 18;
    }
    const nameText = this.add.text(0, cursorY, name, {fontFamily:"Georgia, serif", fontSize:13, fontStyle:"bold", color:"#362416", wordWrap:{width:w-16}, align:"center"}).setOrigin(0.5, 0);
    parts.push(nameText);
    cursorY = Math.max(cursorY + nameText.height + 8, -h/2 + h*0.70);
    const descLen = (desc || "").length;
    const descFontSize = descLen > 100 ? 11 : 12;
    const descText = this.add.text(0, cursorY, desc || "", {fontFamily:"Georgia, serif", fontSize:descFontSize, color:"#503a25", wordWrap:{width:w-16}, align:"center"}).setOrigin(0.5, 0);
    parts.push(descText);
    if (priceLabel){
      const priceText = this.add.text(0, h/2-18, priceLabel, {fontFamily:"Georgia, serif", fontSize:12, fontStyle:"bold", color:"#783c21"}).setOrigin(0.5);
      parts.push(priceText);
    }
    container.add(parts);
    if (onClick){
      bg.setInteractive();
      bg.on("pointerover", ()=>{ bg.setStrokeStyle(3, PALETTE.accent); container.setScale(1.03); });
      bg.on("pointerout", ()=>{ bg.setStrokeStyle(2, 0x79512f, 0); container.setScale(1); });
      bg.on("pointerdown", onClick);
    } else {
      container.setAlpha(0.5);
    }
    return container;
  }

  drawShopScreen(){
    this.clearRoot();
    // F&J Emporium: HTML overlay (display case + keepers) in the house style.
    if (window.showShop){
      window.showShop({shop:G.pendingShop, rubees:G.rubees, hp:G.player.hp, maxHp:G.player.maxHp, healPrice:G.healPrice, removalPrice:G.removalPrice,
        rarity:(c)=>cardRarity(c), buyCard:(i)=>{ if(i>=0) buyShopCard(i); else render(); }, buyGear:(i)=>{ if(i>=0) buyShopGear(i); else render(); },
        heal:()=>buyShopHeal(), remove:()=>buyShopRemoval(), leave:()=>leaveShop()});
      return;
    }
    this.addTitle("🏪 F&J Emporium");
    this.uiRoot.add(this.add.text(500, 60, `❤️ ${G.player.hp}/${G.player.maxHp}   💰 ${G.rubees}`, {fontFamily:"sans-serif", fontSize:16, color:"#e8a33d"}).setOrigin(0.5));

    const cardW = 180, cardH = 220, gap = 16;
    const cols = 5;
    const gridStartX = 500 - (cols*cardW + (cols-1)*gap)/2 + cardW/2;

    this.uiRoot.add(this.add.text(gridStartX - cardW/2, 100, "Cards", {fontFamily:"sans-serif", fontSize:13, color:"#93a6b8"}).setOrigin(0,0));
    let row = 0;
    G.pendingShop.cards.forEach((c,i)=>{
      const x = gridStartX + (i % cols)*(cardW+gap);
      const y = 130 + Math.floor(i/cols)*(cardH+16) + cardH/2;
      const canAfford = G.rubees >= c.shopPrice;
      this.uiRoot.add(this.makeCardPanel(x, y, cardW, cardH, c.name, c.desc, cardRarity(c), `${c.shopPrice}g`, canAfford ? ()=>buyShopCard(i) : null));
    });
    const cardRows = Math.ceil(G.pendingShop.cards.length / cols) || 1;
    const gearY = 130 + cardRows*(cardH+16) + 30;

    this.uiRoot.add(this.add.text(gridStartX - cardW/2, gearY - 22, "Gear", {fontFamily:"sans-serif", fontSize:13, color:"#93a6b8"}).setOrigin(0,0));
    G.pendingShop.gear.forEach((r,i)=>{
      const x = gridStartX + (i % cols)*(cardW+gap);
      const y = gearY + Math.floor(i/cols)*(cardH+16) + cardH/2;
      const canAfford = G.rubees >= r.shopPrice;
      this.uiRoot.add(this.makeCardPanel(x, y, cardW, cardH, "🏺 "+r.name, r.desc, r.rarity||"Common", `${r.shopPrice}g`, canAfford ? ()=>buyShopGear(i) : null));
    });
    const gearRows = Math.ceil(G.pendingShop.gear.length / cols) || 1;
    const leaveY = gearY + gearRows*(cardH+16) + 20;

    this.uiRoot.add(this.makeButton(500, leaveY, 200, 44, "Leave Shop", PALETTE.accent, ()=>leaveShop()));
  }

  drawRewardScreen(){
    this.clearRoot();
    if (!window.setSeaBattle) this.addTitle("Choose a card");
    const n = G.pendingReward.length;
    const cardW = 280, cardH = 490, gap = 24;
    const totalW = n*cardW + (n-1)*gap;
    const startX = 500 - totalW/2 + cardW/2;
    G.pendingReward.forEach((c,i)=>{
      const x = startX + i*(cardW+gap);
      const panel = this.makeCardPanel(x, 350, cardW, cardH, c.name, c.desc, cardRarity(c), `${c.cost} energy`, ()=>pickReward(i));
      panel.setData("readableInfo", {kind:"choice", name:c.name, text:c.desc, dtype:cardDtype(c), cost:c.cost, width:cardW, height:cardH, rarity:cardRarity(c)});
      panel.setData("readableChoose", ()=>pickReward(i));
      // The DOM choice owns the approved face and click action. Keep only its
      // positioning container; old canvas art/text must not show around it.
      panel.removeAll(true);
      this.uiRoot.add(panel);
    });
    if (!window.setSeaBattle) this.uiRoot.add(this.makeButton(500, 635, 200, 44, "Skip", PALETTE.dim, ()=>pickReward(-1)));
  }

  drawRelicScreen(){
    this.clearRoot();
    // Gear pick is an HTML overlay in the house style (pixel icons on pedestals).
    if (window.showGearPick){ window.showGearPick(G.pendingRelicChoice.choices, (i)=>pickRelicChoice(i)); return; }
    this.addTitle("Choose Gear");
    const choices = G.pendingRelicChoice.choices;
    const n = choices.length;
    const cardW = 220, cardH = 260, gap = 24;
    const totalW = n*cardW + (n-1)*gap;
    const startX = 500 - totalW/2 + cardW/2;
    choices.forEach((r,i)=>{
      const x = startX + i*(cardW+gap);
      this.uiRoot.add(this.makeCardPanel(x, 260, cardW, cardH, "🏺 "+r.name, r.desc, r.rarity||"Common", null, ()=>pickRelicChoice(i)));
    });
    this.uiRoot.add(this.makeButton(500, 440, 200, 44, "Skip", PALETTE.dim, ()=>pickRelicChoice(-1)));
  }

  drawMapScreen(){
    this.combatBuilt = false;
    this.clearRoot();
    window.drawSeaChart(G, getCurrentNode(), chooseNextNode);
  }

  // Compact vertical "floor ladder" map — shows a window of floors around the
  // player's current position, one row per floor, dots spread across lanes.
  // Deliberately does NOT draw the full branching graph (we tried that in an
  // earlier build and it became an unreadable tangle of crossing lines) —
  // only the current node's own connections get a line, everything else is
  // just quiet context.
  drawGearRow(centerX, y, maxWidth){
    const relics = G.player.relics || [];
    if (relics.length === 0){
      this.uiRoot.add(this.add.text(centerX, y, "No Gear yet", {fontFamily:"Georgia, serif", fontSize:13, fontStyle:"italic", color:"#d9c39a"}).setOrigin(0.5));
      return;
    }
    // Gear bar: each item's pixel icon at 1:1 scale on a small dark plate; hover shows name + effect.
    // Big collections shrink so they never cover the enemies' intents.
    const many = relics.length > 9, size = many ? 28 : 48, gap = many ? 5 : 6;
    if (many) y = 24;
    const perRow = Math.max(1, Math.floor((Math.max(maxWidth, 520) + gap) / (size + gap)));
    const showTip = (r, yy) => window.showGearTip?.(r.name, r.desc, centerX, yy);
    const hideTip = () => window.hideGearTip?.();
    relics.forEach((r, i) => {
      const row = Math.floor(i / perRow), col = i % perRow;
      const inRow = Math.min(perRow, relics.length - row * perRow);
      const x = centerX - ((inRow - 1) * (size + gap)) / 2 + col * (size + gap), yy = y + row * (size + gap);
      const plate = this.add.rectangle(x, yy, size + 4, size + 4, 0x150d1c, 0.82).setStrokeStyle(2, 0xc99a4a);
      this.uiRoot.add(plate);
      const key = "gear-" + r.id;
      const icon = this.textures.exists(key) ? this.add.image(x, yy, key) : this.add.text(x, yy, "🏺", {fontSize:24}).setOrigin(0.5);
      if (many) icon.setScale(size / 48);
      icon.setInteractive({useHandCursor:false});
      icon.on("pointerover", () => { plate.setStrokeStyle(2, 0xffd86a); showTip(r, yy + size / 2 + 8); });
      icon.on("pointerout", () => { plate.setStrokeStyle(2, 0xc99a4a); hideTip(); });
      this.uiRoot.add(icon);
    });
  }

  drawDeckScreen(){
    this.clearRoot();
    this.addTitle("Your Deck");
    const counts = {};
    const example = {};
    for (const c of G.deck.all){ counts[c.name] = (counts[c.name]||0)+1; example[c.name] = c; }
    const names = Object.keys(counts).sort();
    this.uiRoot.add(this.add.text(500, 68, `${G.deck.all.length} total cards`, {fontFamily:"sans-serif", fontSize:13, color:"#93a6b8"}).setOrigin(0.5));

    const cols = 4, cellW = 230, cellH = 90, gap = 8;
    const gridStartX = 500 - (cols*cellW + (cols-1)*gap)/2 + cellW/2;
    names.forEach((name, i)=>{
      const card = example[name];
      const x = gridStartX + (i % cols)*(cellW+gap);
      const y = 110 + Math.floor(i/cols)*(cellH+gap) + cellH/2;
      const bg = this.add.rectangle(x, y, cellW, cellH, PALETTE.panel, 0.9).setStrokeStyle(1, rarityColor(cardRarity(card)));
      this.uiRoot.add(bg);
      const countLabel = counts[name] > 1 ? ` x${counts[name]}` : "";
      this.uiRoot.add(this.add.text(x, y-cellH/2+10, `${card.name}${countLabel}`, {fontFamily:"sans-serif", fontSize:11, fontStyle:"bold", color:"#eef3f7", wordWrap:{width:cellW-14}, align:"center"}).setOrigin(0.5, 0));
      this.uiRoot.add(this.add.text(x, y+4, card.desc, {fontFamily:"sans-serif", fontSize:9, color:"#93a6b8", wordWrap:{width:cellW-14}, align:"center"}).setOrigin(0.5, 0));
    });

    this.uiRoot.add(this.makeButton(500, 660, 200, 44, "Back", PALETTE.accent, ()=>render()));
  }

  drawMapSidebar(current){
    const sidebarX = 20, sidebarW = 230;
    const panelBg = this.add.rectangle(sidebarX + sidebarW/2, 380, sidebarW, 620, PALETTE.panel, 0.5).setStrokeStyle(1, 0x2a3a4a);
    this.uiRoot.add(panelBg);
    this.uiRoot.add(this.add.text(sidebarX + sidebarW/2, 78, "Your Journey", {fontFamily:"sans-serif", fontSize:13, fontStyle:"bold", color:"#e8a33d"}).setOrigin(0.5));

    const totalFloors = G.mapFloors.length;
    const currentFloorIdx = current ? current.floor : 0;
    const windowSize = 9;
    const windowStart = Math.max(0, Math.min(currentFloorIdx - 3, totalFloors - windowSize));
    const windowEnd = Math.min(totalFloors, windowStart + windowSize);
    const rowH = 58, firstRowY = 105;
    const reachableIds = new Set(current ? current.connectsTo : []);

    const nodePositions = {};
    for (let f = windowStart; f < windowEnd; f++){
      const floor = G.mapFloors[f];
      const rowY = firstRowY + (f - windowStart) * rowH;
      const laneGap = sidebarW / (floor.length + 1);
      floor.forEach((node, lane)=>{
        const x = sidebarX + laneGap * (lane + 1);
        nodePositions[node.id] = {x, y: rowY};
      });
    }

    // draw connector lines only from the current node to its real options
    if (current && nodePositions[current.id]){
      const p1 = nodePositions[current.id];
      for (const id of current.connectsTo){
        const p2 = nodePositions[id];
        if (p2){
          const line = this.add.line(0, 0, p1.x, p1.y, p2.x, p2.y, 0xe8a33d, 0.6).setLineWidth(2);
          line.setOrigin(0,0);
          this.uiRoot.add(line);
        }
      }
    }

    const icons = {common:"⚔️", elite:"☠️", boss:"💀", oasis:"🏝️", event:"❓", shop:"🏪"};
    for (let f = windowStart; f < windowEnd; f++){
      const floor = G.mapFloors[f];
      const rowY = firstRowY + (f - windowStart) * rowH;
      const isCurrentRow = f === currentFloorIdx;
      floor.forEach((node)=>{
        const pos = nodePositions[node.id];
        const isCurrent = current && node.id === current.id;
        const isReachable = reachableIds.has(node.id);
        const isPast = f < currentFloorIdx;
        let dotColor = 0x2a3a4a, dotSize = 6, alpha = 0.5;
        if (isCurrent){ dotColor = 0xffffff; dotSize = 10; alpha = 1; }
        else if (isReachable){ dotColor = PALETTE.accent; dotSize = 8; alpha = 1; }
        else if (isPast){ dotColor = 0x4a6a7a; dotSize = 5; alpha = 0.7; }
        const dot = this.add.circle(pos.x, pos.y, dotSize, dotColor, alpha);
        this.uiRoot.add(dot);
        if (isCurrent || isReachable){
          const iconLabel = this.add.text(pos.x, pos.y - 16, icons[node.kind]||"", {fontSize:11}).setOrigin(0.5);
          this.uiRoot.add(iconLabel);
        }
      });
      if (isCurrentRow){
        this.uiRoot.add(this.add.text(sidebarX + 4, rowY - 5, "▶", {fontFamily:"sans-serif", fontSize:11, color:"#eef3f7"}).setOrigin(0.5));
      }
    }
    this.uiRoot.add(this.add.text(sidebarX + sidebarW/2, firstRowY + windowSize*rowH + 10, `Floor ${currentFloorIdx+1} / ${totalFloors+1}`, {fontFamily:"sans-serif", fontSize:11, color:"#93a6b8"}).setOrigin(0.5));
  }

  drawEndScreen(){
    this.clearRoot();
    if (window.showVoyageEnd){
      const node = getCurrentNode();
      window.showVoyageEnd({won:!!G.won, captain:G.captainKey, act:G.act||1, floor:(node?.floor??0)+1, foe:G.combat?.foeName||"", deck:G.deck.all.length, gear:(G.player.relics||[]).length, rubees:G.rubees||0, again:()=>restart(), sail:()=>sailAgain()});
      return;
    }
    this.addTitle(G.won ? "🏆 Victory!" : "💀 Defeat");
    this.uiRoot.add(this.makeButton(400, 300, 240, 50, "Return to Menu", PALETTE.accent, ()=>{ G=null; render(); }));
  }

  // ---- COMBAT: the real animation-focused piece ----
  drawCombat(){
    const foes = (G.combat?.enemies||[]).map(e=>window.seaEnemyForm?.(e) || e.name).join("|");
    const isFirstDraw = !this.combatBuilt || this.uiRoot.getData("shipCaptain") !== G.captainKey || this.combatFoes !== foes;
    if (isFirstDraw){
      this.combatFoes = foes;
      this.bossDeathShown = false;
      this.victoryWaitDone = false;
      this.clearRoot(G.combat?.enemies?.map(e=>e.name));
      this.buildCombatSkeleton();
      this.combatBuilt = true;
    }
    this.updateCombatDisplay(true);
  }

  buildCombatSkeleton(){
    this.combatBuilt = false;
    const combatY = 280;
    const kindleroot = G.captainKey === "Branch";
    // The captain's ship sails through every act: the light changes with the water around it.
    // Each act now lights the scenery itself (SeaActLight.ts); the old film over Acts 2 and 3 is gone.
    this.playerContainer = this.add.container(window.seaArenaPlayerX?.() ?? (kindleroot ? 300 : window.innerWidth <= 700 && window.innerHeight > window.innerWidth ? 230 : 150), combatY);
    if (kindleroot) this.playerContainer.add(this.add.ellipse(0, 75, 84, 14, 0x21170f, 0.32));
    const capColor = PALETTE.captain[G.captainKey] || PALETTE.accent;
    this.playerBody = window.createSeaCaptain(this, G.captainKey) || this.add.rectangle(0, 0, 110, 150, capColor).setStrokeStyle(3, 0xffffff);
    this.playerLabel = this.add.text(0, kindleroot ? -126 : -100, G.cap.name, {fontFamily:"sans-serif", fontSize:16, fontStyle:"bold", color:"#eef3f7"}).setOrigin(0.5);
    this.playerHpBarBg = this.makeBar(0, 90, 130, 16, 1, 0x6fbf6f);
    this.playerHpText = this.add.text(0, 90, "", {fontFamily:"sans-serif", fontSize:12, fontStyle:"bold", color:"#ffffff"}).setOrigin(0.5);
    this.playerBlockText = this.add.text(0, 112, "", {fontFamily:"sans-serif", fontSize:13, fontStyle:"bold", color:"#7ea6c9"}).setOrigin(0.5);
    this.playerStatusContainer = this.add.container(0, 130);
    this.playerContainer.add([this.playerBody, this.playerLabel, this.playerHpBarBg, this.playerHpText, this.playerBlockText, this.playerStatusContainer]);
    this.uiRoot.add(this.playerContainer);

    // top info strip
    const stripBg = this.add.rectangle(500, 32, 960, 48, PALETTE.panel, 0.6).setStrokeStyle(1, 0x2a3a4a);
    this.uiRoot.add(stripBg); this.stripBg = stripBg;
    this.captainInfoText = this.add.text(20, 16, "", {fontFamily:"sans-serif", fontSize:13, color:"#eef3f7"}).setOrigin(0,0);
    this.uiRoot.add(this.captainInfoText);
    this.enchantText = this.add.text(150, 432, "", {fontFamily:"Georgia, serif", fontSize:14, fontStyle:"bold", color:"#ffc46b", shadow:{offsetX:2, offsetY:2, color:"#2a1530", blur:0, fill:true}}).setOrigin(0.5);
    this.uiRoot.add(this.enchantText);
    this.logText = this.add.text(980, 12, "", {fontFamily:"sans-serif", fontSize:11, color:"#93a6b8", wordWrap:{width:400}, align:"right"}).setOrigin(1, 0);
    this.uiRoot.add(this.logText);
    if (!window.setSeaBattle) this.drawGearRow(500, 52, 380);

    this.energyBarBg = this.makeBar(150, 460, 150, 22, 1, 0xe8a33d);
    this.energyText = this.add.text(150, 460, "", {fontFamily:"sans-serif", fontSize:14, fontStyle:"bold", color:"#0b1420"}).setOrigin(0.5);
    this.uiRoot.add([this.energyBarBg, this.energyText]);
    this.rattledText = this.add.text(150, 486, "", {fontFamily:"sans-serif", fontSize:11, fontStyle:"bold", color:"#f4d35e"}).setOrigin(0.5);
    this.uiRoot.add(this.rattledText);

    this.enemyContainer = this.add.container(0, 0);
    this.uiRoot.add(this.enemyContainer);

    this.handContainer = this.add.container(0, 0);
    this.uiRoot.add(this.handContainer);

    this.endTurnBtn = this.makeButton(910, 560, 150, 50, "End Turn ▶", PALETTE.accent, ()=>endTurn());
    this.uiRoot.add(this.endTurnBtn);
  }

  updateCombatDisplay(animate){
    const c = G.combat;
    if (!c) return;
    window.updateBossArena?.(this, c.enemies);

    const playerPct = Math.max(0, G.player.hp) / G.player.maxHp;
    this.updateBar(this.playerHpBarBg, playerPct, playerPct > 0.3 ? 0x6fbf6f : 0xe5484d);
    this.playerHpText.setText(`${Math.max(0,G.player.hp)}/${G.player.maxHp}`);
    this.playerBlockText.setText(G.player.block>0 ? `🛡️ ${G.player.block}` : "");
    this.playerStatusContainer.removeAll(true);
    this.layoutStatusChips(this.playerStatusContainer, statusChipList(G.player), 0, 0, 170);

    { const m = enchantNeeded(), n = Math.min(m, G.player.enchant||0); this.enchantText.setText(`Enchant ${"◆".repeat(n)}${"◇".repeat(m-n)}`); }
    this.energyText.setText(`⚡ ${c.energy} energy`);
    this.rattledText.setText(G.player.status.rattled>0 ? "😵 Rattled (+1 cost)" : "");
    this.logText.setText(G.log.slice(0,4).join("\n"));

    let captainInfo = G.cap.name;
    if (isRiley()){
      window.updateSeaCaptainStance(this, this.playerBody, G.player.stance);
      const stanceName = G.player.stance === "FourSword" ? "Four Swords" : G.player.stance === "FistBlade" ? "Fist Blade" : "One With Entropy";
      captainInfo = `🗡️ ${stanceName}   ✨ Clarity ${G.player.clarity}/${clarityLimit()}`;
    } else if (isBroderick()){
      window.updateBroderickForm(this.playerBody, !!G.player.fullMoonActive);
      // Keep the captain label above the approved model in either form.
      this.playerLabel.setY(G.player.fullMoonActive ? -161 : -100);
      const clipMax = G.player.clipMax || 4;
      const slots = Array.from({length:clipMax}, (_,i)=>{
        const b = G.player.clip[i];
        return b==="Fire" ? "🔥" : b==="Plain" ? "⚪" : b==="Magic" ? "✨" : "▫️";
      }).join("");
      const streak = (c.shotStreak||0) % 4;
      const moon = G.player.fullMoonActive ? (c.wolfTurns>0 ? `  🐺 Wolf form: ${c.wolfTurns} turn${c.wolfTurns>1?"s":""}` : "  🐺 Full Moon") : `  🌙 ${c.moonlight||0}/7`;
      captainInfo = `🔫 ${slots}  💥 ${streak}/4${c.linedUp ? "  ⚡Lined Up" : ""}${moon}`;
    } else if (isBranch()){
      captainInfo = c.novaReady ? `Branch   ☀ OVERHEAT: next punch is Nova Mix Up` : `Branch   ☀ Heat ${c.heat||0}/${heatLimit()}`;
    }
    if (window.setSeaHeat) window.setSeaHeat(isBranch() ? {heat:c.heat||0, max:heatLimit(), ready:!!c.novaReady} : null);
    this.captainInfoText.setText(captainInfo);
    // The HTML HUD draws all of this crisply at any size, so the canvas copies are only a fallback.
    if (window.setSeaBattle){
      const unit = (u) => ({hp:u.hp, max:u.maxHp, block:u.block||0});
      window.setSeaBattle({captain:G.captainKey, player:{...unit(G.player), status:{...G.player.status}, effects:window.seaEffects?.() || []}, energy:c.energy, enchant:[Math.min(enchantNeeded(), G.player.enchant||0), enchantNeeded()], rattled:G.player.status.rattled>0, log:G.log.slice(0,4),
        gear:(G.player.relics||[]).map(r=>({id:r.id, name:r.name, desc:r.desc})),
        enemies:c.enemies.map(e=>{ const v = e.tag==="uncounted_veil" && !e.veilBroken; return {hp:v ? Math.max(0, e.maxHp*2-(e.cumulativeDamageTaken||0)) : Math.max(0,e.hp), max:v ? e.maxHp*2 : e.maxHp, block:e.block||0, alive:!!e.alive, veiled:v, status:{...e.status}, armored:!!e.armored}; }),
        stance:G.player.stance, clarity:isRiley() ? [G.player.clarity||0, clarityLimit()] : undefined, clip:[...(G.player.clip||[])], clipMax:G.player.clipMax||4, streak:(c.shotStreak||0)%4, linedUp:!!c.linedUp, moon:c.moonlight||0, wolf:G.player.fullMoonActive ? Math.max(1, c.wolfTurns||0) : 0});
      for (const o of [this.captainInfoText, this.enchantText, this.logText, this.energyBarBg, this.energyText, this.rattledText, this.playerHpBarBg, this.playerHpText, this.playerBlockText, this.playerStatusContainer, this.stripBg, this.playerLabel]) o?.setVisible(false);
    }

    // ---- diff against previous snapshot to decide animations ----
    const snap = { playerHp:G.player.hp, enemies:{} };
    c.enemies.forEach((e,i)=>{ snap.enemies[i] = {hp:e.hp, alive:e.alive}; });
    const prev = this.prevSnapshot;

    const combatY = 280;
    const kindleroot = G.captainKey === "Branch";
    const arenaZone = window.seaArenaEnemyZone?.();
    const zoneStart = arenaZone ? arenaZone[0] : (kindleroot ? 580 : 470), zoneEnd = arenaZone ? arenaZone[1] : (kindleroot ? 850 : 830);
    const n = c.enemies.length;
    c.enemies.forEach((e, i)=>{
      let spr = this.enemySprites[i];
      if (!spr){
        const x = n === 1 ? (zoneStart+zoneEnd)/2 : zoneStart + i*(zoneEnd-zoneStart)/(n-1);
        const container = this.add.container(x, combatY);
        if (kindleroot) container.add(this.add.ellipse(0, 75, 96, 14, 0x21170f, 0.32));
        const memberIndex = c.enemies.slice(0, i).filter(x => x.name === e.name).length;
        const art = window.createSeaEnemyArt?.(this, window.seaEnemyForm?.(e) || e.name, 75, memberIndex) || null;
        const body = art || this.add.rectangle(0, 0, 110, 150, PALETTE.enemyHp).setStrokeStyle(3, 0xffffff);
        const label = this.add.text(0, art ? Math.min(-100, art.getData("bodyTop") ? 62 - art.getData("bodyTop") : 75 - art.displayOriginY*art.scaleY + 25) : -100, (e.tag==="uof" && /\((.+)\)/.exec(e.name)?.[1]) || e.name, {fontFamily:"Georgia, serif", fontSize:13, fontStyle:"bold", color:"#fff0cc", wordWrap:{width:170}, align:"center"}).setOrigin(0.5);
        label.setStroke("#150d1c", 5);
        const spacing = n > 1 ? (zoneEnd-zoneStart)/(n-1) : 999;
        const hpBarBg = this.makeBar(0, 90, Math.min(130, spacing-8), 16, 1, 0xd9534f);
        label.setData("spacing", spacing).setData("bottom", label.y + 8);
        const hpText = this.add.text(0, 90, "", {fontFamily:"sans-serif", fontSize:11, fontStyle:"bold", color:"#ffffff"}).setOrigin(0.5);
        const blockText = this.add.text(0, 110, "", {fontFamily:"sans-serif", fontSize:12, fontStyle:"bold", color:"#7ea6c9"}).setOrigin(0.5);
        const typeText = this.add.text(0, 128, "", {fontFamily:"sans-serif", fontSize:10, color:"#93a6b8", wordWrap:{width:170}, align:"center"}).setOrigin(0.5, 0);
        const statusContainer = this.add.container(0, 148);
        const intentText = this.add.text(0, 178, "", {fontFamily:"sans-serif", fontSize:12, fontStyle:"bold", color:"#c9962c", wordWrap:{width:170}, align:"center"}).setOrigin(0.5, 0);
        container.add([body, label, hpBarBg, hpText, blockText, typeText, statusContainer, intentText]);
        container.setInteractive(art ? window.enemyArtBounds(art) : new Phaser.Geom.Rectangle(-55,-75,110,150), Phaser.Geom.Rectangle.Contains);
        container.on("pointerdown", ()=>{ if (c.pendingCardIdx!=null) playCardOnTarget(i); });
        if (art){
          const restoreTint = ()=>{ const t = art.getData("memberTint"); if (t && t !== 0xffffff) art.setTint(t); else art.clearTint(); };
          container.on("pointerover", ()=>{ if (c.pendingCardIdx!=null) art.setTint(0xffe7a3); });
          container.on("pointerout", restoreTint);
        } else {
          container.on("pointerover", ()=>{ if (c.pendingCardIdx!=null) body.setStrokeStyle(4, PALETTE.accent); });
          container.on("pointerout", ()=>{ body.setStrokeStyle(3, 0xffffff); });
        }
        this.enemyContainer.add(container);
        spr = { container, body, art, label, hpBarBg, hpText, blockText, typeText, statusContainer, intentText };
        this.enemySprites[i] = spr;
      }
      this.fitEnemyName(spr.label);
      const isVeiled = e.tag==="uncounted_veil" && !e.veilBroken;
      const displayHp = isVeiled ? Math.max(0, e.maxHp*2 - (e.cumulativeDamageTaken||0)) : Math.max(0,e.hp);
      const displayMax = isVeiled ? e.maxHp*2 : e.maxHp;
      const pct = displayHp / displayMax;
      this.updateBar(spr.hpBarBg, pct, 0xd9534f);
      spr.hpText.setText(`${displayHp}/${displayMax}${isVeiled?" ❓":""}`);
      spr.blockText.setText(e.block>0 ? `🛡️ ${e.block}` : "");
      spr.typeText.setText("").setVisible(false);
      if (window.setSeaBattle) for (const o of [spr.hpBarBg, spr.hpText, spr.blockText]) o.setVisible(false);
      spr.container.setData("enemyHoverInfo", e.alive ? {name:e.name, text:stripTags(typeChips(e)) || "No resistances or weaknesses.", index:i, width:110, height:150} : null);
      spr.statusContainer.removeAll(true);
      spr.intentText.setText(e.alive ? getIntent(e) : "💀 Defeated").setVisible(false);
      spr.intentText.setData("readableInfo", null);
      spr.container.setData("readableInfo", e.alive && !this.playerBody?.getData("contactReviewCancel") ? {kind:"intent", name:e.name, text:getIntent(e), status:e.status, armored:e.armored, width:Math.min(170, n > 1 ? (zoneEnd-zoneStart)/(n-1)-12 : 170), height:44, offsetY:Math.min(-145, spr.label.y - spr.label.height - 26), lift:spr.label.height > 24} : null);
      spr.container.setVisible(true);
      spr.container.setAlpha(e.alive ? 1 : e.hasSplit ? 0 : (spr.art?.getData?.("customDeath") ? spr.container.alpha : 0.3));
      // Stunned enemies turn around, dazed, and turn back when the stun wears off (feet stay put).
      if (spr.art?.active && spr.art.getData?.("baseOriginX") != null && !spr.art.getData("customDeath")){
        const dazed = !!(e.alive && e.status?.stun), bx = spr.art.getData("baseOriginX");
        if (spr.art.flipX !== dazed) spr.art.setFlipX(dazed).setOrigin(dazed ? 1 - bx : bx, spr.art.originY);
      }

      if (animate && prev && prev.enemies[i]){
        const before = prev.enemies[i];
        const eviscerateImpactAt = 0;
        const haymakerDelay = 0;
        if (before.hp > e.hp || before.block > e.block){
          const react = () => {
            if (!spr.container.active) return;
            this.flashAndShake(spr.container, spr.body);
            if (before.hp > e.hp) this.floatingText(spr.container.x, spr.container.y-90, `-${before.hp-e.hp}`, "#ff6b6b");
            else this.floatingText(spr.container.x, spr.container.y-90, `Block -${before.block-e.block}`, "#7ea6c9");
            if (haymakerDelay > 0 && !eviscerateImpactAt) {
              this.tweens.add({ targets:spr.container, x:spr.container.x+26, duration:160, yoyo:true, hold:100 });
            } else if (eviscerateImpactAt) {
              // The approved barrage supplies its own per-punch recoil.
            } // Approved captain clips own their advance/return; never lunge the parent too.
          };
          if (haymakerDelay > 0) {
            spr.container.setAlpha(1);
            const oldPct = before.hp / displayMax;
            this.updateBar(spr.hpBarBg, oldPct, 0xd9534f);
            spr.hpText.setText(`${before.hp}/${displayMax}`);
            this.time.delayedCall(haymakerDelay, () => {
              if (!spr.container.active) return;
              this.updateBar(spr.hpBarBg, pct, 0xd9534f);
              spr.hpText.setText(`${displayHp}/${displayMax}`);
              react();
            });
          } else react();
        }
        if (before.alive && !e.alive){
          const fall = () => { if (spr.art && window.playEnemyDeath?.(this, spr)) return; if (spr.container.active) this.tweens.add(spr.art ? { targets: spr.container, alpha:0, y: spr.container.y + 14, duration:450 } : { targets: spr.container, alpha:0, scale:0.6, duration:400 }); };
          if (haymakerDelay > 0) this.time.delayedCall(haymakerDelay + 160, fall);
          else fall();
        }
      }
    });

    if (animate && prev && prev.playerHp > G.player.hp){
      this.flashAndShake(this.playerContainer, this.playerBody);
      this.floatingText(this.playerContainer.x, this.playerContainer.y-100, `-${prev.playerHp-G.player.hp}`, "#ff6b6b");
    } else if (animate && prev && G.player.hp > prev.playerHp){
      this.floatingText(this.playerContainer.x, this.playerContainer.y-100, `+${G.player.hp-prev.playerHp}`, "#6fbf6f");
    }

    this.prevSnapshot = snap;

    // hand — now with description text and dynamic cost display
    // Reserve a right-side gutter (x > 800) for the End Turn button at all times.
    this.handContainer.removeAll(true);
    const handCount = Math.max(1, G.deck.hand.length);
    const availableWidth = 780;
    const handCenterX = 420;
    const cardW = Math.min(150, Math.max(75, Math.floor(availableWidth / handCount) - 10));
    const cardH = Math.min(210, cardW * 1.4);
    const gap = 10;
    const startX = handCenterX - (handCount * (cardW+gap))/2 + cardW/2;
    G.deck.hand.forEach((card, i)=>{
      const x = startX + i*(cardW+gap);
      const y = 600;
      const canPlay = affordable(card) && c.phase === "player";
      const cc = currentCost(card);
      const discounted = cc < card.cost;
      // Longer descriptions (Broderick's bullet-mechanic cards especially run much
      // longer than most) need a smaller font to have any chance of fitting —
      // a fixed size was overflowing past the card's bottom edge for these.
      const descLen = (card.desc || "").length;
      const descFontSize = descLen > 100 ? 10 : 11;
      const cardBg = this.add.rectangle(0, 0, cardW, cardH, 0x000000, 0);
      const parchment = window.drawParchmentCard(this, 0, 0, cardW, cardH, canPlay ? 0x65422b : 0x87745c, card.name, card.type || "");
      const costText = this.add.text(-cardW/2+16, -cardH/2+16, `${cc}`, {fontFamily:"Georgia, serif", fontSize:18, fontStyle:"bold", color: discounted ? "#ffdb96" : "#fff0ca"}).setOrigin(0.5);
      const rarityText = this.add.text(cardW/2-16, -cardH/2+16, rarityBadgeChar(cardRarity(card)), {fontFamily:"Georgia, serif", fontSize:13, fontStyle:"bold", color:({Common:"#645442", Uncommon:"#245568", Rare:"#825c1e", Djinn:"#69386d"}[cardRarity(card)] || "#645442")}).setOrigin(0.5);
      const nameText = this.add.text(0, -cardH/2+32, card.name, {fontFamily:"Georgia, serif", fontSize:12, fontStyle:"bold", color:"#362416", wordWrap:{width:cardW-16}, align:"center"}).setOrigin(0.5, 0);
      const descText = this.add.text(0, -cardH/2+cardH*0.70, card.desc, {fontFamily:"Georgia, serif", fontSize:descFontSize, color:"#503a25", wordWrap:{width:cardW-14}, align:"center"}).setOrigin(0.5, 0);
      const cardTrim = this.add.rectangle(0, -cardH/2+3, cardW-4, 5, canPlay ? 0x79512f : 0x87745c);
      const costBadge = this.add.circle(-cardW/2+16, -cardH/2+16, 12, 0x65422b).setStrokeStyle(1, canPlay ? 0x79512f : 0x87745c);
      const cardRule = this.add.rectangle(0, -cardH/2+cardH*0.68, cardW-20, 1, 0x79512f, 0.45);
      const cardContainer = this.add.container(x, y, [parchment, cardBg, cardTrim, costBadge, cardRule, costText, rarityText, nameText, descText]);
      cardContainer.setData("readableInfo", {kind:"card", name:cardDisplayName(card), text:cardDisplayDesc(card), card:card.name, desc:card.desc||"", dtype:cardDtype(card), cost:cc, width:cardW, height:cardH, playable:canPlay, index:i});
      [parchment, cardTrim, costBadge, cardRule, costText, rarityText, nameText, descText].forEach(part => part.setVisible(false));
      if (canPlay){
        cardBg.setInteractive();
        cardBg.on("pointerover", ()=>{ cardContainer.setScale(1.08); cardContainer.setDepth(10); });
        cardBg.on("pointerout", ()=>{ cardContainer.setScale(1); cardContainer.setDepth(0); });
        cardBg.on("pointerdown", ()=>selectCard(i));
      }
      this.handContainer.add(cardContainer);
    });

    if (c.over){
      this.combatBuilt = false; // force skeleton rebuild for the next combat
    }
  }

  // ---- animation helpers ----
  flashAndShake(container, body){
    const origColor = body.fillColor;
    const isSprite = typeof body.setTintMode === "function";
    // Phaser 4: sprites flash with a FILL tint; placeholder rectangles swap their fill colour.
    if (isSprite) body.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (body.setFillStyle) body.setFillStyle(0xffffff);
    this.time.delayedCall(100, () => {
      if (!body.active) return;
      if (isSprite){ body.clearTint(); const t = body.getData?.("memberTint"); if (t && t !== 0xffffff) body.setTint(t); }
      else if (body.setFillStyle) body.setFillStyle(origColor);
    });
    this.tweens.add({ targets: container, x: container.x+8, duration:40, yoyo:true, repeat:3 });
  }
  lungeAttack(container, targetX, targetY){
    const origX = container.x, origY = container.y;
    this.tweens.add({
      targets: container, x: origX + (targetX-origX)*0.3, y: origY + (targetY-origY)*0.15,
      duration:120, yoyo:true, ease:"Quad.easeOut",
    });
  }
  floatingText(x, y, text, color){
    const t = this.add.text(x, y, text, {fontFamily:"Georgia, serif", fontSize:30, fontStyle:"bold", color, stroke:"#150d1c", strokeThickness:6}).setOrigin(0.5);
    this.uiRoot.add(t);
    this.tweens.add({ targets:t, y:y-40, alpha:0, duration:700, onComplete:()=>t.destroy() });
  }

  // ---- generic helpers ----
  addTitle(text, x){
    this.uiRoot.add(this.add.text(x !== undefined ? x : 400, 40, text, {fontFamily:"Georgia, serif", fontSize:28, fontStyle:"bold", color:"#ffe0a0", shadow:{offsetX:0, offsetY:3, color:"#04101b", blur:5, fill:true}}).setOrigin(0.5));
  }
  makeButton(x, y, w, h, label, color, onClick){
    const container = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, w, h, color, 0.85).setStrokeStyle(2, 0xffffff);
    const txt = this.add.text(0, 0, label, {fontFamily:"sans-serif", fontSize:14, color:"#0b1420", fontStyle:"bold"}).setOrigin(0.5);
    bg.setInteractive();
    bg.setData("seaButton", true);
    bg.setAlpha(0);
    txt.setAlpha(0);
    bg.on("pointerover", ()=>bg.setAlpha(0));
    bg.on("pointerout", ()=>bg.setAlpha(0));
    bg.on("pointerdown", onClick);
    container.add([bg, txt]);
    return container;
  }
}

const config = {
  type: Phaser.AUTO,
  width: 1000,
  height: 700,
  parent: "app",
  backgroundColor: "#0b1420",
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: MainScene,
};
window.game = new Phaser.Game(config);
window.mountSeaControls(window.game);
window.startVoyage = (captain) => startGame(captain);
// `shown` is the name on the tapped card face: if that slot now holds something else, the tap was late, so ignore it.
window.chooseSeaCard = (index, shown) => {
  const card = G?.deck?.hand[index];
  if (!card || (shown && shown !== card.name && shown !== cardDisplayName(card))) return;
  selectCard(index);
};
window.chooseSeaTarget = (index) => playCardOnTarget(index);
window.endSeaTurn = () => endTurn();
// Deterministic check of the real Full Moon card path, not an art-only toggle.
window.testBroderickFullMoonCard = () => {
  if (G?.captainKey !== 'Broderick' || !G.combat || G.combat.over || G.player.fullMoonActive) return false;
  const card = G.pool.find(c => c.fullMoonSweep);
  if (!card) return false;
  G.player.clip = [];
  G.combat.energy = Math.max(3, G.combat.energy);
  G.deck.hand.push({...card}); render();
  selectCard(G.deck.hand.length - 1);
  return !!G.player.fullMoonActive;
};
// Deterministic checks exercise the real card and victory/reward paths.
window.testBranchFuryCard = (lethal = false) => {
  if (!G?.combat || G.combat.over || G.captainKey !== 'Branch') return false;
  const card = G.pool.find(c => c.name === "Branch's Fury");
  if (!card) return false;
  G.combat.energy = Math.max(3, G.combat.energy);
  if (lethal) G.combat.enemies.forEach(e => { e.hp = 1; });
  G.deck.hand.push({...card}); render();
  selectCard(G.deck.hand.length - 1); playCardOnTarget(G.combat.enemies.findIndex(e => e.alive));
  return true;
};
window.testBranchHaymakerCard = () => {
  if (!G?.combat || G.combat.over || G.captainKey !== 'Branch') return false;
  const card = G.pool.find(c => c.name === 'Wildfire Haymaker');
  if (!card) return false;
  G.combat.energy = Math.max(3, G.combat.energy);
  G.deck.hand.push({...card}); render();
  selectCard(G.deck.hand.length - 1);
  if (G.combat.pendingCardIdx != null) playCardOnTarget(G.combat.enemies.findIndex(e => e.alive));
  return true;
};
window.testBranchMegatonCard = (lethal = false, targetIndex = 0) => {
  if (!G?.combat || G.combat.over || G.captainKey !== 'Branch') return false;
  const scene = window.game.scene.getScenes(true)[0];
  if (scene?.playerBody?.getData("clarityAttackPlaying")) return false;
  const card = G.pool.find(c => c.name === 'Fireball Candy - Megaton');
  if (!card || !G.combat.enemies[targetIndex]?.alive) return false;
  G.combat.energy = Math.max(3, G.combat.energy);
  if (lethal) G.combat.enemies.forEach(e => { e.hp = 1; });
  G.deck.hand.push({...card}); render();
  selectCard(G.deck.hand.length - 1); playCardOnTarget(targetIndex);
  return true;
};
window.testBranchEviscerateCard = (lethal = false) => {
  if (!G?.combat || G.combat.over || G.captainKey !== 'Branch') return false;
  const scene = window.game.scene.getScenes(true)[0];
  if (scene?.playerBody?.getData("clarityAttackPlaying")) return false;
  const card = G.pool.find(c => c.name === 'Fireball Candy - Eviscerate');
  if (!card) return false;
  G.combat.energy = Math.max(3, G.combat.energy);
  if (lethal) G.combat.enemies.forEach(e => { e.hp = 1; });
  G.deck.hand.push({...card}); render();
  selectCard(G.deck.hand.length - 1);
  if (G.combat.pendingCardIdx != null) playCardOnTarget(G.combat.enemies.findIndex(e => e.alive));
  return true;
};
window.testSeaVictory = () => {
  if (!G?.combat || G.combat.over) return false;
  G.combat.enemies.forEach(e => { e.hp = 0; e.alive = false; });
  checkCombatEnd(); render(); return true;
};
window.playtest = () => ({
  scene: window.game.scene.getScenes(true)[0]?.scene.key,
  captain: G?.captainKey || null,
  victory: G?.pendingVictory || null,
  victoryVisible: !!document.getElementById('sea-victory'),
  rubees: G?.rubees,
  rewardCards: G?.pendingReward?.map(c => c.name) || null,
  act: G?.act || null,
  hp: G?.player?.hp,
  energy: G?.combat?.energy,
  phase: G?.combat?.phase,
  hand: G?.combat ? G.deck.hand.map((card, index) => ({index, name:card.name, cost:currentCost(card), affordable:affordable(card)})) : [],
  enemies: G?.combat?.enemies.map((e) => ({name:e.name, hp:e.hp, alive:e.alive, intent:getIntent(e)})),
  readability: {cards:document.querySelectorAll('.sea-readable-card').length, intents:Array.from(document.querySelectorAll('.sea-readable-intent')).map(el=>el.textContent)},
  pendingCard: G?.combat?.pendingCardIdx,
  battlePlacement: (() => {
    const scene = window.game.scene.getScenes(true)[0];
    return { captain: scene?.playerContainer ? {x:scene.playerContainer.x, feetY:scene.playerContainer.y+75, scale:scene.playerBody.scaleX, originY:scene.playerBody.originY, visibleHeight:scene.playerBody.getData?.("visibleModelHeight")} : null,
      enemies: Object.values(scene?.enemySprites || {}).map(s => ({x:s.container.x, feetY:s.container.y+75})) };
  })(),
  saved: hasSavedGame(),
  errors: window.gameErrors.getErrors(),
  sprite: window.game.scene.getScenes(true)[0]?.playerBody?.texture?.key || null,
  frame: window.game.scene.getScenes(true)[0]?.playerBody?.frame?.name || null,
  broderick: G?.captainKey === 'Broderick' ? {fullMoon: !!G.player.fullMoonActive, artFullMoon: !!window.game.scene.getScenes(true)[0]?.playerBody?.getData('fullMoonArt'), visibleHeight: window.game.scene.getScenes(true)[0]?.playerBody?.getData('visibleModelHeight')} : null,
  stance: G?.player?.stance,
  artStance: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("stance"),
  clarity: G?.player?.clarity,
  attackAnimation: window.game.scene.getScenes(true)[0]?.playerBody?.anims?.currentAnim?.key,
  attackPlaying: !!window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("clarityAttackPlaying"),
  attackCount: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("clarityAttackCount") || 0,
  fistAttackCount: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("fistAttackCount") || 0,
  branchPunchCount: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("branchPunchCount") || 0,
  branchPunchCard: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("branchPunchCard") || null,
  branchBurnCount: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("branchBurnCount") || 0,
  branchBurnCard: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("branchBurnCard") || null,
  branchSpecialCount: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("branchSpecialCount") || 0,
  branchSpecialCard: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("branchSpecialCard") || null,
  branchSpecialKind: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("branchSpecialKind") || null,
  megaton: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("megatonState") || null,
  eviscerate: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("eviscerateState") || null,
  playerStatus: G?.player?.status || null,
  haymaker: window.game.scene.getScenes(true)[0]?.playerBody?.getData?.("haymakerState") || null
});
// Art-only approval preview: does not change combat rules or the player's stance.
window.previewRileyStance = (stance) => {
  if (!["FourSword", "FistBlade", "Entropy"].includes(stance)) return false;
  const scene = window.game.scene.getScenes(true)[0];
  if (G?.captainKey !== "Riley" || !scene?.playerBody) return false;
  window.updateSeaCaptainStance(scene, scene.playerBody, stance);
  return scene.playerBody.getData("stance") === stance;
};

// Deterministic visual test entry: keeps encounter data intact while opening the chart.
window.previewSeaChart = () => {
  const scene = window.game.scene.getScenes(true)[0];
  if (!G) startGame('Branch');
  G.pendingMapChoice = true;
  scene.combatBuilt = false;
  scene.clearRoot();
  window.drawSeaChart(G, getCurrentNode(), chooseNextNode);
  return window.voyageState();
};

// Deterministic Broderick checks use the same selection and card resolution as play.
window.testBroderickCard = (name) => {
  if (G?.captainKey !== 'Broderick' || !G.combat || G.combat.over || G.combat.phase !== 'player') return false;
  const sprite = window.game.scene.getScenes(true)[0]?.playerBody;
  if (sprite?.getData('clarityAttackPlaying')) return false;
  const card = [...G.pool, ...CAPTAINS.Broderick.starter].find(c => c.name === name);
  if (!card) return false;
  G.combat.energy = Math.max(10, G.combat.energy);
  G.deck.hand.push({...card}); render();
  selectCard(G.deck.hand.length - 1);
  if (G.combat.pendingCardIdx != null) playCardOnTarget(G.combat.enemies.findIndex(e => e.alive));
  return true;
};
window.broderickCombatSnapshot = () => ({
  block:G?.player?.block, clip:G?.player?.clip?.slice(), energy:G?.combat?.energy,
  fullMoon:!!G?.player?.fullMoonActive, phase:G?.combat?.phase,
  hp:G?.combat?.enemies.map(e=>e.hp), animation:window.broderickAnimationState?.(),
  errors:window.gameErrors.getErrors()
});
