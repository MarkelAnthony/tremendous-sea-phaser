// The Captain's Log keeps a record of every voyage. It only watches: it never changes a rule, and if anything in here fails, play carries on.
// The record of a voyage in progress is part of the game itself (G.rec), so it is saved and resumed with the voyage.
(() => {
  const KEY = "tremendousSeaLog", KEEP = 60, VERSION = 1;
  const quiet = f => (...a) => { try { return f(...a); } catch (e) { console.warn("log", e); } };
  const blank = () => ({v:VERSION, runs:[], life:{}});
  function read(){ try { const l = JSON.parse(localStorage.getItem(KEY)); return l && l.v === VERSION && Array.isArray(l.runs) && l.life ? l : blank(); } catch(e){ return blank(); } }
  function write(log){ while (true){ try { localStorage.setItem(KEY, JSON.stringify(log)); return true; } catch(e){ if (!log.runs.length) return false; log.runs.pop(); } } }
  const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
  const stopNo = () => (getCurrentNode()?.floor ?? 0) + 1;

  const fresh = late => ({id:Date.now().toString(36) + Math.floor(Math.random()*1e6).toString(36), t:Date.now(), ms:0, late:late ? 1 : 0, test:typeof CARD_TESTING !== "undefined" && CARD_TESTING ? 1 : 0, f:[], c:[], played:{}, dmg:0, best:0, foes:0});
  const rec = () => { if (!G) return null; if (!G.rec) G.rec = fresh(true); return G.rec; };

  /** Closes a voyage, adds it to the log and to the lifetime totals. Each voyage can only be counted once. */
  function finish(g, result, foe, kind){
    const r = g && g.rec; if (!r || r.done) return;
    r.done = 1;
    if (result === "left" && !r.f.length) return;   // looked around and went home: not a voyage
    const log = read(); if (log.runs.some(x => x.id === r.id)) return;
    const node = (g.mapFloors || []).flat().find(n => n.id === g.currentNodeId), act = g.act || 1, stop = (node ? node.floor : 0) + 1, cap = g.captainKey;
    const L = log.life[cap] ??= {n:0, won:0, lost:0, left:0, act:0, stop:0, ms:0, dmg:0, best:0, foes:0, sunk:{}, beat:{}, played:{}};
    const reach = act * 100 + stop + (g.finaleStarted ? 50 : 0) + (result === "won" ? 500 : 0), before = L.reach || 0;
    r.first = !before; r.record = reach > before && L.n > 0 ? 1 : 0; L.reach = Math.max(before, reach); if (reach > before){ L.act = act; L.stop = stop; L.fin = g.finaleStarted ? 1 : 0; }
    L.n++; L[result]++; L.ms += r.ms; L.dmg += r.dmg; L.best = Math.max(L.best, r.best); L.foes += r.foes;
    for (const k in r.played) bump(L.played, k, r.played[k]);
    for (const f of r.f) if (f[3]) bump(L.beat, f[2]);
    if (result === "lost" && foe) bump(L.sunk, foe);
    if (result === "won") L.fast = Math.min(L.fast || 1e12, r.ms);
    log.runs.unshift({id:r.id, cap, res:result, t:r.t, ms:r.ms, act, stop, fin:g.finaleStarted ? 1 : 0, foe:result === "lost" ? foe || "" : "", kind:kind || "", hp:g.player.hp, max:g.player.maxHp, rub:g.rubees || 0,
      deck:g.deck.all.map(c => c.name), gear:(g.player.relics || []).map(x => x.name), f:r.f, c:r.c, dmg:r.dmg, best:r.best, foes:r.foes, late:r.late, test:r.test, rec:r.record});
    log.runs.length = Math.min(log.runs.length, KEEP); write(log);
  }

  // Damage is measured by what enemies actually lose, so burning, bleeding and every other source counts.
  let hpSeen = new WeakMap(), turnKey = "", turnDmg = 0, tick = 0;
  function measure(){
    const c = G && G.combat, r = G && G.rec; if (!c || !r || r.done) return;
    const k = c.turn + "|" + r.f.length; if (k !== turnKey){ turnKey = k; turnDmg = 0; }
    for (const e of c.enemies){ const was = hpSeen.get(e); if (was !== undefined && e.hp < was){ r.dmg += was - e.hp; turnDmg += was - e.hp; } hpSeen.set(e, e.hp); }
    r.best = Math.max(r.best, turnDmg);
  }
  function closeFight(){
    const c = G && G.combat, r = G && G.rec; if (!c || !c.over || !r || r.done || c.logged) return;
    c.logged = true; measure(); const from = c.logHp || [G.player.hp, G.player.maxHp];
    r.foes += c.win ? c.enemies.length : c.enemies.filter(e => !e.alive).length;
    r.f.push([G.act, G.finaleStarted ? "finale" : c.fightKind, c.foeName, c.win ? 1 : 0, from[0], c.win ? G.player.hp : 0, G.player.maxHp, c.turn]);
  }
  const chose = (kind, options, taken) => { const r = rec(); if (r && !r.done) r.c.push([G.act, kind, options, taken]); };
  const wrap = (base, before, after) => function(...a){ if (before) quiet(before)(...a); const out = base.apply(this, a); if (after) quiet(after)(...a); return out; };

  startGame = wrap(startGame, () => { const old = G && !G.over ? G : loadSavedGame(); if (old) finish(old, "left"); }, () => { G.rec = fresh(false); });
  restart = wrap(restart, () => { if (G && !G.over) finish(G, "left"); });
  enterCombatFull = wrap(enterCombatFull, () => { rec(); G.logHp = [G.player.hp, G.player.maxHp]; }, () => { G.combat.logHp = G.logHp; delete G.logHp; hpSeen = new WeakMap(); turnKey = ""; measure(); });
  { const base = checkCombatEnd; checkCombatEnd = function(){ quiet(measure)(); const out = base.apply(this, arguments); quiet(closeFight)(); return out; }; }
  onNewCardPlayed = wrap(onNewCardPlayed, card => { const r = rec(); if (r && card) bump(r.played, card.name); });
  pickReward = wrap(pickReward, i => chose("card", (G.pendingReward || []).map(c => c.name), G.pendingReward?.[i]?.name || ""));
  pickRelicChoice = wrap(pickRelicChoice, i => chose("gear", G.pendingRelicChoice.choices.map(c => c.name), G.pendingRelicChoice.choices[i]?.name || ""));
  buyShopCard = wrap(buyShopCard, i => { const s = G.pendingShop, x = s?.cards[i]; if (x && G.rubees >= x.shopPrice) chose("shop", s.cards.map(c => c.name), x.name); });
  buyShopGear = wrap(buyShopGear, i => { const s = G.pendingShop, x = s?.gear[i]; if (x && G.rubees >= x.shopPrice) chose("shop gear", s.gear.map(c => c.name), x.name); });
  removeCardByName = wrap(removeCardByName, n => chose("remove", [], n));
  resolveEvent = wrap(resolveEvent, pick => { const e = G.pendingEvent; if (e) chose("event", [e.actEvent || (e.crew ? e.crewData?.id : e.effect) || ""], pick); });
  /** Called every time the screen is drawn, just before the voyage is saved. */
  const watch = quiet(() => {
    rec();   // a voyage begun before the log existed gets a record from here on
    const now = Date.now(); if (G && !G.over && tick && G.rec) G.rec.ms += Math.min(now - tick, 60000); tick = now;
    if (!G || !G.over) return measure();
    if (G.combat) closeFight(); const last = G.combat; finish(G, G.won ? "won" : "lost", last?.foeName, last ? (G.finaleStarted ? "finale" : last.fightKind) : "");
  });

  /** A plain text copy of the latest voyages, small enough to paste into a message. */
  function share(n = 10){
    const log = read(), short = {common:"c", elite:"E", boss:"B", finale:"F"}, out = [`TREMENDOUS SEA LOG v${VERSION} | ${log.runs.length} kept`];
    for (const c in log.life){ const l = log.life[c]; out.push(`${c}: ${l.n} voyages, won ${l.won}, lost ${l.lost}, left ${l.left}, best act ${l.act} stop ${l.stop}`); }
    for (const r of log.runs.slice(0, n)){
      out.push("", `# ${r.cap} ${r.res} act ${r.act} stop ${r.stop}${r.foe ? " to " + r.foe : ""} | ${Math.round(r.ms/60000)} min | ${new Date(r.t).toISOString().slice(0,10)}${r.late ? " | started before the log" : ""}${r.test ? " | card testing on" : ""}`,
        "fights " + r.f.map(f => `${f[0]}${short[f[1]] || "?"} ${f[2]} ${f[4]}>${f[5]}/${f[6]} t${f[7]}`).join("; "),
        "picks " + r.c.map(c => `${c[0]} ${c[1]}: ${c[3] || "skip"}${c[2].length > 1 ? " of " + c[2].filter(x => x !== c[3]).join(", ") : c[1] === "event" ? " at " + c[2][0] : ""}`).join("; "),
        "deck " + Object.entries(r.deck.reduce((o, k) => (bump(o, k), o), {})).map(([k, v]) => v > 1 ? `${k} x${v}` : k).join(", "), "gear " + r.gear.join(", "));
    }
    return out.join("\n");
  }
  const gearId = name => [...RELIC_POOL, ...BOSS_RELIC_POOL].find(g => g.name === name)?.id;
  window.seaLog = {read, share, watch, gearId};
})();
