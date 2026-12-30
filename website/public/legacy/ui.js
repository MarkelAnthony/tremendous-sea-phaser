// Approved Phase 1 resolver: unchanged effects, stepped at animation contacts.
// ============ GAME STATE ============
let G = null; // global game state

function freshDeck(starter){
  return { all: starter.map(c=>({...c})), draw: [], discard: [], hand: [] };
}
const SAVE_KEY = "tremendousSeaSave";
function saveGame(){
  if (!G || !G.captainKey || G.over) return;
  try {
    const serialized = JSON.stringify(G, (key, value) => {
      if (key === "cap") return undefined; // re-derived from captainKey on load
      if (value instanceof Set) return {__isSet: true, values: [...value]};
      if (typeof value === "function") return undefined;
      return value;
    });
    localStorage.setItem(SAVE_KEY, serialized);
  } catch(e) { /* localStorage unavailable or full; fail silently, not critical */ }
}
function clearSave(){
  try { localStorage.removeItem(SAVE_KEY); } catch(e) {}
}
function hasSavedGame(){
  try { return !!localStorage.getItem(SAVE_KEY); } catch(e) { return false; }
}
function loadSavedGame(){
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw, (key, value) => {
      if (value && value.__isSet) return new Set(value.values);
      return value;
    });
    if (!parsed || !parsed.captainKey || !CAPTAINS[parsed.captainKey]) return null;
    parsed.cap = CAPTAINS[parsed.captainKey];
    refreshSavedGear(parsed);
    refreshSavedCards(parsed);
    return parsed;
  } catch(e) { return null; }
}
function resumeGame(){
  const loaded = loadSavedGame();
  if (loaded){ G = loaded; render(); } else { clearSave(); render(); }
}
function shuffle(arr){ for(let i=arr.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; } return arr; }

function newCombatReset(deck){
  deck.draw = shuffle(deck.all.map(c=>({...c})));
  deck.discard = [];
  deck.hand = [];
}
function drawCards(deck, n){
  const out = drawCardsRaw(deck, n);
  if (typeof G !== "undefined" && G && G.combat && G.combat.wolfTurns > 0) wolfSweepHand();
  return out;
}
function drawCardsRaw(deck, n){
  const cap = (typeof G !== "undefined" && G && G.player && typeof hasRelicHook === "function" && hasRelicHook("sugarRushSatchel")) ? 4 : 8;
  for(let i=0;i<n;i++){
    if (deck.hand.length>=cap) break;
    if (deck.draw.length===0){
      if (deck.discard.length===0) return;
      deck.draw = shuffle(deck.discard); deck.discard=[];
    }
    deck.hand.push(deck.draw.pop());
  }
}
function discardHand(deck){ deck.discard.push(...deck.hand); deck.hand=[]; }

// ---- Voyage routes (2026-12-25) ----
// Every voyage is drawn fresh: routes wander, split and rejoin without ever crossing, and each stretch of sea has its own
// character, so where you steer decides what you meet. Hundreds of charts are rolled and the best one is kept, judged on
// real choices at each fork and on giving about as many fights, rests and shops as the game is balanced around.
const SEA_CURRENTS = {
  storm:   {common:.36, elite:.32, event:.12, shop:.06, oasis:.14},   // more Elites, more Gear
  trade:   {common:.44, elite:.09, event:.13, shop:.21, oasis:.13},   // shops to spend in
  strange: {common:.33, elite:.10, event:.38, shop:.06, oasis:.13},   // Mysteries
  calm:    {common:.50, elite:.04, event:.13, shop:.08, oasis:.25},   // fights and rest
};
// shopFrom: the first stage that may hold a shop. In Act 1 your purse is empty until late, so shops wait for the last four stops.
// Per act: lanes, wandering routes, the fewest and most Elites a route may meet, and what an average route should hold.
const VOYAGE_SHAPE = {
  3: {lanes:4, walks:4, elite:[1,3], oasis:1, shop:1, shopFrom:10, common:4, aim:{common:6.2, elite:1.9, event:2.2, shop:1.2, oasis:2.5}},
  4: {lanes:5, walks:5, elite:[2,5], oasis:2, shop:1, common:5, aim:{common:8.0, elite:3.2, event:2.4, shop:1.6, oasis:4.0}},
  5: {lanes:5, walks:6, elite:[3,6], oasis:2, shop:1, common:4, aim:{common:6.6, elite:4.0, event:1.9, shop:1.5, oasis:4.2}},
};
function rollVoyage(stages, shape){
  const L = shape.lanes, mid = (L-1)/2, rows = Array.from({length:stages}, ()=>new Map());
  const at = (f, lane)=>{ if (!rows[f].has(lane)) rows[f].set(lane, {floor:f, lane, kind:"common", out:new Set(), from:new Set()}); return rows[f].get(lane); };
  const crosses = (f, a, b)=>{ for (const n of rows[f].values()) for (const t of n.out) if ((n.lane-a)*(t-b) < 0) return true; return false; };
  const link = (f, a, b)=>{ if (crosses(f, a, b)) return false; at(f, a).out.add(b); at(f+1, b).from.add(a); return true; };
  const first = 1, last = stages-3;
  const starts = shuffle(Array.from({length:L}, (_,i)=>i));
  for (let w=0; w<shape.walks; w++){
    let lane = starts[w % L]; at(first, lane);
    for (let f=first; f<last; f++){
      const steps = shuffle([-1,0,1,lane<mid?1:-1]).map(d=>lane+d).filter(t=>t>=0 && t<L);
      let to = steps.find(t=>!crosses(f, lane, t)); if (to===undefined) to = lane;
      link(f, lane, to); lane = to;
    }
  }
  // Extra splits, so most ports leave you something to decide.
  for (let f=first; f<last; f++) for (const n of [...rows[f].values()]) for (const d of shuffle([-1,0,1])){
    const t = n.lane+d; if (t<0 || t>=L || n.out.size>=3 || n.out.has(t) || crosses(f, n.lane, t) || Math.random() > (n.out.size<2 ? .92 : .1)) continue;
    // A new port may only open where it can also lead on.
    if (!rows[f+1].has(t) && (f+1>=last || ![t,t-1,t+1].some(x=>rows[f+2].has(x) && link(f+1, t, x)))) continue;
    link(f, n.lane, t);
  }
  // Harbour, last stop before the boss, and the boss.
  const port = at(0, mid); for (const lane of rows[first].keys()){ port.out.add(lane); at(first, lane).from.add(mid); }
  const ends = [...rows[last].keys()].sort((a,b)=>a-b), rest = ends.length>2 ? [mid-1, mid+1] : [mid-.5, mid+.5];
  ends.forEach((lane, i)=>{ const t = i < ends.length/2 ? 0 : 1; at(last, lane).out.add(rest[t]); at(last+1, rest[t]).from.add(lane); if (ends.length%2 && i===(ends.length-1)/2){ at(last, lane).out.add(rest[1]); at(last+1, rest[1]).from.add(lane); } });
  for (const n of rows[last+1].values()){ n.out.add(mid); at(stages-1, mid).from.add(n.lane); }
  at(stages-1, mid).kind = "boss";
  // Each lane drifts between two kinds of water as the voyage goes on.
  const names = Object.keys(SEA_CURRENTS), turn = Math.floor(stages*(.4+Math.random()*.2)), early = shuffle(names), late = shuffle(names);
  for (let f=1; f<stages-1; f++) for (const n of rows[f].values()){
    const water = SEA_CURRENTS[(f<turn ? early : late)[n.lane % names.length|0]] || SEA_CURRENTS.calm, prev = [...n.from].map(l=>rows[f-1].get(l)), w = {...water};
    n.water = water;
    if (f===stages-2){ n.kind = Math.random()<.82 ? "oasis" : "shop"; continue; }
    if (f<4) w.elite = 0; if (f<(shape.shopFrom||3)) w.shop = 0; if (f<2) w.oasis = 0; if (f===1) w.common *= 2;
    if (f===stages-3){ w.oasis = 0; w.shop *= .5; }
    for (const p of prev) if (p.kind!=="common") w[p.kind] = 0;                       // never two of the same special in a row
    for (const p of prev) for (const s of p.out){ const o = rows[f].get(s); if (o && o!==n && o.done) w[o.kind] *= .16; }   // a fork should offer different things
    let roll = Math.random()*Object.values(w).reduce((a,b)=>a+b, 0); n.kind = "common";
    for (const k in w){ roll -= w[k]; if (roll<0){ n.kind = k; break; } }
    n.done = true;
  }
  return rows;
}
function judgeVoyage(rows, shape){
  const kinds = Object.keys(shape.aim), lo = new Map(), hi = new Map(), avg = new Map(), short = new Map(), NEED = [["elite", shape.elite[0], 40], ["oasis", shape.oasis, 30], ["shop", shape.shop, 22]]; let forced = 0, same = 0, forks = 0, stops = 0;
  for (let f=rows.length-1; f>=0; f--) for (const n of rows[f].values()){
    const next = [...n.out].map(l=>rows[f+1].get(l)), l = {}, h = {}, a = {}; stops++;
    for (const k of kinds){ const me = n.kind===k ? 1 : 0;
      l[k] = me + (next.length ? Math.min(...next.map(x=>lo.get(x)[k])) : 0); h[k] = me + (next.length ? Math.max(...next.map(x=>hi.get(x)[k])) : 0);
      a[k] = me + next.reduce((t,x)=>t+avg.get(x)[k], 0)/(next.length||1); }
    lo.set(n, l); hi.set(n, h); avg.set(n, a);
    // How often a route from here still falls short of each promise (needing 0, 1, 2 ... more). Gives refining something to climb.
    short.set(n, NEED.map(([k, need], q)=>Array.from({length:need+1}, (_, want)=>{ const left = Math.max(0, want-(n.kind===k ? 1 : 0)); return left===0 ? 0 : next.length ? next.reduce((t,x)=>t+short.get(x)[q][left], 0)/next.length : 1; })));
    if (f>0 && f<rows.length-3){ if (next.length<2) forced++; else { forks++; if (new Set(next.map(x=>x.kind)).size===1) same++; } }
  }
  const s = [...rows[0].values()][0], L = lo.get(s), H = hi.get(s), A = avg.get(s); let bad = 0;
  NEED.forEach(([k, need, cost], q)=>{ const miss = short.get(s)[q][need]; if (miss>0) bad += 3 + cost*Math.sqrt(miss); });
  bad += 6*Math.max(0, H.elite-shape.elite[1]) + 4*Math.max(0, shape.common-L.common);
  for (const k of kinds) bad += (k==="elite" ? 3 : k==="shop" ? 4 : 1.5)*Math.abs(A[k]-shape.aim[k]);
  return bad + 22*forced/(forced+forks) + 30*same/Math.max(1, forks) + 2*Math.max(0, H.shop-3) + Math.max(0, H.event-5) - .8*(H.elite-L.elite) - .5*(H.event-L.event) - .4*(H.shop-L.shop);
}
/** Promises are kept, not hoped for: walk the route that falls furthest short and put the missing port on it, until no route does. */
function keepPromises(rows, shape){
  const last = rows.length-3;
  for (const [kind, need, from] of [["elite", shape.elite[0], 4], ["oasis", shape.oasis, 2], ["shop", shape.shop, shape.shopFrom||3]]) for (let round=0; round<24; round++){
    const lo = new Map();
    for (let f=rows.length-1; f>=0; f--) for (const n of rows[f].values()) lo.set(n, (n.kind===kind ? 1 : 0) + (n.out.size ? Math.min(...[...n.out].map(l=>lo.get(rows[f+1].get(l)))) : 0));
    let n = [...rows[0].values()][0]; if (lo.get(n) >= need) break;
    const way = []; while (n.out.size){ const next = [...n.out].map(l=>rows[n.floor+1].get(l)), least = Math.min(...next.map(x=>lo.get(x))); n = next.filter(x=>lo.get(x)===least)[0]; way.push(n); }
    const beside = x=>[...[...x.from].map(l=>rows[x.floor-1].get(l)), ...[...x.out].map(l=>rows[x.floor+1].get(l))].some(y=>y.kind===kind);
    const spots = way.filter(x=>x.floor>=from && x.floor<=last && !x.kept && !beside(x) && !(kind==="oasis" && x.floor===last));
    if (!spots.length) break;
    const busy = x=>x.from.size + x.out.size, best = Math.max(...spots.map(busy)), spot = shuffle(spots.filter(x=>busy(x)===best))[0];
    spot.kind = kind; spot.kept = true;
  }
}
/** How many promised ports the unluckiest routes still miss. */
function brokenPromises(rows, shape){
  let missing = 0;
  for (const [kind, need] of [["elite", shape.elite[0]], ["oasis", shape.oasis], ["shop", shape.shop]]){
    const lo = new Map();
    for (let f=rows.length-1; f>=0; f--) for (const n of rows[f].values()) lo.set(n, (n.kind===kind ? 1 : 0) + (n.out.size ? Math.min(...[...n.out].map(l=>lo.get(rows[f+1].get(l)))) : 0));
    missing += Math.max(0, need-lo.get([...rows[0].values()][0]));
  }
  return missing;
}
/** Swap single ports for something that suits the chart better. Dead odds (0) stay dead, and the same special never comes twice in a row. */
function refineVoyage(rows, shape, tries){
  let score = judgeVoyage(rows, shape); const last = rows.length-3, all = rows.slice(2, last+2).flatMap(r=>[...r.values()]);
  for (let i=0; i<tries; i++){
    const n = all[Math.floor(Math.random()*all.length)], was = n.kind, f = n.floor; if (n.kept) continue;
    const near = [...[...n.from].map(l=>rows[f-1].get(l)), ...[...n.out].map(l=>rows[f+1].get(l))].map(x=>x.kind);
    const may = (f>last ? ["oasis","shop"] : ["common", f>=4 && "elite", "event", f>=(shape.shopFrom||3) && "shop", f<last && "oasis"]).filter(k=>k && k!==was && (k==="common" || !near.includes(k)));
    if (!may.length) continue;
    n.kind = may[Math.floor(Math.random()*may.length)];
    const now = judgeVoyage(rows, shape); if (now<score) score = now; else n.kind = was;
  }
  return score;
}
function buildBranchingMap(commons, elites, bosses, laneCount, eliteFloorPlan){
  const shape = VOYAGE_SHAPE[laneCount] || VOYAGE_SHAPE[4], stages = {3:15, 4:21, 5:20}[laneCount] || 21;
  let best = null, fewest = Infinity;
  // Draw it again if any route would still miss its shop, its rest or its Elites.
  for (let go=0; go<8 && fewest>0; go++){
    let rows = null, low = Infinity;
    for (let i=0; i<40; i++){ const r = rollVoyage(stages, shape), score = judgeVoyage(r, shape); if (score<low){ rows = r; low = score; } }
    keepPromises(rows, shape); refineVoyage(rows, shape, 320); keepPromises(rows, shape);
    const broken = brokenPromises(rows, shape); if (broken<fewest){ best = rows; fewest = broken; }
  }
  let id = 0; const ids = new Map(), met = new Map();
  const floors = best.map(row=>[...row.values()].sort((a,b)=>a.lane-b.lane));
  floors.flat().forEach(n=>ids.set(n, `n${id++}`));
  const pick = l=>l[Math.floor(Math.random()*l.length)];
  return floors.map((row, f)=>row.map(n=>{
    // How likely a route here has already met each Elite, so the same one rarely shows up twice.
    const before = {}; for (const l of n.from) for (const [k, v] of Object.entries(met.get(best[f-1].get(l)))) before[k] = (before[k]||0) + v/n.from.size;
    let def = null;
    if (n.kind==="common") def = pick(commons); else if (n.kind==="boss") def = pick(bosses);
    else if (n.kind==="elite"){ const least = Math.min(...elites.map(e=>before[e.name]||0)); def = pick(elites.filter(e=>(before[e.name]||0)<=least+.001)); before[def.name] = 1; }
    met.set(n, before);
    return {id:ids.get(n), floor:f, lane:n.lane, lanes:shape.lanes, kind:n.kind, def, connectsTo:[...n.out].sort((a,b)=>a-b).map(l=>ids.get(best[f+1].get(l)))};
  }));
}
function findNodeById(id){
  if (id === "start" && G.startNode) return G.startNode;
  if (!G.mapFloors) return null;
  for (const floor of G.mapFloors){
    const found = floor.find(n=>n.id===id);
    if (found) return found;
  }
  return null;
}
function getCurrentNode(){ return findNodeById(G.currentNodeId); }
function startMapAtEntry(){
  G.currentNodeId = G.mapFloors[0][0].id;
  G.visitedNodeIds = new Set([G.currentNodeId]);
  G.pendingMapChoice = false;
}
function advanceFromCurrentNode(){
  const node = getCurrentNode();
  if (!node) return;
  if (node.connectsTo.length === 0) return; // boss node, handled elsewhere
  if (pressResume()) return; // a reward taken in the middle of a press-your-luck event
  G.pendingMapChoice = true;
  render();
}
function chooseNextNode(nodeId){
  G.pendingMapChoice = false;
  G.currentNodeId = nodeId;
  G.visitedNodeIds.add(nodeId);
  advanceNode();
}

function startGame(captainKey){
  const cap = CAPTAINS[captainKey];
  G = {
    captainKey, cap,
    player: makeCombatant(cap.name, cap.maxHp, {}),
    deck: freshDeck(cap.starter),
    pool: cap.pool.map(c=>({...c})),
    act: 1,
    mapFloors: buildBranchingMap(ACT1_COMMONS, ACT1_ELITES, ACT1_BOSSES, 3, [true, false]),
    currentNodeId: null,
    visitedNodeIds: new Set(),
    pendingMapChoice: false,
    combat: null,
    log: [],
    over: false,
    won: false,
    flameBodyDone:false,
    rubees: 0,
    removalPrice: 50,
    healPrice: 20,
    crewEventsSeen: new Set(),
    crewPrereqsMet: new Set(),
    pendingCrewCardAward: null,
    pendingEventGearAward: null,
    pendingBonusEnergyNextFight: 0,
    pendingShopGuardVictory: false,
    seizedCard: null,
    seizedCardReturnTurn: 0,
  };
  startMapAtEntry();
  advanceNode();
}

function pushLog(msg){ G.log.unshift(msg); if(G.log.length>40) G.log.pop(); render(); }
function pushLogQuiet(msg){ G.log.unshift(msg); if(G.log.length>40) G.log.pop(); }

// ============ COMBAT SETUP ============
function spawnEnemies(def){
  const n = def.count || 1;
  const list = [];
  const uofProfiles = [
    {resist:{Slashing:0.25}, weak:{Fire:0.10}, suffix:" (Coral Justicar)"},
    {resist:{Fire:0.25}, weak:{Blunt:0.10}, suffix:" (Ember Warden)"},
    {resist:{Blunt:0.25}, weak:{Slashing:0.10}, suffix:" (Tidal Enforcer)"},
  ];
  for(let i=0;i<n;i++){
    let resist = def.resist, weak = def.weak, nameSuffix = "";
    if (def.tag==="uof" && uofProfiles[i]){
      resist = uofProfiles[i].resist; weak = uofProfiles[i].weak; nameSuffix = uofProfiles[i].suffix;
    }
    const e = makeCombatant(def.name+nameSuffix, def.hp, {resist, weak, armored:def.armored, tag:def.tag, atk:def.atk});
    if (def.tag==="shield8") gainBlock(e,8);
    if (def.tag==="shield25") gainBlock(e,25);
    if (def.tag==="shield20") gainBlock(e,20);
    if (def.tag==="shield25_corrosion") gainBlock(e,25);
    list.push(e);
  }
  return list;
}

// Sea Legs (Iron-Hulled Coast Bandit): the rolling deck makes you draw 1 fewer card on your first turn.
function openingDrawCount(){
  const seaLegs = G.combat?.enemies?.find(e => e.alive && e.tag === "sea_legs");
  if (!seaLegs) return 5;
  pushLogQuiet(`🌊 ${seaLegs.name}'s Sea Legs rock the deck. You draw 1 fewer card this turn.`);
  return 4;
}

function enterCombat(def){
  newCombatReset(G.deck);
  G.player.block = 0;
  G.player.status = newStatus();
  G.player.hitBefore = false;
  G.player._t1 = true;
  G.combat = {
    startRubees: G.rubees,
    foeName: def.name,
    enemies: spawnEnemies(def),
    immovableCharge: {on:false},
    turn: 1,
    phase: "player", // player | resolving
    selectedCard: null,
    over: false,
    win: null,
  };
  drawCards(G.deck, openingDrawCount());
  pushLogQuiet(`--- Combat begins: ${def.name}${def.count>1?` x${def.count}`:""} ---`);
  render();
}

function endCombatCleanup(){
  discardHand(G.deck);
  G.combat = null;
}

// ============ PLAYER CARD PLAY ============
function currentCost(card){
  let cost = card.cost;
  if (!G.combat) return cost;
  if (card.name==="Charred Cross" && G.combat.lastCardName==="Flame Jab") cost = 1;
  if (card.name==="Scorch Kick" && G.combat.attacksPlayedThisTurn===1) cost = 0;
  if (card.name==="Wildfire Haymaker" && G.combat.prevTurnCardNames.includes("Flame Jab") && G.combat.prevTurnCardNames.includes("Charred Cross")) cost = 2;
  if (card.name==="Fuel the Fire" && G.combat.fuelDiscountReady) cost = 0;
  if (card.escalatingCost) cost += card.escalatingCost * (G.combat.thisTurnCardNames||[]).filter(n=>n===card.name).length;
  if (G.combat.nextAttackDiscount && card.dmg > 0) cost = Math.max(0, cost - G.combat.nextAttackDiscount);
  if (G.combat.nextEntropyFree && isRiley() && card.homeStance === "Entropy") cost = 0;
  if (isRiley() && card.homeStance==="Entropy" && G.player.stance==="Entropy" && !card.locked){
    cost = Math.max(0, cost - 1);
  }
  if (card.name==="Kill Shot" && G.combat.linedUp){
    cost = Math.max(0, cost - 1);
  }
  if (isRiley() && card.costLessIfTargetBleeding && G.combat.enemies.some(e=>e.alive && e.status.bleed>0)){
    cost = Math.max(0, cost - card.costLessIfTargetBleeding);
  }
  if (hasRelicHook("crackedHourglass") && (((G.combat.cardsPlayedThisTurnCount||0)+1) % 4 === 0)) cost = 0;
  if (hasRelicHook("fracturedHourglass") && G.combat.switchDiscount) cost = Math.max(0, cost - 1);
  if (G.combat.freePunches > 0 && isNovaPunch(card)) cost = 0;
  if (hasRelicHook("utilityJacket") && card.loadBullet && !G.combat.usedJacket) cost = 0;
  if (hasRelicHook("lycanBloodWine") && G.player.fullMoonActive && card.name === "Savage Claw" && !G.combat.usedBloodWine) cost = 0;
  if (hasRelicHook("sugarRushSatchel") && card.exhaust){
    cost = 0;
  }
  return cost;
}
function affordable(card){
  const dazeMod = G.player.status.rattled>0 ? 1 : 0;
  if (isRiley() && card.locked && G.player.stance !== card.homeStance) return false;
  if (isBroderick() && card.requiresEmptyClip && G.player.clip.length > 0 && !(card.fullMoonSweep && hasRelicHook("pocketMoon"))) return false;
  if (isRiley() && card.requiresMinClarity && G.player.clarity < card.requiresMinClarity) return false;
  if (isRiley() && card.consumesClarityCost && G.player.clarity < card.consumesClarityCost) return false;
  if (isRiley() && card.requiresSwitchedThisTurn && !G.combat.switchedThisTurn) return false;
  if (G.player.status.muted > 0 && cardRarity(card) !== "Common") return false;
  return (currentCost(card) + dazeMod) <= G.combat.energy;
}

function selectCard(idx){
  if (!G?.combat || G.combat.over || G.combat.phase!=="player") return;
  const card = G.deck.hand[idx];
  if (!card || !affordable(card)) return; // a quick tap can land on a card that has just left the hand
  const isSingleTargetEffect = (card.dmg>0 && !card.randomHits) || card.enflame>0 || card.bleed>0 || card.tire>0 || card.daze>0 || card.selfDetonate || card.fuelTheFire || card.bankedCoals || card.consumeClarityForDamage>0 || card.scaleWithClarity || (card.consumesBullets>0 && !card.randomHits && !card.distributeAcrossEnemies) || card.dmgPerBulletLoaded>0 || card.consumeClarityMinForDamage>0 || card.doubleThenDetonate || card.detonate || card.needsTarget || card.scent>0 || card.sicEm>0;
  const needsTarget = !card.aoe && isSingleTargetEffect;
  const aliveEnemies = G.combat.enemies.filter(e=>e.alive);
  if (needsTarget && aliveEnemies.length>1){
    G.combat.pendingCardIdx = idx;
    render();
  } else {
    playCard(idx, aliveEnemies[0] || null);
  }
}

function playCardOnTarget(enemyIdx){
  if (!G?.combat || G.combat.pendingCardIdx==null || !G.combat.enemies[enemyIdx]?.alive) return;
  const idx = G.combat.pendingCardIdx;
  G.combat.pendingCardIdx = null;
  playCard(idx, G.combat.enemies[enemyIdx]);
}

function playCard(idx, target, isRepeatedPlay){
  if (!window.rileySupportResolving && window.rileySupportBusy?.()) return;
  if (!isRepeatedPlay && window.rileyBlockPresentationBusy?.()) return;
  const card = isRepeatedPlay ? idx : G.deck.hand[idx];
  const sprite = window.game?.scene.getScenes(true)[0]?.playerBody;
  if (!card || (!isRepeatedPlay && (sprite?.getData("clarityAttackPlaying") || !affordable(card)))) return;
  if (window.novaIntroPlaying) return;
  if (isBranch() && !isRepeatedPlay && G.combat?.novaReady && isNovaPunch(card)) window.novaTargetIdx = target ? G.combat.enemies.indexOf(target) : -1;
  if (isBranch() && !isRepeatedPlay && G.combat?.novaReady && isNovaPunch(card) && !window.novaIntroDone && window.playNovaIntro?.(() => {
    window.novaIntroDone = true;
    try { if (G.combat?.phase === 'player' && !G.combat.over) playCard(idx, target, isRepeatedPlay); } finally { window.novaIntroDone = false; }
  })) return;
  if (isBroderick() && window.queueBroderickCard?.(card, G.player.clip.length === 0, () => {
    if (G.combat?.phase === 'player' && !G.combat.over) playCard(idx, target, isRepeatedPlay);
  }, target ? G.combat.enemies.indexOf(target) : -1, G.player.clip[G.player.clip.length - 1])) return;
  if (isRiley() && !window.rileySupportResolving && window.queueRileySupport?.(card, {
    stance:G.player.stance, hp:G.player.hp, clarity:G.player.clarity,
    debuffs:Object.values(G.player.status).some(v=>typeof v === "number" && v>0),
    doubled:!!(G.combat.nextEntropyCardDoubled && card.homeStance === "Entropy")
  }, () => playCard(idx, target, isRepeatedPlay))) return;
  const before = G.combat?.thisTurnCardNames.length;
  const wasPlaying = window.rileyPlayingCard;
  window.rileyPlayingCard = isRiley();
  window.rileyCardBlockContext = (window.rileyCardBlockContext||0) + 1;
  try { playCardWithContacts(idx, target, isRepeatedPlay); }
  finally { window.rileyPlayingCard = wasPlaying; window.rileyCardBlockContext--; }
  if ((isKnuckleRap(card) || isBasicSlash(card)) && !window.knuckleRapPending && (isRepeatedPlay || G.combat?.thisTurnCardNames.length !== before)) settleRileyBasicAttack(card);
  const attack = card.name === "Fraying Edge" || card.dmg > 0 || card.scaleWithClarity || card.consumeClarityForDamage > 0 || card.consumeClarityMinForDamage > 0;
  if (isRiley() && !attack && (isRepeatedPlay || G.combat?.thisTurnCardNames.length !== before) && !window.rileySupportResolving) window.rileyIdleCue?.(G.player.stance);
}

function playCardWithContacts(idx, target, isRepeatedPlay){
  const sprite = window.game?.scene.getScenes(true)[0]?.playerBody;
  if (!isRepeatedPlay && sprite?.getData("clarityAttackPlaying")) return;
  const card = isRepeatedPlay ? idx : G.deck.hand[idx];
  if (!card || (!isRepeatedPlay && !affordable(card))) return;
  const attack = (isRiley() && card.name === "Fraying Edge") || card.dmg > 0 || card.scaleWithClarity || card.consumeClarityForDamage > 0 || card.consumeClarityMinForDamage > 0 || card.detonate || card.detonateRate || card.doubleThenDetonate || card.dmgFromOwnEnflame;
  if ((!isRiley() && !isBranch()) || !attack || G.player.status.noAttack) {
    window.beginBranchCardAnimation?.(card, isBranch());
    try {
      const run = resolveCardEffects(idx, target, isRepeatedPlay);
      while (!run.next().done) {}
    } finally { window.endBranchCardAnimation?.(); }
    return;
  }
  const scene = window.game?.scene.getScenes(true)[0];
  const chosen = target || G.combat.enemies.find(e => e.alive);
  const runAtStart = G, battleAtStart = G.combat;
  let generator = null, done = false, pending = null;
  const advance = (contact, final) => {
    if (G !== runAtStart || G.combat !== battleAtStart || G.combat.over) return;
    if (!generator) {
      window.beginBranchCardAnimation?.(card, isBranch(), true);
      generator = resolveCardEffects(idx, chosen, isRepeatedPlay, true);
      window.rileyCardBlockContext = (window.rileyCardBlockContext||0) + 1;
      try {
        const prime = generator.next();
        done = prime.done; pending = prime.value;
      } finally { window.rileyCardBlockContext--; }
    }
    window.rileyCardBlockContext = (window.rileyCardBlockContext||0) + 1;
    try {
      if (!done && (final || !pending?.finalEffects)) {
        let next = generator.next();
        while (final && !next.done) next = generator.next();
        done = next.done; pending = next.value;
      }
    } finally { window.rileyCardBlockContext--; }
    if (final && (knuckle || slash)) { window.knuckleRapPending = false; settleRileyBasicAttack(card); }
    if (final) window.endBranchCardAnimation?.();
    window.contactReviewRecord?.(contact, final);
    render();
  };
  const launch = isRiley() ? window.playContactReviewAttack : window.playPhase1BranchAttack;
  // Basic attacks use their own approved motion, regardless of the starting stance.
  const knuckle = isKnuckleRap(card), slash = isBasicSlash(card);
  if (scene?.playerBody && chosen?.alive && launch(scene, sprite, isRiley() ? (knuckle ? "FistBlade" : slash ? "FourSword" : G.player.stance) : card, G.combat.enemies.indexOf(chosen), advance)) { if (knuckle || slash) window.knuckleRapPending = true; return; }
  const run = resolveCardEffects(idx, chosen, isRepeatedPlay);
  while (!run.next().done) {}
}

function isKnuckleRap(card){ return isRiley() && !!card && card.name === "Knuckle Rap"; }
function isBasicSlash(card){ return isRiley() && !!card && card.name === "Basic Slash"; }
// Basic attacks always finish in their destination stance, including exits from Entropy.
function settleRileyBasicAttack(card){
  const destination = isBasicSlash(card) ? "FourSword" : "FistBlade";
  if (!G?.combat || !isRiley() || !G.player.alive || G.player.stance === destination) return;
  // If this very attack pushed Clarity over the top, the overflow wins: Riley stays in Entropy.
  if (G.player.stance === "Entropy" && G.combat.overflowCard === card) { G.combat.overflowCard = null; render(); return; }
  if (G.player.stance === "Entropy"){
    forceRevertFromEntropy(destination);
    G.combat.entropyCardsPlayedThisVisit = 0;
    pushLogQuiet(`${card.name} snaps Riley out of Entropy into ${destination === "FourSword" ? "Four Sword" : "Fist Blade"} Style.`);
  } else {
    const sprite = window.game?.scene.getScenes(true)[0]?.playerBody;
    const flag = sprite?.getData?.("clarityAttackPlaying");
    if (flag) sprite.setData("clarityAttackPlaying", false);
    try { switchStance(destination); } finally { if (flag) sprite.setData("clarityAttackPlaying", true); }
  }
  render();
}
function* resolveCardEffects(idx, target, isRepeatedPlay, contactDriven = false){
  const card = isRepeatedPlay ? idx : G.deck.hand[idx];
  if (!isRepeatedPlay){
    if (isRiley() && card.locked && G.player.stance !== card.homeStance) return; // safety net
    if (G.player.status.muted > 0 && cardRarity(card) !== "Common") return; // safety net
    const dazeMod = G.player.status.rattled>0 ? 1 : 0;
    let cost = currentCost(card) + dazeMod;
    if (hasRelicHook("firstCardDiscount") && !G.combat.usedFirstCardDiscount && cost > 0){
      cost -= 1; G.combat.usedFirstCardDiscount = true;
      pushLogQuiet("Weathered Rope discounts this card.");
    }
    if (cost > G.combat.energy) return;
    if (card.name==="Fuel the Fire" && G.combat.fuelDiscountReady) G.combat.fuelDiscountReady = false;
    G.combat.energy -= cost;
    gearSpendDiscounts(card);
    G.deck.hand.splice(idx,1);
    G.combat.cardsPlayedThisTurnCount = (G.combat.cardsPlayedThisTurnCount||0) + 1;
    if (card.exhaust){
      pushLogQuiet(`${card.name} is exhausted. Removed from the deck for the rest of this combat.`);
      if (isBranch() && hasRelicHook("phoenixCharm")){ addHeat(relicVal("phoenixCharm")); pushLogQuiet(`Phoenix Down Charm turns ${card.name} into ${relicVal("phoenixCharm")} Heat.`); }
    } else {
      G.deck.discard.push(card);
    }
    if (hasRelicHook("voidPearl") && G.deck.hand.length===0 && !G.combat.usedPearl){
      G.combat.usedPearl = true;
      drawCards(G.deck, 2);
      pushLogQuiet(`Void-Touched Pearl draws 2 cards.`);
    }
    G.combat.lastCardName = card.name;
    if (!card.repeatLastCard){
      G.combat.lastCardObj = card;
      G.combat.lastCardTarget = target;
    }
    G.combat.thisTurnCardNames.push(card.name);
    G.combat.resolvingCard = card;
    if (card.dmg>0) G.combat.attacksPlayedThisTurn++;
    gearNoteCard(card, target);
    onNewCardPlayed(card, target);
  } else {
    pushLogQuiet(`Encore repeats ${card.name}!`);
  }
  if (card.cursedCandy){
    G.player.hp = Math.max(0, G.player.hp - 5);
    pushLogQuiet(`Cursed Candy bites back. 5 damage to yourself!`);
    if (G.player.hp <= 0){ G.player.alive = false; checkCombatEnd(); render(); return; }
    checkCombatEnd();
    render();
    return;
  }
  let surgedByThisCard = false;
  const isEffectivelyMagical = card.dtype==="Magical" || (isBranch() && G.player.fireToMagical && card.dtype==="Fire");
  if (isEffectivelyMagical && (card.dmg>0 || card.randomHits>0 || card.scaleWithClarity || card.consumeClarityForDamage>0)){
    const surgesBefore = G.combat.enchantSurges || 0;
    const extra = card.enchantPerEnemyHit ? Math.max(0, G.combat.enemies.filter(e=>e.alive).length - 1) : 0;
    grantEnchant(1 + extra);
    surgedByThisCard = (G.combat.enchantSurges||0) > surgesBefore;
    if (card.returnOnSurge && (G.combat.enchantSurges||0) > surgesBefore && !isRepeatedPlay){
      const di = G.deck.discard.lastIndexOf(card);
      if (di !== -1){ G.deck.discard.splice(di,1); G.deck.hand.push(card); pushLogQuiet(`${card.name} returns to your hand on the surge.`); }
    }
  }
  if (resolveNewPowerCard(card)){ pushLogQuiet(`You play ${card.name}.`); checkCombatEnd(); render(); return; }
  let magicSynergyBonus = 0;
  if (isBroderick()){
    if (card.drawIfMagicLoaded && G.player.clip.includes("Magic")){
      drawCards(G.deck, 1);
      pushLogQuiet(`A Magic bullet hums in the clip. Draws a card.`);
    }
    if (card.bonusIfMagicLoaded){
      const idx2 = G.player.clip.lastIndexOf("Magic");
      if (idx2 !== -1){
        G.player.clip.splice(idx2, 1);
        magicSynergyBonus = card.bonusIfMagicLoaded;
        pushLogQuiet(`Consumes the loaded Magic bullet for +${magicSynergyBonus} bonus damage.`);
      }
    }
  }

  if (isBroderick() && (card.loadBullet || card.consumesBullets)){
    G.combat.shotCard = card; const wasBurning = !!(card.consumesBullets && target && target.status.enflame > 0), shotsBefore = G.player.clip.length;
    resolveBulletCard(card, target);
    if (wasBurning && G.player.clip.length < shotsBefore) fireWolfReload();
    gearAfterAttack(card, target);
    if (card.drawIfClipEmptyAfter && G.player.clip.length === 0){ drawCards(G.deck, card.drawIfClipEmptyAfter); pushLogQuiet(`The clip is empty. ${card.name} draws ${card.drawIfClipEmptyAfter}.`); }
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }

  if (isBroderick() && card.fullMoonSweep){
    G.player.fullMoonActive = true;
    G.player.fullMoonOriginalDeck = G.deck.all.map(c=>({...c}));
    const bonusBleed = 0;
    firePocketMoon();
    const template = G.deck.all.find(c=>c.name==="Savage Claw") || {id:"fmclaw",name:"Savage Claw",cost:1,dmg:4,dtype:"Slashing",heal:2,bleed:1,isClaw:true,desc:"Deal 4 dmg. Heal 2. Apply 1 Bleed."};
    const finalTemplate = bonusBleed ? {...template, bleed:(template.bleed||0)+bonusBleed} : template;
    const isBulletCard = c => !!(c.loadBullet || c.consumesBullets || c.reloadBullet || c.setLinedUpOnly || c.permanentHealBonus || c.permanentClipSizeBonus || c.fullMoonSweep);
    const sweep = arr => arr.map(c => isBulletCard(c) ? {...finalTemplate} : c);
    G.deck.all = sweep(G.deck.all);
    G.deck.draw = sweep(G.deck.draw);
    G.deck.hand = sweep(G.deck.hand);
    G.deck.discard = sweep(G.deck.discard);
    pushLogQuiet(`🐺 Full Moon rises! Every bullet-related card becomes Savage Claw.`);
    G.combat.wolfTurns = 0; G.combat.moonlight = 0;
    wolfHowl();
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }
  if (isBroderick() && card.permanentHealBonus){
    G.player.healBonusPct = (G.player.healBonusPct||0) + card.permanentHealBonus;
    pushLogQuiet(`Bloodlust Blessing: healing increased by ${Math.round(card.permanentHealBonus*100)}% for the rest of combat.`);
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }
  if (isBroderick() && card.permanentClipSizeBonus){
    G.player.clipMax = (G.player.clipMax||4) + card.permanentClipSizeBonus;
    pushLogQuiet(`Extended Mag: clip size increased to ${G.player.clipMax}.`);
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }
  if (isBroderick() && (card.dmgPerBulletLoaded || card.blockPerBulletLoaded || card.drawPerBulletLoadedCap || card.bleedPerBulletLoaded)){
    const n = G.player.clip.length;
    if (card.dmgPerBulletLoaded && target && target.alive){
      const dmgAmt = card.dmgPerBulletLoaded * n;
      if (dmgAmt > 0){
        const dealt = takeDamage(target, dmgAmt, card.dtype, false);
        const bonus = tryCashInBleed(target, dealt);
        if (bonus>0){ target.hp = Math.max(0, target.hp-bonus); if(target.hp===0) target.alive=false; }
      }
      pushLogQuiet(`Deals damage for ${n} loaded bullets.`);
    }
    if (card.bleedPerBulletLoaded && target && target.alive){
      const bleedAmt = card.bleedPerBulletLoaded * n;
      if (bleedAmt > 0){
        applyBleed(target, bleedAmt);
        pushLogQuiet(`Applies ${bleedAmt} Bleed for ${n} loaded bullets.`);
      }
    }
    if (card.blockPerBulletLoaded){
      gainBlock(G.player, card.blockPerBulletLoaded * n);
    }
    if (card.drawPerBulletLoadedCap){
      drawCards(G.deck, Math.min(n, card.drawPerBulletLoadedCap));
    }
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }

  if (isBranch() && card.selfEnflame){
    applyEnflame(G.player, card.selfEnflame);
    pushLogQuiet(`You apply ${card.selfEnflame} Enflame to yourself.`);
    if (hasRelicHook("djinnsKindling")){
      const t = strongestEnemy();
      if (t){ applyEnflame(t, card.selfEnflame); pushLogQuiet(`Djinn's Kindling spreads ${card.selfEnflame} Enflame to ${t.name}.`); }
    }
  }
  if (isBranch() && card.permanentFireDmgBonus){
    G.player.fireDamageBonus = (G.player.fireDamageBonus||0) + card.permanentFireDmgBonus;
    pushLogQuiet(`Gain +${card.permanentFireDmgBonus} permanent Fire damage.`);
  }
  if (isBranch() && (card.fireToMagicalPower || card.flameOnPower || card.cinderguardPower)){
    if (card.fireToMagicalPower) G.player.fireToMagical = true;
    if (card.flameOnPower) G.player.flameOnActive = true;
    if (card.cinderguardPower) G.player.cinderguardActive = true;
    pushLogQuiet(`${card.name} takes permanent effect.`);
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }
  if (isRiley() && (card.unbrokenFocusPower || card.aboveTimePower || card.bloodFeudPower)){
    if (card.unbrokenFocusPower) G.player.unbrokenFocusActive = true;
    if (card.aboveTimePower) G.player.aboveTimeActive = true;
    if (card.bloodFeudPower) G.player.bloodFeudActive = true;
    pushLogQuiet(`${card.name} takes permanent effect.`);
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }
  if (isRiley() && card.generateClarityFlat){
    if (card.hpCost){
      G.player.hp = Math.max(0, G.player.hp - card.hpCost);
      pushLogQuiet(`${card.name} costs ${card.hpCost} HP.`);
      if (G.player.hp <= 0){ G.player.alive = false; checkCombatEnd(); render(); return; }
    }
    gainClarity(card.generateClarityFlat);
    if (card.bonusClarityOnNextSwitch){
      G.combat.bonusClarityOnNextSwitch = card.bonusClarityOnNextSwitch;
      pushLogQuiet(`Your next stance switch this turn will generate bonus Clarity.`);
    }
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }
  if (isRiley() && (card.consumeClarityMinForDamage || card.consumeClarityMinForBlock)){
    if (G.player.clarity < (card.requiresMinClarity||0)){
      pushLogQuiet(`Not enough Clarity to play ${card.name}.`);
      return;
    }
    const consumed = G.player.clarity;
    G.player.clarity = 0;
    recomputeEffectiveMaxHp();
    if (card.consumeClarityMinForDamage && target && target.alive){
      const dmgAmt = consumed * card.consumeClarityMinForDamage;
      const dealt = takeDamage(target, dmgAmt, card.dtype, false);
      const bonus = tryCashInBleed(target, dealt);
      if (bonus>0){ target.hp = Math.max(0, target.hp-bonus); if(target.hp===0) target.alive=false; }
      pushLogQuiet(`Consumes ${consumed} Clarity for ${dmgAmt} damage.`);
    }
    if (card.consumeClarityMinForBlock){
      const blockAmt = consumed * card.consumeClarityMinForBlock;
      gainBlock(G.player, blockAmt);
      pushLogQuiet(`Consumes ${consumed} Clarity for ${blockAmt} Block.`);
    }
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }
  if (isBranch() && (card.dmgFromOwnEnflame || card.blockFromOwnEnflame)){
    const ownEnflame = G.player.status.enflame || 0;
    if (card.dmgFromOwnEnflame){
      const dmgAmt = ownEnflame * card.dmgFromOwnEnflame;
      const targets = card.aoe ? G.combat.enemies.filter(e=>e.alive) : (target ? [target] : []);
      for (const t of targets){
        if (dmgAmt > 0){
          const dealt = takeDamage(t, dmgAmt, card.dtype, false);
          const bonus = tryCashInBleed(t, dealt);
          if (bonus>0){ t.hp = Math.max(0, t.hp-bonus); if(t.hp===0) t.alive=false; }
        }
      }
      pushLogQuiet(`Deals damage based on your ${ownEnflame} Enflame.`);
    }
    if (card.blockFromOwnEnflame){
      gainBlock(G.player, ownEnflame * card.blockFromOwnEnflame);
    }
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }
  if (isBranch() && card.delayedDetonateMult && target){
    target.c4Marked = true;
    target.c4Mult = card.delayedDetonateMult;
    pushLogQuiet(`${target.name} is marked. Their Enflame will detonate at ${card.delayedDetonateMult}x on their next turn.`);
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }

  // ===== Riley: unified 2x-home/1x-elsewhere stance multiplier + flat Entropy HP costs + usage-based ending =====
  let stanceMult = 1;
  let entropyEndsAfterThisCard = false;
  let ampDoubleActive = false;
  if (isRiley()){
    const inEntropyNow = G.player.stance === "Entropy";
    ampDoubleActive = !!(G.combat.nextEntropyCardDoubled && card.homeStance === "Entropy");
    let hpTax = 0;
    if (card.hpCost){
      hpTax = card.hpCost; // flat, stance-independent cost
    }
    if (card.hpCostElsewhereOnly && !inEntropyNow){
      hpTax = card.hpCostElsewhereOnly; // free in home stance, costs this elsewhere (e.g. Bleeding Edge)
    }
    if (ampDoubleActive) hpTax *= 2;
    if (hpTax > 0){
      G.player.hp = Math.max(0, G.player.hp - hpTax);
      pushLogQuiet(`${card.name} costs ${hpTax} HP${ampDoubleActive ? " (doubled by Amp's Feedback!)" : ""}.`);
      if (G.player.hp <= 0){ G.player.alive = false; checkCombatEnd(); render(); return; }
    }
    if (card.homeStance && !card.locked){
      stanceMult = (card.homeStance === G.player.stance) ? 1.5 : 1;
    }
    if (inEntropyNow && card.homeStance === "Entropy" && !card.generateClarityInEntropy){
      if (G.player.aboveTimeActive && !G.combat.entropyCardsPlayedThisVisit){
        G.combat.entropyCardsPlayedThisVisit = 1;
        pushLogQuiet(`Above Time keeps the chaos going. One more Entropy card before it ends.`);
      } else {
        pushLogQuiet(`Having spent her chaos, Riley's banked Clarity (${G.player.clarity}) is released!`);
        G.player.clarity = 0;
        recomputeEffectiveMaxHp();
        entropyEndsAfterThisCard = true;
        G.combat.entropyCardsPlayedThisVisit = 0;
      }
    }
  }

  if (card.draw || card.drawPerEmptyClipSlot){
    let drawAmt = card.draw || 0;
    if (isBroderick() && card.drawPerEmptyClipSlot){
      const emptySlots = Math.max(0, (G.player.clipMax||4) - G.player.clip.length);
      drawAmt += emptySlots * card.drawPerEmptyClipSlot;
      pushLogQuiet(`Lassie's Toolkit draws for ${emptySlots} empty clip slots.`);
    }
    drawCards(G.deck, drawAmt);
  }
  if (card.energyGain) G.combat.energy += card.energyGain;
  applyNewCardRiders(card, target);
  if (card.negate) G.combat.immovableCharge.on = true;
  if (card.block) {
    let blockAmt = Math.round(card.block * stanceMult);
    if (hasRelicHook("firstBlockBonus") && !G.combat.usedFirstBlockThisTurn){
      blockAmt += relicVal("firstBlockBonus");
      G.combat.usedFirstBlockThisTurn = true;
      pushLogQuiet("Rusted Anchor grants bonus Block.");
    }
    if (isBroderick() && card.fullMoonBonusBlock && G.player.fullMoonActive){
      blockAmt += card.fullMoonBonusBlock;
      pushLogQuiet(`Full Moon empowers the Block.`);
    }
    if (isBroderick() && card.blockBonusIfClipEmpty && G.player.clip.length===0){
      blockAmt += card.blockBonusIfClipEmpty;
      pushLogQuiet(`Empty clip grants extra Block.`);
    }
    if (isRiley() && card.blockPerHitBlockedThisCombat){
      const bonus = (G.combat.hitsBlockedThisCombat||0) * card.blockPerHitBlockedThisCombat;
      if (bonus>0){ blockAmt += bonus; pushLogQuiet(`Unshaken adds ${bonus} Block from experience.`); }
    }
    gainBlock(G.player, blockAmt);
    if (isRiley() && card.clarityHalfBlock){
      const n = Math.floor(blockAmt / 2);
      if (n > 0){ gainClarity(n); pushLogQuiet(`${card.name} generates ${n} Clarity.`); }
    }
    if (isBroderick() && card.tireOnPlayRandomEnemy){
      const alive = G.combat.enemies.filter(e=>e.alive);
      if (alive.length>0){
        const t = alive[Math.floor(Math.random()*alive.length)];
        applyTire(t);
        pushLogQuiet(`Screaming Candy wears down ${t.name}!`);
      }
    }
  }
  if (card.scaleBlockFromEnflame){
    const totalEnflame = G.combat.enemies.filter(e=>e.alive).reduce((sum,e)=>sum+e.status.enflame, 0);
    gainBlock(G.player, totalEnflame);
    pushLogQuiet(`Cinderwall grants ${totalEnflame} Block from board Enflame.`);
  }
  if (card.consumeClarityForBlock && isRiley()){
    const consumed = G.player.clarity;
    G.player.clarity = 0;
    recomputeEffectiveMaxHp();
    const blockGained = consumed * card.consumeClarityForBlock;
    gainBlock(G.player, blockGained);
    pushLogQuiet(`Consumes ${consumed} Clarity for ${blockGained} Block.`);
  }
  if (card.heal){
    let healAmt = Math.round(card.heal * stanceMult);
    if (isBroderick() && G.player.healBonusPct) healAmt = Math.round(healAmt * (1+G.player.healBonusPct));
    healPlayer(healAmt);
  }
  if (isBroderick() && card.fullMoonBonusHeal && G.player.fullMoonActive){
    let healAmt = card.fullMoonBonusHeal;
    if (G.player.healBonusPct) healAmt = Math.round(healAmt * (1+G.player.healBonusPct));
    const actualHeal1 = healPlayer(healAmt);
    pushLogQuiet(`Full Moon grants an extra ${actualHeal1} healing.`);
  }
  if (card.healFromFieldBleed){
    const totalBleed = G.combat.enemies.filter(e=>e.alive).reduce((sum,e)=>sum+e.status.bleed, 0) + G.player.status.bleed;
    const healAmt = Math.round(totalBleed * stanceMult);
    const actualHeal2 = healPlayer(healAmt);
    pushLogQuiet(`Bloodletting heals ${actualHeal2} HP from the field's Bleed (including your own).`);
  }
  if (card.cleanse){
    G.player.status.tire = 0; G.player.status.rattled = 0; G.player.status.daze = 0; G.player.status.enflame = 0;
    pushLogQuiet(`${G.player.name} cleanses debuffs.`);
  }
  if (card.hardenStrip && target && target.status.harden > 0){
    target.status.harden--;
    pushLogQuiet(`Strips 1 Harden from ${target.name}.`);
  }
  if (card.readIntent && target){
    // re-run bonus block if target's telegraphed intent is an Attack
    const intentText = getIntent(target);
    if (intentText.includes("Attack") && card.block){
      gainBlock(G.player, Math.round(card.block * stanceMult));
      pushLogQuiet("Read the Strike doubles Block. The intent was an Attack!");
    }
  }
  if (card.clarityGain && isRiley()){ gainClarity(card.clarityGain); pushLogQuiet(`${card.name} generates ${card.clarityGain} Clarity.`); }
  if (card.generateClarityInEntropy && isRiley()){
    G.player.clarity += card.generateClarityInEntropy;
    recomputeEffectiveMaxHp();
    pushLogQuiet(`Moment of Clarity generates ${card.generateClarityInEntropy} Clarity, even in Entropy.`);
  }
  if (card.doublesNextEntropyCard && isRiley()){
    G.player.clarity -= card.consumesClarityCost;
    recomputeEffectiveMaxHp();
    G.combat.nextEntropyCardDoubled = true;
    pushLogQuiet(`Amp's Feedback charges up. The next Entropy card played this turn is doubled!`);
    pushLogQuiet(`You play ${card.name}.`);
    checkCombatEnd();
    render();
    return;
  }
  if (card.repeatLastCard && isRiley()){
    G.player.hp = 1;
    G.player.clarity = 0;
    recomputeEffectiveMaxHp();
    pushLogQuiet(`Encore for the Captain drops you to 1 HP and empties your Clarity!`);
    if (G.combat.thisTurnCardNames.length > 0 && G.combat.lastCardObj){
      const repeatCard = G.combat.lastCardObj;
      const repeatTarget = G.combat.lastCardTarget;
      pushLogQuiet(`You play ${card.name}.`);
      checkCombatEnd();
      if (G.player.alive) {
        const resolvingSupport = window.rileySupportResolving;
        window.rileySupportResolving = false;
        try { playCard(repeatCard, repeatTarget, true); }
        finally { window.rileySupportResolving = resolvingSupport; }
      }
      if (G.player.clarity < 0) G.player.clarity = 0;
      if (G.player.hp < 0) G.player.hp = 0;
      recomputeEffectiveMaxHp();
      return;
    } else {
      pushLogQuiet(`There was nothing to repeat.`);
      pushLogQuiet(`You play ${card.name}.`);
      checkCombatEnd();
      render();
      return;
    }
  }
  if (card.blockGrantsClarityIfHit && isRiley()){
    G.combat.pendingBlockClarityBonus = card.blockGrantsClarityIfHit;
  }
  if (card.embraceChaos && isRiley()){
    G.player.stanceBeforeEntropy = G.player.stance;
    switchStance("Entropy");
    G.combat.energy += 2;
    chaosLocketBurst();
    drawSpecificStanceCard("Entropy");
    pushLogQuiet("Riley deliberately embraces the chaos, gaining 2 energy.");
  }
  if (card.stanceSwitchAlways && isRiley()){
    const to = G.player.stance === "FourSword" ? "FistBlade" : (G.player.stance === "FistBlade" ? "FourSword" : null);
    if (to) switchStance(to);
  }
  if (card.stanceSwitchTo && isRiley() && G.player.clarity >= card.switchThreshold && G.player.stance !== card.stanceSwitchTo){
    switchStance(card.stanceSwitchTo);
  }
  if (card.retaliateDmg){
    G.combat.pendingRetaliate = { dmg: card.retaliateDmg, dtype: card.retaliateDtype };
  }
  if (card.retaliatePctOfBlock){
    G.combat.pendingRetaliate = { pctOfBlock: card.retaliatePctOfBlock, dtype: null };
  }
  if (card.cleanseOnFullBlock && isRiley()){
    G.combat.pendingCleanseOnFullBlock = true;
  }
  if (card.fuelTheFire && target){
    const removed = target.status.enflame;
    target.status.enflame = 0;
    if (removed > 0){
      G.combat.energy += 2;
      pushLogQuiet(`Fuel the Fire strips ${removed} Enflame, gains 2 energy.`);
      if (removed >= 5){ G.combat.fuelDiscountReady = true; pushLogQuiet(`Fuel the Fire will cost 0 next draw!`); }
    } else {
      pushLogQuiet(`Fuel the Fire finds no Enflame to strip.`);
    }
  }
  if (card.bankedCoals && target){
    const removed = target.status.enflame;
    target.status.enflame = 0;
    if (removed > 0){
      gainBlock(G.player, removed);
      drawCards(G.deck, 1);
      pushLogQuiet(`Banked Coals converts ${removed} Enflame into ${removed} Block and a card.`);
    } else {
      pushLogQuiet(`Banked Coals finds no Enflame to convert.`);
    }
  }

  const aliveEnemies = G.combat.enemies.filter(e=>e.alive);
  const targets = card.aoe ? aliveEnemies : (target ? [target] : []);

  if (!contactDriven && G.captainKey === "Branch") {
    const scene = window.game?.scene.getScenes(true)[0];
    if (scene?.playerBody) {
      const special = (targets.length || card.selfEnflame) && window.playSeaBranchSpecial(scene, scene.playerBody, card, G.combat.enemies.indexOf(target));
      const punched = !special && targets.length && card.dmg > 0 && window.playSeaBranchPunch(scene, scene.playerBody, card.name);
      const burned = !special && !punched && (targets.length || card.selfEnflame) && window.playSeaBranchBurn(scene, scene.playerBody, card);
      if (!special && !punched && !burned && targets.length && (card.dmg > 0 || card.detonate || card.detonateRate || card.doubleThenDetonate)) window.playSeaBranchFallback?.(scene, scene.playerBody, card.name);
    }
  }

  let clarityBasedDmg = card.dmg;
  if (isRiley() && card.scaleWithClarity){
    clarityBasedDmg = card.dmg + G.player.clarity;
  }
  if (isRiley() && card.consumeClarityForDamage){
    const consumed = G.player.clarity;
    G.player.clarity = 0;
    recomputeEffectiveMaxHp();
    clarityBasedDmg = consumed * card.consumeClarityForDamage;
    pushLogQuiet(`Consumes ${consumed} Clarity for ${clarityBasedDmg} damage.`);
  }

  if (card.dmgPerCardThisTurn) clarityBasedDmg = card.dmg * Math.max(1, G.combat.cardsPlayedThisTurnCount||1);
  if (card.clarityHalfBonus && isRiley()) clarityBasedDmg = card.dmg + Math.floor((G.player.clarity||0)/2);
  let hitsMult = 1;
  if (!isRepeatedPlay && G.combat.repeaterReady && card.dmg > 0){ hitsMult = 2; G.combat.repeaterReady = false; pushLogQuiet(`Repeater Hand: ${card.name} hits twice!`); }
  if (card.twiceOnSurge && surgedByThisCard){ hitsMult *= 2; pushLogQuiet(`Enchant surges through ${card.name}. It hits twice!`); }
  const bonusHits = (card.bonusHitsIfEcho && G.combat.echoPlayedThisTurn) ? card.bonusHitsIfEcho : 0;
  const knockout = !!(card.knockoutAt && G.combat.attacksPlayedThisTurn >= card.knockoutAt);
  // Multi-hit cards apply their Bleed/Enflame per hit inside the hit loop, so the single application below is skipped.
  const multiHit = (clarityBasedDmg > 0) && ((card.randomHits || card.hits || 1) * hitsMult + bonusHits) > 1;
  function* resolveTarget(t){
    const preEnflame = t.status.enflame || 0;
    const preBleed = t.status.bleed || 0;
    let sicBonus = 0;
    if (card.sicEm && isBroderick()){
      const spent = t.status.scent || 0; t.status.scent = 0;
      sicBonus = spent * card.sicEm;
      if (spent) pushLogQuiet(`Sic 'Em spends ${spent} Scent on ${t.name}.`);
    }
    // Pure Bleed setup resolves at the final approved stance-attack contact.
    if (isRiley() && card.name === "Fraying Edge" && contactDriven) yield { finalEffects: true };
    if (clarityBasedDmg>0 || card.detonate || card.detonateRate || card.doubleThenDetonate){
      const numHits = (card.randomHits || card.hits || 1) * hitsMult + bonusHits;
      let totalDealt = 0;
      let wasEnflamedBefore = t.status.enflame > 0;
      for (let hitNum = 1; hitNum <= numHits; hitNum++){
        const isLastHit = hitNum === numHits;
        let hitTarget = t;
        if (card.randomHits){
          const liveTargets = G.combat.enemies.filter(en=>en.alive);
          if (liveTargets.length===0) break;
          hitTarget = liveTargets[Math.floor(Math.random()*liveTargets.length)];
        }
        yield { hit: hitNum, target: G.combat.enemies.indexOf(hitTarget) };
        const mult = outgoingMultiplier(G.player);
        let baseDmg = (clarityBasedDmg + sicBonus)*mult*stanceMult;
        if (isBroderick() && G.player.fullMoonActive && isClawCard(card)) baseDmg += WOLF_CLAW_BONUS;
        if (card.comboDmg) baseDmg += card.comboDmg * Math.max(0, (G.combat.attacksPlayedThisTurn||1) - 1);
        if (G.combat.turnAttackBonus && card.dmg > 0) baseDmg += G.combat.turnAttackBonus;
        if (knockout) baseDmg *= 3;
        if (card.blockConditionalBonus && G.player.block > 0) baseDmg += card.blockConditionalBonus;
        if (card.dtype==="Fire") baseDmg += (G.player.fireDamageBonus||0);
        if (magicSynergyBonus) baseDmg += magicSynergyBonus;
        if (isBroderick() && card.bonusIfClipEmpty && G.player.clip.length===0) baseDmg += card.bonusIfClipEmpty;
        if (isBroderick() && card.bonusIfTargetLowHp && hitTarget.hp <= hitTarget.maxHp*0.3) baseDmg += card.bonusIfTargetLowHp;
        if (isBroderick() && card.fullMoonBonusDmgMult && G.player.fullMoonActive) baseDmg *= card.fullMoonBonusDmgMult;
        if (isRiley() && card.dmgPerSwitchThisCombat){
          const switches = Math.min(G.combat.switchCountThisCombat||0, card.dmgPerSwitchCap || 999);
          baseDmg += switches * card.dmgPerSwitchThisCombat;
        }
        if (isRiley() && G.player.bloodFeudActive && card.dtype !== undefined){
          baseDmg = baseDmg * 0.5;
        }
        if (isRiley() && ampDoubleActive) baseDmg *= 2;
        if (card.doubleDmgIfEnflamed && wasEnflamedBefore) baseDmg *= 2;
        if (card.dmgMultIfEnflamed && wasEnflamedBefore) baseDmg *= card.dmgMultIfEnflamed;
        baseDmg = gearDamage(baseDmg);
        const effectiveDtype = (isBranch() && G.player.fireToMagical && card.dtype==="Fire") ? "Magical" : card.dtype;
        const blockBeforeHit = hitTarget.block || 0;
        // Nova Mix Up adds a flat sun-burst on top of the punch, after the punch's own multipliers.
        if (G.combat.novaCard === card && hitNum === 1){ const burn = t.status.enflame||0; baseDmg += NOVA_BONUS + NOVA_ENFLAME_MULT * burn; t.status.enflame = 0; G.combat.novaCard = null; if (hasRelicHook("hotstreak")) G.combat.freePunches = 2; pushLogQuiet(`☀ Nova Mix Up burns away ${burn} Enflame for +${NOVA_BONUS + NOVA_ENFLAME_MULT*burn}!`); window.playNovaImpact?.(G.combat.enemies.indexOf(t)); }
        let dealt = gearHit(hitTarget, baseDmg, effectiveDtype, card.ignoresBlock, card);
        totalDealt += dealt;
        if (isRiley() && (G.player.stance === "FourSword" || G.player.unbrokenFocusActive) && dealt > 0){ gainClarity(1, true); }
        // Precision Strike: always generates Clarity when it connects, in any stance, even if Block soaks the hit.
        else if (isRiley() && card.alwaysClarity && (dealt > 0 || (hitTarget.block || 0) < blockBeforeHit)){ gainClarity(1, true); }
        // Riff's Fifth Blade: bonus Clarity on top of the normal gain when it lands.
        if (isRiley() && card.bonusClarityOnHit && dealt > 0){ gainClarity(card.bonusClarityOnHit, true); }
        if (isBroderick() && (card.isClaw || (card.fullMoonBecomesClaw && G.player.fullMoonActive)) && dealt > 0){
          G.combat.clawCount = (G.combat.clawCount||0)+1;
          const triggersNow = (G.player.fullMoonActive && WOLF_HEAL_EVERY_HIT) || (G.combat.clawCount % 2 === 0);
          if (triggersNow){
            let healAmt = 3;
            if (G.player.healBonusPct) healAmt = Math.round(healAmt * (1+G.player.healBonusPct));
            const actualHeal3 = healPlayer(healAmt);
            pushLogQuiet(`Lunar Longevity heals ${actualHeal3} HP.`);
          }
        }
        if (card.bleed && numHits > 1){
          applyBleed(hitTarget, Math.max(1, Math.round(card.bleed * stanceMult * (isRiley() && G.player.bloodFeudActive ? 2 : 1))));
        }
        if (card.enflame && numHits > 1){
          applyEnflame(hitTarget, Math.max(1, Math.round(card.enflame * stanceMult)));
        }
        if (isLastHit && !card.randomHits){
          let bonus = tryCashInBleed(hitTarget, dealt);
          if (bonus>0 && isRiley() && card.doubleCashIn){ bonus *= 2; pushLogQuiet(`Unraveling doubles the cash-in!`); }
          if (bonus>0){
            hitTarget.hp = Math.max(0, hitTarget.hp-bonus); if(hitTarget.hp===0) hitTarget.alive=false;
            pushLogQuiet(`Bleed cashes in on ${hitTarget.name} for ${bonus}!`);
            if (isRiley() && card.cashInSpreadHalf){
              const others = G.combat.enemies.filter(en=>en.alive && en!==hitTarget);
              if (others.length>0){
                const t2 = others[Math.floor(Math.random()*others.length)];
                const spreadAmt = Math.floor(bonus/2);
                if (spreadAmt>0){ applyBleed(t2, spreadAmt); pushLogQuiet(`${t2.name} catches ${spreadAmt} spread Bleed.`); }
              }
            }
            crimsonTally(hitTarget, bonus);
          }
        } else if (card.randomHits){
          const bonus = tryCashInBleed(hitTarget, dealt);
          if (bonus>0){ hitTarget.hp = Math.max(0, hitTarget.hp-bonus); if(hitTarget.hp===0) hitTarget.alive=false; pushLogQuiet(`Bleed cashes in on ${hitTarget.name} for ${bonus}!`); crimsonTally(hitTarget, bonus); }
        }
        if (!t.alive) break;
      }
      yield { finalEffects: true };
      let dealt = totalDealt;
      if (card.doubleThenDetonate && t.status.enflame>0){
        t.status.enflame *= 2;
        let bonusTB = t.status.enflame;
        t.hp = Math.max(0, t.hp - bonusTB); t.status.enflame = 0; ledgerKeeps(t, bonusTB);
        if (t.hp===0) t.alive=false;
        pushLogQuiet(`${card.name} doubles then detonates Enflame on ${t.name} for ${bonusTB}!`);
        if (isBranch()) addHeat(bonusTB);
        dealt = bonusTB;
      }
      if (card.detonate && t.status.enflame>0){
        let bonus2 = t.status.enflame;
        t.hp = Math.max(0, t.hp - bonus2); t.status.enflame = 0; ledgerKeeps(t, bonus2);
        if (t.hp===0) t.alive=false;
        pushLogQuiet(`${card.name} detonates Enflame on ${t.name} for ${bonus2}!`);
        if (isBranch()) addHeat(bonus2);
        if (isBranch() && card.detonateEnergyThreshold && bonus2 >= card.detonateEnergyThreshold){
          G.combat.energy += 1;
          pushLogQuiet(`Burn Bomb refunds 1 energy!`);
        }
        if (isBranch() && card.detonateSpreadHalf){
          const others = G.combat.enemies.filter(en=>en.alive && en!==t);
          const spreadAmt = Math.floor(bonus2/2);
          if (spreadAmt>0){
            if (others.length>0){
              const t2 = others[Math.floor(Math.random()*others.length)];
              applyEnflame(t2, spreadAmt);
              pushLogQuiet(`${t2.name} catches ${spreadAmt} Enflame from the blast.`);
            } else if (t.alive){
              applyEnflame(t, spreadAmt);
              pushLogQuiet(`With no one else to catch it, ${t.name} catches ${spreadAmt} Enflame from its own blast.`);
            }
          }
        }
        if (isBranch() && card.reapplyOriginalEnflame && t.alive){
          applyEnflame(t, bonus2);
          pushLogQuiet(`Fire Spin re-ignites ${t.name} with ${bonus2} fresh Enflame.`);
        }
      }
      if (card.detonateRate && t.status.enflame>0){
        let bonus3 = t.status.enflame * card.detonateRate;
        const burned = t.status.enflame; t.hp = Math.max(0, t.hp - bonus3); t.status.enflame = 0; ledgerKeeps(t, burned);
        if (t.hp===0) t.alive=false;
        pushLogQuiet(`${card.name} detonates Enflame on ${t.name} for ${bonus3} (${card.detonateRate}x)!`);
        if (isBranch()) addHeat(bonus3);
      }
      if (card.furyConditional && wasEnflamedBefore){
        t.hp = Math.max(0, t.hp - 10);
        if (t.hp===0) t.alive=false;
        G.player.fireDamageBonus = (G.player.fireDamageBonus||0) + 1;
        pushLogQuiet(`Branch's Fury deals +10 bonus damage and grants permanent +1 Fire damage!`);
      }
      if (!t.alive){ t.diedEnflamed = t.status.enflame>0;
        if (G.captainKey==="Branch" && (t.status.enflame>0 || t.diedEnflamed)){
          const healAmt = 1;
          healPlayer(healAmt);
        }
        if (hasRelicHook("onKillHeal")){
          healPlayer(relicVal("onKillHeal"));
        }
        if (card.healOnKill){
          healPlayer(dealt);
          pushLogQuiet(`${card.name}'s kill heals ${dealt} HP.`);
        }
        if (card.energyGainOnKill){
          G.combat.energy += card.energyGainOnKill;
          pushLogQuiet(`${card.name}'s kill grants ${card.energyGainOnKill} energy.`);
        }
        if (t.tag==="uof"){
          const siblings = aliveEnemies.filter(x=>x!==t && x.tag==="uof" && x.alive);
          const anyAbove50 = siblings.some(s=>s.hp > s.maxHp*0.5);
          if (anyAbove50 && siblings.length>0){
            for (const s of siblings){ s.enraged = 3; }
            pushLogQuiet(`The surviving schoolmates enrage. Bonus damage for 3 turns!`);
          }
        }
      }
      if ((card.stun || (isBroderick() && card.fullMoonBonusStun && G.player.fullMoonActive)) && dealt > 0 && t.alive && (!card.requiresTargetEnflamed || wasEnflamedBefore)){
        t.status.stun = true;
        pushLogQuiet(`${t.name} is stunned!`);
        smokestackOn(t);
      }
      if (card.blockFromDamage && dealt > 0){
        gainBlock(G.player, dealt);
        pushLogQuiet(`${card.name} turns ${dealt} damage into Block.`);
      }
      if (card.healPctOfDamage && dealt > 0){
        const healAmt = Math.round(dealt * card.healPctOfDamage);
        const actualHeal4 = healPlayer(healAmt);
        pushLogQuiet(`Heals ${actualHeal4} HP from the blow.`);
      }
    }
    if (card.enflame){
      if (!multiHit) applyEnflame(t, Math.max(1, Math.round(card.enflame * stanceMult)));
      if (hasRelicHook("instantFirstTick")){
        const tick = Math.round(t.status.enflame * (1+relicVal("tickDamageBonus")));
        t.hp = Math.max(0, t.hp - tick); if(t.hp===0) t.alive=false;
        pushLogQuiet(`Witch-Light Lantern triggers an instant Enflame tick for ${tick}.`);
      }
      onPlayerAppliedDebuff(t, "enflame");
    }
    if (isBranch() && card.enflameSpreadHalfIfPresent && t.status.enflame > 0){
      const others = G.combat.enemies.filter(en=>en.alive && en!==t);
      const spreadAmt = Math.floor(t.status.enflame/2);
      if (spreadAmt>0){
        if (others.length>0){
          const t2 = others[Math.floor(Math.random()*others.length)];
          applyEnflame(t2, spreadAmt);
          pushLogQuiet(`${t2.name} catches ${spreadAmt} spread Enflame.`);
        } else if (t.alive){
          applyEnflame(t, spreadAmt);
          pushLogQuiet(`With no one else to catch it, ${t.name} catches ${spreadAmt} Enflame from its own spread.`);
        }
      }
    }
    if (card.bleed && !multiHit){
      applyBleed(t, Math.max(1, Math.round(card.bleed * stanceMult * (isRiley() && G.player.bloodFeudActive ? 2 : 1))));
      if (hasRelicHook("instantFirstTick") && t.alive){
        const tick = Math.max(1, Math.round(1 + relicVal("tickDamageBonus")));
        t.hp = Math.max(0, t.hp - tick); if (t.hp===0) t.alive = false;
        pushLogQuiet(`Witch-Light Lantern draws ${tick} damage from the fresh Bleed.`);
      }
      onPlayerAppliedDebuff(t, "bleed");
    }
    if (card.bleedSecondTarget && aliveEnemies.length > 1){
      const others = aliveEnemies.filter(x=>x!==t);
      const second = others[Math.floor(Math.random()*others.length)];
      applyBleed(second, Math.max(1, Math.round((card.bleed || 2) * stanceMult * (isRiley() && G.player.bloodFeudActive ? 2 : 1))));
      pushLogQuiet(`Applies Bleed to a second target: ${second.name}.`);
    }
    if (card.tire && (!card.requiresTargetEnflamed || t.status.enflame>0)){
      applyTire(t, card.tireDuration);
      onPlayerAppliedDebuff(t, "tire");
    }
    if (card.daze && (!card.requiresTargetEnflamed || t.status.enflame>0)){
      applyDaze(t, card.daze===true ? 1 : card.daze);
      onPlayerAppliedDebuff(t, "daze");
    }
    if (card.dazeSelf){ const had = G.player.status.daze||0; applyDaze(G.player); G.player.heldDaze = (G.player.heldDaze||0) + G.player.status.daze - had; pushLogQuiet(`You are Dazed.`); }
    resolveNewTargetEffects(card, t, {preEnflame, preBleed, knockout});
    if (card.selfDetonate && t.status.enflame > 0){
      const total = t.status.enflame;
      let dealt2 = takeDamage(t, total, card.dtype, false);
      t.status.enflame = 0; ledgerKeeps(t, total);
      if (!t.alive){
        t.diedEnflamed = true;
        if (G.captainKey==="Branch") healPlayer(1);
      }
      pushLogQuiet(`${card.name} detonates ${total} Enflame on ${t.name}!`);
      if (isBranch()) addHeat(total);
    }
  }

  // One generator per target: all AoE targets step within the same contact callback.
  // Original target body, damage calculations, relics and status rules stay intact.
  const jobs = targets.map(t => { const run = resolveTarget(t); return {run, next:run.next()}; });
  while (jobs.some(job => !job.next.done)) {
    const hits = jobs.some(job => !job.next.done && !job.next.value?.finalEffects);
    yield hits ? {hit:true} : {finalEffects:true};
    for (const job of jobs) {
      if (job.next.done || (hits && job.next.value?.finalEffects)) continue;
      job.next = job.run.next();
    }
  }

  pushLogQuiet(`You play ${card.name}.`);
  gearAfterAttack(card, target);
  if (ampDoubleActive){
    G.combat.nextEntropyCardDoubled = false;
  }
  if (entropyEndsAfterThisCard){
    const returnTo = G.player.stanceBeforeEntropy || "FourSword";
    forceRevertFromEntropy(returnTo);
    pushLogQuiet(`The chaos subsides. Riley returns to ${returnTo === "FourSword" ? "Four Sword" : "Fist Blade"} Style.`);
  }
  checkCombatEnd();
  render();
}

function endTurn(){
  if (window.rileySupportBusy?.()) return;
  if (window.rileyBlockPresentationBusy?.()) return;
  if (window.game?.scene.getScenes(true)[0]?.playerBody?.getData("clarityAttackPlaying")) return;
  window.game?.scene.getScenes(true)[0]?.playerBody?.getData("contactReviewCancel")?.();
  window.game?.scene.getScenes(true)[0]?.playerBody?.getData("phase1BranchCancel")?.();
  if (window.game?.scene.getScenes(true)[0]?.playerBody?.getData?.("clarityAttackPlaying")) return;
  if (!G.combat || G.combat.phase!=="player") return;
  G.combat.pendingCardIdx = null; // a card waiting for a target does not carry into the next hand
  G.deck.hand = G.deck.hand.filter(c => !c.echo);
  const twine = hasRelicHook("saltedTwine") ? G.deck.hand.pop() : null;
  discardHand(G.deck);
  if (twine) G.deck.hand.push(twine);
  gearEndTurn();
  G.player.status.noAttack = false;
  G.player.status.noHeal = false;
  G.player.status.noBlock = false;
  G.combat.playerBlockedOrHealedLastTurn = !!(G.combat.blockedThisTurn || G.combat.healedThisTurn);
  G.combat.blockedThisTurn = false;
  G.combat.healedThisTurn = false;
  G.combat.phase = "enemy";
  render();
  setTimeout(resolveEnemyPhase, 400);
}

/** What an enemy is about to do, for presentation: "attack" if its intent deals damage, else "special". */
function enemyActionKind(e){
  const intent = String(getIntent(e) || "");
  if (/\(0 dmg/.test(intent)) return "special";
  return /⚔|💥|Attack|Dirge|Aria|dmg/.test(intent) ? "attack" : "special";
}

function resolveEnemyPhase(){
  const c = G.combat;
  for (const e of c.enemies){
    if (!e.alive) continue;
    if (e.c4Marked && e.status.enflame > 0){
      const bonus = e.status.enflame * (e.c4Mult||3);
      e.hp = Math.max(0, e.hp - bonus);
      if (e.hp===0) e.alive=false;
      const kept = e.status.enflame; e.status.enflame = 0; ledgerKeeps(e, kept);
      e.c4Marked = false;
      pushLogQuiet(`${e.name}'s marked Enflame detonates for ${bonus}!`);
      if (isBranch()) addHeat(bonus);
      startOfTurnTicks(e, pushLogQuiet); // still tick tire/daze/etc, enflame already cleared above
      continue;
    }
    e.c4Marked = false;
    const hadEnflameBefore = e.status.enflame > 0;
    startOfTurnTicks(e, pushLogQuiet);
    if (isBranch() && e.lastEnflameTick) addHeat(e.lastEnflameTick);
    if (e.alive && isBranch() && G.player.flameOnActive && hadEnflameBefore && (G.player.status.enflame||0) > 0){
      const bonus = G.player.status.enflame;
      e.hp = Math.max(0, e.hp - bonus);
      if (e.hp===0) e.alive=false;
      pushLogQuiet(`Flame On! deals ${bonus} extra damage to ${e.name}!`);
    }
  }
  if (G.player.status.enflame || G.player.status.bleed || G.player.status.corrosion || G.player.status.undertow || G.player.status.tire || G.player.status.daze || G.player.status.rattled || G.player.status.muted){
    startOfTurnTicks(G.player, pushLogQuiet);
  }
  if (checkCombatEnd()) { render(); return; }

  // Enemies act one at a time. Enemies with art play their attack and the rules resolve on the
  // contact frame; enemies without art resolve instantly, exactly as before.
  const actOne = (e) => {
    // Flame Body: first hit taken this combat
    const wasFirst = !G.player.hitBefore;
    const hpBefore = G.player.hp;
    const blockBefore = G.player.block;
    let incomingMult = 1;
    if (hasRelicHook("twoFacedToffee")) incomingMult *= 1.25;
    const debuffsBefore = gearDebuffs();
    enemyTurn(e, G.player, c.enemies, c.immovableCharge, G.captainKey, pushLogQuiet, hasRelicHook("chipReduction"), incomingMult);
    gearAfterEnemy(e, debuffsBefore);
    const blockConsumed = blockBefore - G.player.block;
    const hpLost = hpBefore - G.player.hp;
    const wasAttacked = (blockConsumed > 0 || hpLost > 0);
    const tookNoHpDamage = hpLost === 0 && wasAttacked;
    if (wasAttacked && hasRelicHook("netting") && !c.usedNetting && e.alive){ c.usedNetting = true; applyTire(e); pushLogQuiet(`Snarled Netting tangles ${e.name}. It is Tired.`); }
    if (isRiley() && blockConsumed > 0){
      G.combat.hitsBlockedThisCombat = (G.combat.hitsBlockedThisCombat||0) + 1;
      if (G.combat.pendingBlockClarityBonus){
        gainClarity(G.combat.pendingBlockClarityBonus);
        pushLogQuiet(`Belt's Backup grants ${G.combat.pendingBlockClarityBonus} Clarity from the hit.`);
        G.combat.pendingBlockClarityBonus = 0;
      }
    }
    if (isRiley() && (G.player.stance === "FistBlade" || G.player.unbrokenFocusActive) && wasAttacked){
      gainClarity(1);
    }
    if (c.pendingRetaliate && wasAttacked){
      const r = c.pendingRetaliate;
      const retaliateDmg = r.pctOfBlock ? Math.round(G.player.block * r.pctOfBlock) : r.dmg;
      const dealt = takeDamage(e, retaliateDmg, r.dtype, false);
      pushLogQuiet(`Retaliation deals ${dealt} damage back to ${e.name}!`);
      c.pendingRetaliate = null;
    }
    if (isRiley() && c.pendingCleanseOnFullBlock && tookNoHpDamage){
      G.player.status.tire = 0; G.player.status.rattled = 0;
      pushLogQuiet("Iron Perimeter's full block cleanses a debuff.");
      c.pendingCleanseOnFullBlock = false;
    }
    if (G.player.hp < G.player.maxHp || G.player.block>0 || wasFirst){
      if (wasFirst && G.captainKey==="Branch" && !G.flameBodyDoneThisCombat){
        e.status.enflame += 3;
        G.flameBodyDoneThisCombat = true;
        pushLogQuiet(`Flame Body ignites ${e.name}!`);
      }
      G.player.hitBefore = true;
    }
  };
  const finishEnemyPhase = () => {
  c.pendingRetaliate = null;
  c.pendingCleanseOnFullBlock = false;
  if (checkCombatEnd()) { render(); return; }
  choirRoundEnds(c, pushLogQuiet);

  // Riley: Clarity decays if not generated this turn (Entropy exit is now usage-based, handled in playCard)
  if (isRiley()){
    if (!c.clarityGeneratedThisTurn && G.player.clarity > 0 && G.player.stance !== "Entropy" && !hasRelicHook("clarityBandana")){
      G.player.clarity--;
      recomputeEffectiveMaxHp();
      pushLogQuiet(`Clarity fades to ${G.player.clarity} (unused this turn).`);
    }
    c.clarityGeneratedThisTurn = false;
  }

  c.turn++;
  // Negate covers the granting turn and its enemy phase, never the next player turn.
  if (c.immovableCharge.on) { c.immovableCharge.on = false; if (isRiley()) window.rileyNegateExpired?.(); }
  c.phase = "player";
  c.energy = (isRiley() && G.player.stance === "Entropy") ? 5 : 3;
  if (hasRelicHook("candyCornCrown")) c.energy += 2;
  gearStartTurn();
  if (G.player.status.energyDrain > 0){
    const drainAmt = Math.min(c.energy, G.player.status.energyDrain);
    c.energy -= drainAmt;
    pushLogQuiet(`Your stolen momentum costs you ${drainAmt} energy this turn.`);
    G.player.status.energyDrain = 0;
  }
  c.cardsPlayedThisTurnCount = 0;
  if (isRiley() && G.player.stance === "Entropy" && !G.deck.hand.some(hc=>hc.homeStance==="Entropy")){
    drawSpecificStanceCard("Entropy");
  }
  if (isBroderick() && G.player.clip && G.player.clip.length === 0){
    G.player.clip.push("Plain"); noteReload();
    pushLogQuiet(`Always Armed: clip was empty, loads a Plain bullet.`);
    window.broderickQuickReload?.();
  }
  c.lastCardName = null;
  c.prevTurnCardNames = c.thisTurnCardNames.slice();
  c.thisTurnCardNames = [];
  c.attacksPlayedThisTurn = 0;
  c.switchedThisTurn = false;
  c.turnAttackBonus = 0; c.echoPlayedThisTurn = false; c.echoNext = 0; c.echoNextAttack = 0; c.nextAttackDiscount = 0;
  c.repeaterReady = !!c.repeaterQueued; c.repeaterQueued = false;
  if (isBroderick() && c.wolfTurns > 0){ c.wolfTurns--; if (c.wolfTurns === 0) leaveWolfForm(); }
  c.usedFirstBlockThisTurn = false;
  G.player.block = 0; // block resets at start of player's own turn
  if (isBranch() && G.player.cinderguardActive){
    const totalEnflame = G.combat.enemies.filter(e=>e.alive).reduce((sum,e)=>sum+e.status.enflame, 0);
    if (totalEnflame > 0){
      gainBlock(G.player, totalEnflame);
      pushLogQuiet(`Cinderguard grants ${totalEnflame} Block from the board's Enflame.`);
    }
  }
  if (G.seizedCard && c.turn >= G.seizedCardReturnTurn){
    G.deck.hand.push(G.seizedCard);
    pushLogQuiet(`${G.seizedCard.name} is returned to your hand!`);
    G.seizedCard = null;
    G.seizedCardReturnTurn = 0;
  }
  drawCards(G.deck, hasRelicHook("bottomlessCandyBag") ? 7 : 5);
  if (G.combat.enemies){
    for (const e of G.combat.enemies){
      if (e.alive && e.tag==="uof"){
        e.uofNextIsJudgment = Math.random() < 0.5;
      }
    }
  }
  render();
  };
  const actors = c.enemies.slice();
  let actorIdx = 0;
  const runNext = () => {
    while (actorIdx < actors.length){
      if (G.combat !== c) return;
      const e = actors[actorIdx++];
      if (!e.alive || !G.player.alive) continue;
      const kind = enemyActionKind(e);
      const played = window.playEnemyAction?.(c.enemies.indexOf(e), kind, () => {
        if (G.combat !== c || !e.alive || !G.player.alive) return;
        actOne(e); render();
      }, runNext, String(getIntent(e) || ""));
      if (played) return;
      actOne(e);
    }
    if (G.combat === c) finishEnemyPhase();
  };
  runNext();
}

function checkCombatEnd(){
  if (G && G.combat && G.combat.pendingWolf && isBroderick() && G.player.alive){ G.combat.pendingWolf = false; enterWolfForm(2); }
  if (!G.combat) return true;
  gearSweep();
  if (!G.player.alive){
    if (hasRelicHook("deathSave") && !G.combat.usedDeathSave){
      G.combat.usedDeathSave = true;
      G.player.alive = true;
      G.player.hp = 1;
      const beadIdx = G.player.relics.findIndex(r=>r.hook==="deathSave");
      if (beadIdx >= 0){
        const brokenBead = RELIC_POOL.find(r=>r.id==="g18b");
        G.player.relics[beadIdx] = brokenBead;
      }
      pushLogQuiet(`Sea Witch's Bead saves you at 1 HP, then shatters!`);
      return false;
    }
    if (hasRelicHook("ferrymanToll") && !G.usedFerrymanToll){
      G.usedFerrymanToll = true;
      G.rubees = 0;
      G.player.alive = true;
      G.player.hp = Math.round(G.player.maxHp * 0.25);
      pushLogQuiet(`The Ferryman's Toll saves you, but claims all your Rubees!`);
      return false;
    }
    if (hasRelicHook("oneLastGumdrop") && !G.combat.usedOneLastGumdrop){
      G.combat.usedOneLastGumdrop = true;
      G.player.alive = true;
      G.player.hp = Math.max(1, Math.round(G.player.maxHp * 0.25));
      pushLogQuiet(`One Last Gumdrop drags you back with ${G.player.hp} HP!`);
      return false;
    }
    G.combat.over = true; G.combat.win = false;
    G.over = true; G.won = false;
    return true;
  }
  if (G.combat.enemies.every(e=>!e.alive)){
    if (!G.combat.over) gearVictory();
    G.combat.over = true; G.combat.win = true;
    return true;
  }
  return false;
}

// ============ NODE PROGRESSION ============
function advanceNode(){
  const node = getCurrentNode();
  if (node.kind==="oasis"){
    const healed = healPlayer(Math.round(G.player.maxHp * oasisHealShare()));
    G.player.block = 0;
    pushLogQuiet(hasRelicHook("bittersweetHeart") ? "You rest at the Oasis, but Bittersweet Heart dulls the healing." : `You rest at the Oasis. Healed ${healed} HP.`);
    if (hasRelicHook("oasisFullEnergy")) G.pendingBonusEnergyNextFight = Math.max(G.pendingBonusEnergyNextFight||0, 2);
    if (window.showOasis){ G.pendingOasis = {healed}; render(); return; }
    advanceFromCurrentNode();
    return;
  }
  if (node.kind==="event"){
    G.pendingEvent = rollEvent();
    render();
    return;
  }
  if (node.kind==="shop"){
    if (hasRelicHook("greedyDjinnsJar")){
      pushLogQuiet(`The Greedy Djinn's Jar hums. King in Green blocks the way to F&J Emporium!`);
      G.pendingShopGuardVictory = true;
      G.flameBodyDoneThisCombat = false;
      G.combat = null;
      enterCombatFull(kingInGreen(), "boss");
      return;
    }
    G.pendingShop = rollShopInventory();
    render();
    return;
  }
  G.flameBodyDoneThisCombat = false;
  G.combat = null;
  enterCombatFull(node.def);
}

function enterCombatFull(def, fightKindOverride){
  newCombatReset(G.deck);
  G.player.block = 0;
  G.player.status = newStatus();
  G.player.hitBefore = false;
  G.player.fireDamageBonus = 0;
  G.player.cinderguardActive = false;
  G.player.fireToMagical = false;
  G.player.flameOnActive = false;
  G.player.enchant = 0;
  if (isBroderick()){
    G.player.clipMax = 4;
    G.player.healBonusPct = 0;
    G.player.fullMoonActive = false;
  }
  if (isRiley()){
    if (!G.player.baseMaxHp) G.player.baseMaxHp = G.player.maxHp;
    G.player.stance = "FourSword"; // always starts here per design
    G.player.clarity = 0;
    G.player.maxHp = G.player.baseMaxHp;
    G.player.hp = Math.min(G.player.hp, G.player.maxHp);
    G.player.unbrokenFocusActive = false;
    G.player.aboveTimeActive = false;
    G.player.bloodFeudActive = false;
  }
  if (G.captainKey === "Broderick"){
    G.player.clip = [];
    G.player.clip.push("Plain"); // Always Armed: turn 1 always starts with an empty clip
  }
  const fightKind = fightKindOverride || (getCurrentNode() ? getCurrentNode().kind : "common");
  G.combat = {
    startRubees: G.rubees,
    foeName: def.name,
    enemies: spawnEnemies(def),
    immovableCharge: {on:false},
    turn: 1,
    phase: "player",
    energy: 3,
    pendingCardIdx: null,
    over: false,
    win: null,
    clawCount: 0,
    attacksPlayedThisTurn: 0,
    thisTurnCardNames: [],
    prevTurnCardNames: [],
    fuelDiscountReady: false,
    clarityGeneratedThisTurn: false,
    entropyLockedThisTurn: false,
    stanceAtTurnStart: isRiley() ? "FourSword" : null,
    pendingStanceOffer: null,
    pendingEntropyReturn: false,
    entropySpent: false,
    switchCountThisCombat: 0,
    switchedThisTurn: false,
    hitsBlockedThisCombat: 0,
    entropyCardsPlayedThisVisit: 0,
    bonusClarityOnNextSwitch: 0,
    fightKind,
    entropyEnteredThisCombat: false,
  };
  drawCards(G.deck, openingDrawCount());
  for (const e of G.combat.enemies){
    if (e.alive && e.tag==="uof"){
      e.uofNextIsJudgment = Math.random() < 0.5;
    }
  }
  applyRelicHooks("combatStartHeal");
  applyRelicHooks("combatStartTire");
  if (hasRelicHook("firstTurnDraw")) drawCards(G.deck, relicVal("firstTurnDraw"));
  if (G.pendingBonusEnergyNextFight){
    G.combat.energy = Math.max(1, G.combat.energy + G.pendingBonusEnergyNextFight);
    pushLogQuiet(G.pendingBonusEnergyNextFight > 0 ? `You start this fight charged up: +${G.pendingBonusEnergyNextFight} energy this fight.` : `The warm meal sits heavy: ${G.pendingBonusEnergyNextFight} energy on your first turn.`);
    G.pendingBonusEnergyNextFight = 0;
  }
  if (G.player.signMarked){
    applyEnflame(G.player, SIGN_MARK_ENFLAME);
    pushLogQuiet(`The sign's mark ignites you: ${G.player.status.enflame} Enflame.`);
  }
  if (hasRelicHook("oneLastGumdrop")){
    applyRattled(G.player, 2);
  }
  if (hasRelicHook("brokenSeaWitchBead")){
    applyBleed(G.player, 2);
  }
  if (hasRelicHook("bottomlessCandyBag")){
    drawCards(G.deck, 2); G.combat.energy += 1;
  }
  if (hasRelicHook("sugarRushSatchel")) G.combat.energy += 1;
  if (isRiley() && hasRelicHook("clarityBandana")) gainClarity(2);
  if (isBroderick() && hasRelicHook("extraClip")){
    G.player.clipMax += 2;
    while (G.player.clip.length < 2) G.player.clip.push("Plain");
  }
  if (hasRelicHook("figurehead")){
    const strongest = strongestEnemy();
    if (strongest){ applyTire(strongest); applyDaze(strongest, 1); pushLogQuiet(`Rotten Figurehead leaves ${strongest.name} Dazed and Tired.`); }
  }
  if (hasRelicHook("krakensBargain")){
    G.combat.energy = Math.max(0, G.combat.energy - 1);
    pushLogQuiet(`Kraken's Bargain reduces your first turn's energy by 1.`);
  }
  if (hasRelicHook("candyCornCrown")){
    G.player.maxHp = Math.max(1, Math.round(G.player.maxHp * 0.93));
    G.player.hp = Math.min(G.player.hp, G.player.maxHp);
    if (isRiley() && G.player.baseMaxHp!==undefined) G.player.baseMaxHp = Math.round(G.player.baseMaxHp*0.93);
    pushLogQuiet(`Candy Corn Crown costs you 7% max HP.`);
    G.combat.energy += 2;
  }
  G.combat.usedFirstCardDiscount = false;
  if (def.dazedOpen){
    G.combat.enemies.forEach(e=>{ e.openingTurnHalved = true; });
    pushLogQuiet(`The poke leaves ${def.name} reeling. Its opening attack is halved!`);
  }
  pushLogQuiet(`--- ${def.name}${def.count>1?` x${def.count}`:""} appears! ---`);
  render();
}

const SIGN_MARK_ENFLAME = 6;
// King in Green guards every shop once you carry the Greedy Djinn's Jar. Before Act 3 he has not grown fat on it yet.
const kingInGreen = () => G.act >= 3 ? KING_IN_GREEN : {...KING_IN_GREEN, hp:240, atk:16};
function afterCombatContinue(){
  if (!G?.combat?.win || G.pendingVictory) return;
  const before = Number(G.combat.startRubees ?? G.rubees);
  const branch = G.captainKey === "Branch";
  const fk = G.combat.fightKind;
  const tier = fk === "elite" || fk === "boss" ? fk : "common";
  // read before resolveCombatRewards, which clears G.combat
  const foe = G.combat.foeName || (G.combat.enemies && G.combat.enemies[0] && G.combat.enemies[0].name) || "";
  window.seaResolvingVictory = true;
  try { resolveCombatRewards(); }
  finally { window.seaResolvingVictory = false; }
  G.pendingVictory = {earned: G.rubees - before, total: G.rubees, branch, captain: G.captainKey, tier, foe};
  render();
}

function resolveCombatRewards(){
  if (G.pendingShopGuardVictory){
    G.pendingShopGuardVictory = false;
    G.combat = null;
    G.rubees += KING_IN_GREEN.bounty || 120;
    pushLogQuiet(`💰 Earned ${KING_IN_GREEN.bounty || 120} Rubees.`);
    pushLogQuiet(`King in Green falls. F&J Emporium's doors swing open.`);
    G.pendingShop = rollShopInventory();
    render();
    return;
  }
  if (isBroderick() && G.player.fullMoonActive && G.player.fullMoonOriginalDeck){
    G.deck.all = G.player.fullMoonOriginalDeck;
    G.player.fullMoonOriginalDeck = null;
    G.player.fullMoonActive = false;
    pushLogQuiet(`🌙 The full moon fades. Your gear returns to normal.`);
  }
  if (G.pendingCrewCardAward){
    const award = G.pendingCrewCardAward;
    G.pendingCrewCardAward = null;
    G.combat = null;
    const bounty = (G.act===1 ? 6 : 8) * 2;
    G.rubees += bounty;
    pushLogQuiet(`💰 Earned ${bounty} Rubees.`);
    G.pendingCrewMoment = {text: award.resultText, cardName: award.cardName};
    render();
    return;
  }
  if (G.pendingEventGearAward){
    const award = G.pendingEventGearAward;
    G.pendingEventGearAward = null;
    G.combat = null;
    if (award.bounty){ // an elite met in an event pays what it would pay on the map
      const paid = award.bounty * (hasRelicHook("greedyDjinnsJar") ? 3 : 1);
      G.rubees += paid;
      pushLogQuiet(`💰 Earned ${paid} Rubees.`);
    }
    if (award.bonusRubees){
      G.rubees += award.bonusRubees;
      pushLogQuiet(`💰 Earned ${award.bonusRubees} bonus Rubees.`);
    }
    offerRelicChoice("event_gear_award", award.tier);
    return;
  }
  const node = getCurrentNode();
  G.combat = null;
  let bounty = 0;
  if (node.kind==="common"){
    const perEnemy = G.act===1 ? 6 : 8;
    bounty = perEnemy * (node.def.count||1);
  } else if (node.kind==="elite"){
    bounty = node.def.bounty || 30;
  } else if (node.kind==="boss"){
    bounty = node.def.bounty || 70;
  }
  if (node.kind!=="event" && node.kind!=="oasis" && node.kind!=="shop"){
    if (hasRelicHook("greedyDjinnsJar")) bounty *= 3;
    G.rubees += Math.round(bounty);
    pushLogQuiet(`💰 Earned ${Math.round(bounty)} Rubees.`);
  }
  if (node.kind==="elite"){
    offerRelicChoice("elite");
    return;
  }
  if (node.kind==="boss"){
    offerBossRelicChoice();
    return;
  }
  if (node.kind==="common"){
    G.pendingReward = rollReward(false);
    render();
  } else {
    advanceFromCurrentNode();
  }
}

function offerRelicChoice(onComplete, tier){
  if (!G.player.relics) G.player.relics = [];
  const owned = new Set(G.player.relics.map(r=>r.id));
  const available = RELIC_POOL.filter(r=>{
    if (owned.has(r.id)) return false;
    if (r.id==="g36" && owned.has("g37")) return false; // the Canteen already does what the Hammock does
    if (r.captainOnly && r.captainOnly !== G.captainKey) return false;
    if (r.hiddenFromDraft) return false;
    return true;
  });
  if (available.length===0){
    dispatchRelicComplete(onComplete);
    return;
  }
  const bonusChoices = hasRelicHook("abyssalCompass") ? 1 : 0;
  const totalN = Math.min(3 + bonusChoices, available.length);
  const weights = rarityWeightsFor(tier || "eliteReward");
  const choices = weightedRarityPick(available, totalN, weights, r=>r.rarity||"Common");

  G.pendingRelicChoice = { choices, onComplete };
  render();
}
function offerBossRelicChoice(){
  if (!G.player.relics) G.player.relics = [];
  const owned = new Set(G.player.relics.map(r=>r.id));
  const available = BOSS_RELIC_POOL.filter(r=>!owned.has(r.id));
  if (available.length===0){
    dispatchRelicComplete("boss");
    return;
  }
  const choices = shuffle([...available]).slice(0, Math.min(3, available.length));
  G.pendingRelicChoice = { choices, onComplete:"boss" };
  render();
}
function pickRelicChoice(idx){
  const choice = G.pendingRelicChoice.choices[idx];
  const onComplete = G.pendingRelicChoice.onComplete;
  if (choice){
    G.player.relics.push(choice);
    if (choice.apply) choice.apply(G.player);
    pushLogQuiet(`🏺 Gear gained: ${choice.name}: ${choice.desc}`);
  }
  G.pendingRelicChoice = null;
  dispatchRelicComplete(onComplete);
}
var OASIS_HEAL = 0.5; // share of max HP an Oasis restores; Honeydew Hammock raises it to 75%, Djinn's Canteen to full
function oasisHealShare(){ return hasRelicHook("oasisFullEnergy") ? 1 : hasRelicHook("oasisHammock") ? 0.75 : OASIS_HEAL; }
function leaveOasis(){ if (!G.pendingOasis) return; G.pendingOasis = null; advanceFromCurrentNode(); }
const FINAL_BOSS_NAME = "True Yonk's Shadow";
function leaveActIntro(){
  const finale = G.pendingActIntro === 4;
  G.pendingActIntro = null;
  if (finale){ G.flameBodyDoneThisCombat = false; G.combat = null; enterCombatFull(ACT3_BOSSES.find(b=>b.name===FINAL_BOSS_NAME), "boss"); }
  render();
}
function dispatchRelicComplete(onComplete){
  if (onComplete === "elite"){
    G.pendingReward = rollReward(true);
  } else if (onComplete === "boss"){
    if (G.act===1){
      G.act = 2;
      G.mapFloors = buildBranchingMap(ACT2_COMMONS, ACT2_ELITES, ACT2_BOSSES, 4, [true, false, true, false]);
      startMapAtEntry();
      G.player.hp = G.player.maxHp; // full heal entering a new act
      G.pendingActIntro = 2;
      pushLogQuiet("=== Entering Act 2: Candied Ocean, fully healed ===");
      advanceNode();
      return;
    } else if (G.act===2){
      G.act = 3;
      G.mapFloors = buildBranchingMap(ACT3_COMMONS, ACT3_ELITES, ACT3_BOSSES.filter(b=>b.name!==FINAL_BOSS_NAME), 5, [true, false, true, false, true]);
      startMapAtEntry();
      G.player.hp = G.player.maxHp; // full heal entering a new act
      G.pendingActIntro = 3;
      pushLogQuiet("=== Entering Act 3: The Eternal Dark, fully healed ===");
      advanceNode();
      return;
    } else if (!G.finaleStarted){
      // Every voyage ends the same way: whoever ruled Act 3 falls, and True Yonk's Shadow rises.
      G.finaleStarted = true;
      G.player.hp = G.player.maxHp;
      G.pendingActIntro = 4;
      pushLogQuiet("=== The candy coating peels off the world. Fully healed ===");
    } else {
      G.over = true; G.won = true;
    }
  } else {
    advanceFromCurrentNode();
    return;
  }
  render();
}

function rollReward(fromElite){
  const n = (fromElite && hasRelicHook("eliteRewardBonus")) ? 4 : 3;
  const bonusN = hasRelicHook("abyssalCompass") ? 1 : 0;
  const totalN = n + bonusN;
  const weights = cardOfferWeights(fromElite ? "eliteReward" : "commonReward");
  const picked = weightedRarityPick(G.pool, Math.min(totalN, G.pool.length), weights, cardRarity);
  const byRarityForGuarantee = {Uncommon: G.pool.filter(c=>cardRarity(c)==="Uncommon"), Rare: G.pool.filter(c=>cardRarity(c)==="Rare")};

  if (fromElite && picked.length>0){
    const hasStrong = picked.some(c => cardRarity(c) !== "Common");
    if (!hasStrong){
      const pickedIds = new Set(picked.map(c=>c.id));
      const strongPool = [...byRarityForGuarantee.Uncommon, ...byRarityForGuarantee.Rare].filter(c=>!pickedIds.has(c.id));
      if (strongPool.length>0){
        picked[0] = strongPool[Math.floor(Math.random()*strongPool.length)];
      }
    }
  }

  noteCardsOffered(picked);
  return picked;
}
function pickReward(idx){
  if (idx>=0 && G.pendingReward[idx]){
    const card = G.pendingReward[idx];
    G.deck.all.push({...card});
    G.pool = G.pool.filter(c=>c.id!==card.id);
  }
  G.pendingReward = null;
  advanceFromCurrentNode();
}

const CREW_EVENTS = {
  Branch: [
    {id:"pine", cardName:"Rock Candy - Stoneskin", isFight:true,
      text:"A hulking shape made of hardened rock candy blocks the path, its cracked shell slowly reforming.",
      choiceA:"Fight it", choiceB:"Leave it be",
      enemyBase:"Rock Candy Brute", enemyHpMult:0.6,
      resultText:"The shell cracks open. Someone was standing guard inside the whole time. Pine had fused into the golem's husk rather than abandon her post, and you just cracked her free."},
    {id:"christmas", cardName:"Christmas Dinner", isFight:false,
      text:"An entire stretch of beach smells like gingerbread, warm without a fire source, sugar crunching underfoot.",
      choiceA:"Investigate the warmth", choiceB:"Make camp elsewhere",
      resultText:"The memory surfaces: the first meal Christmas ever cooked this crew, made from nothing but scraps and stubbornness, the night everyone stopped being strangers."},
    {id:"sage", cardName:"Sage's Remedy", isFight:false,
      text:"A low fog rolls in, and it starts murmuring symptoms you don't have. Aches that haven't started yet, a cough that isn't real.",
      choiceA:"Push through it", choiceB:"Wait for it to pass",
      resultText:"The fog clears on Sage's medical tent, and the night she pulled something out of Branch that was never supposed to be inside a person."},
    {id:"thistle_setup", part:1, unlocks:"thistle_payoff",
      text:"Cherry-bomb-textured candy husks litter a stretch of beach. Old, spent, but one of the craters still smokes faintly.",
      choiceA:"Search the crater", choiceB:"Walk past",
      resultText:"Something about this place feels unfinished, like it's waiting for someone to come back."},
    {id:"thistle_payoff", part:2, requires:"thistle_setup", cardName:"Thistle's Boom", isFight:true,
      text:"You're drawn back to the crater. And this time, one of the husks is ticking.",
      choiceA:"Disarm it", choiceB:"Detonate it from a distance",
      enemyBase:"Reef Crab", enemyHpMult:0.7,
      resultText:"The blast clears to reveal someone alive at the center. Thistle's first demolition, gone right in the worst way possible, and she's laughing about it already."},
    {id:"willow", cardName:"Willow's Prone Shot", isFight:false,
      text:"Something on a distant ridge catches the light, again and again, too rhythmic to be an accident.",
      choiceA:"Investigate", choiceB:"Keep moving",
      resultText:"The memory surfaces: the day Willow put an arrow through an ambush before anyone else even knew it was there."},
  ],
  Riley: [
    {id:"belt", cardName:"Belt's Backup", isFight:false,
      text:"A steady thump comes from beneath the deck, in time with nothing, too even to be alive.",
      choiceA:"Follow it down", choiceB:"Leave it be",
      resultText:"It's Belt's ritual before every fight. Drumming out a rhythm on anything within reach until her nerves settled."},
    {id:"riff", cardName:"Riff's Fifth Blade", isFight:false,
      text:"Steel rings against steel somewhere close, but there's no one there.",
      choiceA:"Step into the sound", choiceB:"Walk past",
      resultText:"The memory resolves: the first time Riff and Riley crossed blades, not as enemies, testing each other until neither could stand."},
    {id:"encore_setup", part:1, unlocks:"encore_payoff",
      text:"An entire island coated in stretching, echoing taffy. Every footstep repeats twice, wrong.",
      choiceA:"Cross it", choiceB:"Go the long way around",
      resultText:"Something about this place remembers you before you've even left it."},
    {id:"encore_payoff", part:2, requires:"encore_setup", cardName:"Encore for the Captain", isFight:false,
      text:"You find yourself back on the taffy coast, and this time the echoes are singing.",
      choiceA:"Listen", choiceB:"Cover your ears and leave",
      resultText:"Encore's candy in action for the first time. The show she never gave the mic back from."},
    {id:"harmony", cardName:"Harmony's Lecture", isFight:false,
      text:"A melody drifts in slightly off-key, and something about your own stance feels unsteady while it plays.",
      choiceA:"Follow it", choiceB:"Ignore it",
      resultText:"Harmony's healing song. The one she hums over wounds that shouldn't be closing this fast."},
    {id:"amp_setup", part:1, unlocks:"amp_payoff",
      text:"The air itself feels charged here, wrong, sugar-sweet ozone thick enough to taste.",
      choiceA:"Investigate the charge", choiceB:"Steer clear",
      resultText:"Whatever did this isn't finished. You can feel it building toward something."},
    {id:"amp_payoff", part:2, requires:"amp_setup", cardName:"Amp's Feedback", isFight:true,
      text:"The charge in the air breaks into a full storm, crackling and candy-sweet, something caught at its center.",
      choiceA:"Brave the storm", choiceB:"Wait it out",
      enemyBase:"Mermaid Enchantress", enemyHpMult:0.7,
      resultText:"You pull her out mid-experiment, mid-backlash. Amp's first taste of forbidden power, and the grin she had even as it nearly killed her."},
  ],
  Broderick: [
    {id:"pluto", cardName:"Pluto's Shuffle", isFight:false,
      text:"Gunfire cracks somewhere close, again and again, and there's never anyone standing there.",
      choiceA:"Investigate", choiceB:"Keep moving",
      resultText:"It's Pluto, showing off. The memory of his first trick shot, and the crew's collective decision to never bet against him again."},
    {id:"yeller_setup", part:1, unlocks:"yeller_payoff",
      text:"Something screams in the distance, candy-coated and awful, and it doesn't stop when you'd expect it to.",
      choiceA:"Move toward the scream", choiceB:"Move away from it",
      resultText:"Whatever that was, it's still out there. You haven't heard the end of it."},
    {id:"yeller_payoff", part:2, requires:"yeller_setup", cardName:"Screaming Candy - Yeller's Wall", isFight:true,
      text:"The scream returns, closer now. Something candy-coated and shrieking has cornered its prey in the dark.",
      choiceA:"Fight it off", choiceB:"Leave it be",
      enemyBase:"Drowned Sailor", enemyHpMult:0.7,
      resultText:"It had cornered him. Yeller, his own Screaming Candy the only thing keeping him alive until you got there."},
    {id:"lassie", cardName:"Lassie's Toolkit", isFight:false,
      text:"Tracks lead somewhere they shouldn't be able to reach.",
      choiceA:"Follow them", choiceB:"Leave them",
      resultText:"Lassie finding the one route out of a dead end that saved the whole crew, sniffed out from nothing."},
    {id:"cerberus", cardName:"Cerberus's Bite", isFight:true,
      text:"Something with too many heads stalks just past the treeline.",
      choiceA:"Fight it", choiceB:"Avoid it",
      enemyBase:"Sand Viper Fish", enemyHpMult:0.7,
      resultText:"It wasn't hunting you. It was already half-tamed, and Cerberus was mid-taming it when you interrupted."},
    {id:"scrappy", cardName:"Scrappy's Second Chance", isFight:false,
      text:"A tiny whimper, easy to miss, easy to ignore, comes from somewhere low to the ground.",
      choiceA:"Investigate", choiceB:"Walk past",
      resultText:"Scrappy. The smallest of the crew, and the reason someone else is still alive to tell the story."},
  ],
};
function getEligibleCrewEvents(){
  const crew = CREW_EVENTS[G.captainKey] || [];
  if (!G.crewEventsSeen) G.crewEventsSeen = new Set();
  if (!G.crewPrereqsMet) G.crewPrereqsMet = new Set();
  return crew.filter(ev => {
    if (G.crewEventsSeen.has(ev.id)) return false;
    if (ev.requires && !G.crewPrereqsMet.has(ev.requires)) return false;
    return true;
  });
}
function rollCrewEvent(){
  const eligible = getEligibleCrewEvents();
  if (eligible.length === 0) return null;
  return eligible[Math.floor(Math.random()*eligible.length)];
}
// ============ PRESS YOUR LUCK ============
// Gambling Gull, the gingerbread house and Sugarplum Cyclops: grow the pot, leave any time, lose it on a slip.
// Every roll is made when the event opens and saved with it, so reloading the page cannot change an outcome.
// Design and votes: docs/events/PRESS_YOUR_LUCK.md
const PRESS_ACT = list => list[Math.min(3, G.act||1) - 1];
const PRESS = {
  gull: {odds:[.65,.55,.45], bet:[15,25,35]},
  gingerbread: {odds:[1,.8,.65,.5], coins:[15,25,35], perPrize:.15},
  cyclops: {odds:[.8,.55,.45], coins:[25,40,60], swat:.25},
};
const PRESS_WORDS = {
  gull: ["Gambling Gull shuffles a deck of sticky cards and eyes your coin purse. He says he never cheats, though nobody asked.",
    "He pays up cheerfully, which is unlike him.", "He has stopped smiling, as far as beaks can. He deals from a different sleeve now, and his wings are half open."],
  gingerbread: ["A gingerbread house folds back on itself, with more house inside than its walls should allow. The oven is warm, and nobody answers when you call.",
    "The hall is empty, and the coins in the dish are dusted with sugar.", "A chair is still rocking.", "The icing on this door is wet. Something heavy creaks overhead."],
  cyclops: ["Sugarplum Cyclops sleeps across the path with its hoard tucked under its chin. Its breath smells of plums and previous captains.",
    "It snores on, and the coins come away sticky.", "It mutters your ship's name and rolls closer. The snoring skips a beat, then carries on."],
};
function pressStart(id){ return pressScreen({effect:id, press:{step:0, rolls:PRESS[id].odds.map(()=>Math.random())}}); }
const pressSafe = p => PRESS[p.effect].odds[p.press.step] > p.press.rolls[p.press.step];
const pressPct = (id, step) => `${Math.round(PRESS[id].odds[step]*100)}% safe`;
/** Fills in the words and buttons for the step the event is on. */
function pressScreen(ev){
  const id = ev.effect, n = ev.press.step, rule = PRESS[id];
  ev.text = PRESS_WORDS[id][n]; ev.choiceC = null; ev.lock = {};
  if (id === "gull"){
    const bet = PRESS_ACT(rule.bet), pot = bet * 2**n;
    if (!n){
      ev.choiceA = `Bet ${bet} Rubees (${Math.round(rule.odds[0]*100)}% to win, doubles your bet)`;
      ev.choiceB = `Feed him (-${bet} Rubees, +3 max HP)`; ev.choiceC = "Ignore him";
      if (G.rubees < bet) ev.lock = {A:"Not enough Rubees", B:"Not enough Rubees"};
    } else {
      ev.text += ` There are ${pot} Rubees on the table.`;
      ev.choiceA = `Go again for ${pot*2} (${Math.round(rule.odds[n]*100)}% to win, lose all ${pot} if you miss)`;
      ev.choiceB = `Take it and leave (+${pot} Rubees)`;
    }
  } else if (id === "gingerbread"){
    if (!n){
      ev.choiceA = `Sneak in (safe, +${PRESS_ACT(rule.coins)} Rubees in the first room)`;
      ev.choiceB = "Knock (fight the Gingerbread Man, earn real Gear)";
    } else {
      const more = Math.round(n * rule.perPrize * 100);
      ev.text += ` You have taken ${n===1 ? "one prize" : n===2 ? "two prizes" : "three prizes"}. If he is home you must fight him, ${more}% stronger. Beat him and you keep everything and earn real Gear.`;
      ev.choiceA = `Open the next door (${pressPct(id,n)}, ${["","choose a card","choose a Gear","choose a real Gear"][n]})`;
      ev.choiceB = "Leave with everything";
    }
  } else {
    const coins = PRESS_ACT(rule.coins), hit = Math.ceil(G.player.maxHp * rule.swat);
    if (!n){
      ev.choiceA = "Poke its eye (fight it at 75% HP, it starts Dazed)";
      ev.choiceB = `Steal from its hoard (${pressPct(id,0)}, +${coins} Rubees, -${hit} HP if it wakes)`; ev.choiceC = "Leave it be";
      if (G.player.hp <= hit) ev.lock = {B:"You are too hurt to risk it"};
    } else {
      const sack = [`${coins} Rubees`, "a Gear"].slice(0, n).join(" and ");
      ev.text += ` Your sack holds ${sack}.`;
      ev.choiceA = `Grab ${n===1 ? "a Gear" : "its best Gear"} (${pressPct(id,n)}, lose the sack and ${hit} HP if it wakes)`;
      ev.choiceB = `Sneak away (+${coins} Rubees${n>1 ? ", choose a Gear" : ""})`;
    }
  }
  return ev;
}
function pressNext(ev){ return pressScreen({effect:ev.effect, press:{...ev.press, step:ev.press.step+1}}); }
/** After a reward: back into the house, or on to the next piece of Gear from the sack. */
function pressResume(){
  if (G.pressGear?.length){ const tier = G.pressGear.shift(); offerRelicChoice("act_event", tier); return true; }
  if (G.pressBack){ G.pendingEvent = G.pressBack; G.pressBack = null; render(); return true; }
  return false;
}
function gingerbreadFight(prizes){
  const pool = actElites(), base = pool[Math.floor(Math.random()*pool.length)], m = 1 + prizes * PRESS.gingerbread.perPrize;
  G.pendingEvent = null;
  G.pendingEventGearAward = {tier:"eliteReward", bounty:base.bounty || 30};
  enterCombatFull({...base, name:"Gingerbread Man", hp:Math.round(base.hp*m), atk:Math.round(base.atk*m)}, "elite");
}
function pressChoose(ev, choice){
  const id = ev.effect;
  // A voyage saved before this event was rebuilt opens the new version instead.
  if (!ev.press){ G.pendingEvent = pressStart(id); render(); return; }
  if (ev.lock?.[choice]) return eventDone("You think better of it and sail on.");
  const n = ev.press.step, rule = PRESS[id];
  if (id === "gull"){
    const bet = PRESS_ACT(rule.bet), pot = bet * 2**n;
    if (choice === "A"){
      if (!n) G.rubees -= bet;
      if (!pressSafe(ev)) return eventDone(`He turns over the winning card, bows, and flies off with the whole pot. You lose ${n ? `${pot} Rubees` : `your ${bet} Rubees`}.`);
      if (n + 1 < rule.odds.length){ G.pendingEvent = pressNext(ev); render(); return; }
      G.rubees += pot * 2;
      return eventDone(`He turns out his feathers, finds nothing, and storms off broke. +${pot*2} Rubees.`);
    }
    if (n){ G.rubees += pot; return eventDone(`He calls you a coward and watches your purse. +${pot} Rubees.`); }
    if (choice === "B"){ G.rubees -= bet; eventMaxHp(3); return eventDone(`Gambling Gull is pleased. +3 max HP, -${bet} Rubees.`); }
    return eventDone("He shuffles the cards at you until you are out of sight.");
  }
  if (id === "gingerbread"){
    if (choice === "B") return n ? eventDone("You close the door softly, and something inside locks it.") : gingerbreadFight(0);
    if (!pressSafe(ev)){ pushLogQuiet("The Gingerbread Man is home, and he has been counting your footsteps."); return gingerbreadFight(n); }
    if (!n){ G.rubees += PRESS_ACT(rule.coins); G.pendingEvent = pressNext(ev); render(); return; }
    G.pendingEvent = null;
    if (n < 3) G.pressBack = pressNext(ev);
    else pushLogQuiet("His best things are here, his coat is on the hook, and the creaking has stopped. You take your pick and run.");
    if (n === 1){ G.pendingReward = rollReward(false); render(); return; }
    offerRelicChoice("act_event", n === 2 ? "commonReward" : "eliteReward");
    return;
  }
  // Sugarplum Cyclops
  if (!n && choice === "A"){
    G.pendingEvent = null;
    const cyc = cyclopsBase();
    enterCombatFull({...cyc, hp:Math.round(cyc.hp*0.75), name:"Sugarplum Cyclops", dazedOpen:true}, "elite");
    return;
  }
  if (!n && choice === "C") return eventDone("You back off on your toes, and the eyelid twitches goodbye.");
  const coins = PRESS_ACT(rule.coins), grab = n ? choice === "A" : choice === "B";
  if (grab && !pressSafe(ev)){
    const before = G.player.hp; eventHurt(Math.ceil(G.player.maxHp * rule.swat));
    return eventDone(`The great eye opens, finds you, and looks pleased. ${n ? "You drop everything you took. " : ""}-${before - G.player.hp} HP.`);
  }
  if (grab && n + 1 < rule.odds.length){ G.pendingEvent = pressNext(ev); render(); return; }
  G.rubees += coins; G.pressGear = grab ? ["commonReward","eliteReward"] : n > 1 ? ["commonReward"] : [];
  eventDone(grab ? `You slide the prize from its open hand, and there is no snoring at all. You run. +${coins} Rubees.` : `You back off on your toes, and the eyelid twitches goodbye. +${coins} Rubees.`);
}
// ============ ACT EVENTS ============
// Three per act on top of the ten shared ones. Each is seen at most once per run.
function actElites(){ return G.act===1 ? ACT1_ELITES : G.act===2 ? ACT2_ELITES : ACT3_ELITES; }
function cyclopsBase(){ return actElites()[0]; }
function eventMaxHp(delta){
  G.player.maxHp = Math.max(1, G.player.maxHp + delta);
  if (isRiley() && G.player.baseMaxHp!==undefined) G.player.baseMaxHp = Math.max(1, G.player.baseMaxHp + delta);
  G.player.hp = Math.max(1, Math.min(G.player.maxHp, G.player.hp + Math.max(0, delta)));
}
function eventHurt(n){ G.player.hp = Math.max(1, G.player.hp - n); }
function eventDone(msg){ if (msg) pushLogQuiet(msg); G.pendingEvent = null; advanceFromCurrentNode(); }
function eventCard(msg, strong){ pushLogQuiet(msg); G.pendingEvent = null; G.pendingReward = rollReward(!!strong); render(); }
function eventGear(msg, tier){ pushLogQuiet(msg); G.pendingEvent = null; offerRelicChoice("act_event", tier||"commonReward"); }
function eventFight(base, over, bonusRubees){
  G.pendingEvent = null; G.pendingEventGearAward = {tier:"eliteReward", bonusRubees:bonusRubees||0};
  enterCombatFull({...base, ...over}, "elite");
}
function eventRemove(msg){ pushLogQuiet(msg); G.pendingEvent = null; G.pendingRemoval = true; render(); }
const findFoe = (list, name) => list.find(e=>e.name===name) || list[0];
const ACT_EVENTS = {
  1: [
    {id:"wrecked_raft", text:"A raft of broken barrels knocks against your hull. A soaked castaway hugs a sack of saltwater taffy and will not say which ship threw him off.",
      A:"Haul him aboard (-8 HP, gain a card)", B:"Trade for the taffy (-15 Rubees, heal 15 HP)", C:"Sail on",
      run:{A:()=>{eventHurt(8); eventCard("He fights the rope the whole way up, then teaches you something for your trouble.");},
           B:()=>{ if (G.rubees<15) return eventDone("Your purse is too light. He keeps the taffy."); G.rubees-=15; eventDone(`The taffy is stale and wonderful. Heals ${healPlayer(15)} HP.`);},
           C:()=>eventDone("You leave him to the tide.")}},
    {id:"message_buoy", text:"A dented buoy rings on its own. Dozens of names are scratched into it, each one crossed out. The newest scratch is still bright.",
      A:"Add your name (-3 max HP, gain Gear)", B:"Pry off the bell (+25 Rubees)", C:null,
      run:{A:()=>{eventMaxHp(-3); eventGear("The bell rings once for you.");}, B:()=>{G.rubees+=25; eventDone("It keeps ringing in your pocket until sundown. +25 Rubees.");}}},
    {id:"deck_brawl", text:"A crew of small-time pirates blocks the channel, arguing over who gets to rob you first.",
      A:"Settle it for them (fight, earn Gear)", B:"Pay the toll (-20 Rubees)", C:null,
      run:{A:()=>eventFight(ACT1_ELITES[Math.floor(Math.random()*ACT1_ELITES.length)], {}, 10),
           B:()=>{G.rubees=Math.max(0,G.rubees-20); eventDone("They split it badly and start arguing again.");}}},
  ],
  2: [
    {id:"navy_inspection", text:"A Navy cutter pulls alongside. The gumball eye on its flag turns to follow you. \"Routine inspection,\" calls the officer. Nothing about it looks routine.",
      A:"Bribe the officer (-35 Rubees, gain a strong card)", B:"Refuse to stop (fight a soldier, earn Gear)", C:"Submit (lose a card of your choice)",
      run:{A:()=>{ if (G.rubees<35){ eventHurt(10); return eventDone("He counts it twice and finds it short. -10 HP."); } G.rubees-=35; eventCard("He looks the other way. Something falls out of the evidence crate.", true);},
           B:()=>eventFight(findFoe(ACT2_ELITES,"Caramel Crust Soldier"), {}, 15), C:()=>eventRemove("They confiscate one thing. You choose which.")}},
    {id:"syrup_spring", text:"Warm golden syrup bubbles out of a sugar rock. Every gull that drinks from it sits very still, smiling.",
      A:"Drink deep (heal to full, -5 max HP)", B:"Bottle a little (heal 12 HP)", C:null,
      run:{A:()=>{eventMaxHp(-5); healPlayer(G.player.maxHp); eventDone("You feel perfect. You feel a little less like you. -5 max HP, fully healed.");}, B:()=>eventDone(`Just a taste. Heals ${healPlayer(12)} HP.`)}},
    {id:"candy_auction", text:"A masked auction on a barge made of nougat. Nobody bids with money first. They bid with what they can live without.",
      A:"Bid Rubees (-45 Rubees, gain Gear)", B:"Bid blood (-12 HP, gain Gear)", C:"Just watch (+10 Rubees)",
      run:{A:()=>{ if (G.rubees<45) return eventDone("You are laughed off the barge."); G.rubees-=45; eventGear("Sold, to the captain with the loud boots.","eliteReward");},
           B:()=>{eventHurt(12); eventGear("The auctioneer dabs the ledger dry.");}, C:()=>{G.rubees+=10; eventDone("Someone drops a coin purse in the crush. +10 Rubees.");}}},
  ],
  3: [
    {id:"still_town", text:"A candy town with every light on and every door open. Tables are set. The food is warm. There is no one here, and the chairs are all turned to face you.",
      A:"Sit and eat (heal 25 HP, start your next fight with 2 less energy)", B:"Search the houses (-10 HP, gain Gear)", C:"Do not go in",
      run:{A:()=>{const h=healPlayer(25); G.pendingBonusEnergyNextFight=-2; eventDone(`It tastes like a memory that is not yours. Heals ${h} HP.`);},
           B:()=>{eventHurt(10); eventGear("Every drawer holds the same photograph of you.","eliteReward");}, C:()=>eventDone("The lights go out behind you, one house at a time.")}},
    {id:"recipe_page", text:"A mustard-yellow page crawls across the deck like an insect. It is a recipe. The first ingredient is your name.",
      A:"Cross your name out (lose a card of your choice)", B:"Cook it (-8 max HP, gain a strong card)", C:"Burn it (-6 HP)",
      run:{A:()=>eventRemove("Something else has to go in its place."), B:()=>{eventMaxHp(-8); eventCard("It comes out exactly right.", true);}, C:()=>{eventHurt(6); eventDone("It screams in a voice you know.");}}},
    {id:"hollow_mirror", text:"A mirror stands upright in the black water. Your reflection is a moment late. It is also smiling, and you are not.",
      A:"Break it (fight what comes out, earn Gear)", B:"Bow to it (-10% current HP, +40 Rubees)", C:null,
      run:{A:()=>eventFight(ACT3_ELITES[Math.floor(Math.random()*ACT3_ELITES.length)], {}, 20),
           B:()=>{eventHurt(Math.ceil(G.player.hp*0.1)); G.rubees+=40; eventDone("It bows back, a moment late. +40 Rubees.");}}},
  ],
};
function rollActEvent(){
  if (!G.actEventsSeen) G.actEventsSeen = [];
  const left = (ACT_EVENTS[G.act]||[]).filter(e=>!G.actEventsSeen.includes(e.id));
  if (!left.length) return null;
  const ev = left[Math.floor(Math.random()*left.length)];
  G.actEventsSeen.push(ev.id);
  return {actEvent:ev.id, text:ev.text, choiceA:ev.A, choiceB:ev.B, choiceC:ev.C};
}
function rollEvent(){
  if (Math.random() < 0.40){ const ae = rollActEvent(); if (ae) return ae; }
  const crewEv = (Math.random() < 0.30) ? rollCrewEvent() : null;
  if (crewEv) return {crew:true, crewData:crewEv, text:crewEv.text, choiceA:crewEv.choiceA, choiceB:crewEv.choiceB, choiceC:null};
  const roll = Math.random();
  if (roll < 0.10) return {text:"A Taffy-Sealed Letter washes ashore, its message stuck fast inside.", choiceA:"Peel it open (-8 HP, gain Gear)", choiceB:"Toss it back", choiceC:null, effect:"bottle"};
  if (roll < 0.20) return {text:"A sugar-crusted siren bars the way. Give her some of your blood and she will drag one card down with her.", choiceA:"Accept (-5% max HP, remove a card of your choice)", choiceB:"Refuse", choiceC:null, effect:"siren"};
  if (roll < 0.30) return pressStart("cyclops");
  if (roll < 0.40) return pressStart("gull");
  if (roll < 0.50) return {text:"A Confection in Yellow. A tattered wrapper printed in a color wrong to look at directly, promising a recipe that cannot be unmade once read.", choiceA:"Read it (-5% max HP, choose a new card)", choiceB:"Burn it unread (heal 5 HP)", choiceC:null, effect:"confection_yellow"};
  if (roll < 0.60) return {text:"A Rock Candy shard, colored something that isn't a real color, shifts slightly whenever you look away.", choiceA:"Taste it (-5% max HP, choose a new card)", choiceB:"Leave it buried (+12 Rubees)", choiceC:null, effect:"wrong_candy"};
  if (roll < 0.70) return pressStart("gingerbread");
  if (roll < 0.80) return {text:"Something ancient sings from beneath the waves. Candy-coated, fish-eyed things surface to listen alongside you.", choiceA:"Offer something (-30 Rubees, gain Gear)", choiceB:"Refuse (fight the Choir's Herald, earn better Gear)", choiceC:null, effect:"deep_choir"};
  if (roll < 0.90) return {text:"A gumdrop, eaten, might show you something vast and asleep beneath the sea. Utterly indifferent to whether you exist at all.", choiceA:"Eat it (-5% max HP, random benefit)", choiceB:"Discard it (+12 Rubees)", choiceC:null, effect:"dreaming_gumdrop"};
  return {text:"A sigil built from hardened candy shards. Touching it doesn't hurt. But something now knows you touched it.", choiceA:"Accept the mark (gain Gear, start every fight with 6 Enflame from now on)", choiceB:"Destroy it (fight a random Elite, earn Gear)", choiceC:null, effect:"sugarcoated_sign"};
}
function renderCrewMoment(){
  const cm = G.pendingCrewMoment;
  return `
    <div id="eventBox">
      <h3>🎴 A Memory Surfaces</h3>
      <p style="font-style:italic;line-height:1.6">${cm.text}</p>
      <p style="color:var(--accent);font-weight:bold;margin-top:12px">${cm.cardName} joins your deck.</p>
      <div class="choices">
        <button class="btn primary" onclick="continueCrewMoment()">Continue</button>
      </div>
    </div>`;
}
function continueCrewMoment(){
  const cm = G.pendingCrewMoment;
  G.pendingCrewMoment = null;
  grantSpecificCard(cm.cardName);
  advanceFromCurrentNode();
}
function grantSpecificCard(cardName){
  const card = G.pool.find(c=>c.name===cardName);
  if (card){
    G.deck.all.push({...card});
    G.pool = G.pool.filter(c=>c.id!==card.id);
    pushLogQuiet(`🎴 ${cardName} joins your deck!`);
  } else {
    const consolation = 30 + Math.floor(Math.random()*20);
    G.rubees += consolation;
    pushLogQuiet(`You already carry ${cardName}. Instead, you find ${consolation} Rubees left behind.`);
  }
}
function resolveEvent(choice){
  const ev = G.pendingEvent;
  if (!ev) return;
  if (PRESS[ev.effect]){ pressChoose(ev, choice); return; }
  if (ev.actEvent){
    const def = Object.values(ACT_EVENTS).flat().find(e=>e.id===ev.actEvent);
    if (def && def.run[choice]) def.run[choice]();
    return;
  }
  if (ev.crew){
    const cd = ev.crewData;
    if (!G.crewEventsSeen) G.crewEventsSeen = new Set();
    if (!G.crewPrereqsMet) G.crewPrereqsMet = new Set();
    G.crewEventsSeen.add(cd.id);
    if (cd.part === 1){
      G.crewPrereqsMet.add(cd.id);
      if (choice === "A"){
        const dmg = 5;
        G.player.hp = Math.max(1, G.player.hp - dmg);
        const reward = 20 + Math.floor(Math.random()*11);
        G.rubees += reward;
        pushLogQuiet(`${cd.resultText} (−${dmg} HP, +${reward} Rubees)`);
      } else {
        const reward = 8 + Math.floor(Math.random()*8);
        G.rubees += reward;
        pushLogQuiet(`You keep your distance, but something has shifted. (+${reward} Rubees)`);
      }
      G.pendingEvent = null;
      advanceFromCurrentNode();
      return;
    }
    if (choice === "B"){
      const consolation = 10 + Math.floor(Math.random()*10);
      G.rubees += consolation;
      pushLogQuiet(`You walk away. (+${consolation} Rubees)`);
      G.pendingEvent = null;
      advanceFromCurrentNode();
      return;
    }
    // choice A: interact
    if (cd.isFight){
      G.pendingEvent = null;
      G.pendingCrewCardAward = {cardName: cd.cardName, resultText: cd.resultText};
      const baseEnemy = ACT1_COMMONS.find(e=>e.name===cd.enemyBase) || ACT1_ELITES.find(e=>e.name===cd.enemyBase);
      const actScale = G.act===3 ? 2.4 : G.act===2 ? 1.6 : 1;
      const flavoredEnemy = {...baseEnemy, hp: Math.round(baseEnemy.hp * (cd.enemyHpMult||1) * actScale), atk: Math.round(baseEnemy.atk * (1+(actScale-1)*0.5)), name: cd.text.split('.')[0].length < 40 ? baseEnemy.name : baseEnemy.name};
      enterCombatFull(flavoredEnemy, "common");
      return;
    } else {
      G.pendingEvent = null;
      G.pendingCrewMoment = {text: cd.resultText, cardName: cd.cardName};
      render();
      return;
    }
  }
  if ((ev.effect==="confection_yellow" || ev.effect==="wrong_candy") && choice==="A"){
    G.player.maxHp = Math.round(G.player.maxHp*0.95);
    if (isRiley() && G.player.baseMaxHp!==undefined) G.player.baseMaxHp = Math.round(G.player.baseMaxHp*0.95);
    G.player.hp = Math.min(G.player.hp, G.player.maxHp);
    pushLogQuiet(`${ev.effect==="confection_yellow" ? "The recipe cannot be unread." : "The taste lingers wrong."} −5% max HP.`);
    G.pendingEvent = null;
    G.pendingReward = rollReward(false);
    render();
    return;
  }
  if (ev.effect==="confection_yellow" && choice==="B"){
    const h = healPlayer(5);
    pushLogQuiet(`You burn it unread. Heals ${h} HP.`);
    G.pendingEvent = null;
    advanceFromCurrentNode();
    return;
  }
  if (ev.effect==="wrong_candy" && choice==="B"){
    G.rubees += 12;
    pushLogQuiet("You leave it buried. +12 Rubees.");
    G.pendingEvent = null;
    advanceFromCurrentNode();
    return;
  }
  if (ev.effect==="deep_choir" && choice==="A"){
    G.rubees = Math.max(0, G.rubees - 30);
    pushLogQuiet("The choir accepts your offering.");
    G.pendingEvent = null;
    offerRelicChoice("deep_choir", "commonReward");
    return;
  }
  if (ev.effect==="deep_choir" && choice==="B"){
    G.pendingEvent = null;
    G.pendingEventGearAward = {tier:"eliteReward", bonusRubees:15};
    const pool = actElites();
    const base = pool[Math.floor(Math.random()*pool.length)];
    const flavored = {...base, name:"Choir's Herald"};
    enterCombatFull(flavored, "elite");
    return;
  }
  if (ev.effect==="dreaming_gumdrop" && choice==="A"){
    G.player.maxHp = Math.round(G.player.maxHp*0.95);
    if (isRiley() && G.player.baseMaxHp!==undefined) G.player.baseMaxHp = Math.round(G.player.baseMaxHp*0.95);
    G.player.hp = Math.min(G.player.hp, G.player.maxHp);
    const outcome = Math.floor(Math.random()*3);
    if (outcome === 0){
      const h = healPlayer(15);
      pushLogQuiet(`Something vast stirs. −5% max HP. Heals ${h} HP.`);
    } else if (outcome === 1){
      G.rubees += 25;
      pushLogQuiet(`Something vast stirs. −5% max HP. +25 Rubees.`);
    } else {
      G.pendingBonusEnergyNextFight = 2;
      pushLogQuiet(`Something vast stirs. −5% max HP. Your next fight opens with +2 energy.`);
    }
    G.pendingEvent = null;
    advanceFromCurrentNode();
    return;
  }
  if (ev.effect==="dreaming_gumdrop" && choice==="B"){
    G.rubees += 12;
    pushLogQuiet("You discard it. +12 Rubees.");
    G.pendingEvent = null;
    advanceFromCurrentNode();
    return;
  }
  if (ev.effect==="sugarcoated_sign" && choice==="A"){
    G.player.signMarked = true;
    pushLogQuiet("Something is aware of you now. You will start every fight with 6 Enflame.");
    G.pendingEvent = null;
    offerRelicChoice("sugarcoated_sign", "commonReward");
    return;
  }
  if (ev.effect==="sugarcoated_sign" && choice==="B"){
    G.pendingEvent = null;
    const pool = actElites();
    const base = pool[Math.floor(Math.random()*pool.length)];
    G.pendingEventGearAward = {tier:"eliteReward", bounty:base.bounty || 30};
    enterCombatFull({...base}, "elite");
    return;
  }
  if (ev.effect==="bottle" && choice==="A"){
    G.player.hp = Math.max(1, G.player.hp-8);
    pushLogQuiet("You read the bottle. -8 HP.");
    G.pendingEvent = null;
    offerRelicChoice("bottle");
    return;
  } else if (ev.effect==="siren" && choice==="A"){
    G.player.maxHp = Math.round(G.player.maxHp*0.95);
    if (isRiley() && G.player.baseMaxHp!==undefined) G.player.baseMaxHp = Math.round(G.player.baseMaxHp*0.95);
    G.player.hp = Math.min(G.player.hp, G.player.maxHp);
    G.pendingEvent = null;
    G.pendingRemoval = true;
    render();
    return;
  }
  G.pendingEvent = null;
  advanceFromCurrentNode();
}

function restart(){ clearSave(); G = null; render(); }
/** From the end screen: straight into a new voyage with the same captain. */
function sailAgain(){ if (!G || !G.over) return; const captain = G.captainKey; clearSave(); startGame(captain); }
function confirmRestart(){
  G.pendingRestartConfirm = true;
  render();
}
function cancelRestart(){
  G.pendingRestartConfirm = false;
  render();
}

// ============ RILEY STANCE SYSTEM ============
function isRiley(){ return G.captainKey === "Riley"; }
function isBroderick(){ return G.captainKey === "Broderick"; }
function isBranch(){ return G.captainKey === "Branch"; }
function cardRarity(card){
  if (card.forceRarity) return card.forceRarity;
  const hitMultiplier = card.hits > 1 ? card.hits : (card.randomHits > 0 ? card.randomHits : 1);
  const guaranteedDmg = (card.dmg||0) * hitMultiplier;
  if (card.exhaust || guaranteedDmg > 20) return "Djinn";
  if (card.locked || card.cost >= 3) return "Rare";
  const secondaryEffectFields = [
    "bleed","enflame","stun","tire","daze","requiresTargetEnflamed","dmgPerBulletLoaded","blockPerBulletLoaded","doubleDmgIfEnflamed",
    "retaliateDmg","retaliatePctOfBlock","scaleWithClarity","consumeClarityForDamage","consumeClarityForBlock",
    "healOnKill","energyGainOnKill","energyGain","draw","cleanse","ignoresBlock","selfEnflame","dmgFromOwnEnflame","blockFromOwnEnflame",
    "detonate","detonateRate","fullMoonBonusDmgMult","fullMoonBonusHeal","fullMoonBonusBlock","fullMoonBonusStun",
    "bonusIfClipEmpty","bonusIfTargetLowHp","dmgPerSwitchThisCombat","requiresSwitchedThisTurn","costLessIfTargetBleeding",
    "doubleCashIn","cashInSpreadHalf","healPctOfDamage","randomHits","hits","dazeSelf","bleedSecondTarget",
    "consumeClarityMinForDamage","consumeClarityMinForBlock","secondTargetEnflame","drawIfMagicLoaded","bonusIfMagicLoaded",
    "enflameSpreadHalfIfPresent","enflameSpreadHalf","delayedDetonateMult","detonateSpreadHalf","detonateReapplyAndAgain","reapplyOriginalEnflame",
    "generateClarityFlat","generateClarityInEntropy","bonusClarityOnNextSwitch",
  ];
  const hasSecondaryEffect = secondaryEffectFields.some(f => {
    if (f === "hits") return card.hits > 1;
    return !!card[f];
  });
  if ((card.desc && card.desc.includes("★")) || hasSecondaryEffect) return "Uncommon";
  return "Common";
}
function rarityBadge(rarity){
  const colors = {Common:"#9a9a9a", Uncommon:"#3b9bd6", Rare:"#c9962c", Djinn:"#b83bd6"};
  const color = colors[rarity] || colors.Common;
  const glow = rarity==="Djinn" ? `box-shadow:0 0 4px ${color};` : "";
  return `<span style="display:inline-block;font-size:10px;font-weight:bold;letter-spacing:0.5px;color:${color};border:1px solid ${color};border-radius:3px;padding:1px 5px;margin-bottom:3px;${glow}">${rarity.toUpperCase()}</span>`;
}
function cardPrice(card){
  const r = cardRarity(card);
  return r==="Djinn" ? 150 : r==="Rare" ? 90 : r==="Uncommon" ? 65 : 45;
}
function gearPrice(relic){
  const r = relic.rarity || "Common";
  return r==="Djinn" ? 240 : r==="Rare" ? 150 : r==="Uncommon" ? 100 : 60;
}
function rarityWeightsFor(context){
  // context: "commonReward" | "eliteReward" | "shop"
  if (context === "eliteReward") return G.act===1 ? {Common:0.49, Uncommon:0.38, Rare:0.11, Djinn:0.02} : {Common:0.36, Uncommon:0.40, Rare:0.20, Djinn:0.04};
  if (context === "shop") return G.act===1 ? {Common:0.40, Uncommon:0.40, Rare:0.16, Djinn:0.04} : {Common:0.28, Uncommon:0.40, Rare:0.24, Djinn:0.08};
  return G.act===1 ? {Common:0.70, Uncommon:0.25, Rare:0.04, Djinn:0.01} : {Common:0.56, Uncommon:0.34, Rare:0.08, Djinn:0.02};
}
// ---- Card testing mode (2026-12-24) ----
// While the game is being built, every card should turn up within a reasonable number of test runs.
// Rare and Djinn cards are offered a little more often, and cards this browser has been offered least are favoured.
// Set to false for the finished game, where unlocks and captain levels will decide this instead.
const CARD_TESTING = true;
const OFFERED_KEY = "tremendousSeaCardsOffered";
let cardsOffered = {};
try { cardsOffered = JSON.parse(localStorage.getItem(OFFERED_KEY)) || {}; } catch(e) {}
function cardOfferWeights(context){
  const w = rarityWeightsFor(context); if (!CARD_TESTING) return w;
  const early = G.act===1;
  const [Rare, Djinn] = context==="eliteReward" ? (early ? [0.17,0.07] : [0.24,0.10])
    : context==="shop" ? (early ? [0.20,0.09] : [0.26,0.13]) : (early ? [0.09,0.04] : [0.13,0.06]);
  return {...w, Rare, Djinn};
}
function pickLeastOffered(pool){
  const weights = pool.map(c => 1 / Math.pow(1 + (cardsOffered[c.name]||0), 2));
  let roll = Math.random() * weights.reduce((a,b)=>a+b, 0);
  for (let i=0;i<pool.length;i++){ roll -= weights[i]; if (roll < 0) return pool[i]; }
  return pool[pool.length-1];
}
function noteCardsOffered(cards){
  if (!CARD_TESTING) return;
  for (const c of cards) cardsOffered[c.name] = (cardsOffered[c.name]||0) + 1;
  try { localStorage.setItem(OFFERED_KEY, JSON.stringify(cardsOffered)); } catch(e) {}
}
function weightedRarityPick(items, totalN, weights, getRarity){
  const byRarity = {Common:[], Uncommon:[], Rare:[], Djinn:[]};
  for (const it of items){
    byRarity[getRarity(it)].push(it);
  }
  const specialRoll = Math.random();
  let specialTier = null;
  if (specialRoll < weights.Djinn && byRarity.Djinn.length > 0) specialTier = "Djinn";
  else if (specialRoll < weights.Djinn + weights.Rare && byRarity.Rare.length > 0) specialTier = "Rare";
  const specialSlotIndex = specialTier ? Math.floor(Math.random() * totalN) : -1;
  const commonUncommonTotal = weights.Common + weights.Uncommon;
  const commonNormalized = commonUncommonTotal > 0 ? weights.Common / commonUncommonTotal : 0.5;

  const picked = [];
  const pickedIds = new Set();
  for (let slot = 0; slot < totalN; slot++){
    const wantRarity = (slot === specialSlotIndex) ? specialTier : (Math.random() < commonNormalized ? "Common" : "Uncommon");
    const fallbackOrders = {
      Djinn: ["Djinn","Rare","Uncommon","Common"],
      Rare: ["Rare","Uncommon","Common"],
      Common: ["Common","Uncommon","Rare"],
      Uncommon: ["Uncommon","Common","Rare"],
    };
    let placed = false;
    for (const r of fallbackOrders[wantRarity]){
      const pool = byRarity[r].filter(x=>!pickedIds.has(x.id));
      if (pool.length===0) continue;
      const item = CARD_TESTING && getRarity === cardRarity ? pickLeastOffered(pool) : pool[Math.floor(Math.random()*pool.length)];
      picked.push(item);
      pickedIds.add(item.id);
      placed = true;
      break;
    }
    if (!placed) break;
  }
  if (picked.length < totalN){
    const remaining = shuffle(items.filter(x=>!pickedIds.has(x.id)));
    for (const it of remaining){
      if (picked.length>=totalN) break;
      picked.push(it); pickedIds.add(it.id);
    }
  }
  return picked;
}
function rollShopInventory(){
  const captainStarterNames = new Set(G.deck.all.map(c=>c.name));
  const availableCards = G.pool.filter(c => !captainStarterNames.has(c.name) || G.deck.all.filter(x=>x.name===c.name).length < 3);
  const pickedCards = weightedRarityPick(availableCards, Math.min(4, availableCards.length), cardOfferWeights("shop"), cardRarity);
  noteCardsOffered(pickedCards);
  const shopCards = pickedCards.map(c=>({...c, shopPrice: cardPrice(c)}));

  const owned = new Set((G.player.relics||[]).map(r=>r.id));
  const availableGear = RELIC_POOL.filter(r=>{
    if (owned.has(r.id)) return false;
    if (r.id==="g36" && owned.has("g37")) return false; // the Canteen already does what the Hammock does
    if (r.captainOnly && r.captainOnly !== G.captainKey) return false;
    if (r.hiddenFromDraft) return false;
    return true;
  });
  const pickedGear = weightedRarityPick(availableGear, Math.min(3, availableGear.length), rarityWeightsFor("shop"), r=>r.rarity||"Common");
  const shopGear = pickedGear.map(r=>({...r, shopPrice: gearPrice(r)}));

  return { cards: shopCards, gear: shopGear };
}
function buyShopCard(idx){
  const item = G.pendingShop.cards[idx];
  if (!item || G.rubees < item.shopPrice) return;
  G.rubees -= item.shopPrice;
  G.deck.all.push({...item});
  G.deck.discard.push({...item});
  pushLogQuiet(`Bought ${item.name} for ${item.shopPrice} Rubees.`);
  G.pendingShop.cards.splice(idx, 1);
  render();
}
function buyShopGear(idx){
  const item = G.pendingShop.gear[idx];
  if (!item || G.rubees < item.shopPrice) return;
  G.rubees -= item.shopPrice;
  if (!G.player.relics) G.player.relics = [];
  G.player.relics.push(item);
  if (item.apply) item.apply(G.player);
  pushLogQuiet(`Bought ${item.name} for ${item.shopPrice} Rubees.`);
  G.pendingShop.gear.splice(idx, 1);
  render();
}
function buyShopRemoval(){
  if (G.rubees < G.removalPrice) return;
  G.rubees -= G.removalPrice;
  G.removalPrice *= 2;
  G.savedShopState = G.pendingShop;
  G.pendingShop = null;
  G.pendingRemoval = true;
  G.pendingRemovalReturnsToShop = true;
  render();
}
function buyShopHeal(){
  if (G.rubees < G.healPrice) return;
  G.rubees -= G.healPrice;
  G.healPrice *= 2;
  const healAmt = Math.round(G.player.maxHp * 0.5);
  const actualHealed = healPlayer(healAmt);
  pushLogQuiet(`F&J Emporium's medic heals you for ${actualHealed} HP.`);
  render();
}
function leaveShop(){
  G.pendingShop = null;
  advanceFromCurrentNode();
}
function onPlayerAppliedDebuff(target, debuffType){
  if (debuffType === "tire" || debuffType === "daze") smokestackOn(target);
}
function grantEnchant(n){
  if (!G.combat) return;
  n = n || 1;
  G.player.enchant = (G.player.enchant||0) + n;
  pushLogQuiet(`Enchant: ${G.player.enchant}.`);
  if (G.player.enchant >= enchantNeeded()){
    G.player.enchant -= enchantNeeded();
    G.combat.energy += 1;
    G.combat.enchantSurges = (G.combat.enchantSurges||0) + 1;
    pushLogQuiet(`⚡ Enchant surges! +1 energy.`);
    if (hasRelicHook("conch")){
      drawCards(G.deck, 1);
      pushLogQuiet(`Hollow Conch draws a card from the surge.`);
    }
  }
}
function bulletEffect(type){
  if (type === "Fire") return {dmg:6, dtype:"Fire", enflame:2, block:0, draw:0};
  if (type === "Plain") return {dmg:6, dtype:"Blunt", block:4, enflame:0, draw:0};
  if (type === "Magic") return {dmg:3, dtype:"Magical", block:0, enflame:0, draw:1};
  return {dmg:0, dtype:null, enflame:0, block:0, draw:0};
}
function resolveBulletCard(card, target){
  if (!isBroderick() || !G.combat) return;
  const clipMax = G.player.clipMax || 4;
  if (card.loadBullet === "Random"){
    const types = ["Plain","Fire","Magic"];
    for (let i=0;i<(card.loadCount||1);i++){
      const t = types[Math.floor(Math.random()*types.length)];
      if (G.player.clip.length >= clipMax) G.player.clip.shift();
      G.player.clip.push(t);
    }
    noteReload();
    pushLogQuiet(`${card.name} loads random bullets. Clip: [${G.player.clip.join(", ")}]`);
    return;
  }
  if (card.loadBullet){
    for (let i=0;i<(card.loadCount||1);i++){
      if (G.player.clip.length >= clipMax) G.player.clip.shift(); // FIFO: drop the oldest bullet
      G.player.clip.push(card.loadBullet);
    }
    noteReload();
    pushLogQuiet(`Loads ${(card.loadCount||1)>1 ? (card.loadCount+" "+card.loadBullet+" bullets") : ("a "+card.loadBullet+" bullet")}. Clip: [${G.player.clip.join(", ")}]`);
    if (card.setLinedUp){ G.combat.linedUp = true; pushLogQuiet(`Lined up for the next Kill Shot.`); }
    return;
  }
  if (!card.consumesBullets) return;

  if (card.autoLoadIfEmpty && G.player.clip.length === 0){
    G.player.clip.push(card.autoLoadIfEmpty); noteReload();
    pushLogQuiet(`No bullets loaded. Loads a ${card.autoLoadIfEmpty} bullet instead of firing.`);
    return; // does not fire this play
  }

  // Trick Shot: fire bullet at target 1 normally, flat Enflame at target 2 (or same target if solo)
  if (card.secondTargetEnflame){
    if (G.player.clip.length === 0){ pushLogQuiet(`No bullets to fire.`); return; }
    const type = G.player.clip.pop();
    if (type === "Magic") grantEnchant(1);
    const eff = bulletEffect(type);
    fireOneBullet(type, eff, target, 1, 1, false);
    const others = G.combat.enemies.filter(en=>en.alive && en!==target);
    if (others.length>0){
      const t2 = others[Math.floor(Math.random()*others.length)];
      applyEnflame(t2, card.secondTargetEnflame);
      pushLogQuiet(`${t2.name} catches a stray spark: ${card.secondTargetEnflame} Enflame.`);
    } else if (card.secondTargetFallbackSame && target && target.alive){
      applyEnflame(target, card.secondTargetEnflame);
      pushLogQuiet(`${target.name} catches the full blast: ${card.secondTargetEnflame} extra Enflame.`);
    }
    return;
  }

  // Double Tap: fire the SAME bullet twice, damage doubles, secondary applies once
  if (card.fireSameTwice){
    if (G.player.clip.length === 0){ pushLogQuiet(`No bullets to fire.`); return; }
    const type = G.player.clip.pop();
    if (type === "Magic") grantEnchant(1);
    const eff = bulletEffect(type);
    fireOneBullet(type, eff, target, 2, 1, !!card.detonate);
    pushLogQuiet(`Fires the same ${type} bullet twice.`);
    return;
  }

  const n = card.consumesBullets >= 99 ? G.player.clip.length : Math.min(card.consumesBullets, G.player.clip.length);
  if (n === 0){ pushLogQuiet(`No bullets to fire.`); return; }
  const bulletsToFire = [];
  for (let i=0;i<n;i++){ bulletsToFire.push(G.player.clip.pop()); }

  let dmgMult = 1, secMult = 1, killShotStun = false;
  if (card.checksLinedUp){
    if (G.combat.linedUp){
      if (card.linedUpStun){ killShotStun = true; pushLogQuiet(`Lined Up! Kill Shot will Stun on hit.`); }
      else { drawCards(G.deck, 1); pushLogQuiet(`Lined Up! Kill Shot draws a card.`); }
      G.combat.linedUp = false;
    }
    dmgMult = secMult = card.bonusMult || 1;
  } else if (card.dmgMult || card.secondaryMult){
    dmgMult = card.dmgMult || 1;
    secMult = card.secondaryMult || 1;
  }

  if (card.randomHits){
    const type = bulletsToFire[0];
    if (type === "Magic") grantEnchant(1);
    const eff = bulletEffect(type);
    let secondaryApplied = false;
    for (let h=0; h<card.randomHits; h++){
      const liveTargets = G.combat.enemies.filter(en=>en.alive);
      if (liveTargets.length===0) break;
      const t = liveTargets[Math.floor(Math.random()*liveTargets.length)];
      const dealt = gearHit(t, gearDamage(card.hitDmg * (h===0 ? lastRoundMult() : 1)), eff.dtype, false, card);
      const bonus = tryCashInBleed(t, dealt);
      if (bonus>0){ t.hp = Math.max(0, t.hp-bonus); if(t.hp===0) t.alive=false; }
      if (eff.enflame){ applyEnflame(t, eff.enflame); }
      if (!secondaryApplied){
        if (eff.block) gainBlock(G.player, eff.block);
        if (eff.draw) drawCards(G.deck, eff.draw);
        secondaryApplied = true;
      }
    }
    pushLogQuiet(`${card.name} scatters ${card.randomHits} ${type} shots!`);
    return;
  }

  if (card.distributeAcrossEnemies){
    if (bulletsToFire.includes("Magic")) grantEnchant(1);
    const liveTargets = G.combat.enemies.filter(en=>en.alive);
    bulletsToFire.forEach((type, i) => {
      const t = liveTargets[i % liveTargets.length];
      if (!t) return;
      const eff = bulletEffect(type);
      fireOneBullet(type, eff, t, dmgMult, secMult, !!card.detonate, card.overrideDtype, card.magicDrawCap, false);
    });
    pushLogQuiet(`${card.name} spreads ${bulletsToFire.join(", ")} across the field.`);
    return;
  }

  if (card.linedUpDmgBonus && G.combat.linedUp){
    dmgMult *= (1 + card.linedUpDmgBonus);
    G.combat.linedUp = false;
    pushLogQuiet(`Lined Up! This shot deals +${Math.round(card.linedUpDmgBonus*100)}% damage.`);
  }

  if (bulletsToFire.includes("Magic") && !card.overrideDtype) grantEnchant(1);
  const wasAliveBeforeFire = target && target.alive;
  if (card.blockPerPlainFired){
    const plains = bulletsToFire.filter(b=>b==="Plain").length;
    if (plains){ gainBlock(G.player, plains*card.blockPerPlainFired); pushLogQuiet(`${card.name}: ${plains} Plain bullets give ${plains*card.blockPerPlainFired} Block.`); }
  }
  for (const type of bulletsToFire){
    const eff = bulletEffect(type);
    const ignoresBlk = !!card.alwaysIgnoresBlock;
    fireOneBullet(type, eff, target, dmgMult, secMult, !!card.detonate, card.overrideDtype, card.magicDrawCap, ignoresBlk);
    if (killShotStun && target && target.alive){
      target.status.stun = true;
      pushLogQuiet(`${target.name} is stunned!`);
    }
  }
  if (card.bonusBountyOnKill && wasAliveBeforeFire && target && !target.alive){
    G.rubees += card.bonusBountyOnKill;
    pushLogQuiet(`A clean kill! +${card.bonusBountyOnKill} bonus Rubees.`);
  }
  pushLogQuiet(`Fires: ${bulletsToFire.join(", ")}.`);
  if (card.loadRandomAfterFire){
    const types = ["Plain","Fire","Magic"];
    const randomType = types[Math.floor(Math.random()*types.length)];
    G.player.clip.push(randomType); noteReload();
    pushLogQuiet(`Pluto's Shuffle loads a random ${randomType} bullet.`);
  }
}

// Resolves one bullet's effect. dmgMult/secMult separate damage scaling from secondary-effect scaling.
function fireOneBullet(type, eff, target, dmgMult, secMult, canDetonate, overrideDtype, magicDrawCap, ignoresBlock){
  const finalDtype = overrideDtype || eff.dtype;
  const dmgAmt = Math.round(gearDamage(eff.dmg * dmgMult * lastRoundMult()));
  if (dmgAmt > 0 && target && target.alive){
    const dealt = gearHit(target, dmgAmt, finalDtype, !!ignoresBlock, G.combat.shotCard);
    const bonus = tryCashInBleed(target, dealt);
    if (bonus>0){ target.hp = Math.max(0, target.hp-bonus); if(target.hp===0) target.alive=false; }
    if (canDetonate && target.status.enflame>0){
      const b2 = target.status.enflame; target.hp = Math.max(0, target.hp-b2); target.status.enflame=0;
      if (target.hp===0) target.alive=false;
      pushLogQuiet(`Detonates ${b2} Enflame!`);
    }
  }
  if (eff.enflame && target) applyEnflame(target, Math.round(eff.enflame*secMult));
  if (eff.block) gainBlock(G.player, Math.round(eff.block*secMult));
  if (eff.draw){
    let drawAmt = Math.round(eff.draw*secMult);
    if (magicDrawCap) drawAmt = Math.min(drawAmt, magicDrawCap);
    drawCards(G.deck, drawAmt);
  }
}
function entropyHpCost(cost, inEntropy){
  const tiers = {0:[3,2], 1:[5,3], 2:[7,4], 3:[9,5], 4:[11,6]};
  const t = tiers[cost] || [9,5];
  return inEntropy ? t[0] : t[1];
}
function recomputeEffectiveMaxHp(){
  if (!isRiley()) return;
  const bonus = (G.player.stance === "FistBlade") ? G.player.clarity : 0;
  G.player.maxHp = G.player.baseMaxHp + bonus;
  if (G.player.hp > G.player.maxHp) G.player.hp = G.player.maxHp;
}
function healPlayer(amount){
  if (amount <= 0) return 0;
  if (G.player.status.noHeal){ pushLogQuiet("The silence holds. No healing takes effect."); return 0; }
  const mult = hasRelicHook("bittersweetHeart") ? 0.5 : 1;
  const actual = Math.round(amount * mult);
  if (actual > 0) window.noteBranchCardEffect?.("heal");
  const before = G.player.hp;
  G.player.hp = Math.min(G.player.maxHp, G.player.hp + actual);
  if (G.player.hp > before && G.combat){ G.combat.healedThisTurn = true; }
  return G.player.hp - before;
}
function gainClarity(n){
  if (!isRiley() || !G.combat) return;
  if (G.player.stance === "Entropy" && !G.player.unbrokenFocusActive) return; // no generation in Entropy unless Unbroken Focus is active (Moment of Clarity is the other exception, handled separately)
  G.player.clarity += n;
  G.combat.clarityGeneratedThisTurn = true;
  recomputeEffectiveMaxHp();
  pushLogQuiet(`Clarity: ${G.player.clarity}.`);
  const autoTriggerThreshold = clarityLimit();
  if (G.player.clarity >= autoTriggerThreshold && G.player.stance !== "Entropy"){
    G.player.stanceBeforeEntropy = G.player.stance;
    window.rileyHonedClarityBlock = true; try { gainBlock(G.player, 1); } finally { window.rileyHonedClarityBlock = false; }
    pushLogQuiet(`Honed Clarity grants 1 Block from the stance shift.`);
    G.player.stance = "Entropy";
    G.combat.energy += 2;
    chaosLocketBurst();
    recomputeEffectiveMaxHp();
    onStanceSwitchTracking();
    drawSpecificStanceCard("Entropy");
    pushLogQuiet(`⚡ Clarity overflow! Riley is pulled into One With Entropy, gaining 2 energy!`);
    G.combat.overflowCard = G.combat.resolvingCard || null;
  }
}
function drawSpecificStanceCard(stance){
  if (G.deck.hand.length >= 8) return;
  let idx = G.deck.draw.findIndex(c => c.homeStance === stance && c.name==="One With Entropy - Eclipse");
  if (idx === -1) idx = G.deck.draw.findIndex(c => c.homeStance === stance);
  if (idx === -1){
    // reshuffle discard into draw and search again if needed
    if (G.deck.discard.some(c => c.homeStance === stance)){
      G.deck.draw = shuffle(G.deck.draw.concat(G.deck.discard));
      G.deck.discard = [];
      idx = G.deck.draw.findIndex(c => c.homeStance === stance && c.name==="One With Entropy - Eclipse");
      if (idx === -1) idx = G.deck.draw.findIndex(c => c.homeStance === stance);
    }
  }
  if (idx >= 0){
    const [card] = G.deck.draw.splice(idx, 1);
    G.deck.hand.push(card);
    pushLogQuiet(`Draws ${card.name} from the surge of chaos.`);
  } else {
    drawCards(G.deck, 1); // fallback: no Entropy card available anywhere, draw normally
  }
}
function onStanceSwitchTracking(){
  G.combat.switchCountThisCombat = (G.combat.switchCountThisCombat||0) + 1;
  G.combat.switchedThisTurn = true;
  if (hasRelicHook("fracturedHourglass")) G.combat.switchDiscount = true;
  if (G.combat.choreography){
    for (let i=0;i<G.combat.choreography;i++){
      const alive = G.combat.enemies.filter(e=>e.alive);
      if (!alive.length) break;
      const t = alive[Math.floor(Math.random()*alive.length)];
      takeDamage(t, 1, null, false);
    }
    pushLogQuiet(`Choreography: the switch lands ${G.combat.choreography} extra hit${G.combat.choreography>1?"s":""}.`);
  }
  if (G.combat.bonusClarityOnNextSwitch){
    gainClarity(G.combat.bonusClarityOnNextSwitch);
    pushLogQuiet(`Clarity's Turn grants bonus Clarity from the switch.`);
    G.combat.bonusClarityOnNextSwitch = 0;
  }
  if (hasRelicHook("weaversThread") && G.combat.switchCountThisCombat % 3 === 0){
    drawCards(G.deck, 2);
    pushLogQuiet(`The Weaver's Thread draws 2 cards from the switch.`);
  }
}
function switchStance(to){
  if (window.game?.scene.getScenes(true)[0]?.playerBody?.getData?.("clarityAttackPlaying")) return;
  if (!isRiley() || !G.combat) return;
  if (G.player.stance === "Entropy" && to !== "Entropy") return; // can't voluntarily leave Entropy; only usage-based exit works
  if (G.player.stance !== to){
    window.rileyHonedClarityBlock = true; try { gainBlock(G.player, 1); } finally { window.rileyHonedClarityBlock = false; }
    pushLogQuiet(`Honed Clarity grants 1 Block from the stance shift.`);
    onStanceSwitchTracking();
  }
  G.player.stance = to;
  recomputeEffectiveMaxHp();
  pushLogQuiet(`Riley shifts into ${to === "FourSword" ? "Four Sword" : to === "FistBlade" ? "Fist Blade" : "One With Entropy"} Style.`);
}
function forceRevertFromEntropy(to){
  if (!isRiley() || !G.combat) return;
  if (G.player.stance !== to){
    window.rileyHonedClarityBlock = true; try { gainBlock(G.player, 1); } finally { window.rileyHonedClarityBlock = false; }
    pushLogQuiet(`Honed Clarity grants 1 Block from the stance shift.`);
    onStanceSwitchTracking();
  }
  G.player.stance = to;
  recomputeEffectiveMaxHp();
}
function resolveEntropyReturn(to){
  G.combat.pendingEntropyReturn = false;
  switchStance(to);
  render();
}
function resolveStanceOffer(accept){
  const to = G.combat.pendingStanceOffer;
  G.combat.pendingStanceOffer = null;
  if (accept) switchStance(to);
  render();
}

// ============ INTENT PREVIEW (non-mutating estimate) ============
function getIntent(e){
  const t = e.tag; const nextTurn = e.turn+1;
  const base = e.atk + e.status.harden;
  if (e.status.stun) return "😵‍💫 Stunned (skips turn)";
  if (t==="pair") return `⚔️ Attack ${e_partnerAlive(e) ? base+2 : base}`;
  if (t==="tire_alt") return nextTurn%2===0 ? "🌀 Apply Tire (0 dmg)" : `⚔️ Attack ${base}`;
  if (t==="daze_open") return nextTurn===1 ? "😵 Apply Rattled (0 dmg)" : `⚔️ Attack ${base}`;
  if (t==="corrosion"){
    const cyc = nextTurn % 3;
    const bonus = e.hp <= e.maxHp*0.5 ? 3 : 0;
    if (cyc===1) return "☠️ Corrosion 3 (0 dmg)";
    if (cyc===2) return `⚔️ Attack ${e.atk + bonus}`;
    return `⚔️ Heavy Attack ${e.atk+8+bonus}`;
  }
  if (t==="undertow_open"){
    if (nextTurn===1) return `🌊 Undertow + Attack ${base}`;
    if (nextTurn%3===0) return `🌀 Tire + Attack ${base + (e.hp<=e.maxHp*0.5?3:0)}`;
    return `⚔️ Attack ${base}`;
  }
  if (t==="shield25_corrosion"){
    const parts = [];
    if (nextTurn%3===0) parts.push("☠️2 Corrosion");
    if (e.block<=0){
      if (nextTurn%2===0) parts.push(`⚔️${e.atk+4}`);
      else parts.push(`⚔️${base}`);
    } else parts.push(`⚔️${base} (shielded)`);
    return parts.join(" + ");
  }
  if (t==="shield25"){
    if (e.block > 0) return `⚔️ Attack ${base} (shielded)`;
    return nextTurn%2===1 ? "⚔️ Attack 16" : "💥 Shell Fragments: 8 dmg + Tire";
  }
  if (t==="tire_atk_daze"){
    const cyc = nextTurn % 3;
    if (cyc===1) return "🌀 Apply Tire (0 dmg)";
    if (cyc===2) return `⚔️ Attack ${e.atk}${e.hp<=e.maxHp*0.5?" + Tire":""}`;
    return "😵 Apply Rattled (0 dmg)";
  }
  if (t==="trio_harden"){
    const siblings = G.combat ? G.combat.enemies.filter(x=>x.tag==="trio_harden" && x.alive) : [];
    if (siblings.length===1) return `🎵 Solo Dirge: Attack ${base+3}`;
    if (G.combat && choirSinger(G.combat.enemies, G.combat)===e) return `🎵 Singing: the other singers gain +${choirSongPower(G.combat)} damage. Stun this singer to stop the song. (0 dmg)`;
    return `⚔️ Attack ${base}`;
  }
  if (t==="duo_block_share"){
    const siblings = G.combat ? G.combat.enemies.filter(x=>x.tag===t && x.alive) : [];
    if (siblings.length===1){
      const nextSoloTurns = (e.soloTurns||0) + 1;
      return `😡 Enraged Attack ${e.atk + 2*nextSoloTurns}`;
    }
    return `⚔️ Attack ${base}`;
  }
  if (t==="duo_harden_share"){
    const siblings = G.combat ? G.combat.enemies.filter(x=>x.tag===t && x.alive) : [];
    return siblings.length===1 ? `😡 Enraged Attack ${e.atk+6}` : `⚔️ Attack ${base}`;
  }
  if (t==="twins"){
    if (e.hp <= e.maxHp*0.3 && !e.ultimateFired) return "💥 Twin Fury: 24 dmg";
    const twinSiblings = G.combat ? G.combat.enemies.filter(x=>x.tag==="twins") : [];
    const myIndex = twinSiblings.indexOf(e);
    const isBlockPhase = (nextTurn + myIndex) % 2 === 0;
    if (isBlockPhase) return "🛡️ Braces: +6 Block (0 dmg)";
    return `⚔️ Attack ${base}`;
  }
  if (t==="rising_tide_boss"){
    if (e.hp <= e.maxHp*0.5){
      if (!e.ultimateFired) return `💥 Captain's Last Stand: ${e.status.harden*3} dmg`;
      return nextTurn%2===1 ? `⚔️ Attack ${20+e.status.harden}` : `💀 THE TOLL: ${e.status.harden} dmg`;
    }
    return nextTurn%2===1 ? "⚔️ Attack 20" : "📈 Rising Tide (0 dmg, +2 Harden)";
  }
  if (t==="trio_lowest_first"){
    // Mirrors engine.js: only the lowest-HP sister acts; show each sister's real move.
    const siblings = G.combat ? G.combat.enemies.filter(x=>x.tag==="trio_lowest_first" && x.alive) : [];
    const lowest = siblings.reduce((a,b)=> b.hp<a.hp?b:a, siblings[0]);
    if (e !== lowest) return "🎶 Waiting (her sister sings)";
    if (siblings.length===1 && !e.ultimateFired) return "🎵 Solo Aria: 20 dmg";
    if (nextTurn % 3 === 0) return "🛡️ Harmony (0 dmg, +12 Block)";
    const gain = siblings.length>=2 ? 2 : 0;
    return `⚔️ Attack ${e.atk + (e.status.harden||0) + gain}${gain ? " (+2 Harden)" : ""}`;
  }
  if (t==="aflam"){
    if (e.hp <= e.maxHp*0.3 && nextTurn%4===0) return `💥 Full Broadside: ${e.status.harden*2} dmg`;
    if (nextTurn % 5 === 0) return "📈 Fortify Orders (0 dmg, +2 Harden, Rattles you)";
    return (nextTurn % 2 === 1) ? "⚔️ Magma Lash: 18 dmg + Enflame" : "🔥/☠️ Corrode the Flame (0 dmg, status only)";
  }
  if (t==="tentacle"){
    if (e.hp <= e.maxHp*0.4 && !e.ultimateFired) return "💥 Crushing Grip: 34 dmg";
    return nextTurn%2===0 ? "🌊 Grasping Tendrils (0 dmg, 2 Corrosion)" : `⚔️ Attack ${e.hp>e.maxHp*0.4?e.atk:22}`;
  }
  if (t==="flying"){
    if (isFlying(e)) return `🕊️ Flying Attack ${base} (takes half from Slashing and Blunt)`;
    return e.hp<=e.maxHp*0.5 ? `💥 Dive Bomb: ${e.atk+4} dmg` : `⚔️ Attack ${base}`;
  }
  if (t==="burst_buff"){
    if (nextTurn%3===0) return `📈 Building Fury (0 dmg, +3 Harden${e.hp<=e.maxHp*0.5?", Rattles you":""})`;
    return `⚔️ Attack ${e.atk + e.status.harden}`;
  }
  if (t==="muted_source") return nextTurn%2===1 ? `🤫 Hush: Attack ${base + hushNoise()*HUSH_PER_CARD} (+${HUSH_PER_CARD} per card you play this turn), then 🔇 Muted` : `⚔️ Attack ${base}`;
  if (t==="uncounted_veil") return `⚔️ Attack ${base}`;
  if (t==="wax_sealed_choir") return `⚔️ Attack ${base} (reflects any status on the choir, amplified)`;
  if (t==="unbounded_truth") return `⚔️ Attack ${base} (grows every turn, faster if you Block or Heal)`;
  if (t==="returnal_scion") return `⚔️ Attack ${base} (${e.allowedType || "Magical"} hits in full, other types deal a quarter)`;
  if (t==="djinnball_jar") return `⚔️ Attack ${base} + 🔒 Locks 1 energy (Fire damage frees it)`;
  if (t==="double_scoop") return `⚔️ Attack ${base} + 🌀 Tire + 😵 Daze`;
  if (t==="double_scoop_tire") return `⚔️ Attack ${base} + 🌀 Tire`;
  if (t==="double_scoop_daze") return `⚔️ Attack ${base} + 😵 Daze`;
  if (t==="appetite_concept") return `⚔️ Attack ${base} + 🍽️ Devours a card from your discard`;
  if (t==="concept_of_sweet"){
    const cyclePos = nextTurn % 3;
    const denial = cyclePos===1 ? "🚫⚔️ Silence Attack" : cyclePos===2 ? "🚫❤️ Silence Heal" : "🚫🛡️ Silence Block";
    return `⚔️ Attack ${base} + ${denial}`;
  }
  if (t==="yellow_yonka"){
    if (nextTurn % 3 === 0) return `⚔️ Attack ${base} + 🃏 Scrambles & curses your hand`;
    return `⚔️ Attack ${base}`;
  }
  if (t==="hours_that_pass"){
    if (nextTurn % 4 === 0) return `⚔️⚔️ Double Strike: ${base*2} dmg`;
    return `⚔️ Attack ${base} + 🌀 Drains 1 energy next turn`;
  }
  if (t==="true_yonk_shadow"){
    if (e.phase4Active){
      const dmgShown = base + 4;
      return (nextTurn % 3 === 0) ? `⚔️ Attack ${dmgShown} + 🩸 Devours 4 max HP permanently` : `⚔️ Attack ${dmgShown} (damage you deal is mirrored back at 25%)`;
    } else if (e.hp > e.maxHp*0.66){
      return (nextTurn % 2 === 0) ? "📈 Builds Harden (0 dmg)" : `⚔️ Attack ${base + Math.floor(e.status.harden/2)}`;
    } else if (e.hp > e.maxHp*0.33){
      return `⚔️ Attack ${base} + 💰 Steals Rubees`;
    } else {
      if (!e.finalFormFired) return "👑 Becomes Everything It Has Fought (huge dmg)";
      const cyclePos = nextTurn % 3;
      const denial = cyclePos===1 ? "🚫⚔️" : cyclePos===2 ? "🚫❤️" : "🚫🛡️";
      return `⚔️ Attack ${base*2} + ${denial} Silence`;
    }
  }
  if (t==="king_in_green"){
    if (e.hp > e.maxHp*0.66){
      return (nextTurn % 3 === 0) ? "💰 Steals Rubees (0 dmg)" : `⚔️ Attack ${base}`;
    } else if (e.hp > e.maxHp*0.33){
      return `⚔️ Attack ${base} (steals 50% of your Block as Harden)`;
    } else {
      if (!e.hoarderWrathFired) return "👑 The Hoarder's Wrath (huge dmg)";
      return `⚔️ Attack ${base} or 🎴 Seizes a card (1 turn)`;
    }
  }
  if (t==="uof"){
    const siblings = G.combat ? G.combat.enemies.filter(x=>x.tag==="uof" && x.alive) : [];
    const alreadyFired = siblings.some(s=>s.uofUltimateFired);
    const anyCritical = siblings.some(s=>s.hp>0 && s.hp<=s.maxHp*0.2);
    if (anyCritical && !alreadyFired) return "📢 The Lecture: 18 dmg";
    return e.uofNextIsJudgment ? "📈 Judgment (0 dmg, Hardens schoolmates)" : `⚔️ Attack ${base}${e.enraged>0?" x2":""}`;
  }
  if (t==="bleed_applier" || t==="bleed_applier_rage") return `🩸 Attack ${e.atk}${e.hp<=e.maxHp*0.5?"+3":""} + Bleed`;
  if (t==="enflame_mutual") return `🔥 Attack ${base} + ${G.combat && G.combat.enemies.filter(x=>x.tag===t).length>1 ? 1 : 3} Enflame (burns itself too)`;
  if (t==="harden_grow") return `⚔️ Attack ${base + (e.hp<=e.maxHp*0.5?3:0)} (+1 Harden after)`;
  return `⚔️ Attack ${base}`;
}
function e_partnerAlive(e){ return G.combat && G.combat.enemies.filter(x=>x!==e && x.alive).length>0; }

function typeChips(e){
  const chips = [];
  for (const [type, pct] of Object.entries(e.resist||{})){
    chips.push(`<span class="status-chip tag-${type}" title="Resists ${type}">🛡️${type} -${Math.round(pct*100)}%</span>`);
  }
  for (const [type, pct] of Object.entries(e.weak||{})){
    chips.push(`<span class="status-chip tag-${type}" title="Weak to ${type}">⚡${type} +${Math.round(pct*100)}%</span>`);
  }
  return chips.join("");
}
function statusChips(c){
  const s = c.status; const chips=[];
  if (s.enflame) chips.push(`🔥${s.enflame}`);
  if (s.bleed) chips.push(`🩸${s.bleed}`);
  if (s.tire) chips.push(`🌀Tire`);
  if (s.daze) chips.push(`⚡Daze x${s.daze}`);
  if (s.rattled) chips.push(`😵Rattled`);
  if (s.muted) chips.push(`🔇Muted x${s.muted}`);
  if (s.harden) chips.push(`📈${s.harden}`);
  if (s.corrosion) chips.push(`☠️${s.corrosion}`);
  if (s.undertow) chips.push(`🌊`);
  if (s.noAttack) chips.push(`🚫⚔️No Attack`);
  if (s.noHeal) chips.push(`🚫❤️No Heal`);
  if (s.noBlock) chips.push(`🚫🛡️No Block`);
  if (s.energyDrain) chips.push(`🌀-${s.energyDrain} Energy Next`);
  if (c.armored) chips.push(`🛡️Armored`);
  return chips.map(x=>`<span class="status-chip">${x}</span>`).join("");
}

// ============ RENDER ============
function render(){
  const app = document.getElementById("app");
  if (!G){ app.innerHTML = renderCaptainSelect(); return; }
  if (G.over){ clearSave(); app.innerHTML = renderEndScreen(); return; }
  saveGame();
  if (G.pendingRestartConfirm){ app.innerHTML = renderRestartConfirm(); return; }
  if (G.pendingCrewMoment){ app.innerHTML = renderCrewMoment(); return; }
  if (G.pendingEvent){ app.innerHTML = renderEvent(); return; }
  if (G.pendingShop){ app.innerHTML = renderShop(); return; }
  if (G.pendingRelicChoice){ app.innerHTML = renderRelicChoice(); return; }
  if (G.pendingRemoval){ app.innerHTML = renderRemoval(); return; }
  if (G.pendingReward){ app.innerHTML = renderReward(); return; }
  if (G.combat && !G.combat.over){ app.innerHTML = renderCombat(); return; }
  if (G.combat && G.combat.over){ app.innerHTML = renderCombatResult(); return; }
  app.innerHTML = renderMap();
}
function renderRestartConfirm(){
  return `
    <div class="center" style="margin-top:60px">
      <h2>⚠️ Abandon this run?</h2>
      <p style="color:var(--dim)">All progress (deck, Gear, Rubees, and map position) will be lost.</p>
      <div style="margin-top:20px">
        <button class="btn" onclick="cancelRestart()">Cancel</button>
        <button class="btn primary" style="margin-left:10px" onclick="restart()">Yes, Abandon Run</button>
      </div>
    </div>`;
}
function renderShop(){
  const s = G.pendingShop;
  return `
    <h2 class="center">🏪 F&J Emporium</h2>
    <p class="center">❤️ HP: <b>${G.player.hp} / ${G.player.maxHp}</b> &nbsp;|&nbsp; 💰 Rubees: <b>${G.rubees}</b></p>
    <h3>Cards for Sale</h3>
    <div class="reward-cards">
      ${s.cards.length===0 ? '<p>Sold out.</p>' : s.cards.map((c,i)=>`
        <div class="card" style="width:180px;cursor:pointer;opacity:${G.rubees>=c.shopPrice?1:0.5}" onclick="${G.rubees>=c.shopPrice?`buyShopCard(${i})`:''}">
          <span class="ccost">${c.cost}</span>
          <div>${rarityBadge(cardRarity(c))}</div>
          <div class="cname">${c.name}</div>
          <div class="ceffect">${c.desc}</div>
          <div style="color:var(--accent);font-weight:bold">${c.shopPrice} Rubees</div>
        </div>`).join("")}
    </div>
    <h3>Gear for Sale</h3>
    <div class="reward-cards">
      ${s.gear.length===0 ? '<p>Sold out.</p>' : s.gear.map((r,i)=>`
        <div class="card" style="width:180px;cursor:pointer;opacity:${G.rubees>=r.shopPrice?1:0.5}" onclick="${G.rubees>=r.shopPrice?`buyShopGear(${i})`:''}">
          <div>${rarityBadge(r.rarity||"Common")}</div>
          <div class="cname">🏺 ${r.name}</div>
          <div class="ceffect">${r.desc}</div>
          <div style="color:var(--accent);font-weight:bold">${r.shopPrice} Rubees</div>
        </div>`).join("")}
    </div>
    <h3>Services</h3>
    <div class="reward-cards">
      <div class="card" style="width:180px;cursor:pointer;opacity:${G.rubees>=G.removalPrice?1:0.5}" onclick="${G.rubees>=G.removalPrice?'buyShopRemoval()':''}">
        <div class="cname">✂️ Remove a Card</div>
        <div class="ceffect">Permanently remove one card from your deck.</div>
        <div style="color:var(--accent);font-weight:bold">${G.removalPrice} Rubees</div>
      </div>
      <div class="card" style="width:180px;cursor:pointer;opacity:${G.rubees>=G.healPrice?1:0.5}" onclick="${G.rubees>=G.healPrice?'buyShopHeal()':''}">
        <div class="cname">❤️ Medic's Care</div>
        <div class="ceffect">Heal 50% of your max HP.</div>
        <div style="color:var(--accent);font-weight:bold">${G.healPrice} Rubees</div>
      </div>
    </div>
    <div class="center" style="margin-top:12px"><button onclick="leaveShop()">Leave Shop</button></div>
  `;
}
function renderRelicChoice(){
  return `
    <h2 class="center">Choose Gear</h2>
    <div class="reward-cards">
      ${G.pendingRelicChoice.choices.map((r,i)=>`
        <div class="card" style="width:180px;cursor:pointer" onclick="pickRelicChoice(${i})">
          <div>${rarityBadge(r.rarity||"Common")}</div>
          <div class="cname">🏺 ${r.name}</div>
          <div class="ceffect">${r.desc}</div>
        </div>`).join("")}
    </div>
    <div class="center" style="margin-top:16px"><button class="btn" onclick="pickRelicChoice(-1)">Skip</button></div>`;
}

function renderCaptainSelect(){
  return `
    <h1 class="center">Tremendous Sea</h1>
    <p class="center" style="color:var(--dim)">Choose your captain to begin a voyage across the Tremendous Sea.</p>
    ${hasSavedGame() ? `<div class="center" style="margin-bottom:16px"><button class="btn primary" onclick="resumeGame()">▶ Continue Voyage in Progress</button></div>` : ''}
    <div class="card-select">
      ${Object.keys(CAPTAINS).map(k=>{
        const c = CAPTAINS[k];
        return `<div class="captain-card" onclick="startGame('${k}')">
          <h2 style="color:${c.color}">${c.name}</h2>
          <div style="color:var(--dim);font-size:12px">${c.candy}</div>
          <div style="margin:8px 0">Max HP: <b>${c.maxHp}</b></div>
          <div style="font-size:12px;color:var(--dim)">${c.trait}</div>
        </div>`;
      }).join("")}
    </div>`;
}

function renderMap(){
  const current = getCurrentNode();
  const icons = {common:"⚔️", elite:"☠️", boss:"💀", oasis:"🏝️", event:"❓", shop:"🏪"};
  const labelFor = n => n.kind==="boss" ? "Boss Fight" : n.kind==="elite" ? "Elite Fight" : n.kind==="oasis" ? "Rest at Oasis" : n.kind==="event" ? "Mystery Event" : n.kind==="shop" ? "F&J Emporium" : "Fight";
  const hintFor = n => n.kind==="boss" ? "The act's final battle." : n.kind==="elite" ? "A dangerous fight. Real Gear on victory." : n.kind==="oasis" ? (oasisHealShare()>=1 ? "Rest and heal to full." : `Rest and heal ${Math.round(oasisHealShare()*100)}% of your max HP.`) : n.kind==="event" ? "Something strange awaits." : n.kind==="shop" ? "Spend your Rubees." : "A common enemy.";
  const reachableNodes = current ? current.connectsTo.map(findNodeById).filter(Boolean) : [];

  const currentFloorIdx = current ? current.floor : 0;
  const totalFloors = G.mapFloors.length;
  const strip = G.mapFloors.map((floor, fi)=>{
    const done = fi < currentFloorIdx;
    const isCurrentFloor = fi === currentFloorIdx;
    const dotColor = done ? "var(--accent)" : (isCurrentFloor ? "var(--accent)" : "#2a3a4a");
    const size = isCurrentFloor ? 14 : 9;
    const pulse = isCurrentFloor ? "box-shadow:0 0 8px var(--accent);" : "";
    return `<div title="Floor ${fi+1}" style="width:${size}px;height:${size}px;border-radius:50%;background:${dotColor};${pulse}flex-shrink:0"></div>`;
  }).join(`<div style="width:10px;height:2px;background:#2a3a4a;flex-shrink:0"></div>`);

  return `
    <div style="display:flex;justify-content:flex-end">
      <button class="btn" style="font-size:11px;padding:4px 8px" onclick="confirmRestart()">🔄 Restart Run</button>
    </div>
    <h2 class="center">${G.cap.name} · Act ${G.act}: ${G.act===1 ? "Ocean of Tears" : G.act===2 ? "Candied Ocean" : "The Eternal Dark"}</h2>
    <div id="playerPanel">
      <div class="hpblock">
        <div>❤️ ${G.player.hp} / ${G.player.maxHp}</div>
        <div style="width:160px" class="bar-bg"><div class="bar-fill player" style="width:${100*G.player.hp/G.player.maxHp}%"></div></div>
      </div>
      <div>Deck size: ${G.deck.all.length}</div>
      <div>💰 Rubees: ${G.rubees}</div>
    </div>
    <div class="center" style="margin:10px 0">
      ${(G.player.relics||[]).map(r=>`<span class="status-chip" title="${r.desc}" style="margin:2px">🏺 ${r.name}</span>`).join(" ") || '<span style="color:var(--dim);font-size:12px">No gear yet</span>'}
    </div>
    <div style="display:flex;align-items:center;justify-content:center;gap:2px;margin:16px auto;max-width:520px;overflow-x:auto;padding:4px">
      ${strip}
    </div>
    <p class="center" style="color:var(--dim);font-size:12px">${currentFloorIdx < 0 ? "The journey begins" : `Floor ${currentFloorIdx+1} of ${totalFloors+1}`}</p>
    ${G.pendingMapChoice ? `
      <p class="center" style="color:var(--accent);font-weight:bold;margin-top:16px">${currentFloorIdx < 0 ? "Choose your starting path" : "Choose your path"}</p>
      <div class="reward-cards">
        ${reachableNodes.map(n=>`
          <div class="card" style="width:150px;cursor:pointer" onclick="chooseNextNode('${n.id}')">
            <div style="font-size:32px;text-align:center">${icons[n.kind]}</div>
            <div class="cname" style="text-align:center">${labelFor(n)}</div>
            <div class="ceffect" style="text-align:center">${hintFor(n)}</div>
          </div>`).join("")}
      </div>` : ''}
    <div id="log" style="margin-top:20px">${G.log.slice(0,10).map(l=>`<div>${l}</div>`).join("")}</div>`;
}

function stanceNote(card){
  if (!isRiley() || !card.homeStance) return "";
  const stanceName = {FourSword:"Four Sword", FistBlade:"Fist Blade", Entropy:"Entropy"}[card.homeStance];
  const inHome = G.combat && G.player.stance === card.homeStance;
  if (card.locked){
    return `<div style="color:var(--accent);font-size:10px;margin-top:3px">🔒 Only playable in ${stanceName} Style${inHome ? " (active now)" : ""}.</div>`;
  }
  return `<div style="color:var(--dim);font-size:10px;margin-top:3px">×1.5 in ${stanceName}${inHome?" (active now)":""}.</div>`;
}
function renderCombat(){
  const c = G.combat;
  const dazeMod = G.player.status.rattled>0?1:0;
  return `
    <h3 class="center">${c.enemies[0].name}${c.enemies.length>1?` (x${c.enemies.length})`:""}</h3>
    ${isRiley() ? `<div class="center" style="margin-bottom:6px">
      <span class="status-chip" style="font-size:13px">🗡️ Stance: <b>${G.player.stance === "FourSword" ? "Four Sword" : G.player.stance === "FistBlade" ? "Fist Blade" : "One With Entropy"}</b></span>
      <span class="status-chip" style="font-size:13px">✨ Clarity: <b>${G.player.clarity}</b>/6</span>
      <span class="status-chip" style="font-size:11px;color:var(--dim)">(only Fist Blade Block/hits and Four Sword hits generate Clarity)</span>
    </div>` : ""}
    ${isBroderick() ? `<div class="center" style="margin-bottom:6px">
      <span class="status-chip" style="font-size:13px">🔫 Clip: ${
        Array.from({length: G.player.clipMax||4}, (_,i)=>i).map(i=>{
          const b = G.player.clip[i];
          const icon = b==="Fire" ? "🔥" : b==="Plain" ? "⚪" : b==="Magic" ? "✨" : "▫️";
          return `<span title="${b||'empty'}" style="margin:0 2px">${icon}</span>`;
        }).join("")
      } <b>(${G.player.clip.length}/${G.player.clipMax||4})</b>${G.combat.linedUp ? ' <span style="color:var(--accent)">⚡ Lined Up</span>' : ''}${G.player.fullMoonActive ? ' <span style="color:var(--accent)">🐺 Full Moon</span>' : ''}</span>
      <span class="status-chip" style="font-size:11px;color:var(--dim)">most recently loaded fires first</span>
    </div>` : ""}
    <div class="center" style="margin-bottom:6px">
      <span class="status-chip" style="font-size:12px">🔮 Enchant: <b>${G.player.enchant||0}</b>/5 <span style="color:var(--dim);font-size:10px">(5 stacks = +1 energy, from Magical damage cards)</span></span>
    </div>
    <div class="enemies-row">
      ${c.enemies.map((e,i)=>{
        const targetable = c.pendingCardIdx!=null && e.alive;
        const isVeiled = e.tag==="uncounted_veil" && !e.veilBroken;
        const displayHp = isVeiled ? Math.max(0, e.maxHp*2 - (e.cumulativeDamageTaken||0)) : Math.max(0,e.hp);
        const displayMax = isVeiled ? e.maxHp*2 : e.maxHp;
        return `<div class="enemy ${e.alive?'':'dead'} ${targetable?'targetable':''}"
                 onclick="${targetable? `playCardOnTarget(${i})`:''}">
          <div style="font-weight:bold">${e.name}</div>
          <div class="bar-bg"><div class="bar-fill" style="width:${100*displayHp/displayMax}%"></div></div>
          <div style="font-size:11px">${displayHp} / ${displayMax} HP${isVeiled ? " ❓" : ""} ${e.block>0?`(🛡️${e.block})`:""}</div>
          <div class="statuses">${typeChips(e)}${statusChips(e)}</div>
          <div class="intent">${e.alive? getIntent(e) : "💀 Defeated"}</div>
        </div>`;
      }).join("")}
    </div>
    <div id="playerPanel">
      <div class="hpblock">
        <div>❤️ ${G.player.hp} / ${G.player.maxHp}</div>
        <div style="width:120px" class="bar-bg"><div class="bar-fill player" style="width:${100*G.player.hp/G.player.maxHp}%"></div></div>
        ${G.player.block>0?`<div>🛡️ ${G.player.block}</div>`:""}
      </div>
      <div class="statuses">${statusChips(G.player)}</div>
      <div class="energy-pips">
        ${Array.from({length: Math.max(3, c.energy)}, (_,i)=>`<div class="pip ${i<c.energy?'on':''}"></div>`).join("")}
        <span style="font-size:11px;margin-left:4px">${c.energy} energy</span>
        ${dazeMod?'<span style="color:var(--accent);font-size:11px;margin-left:6px">Rattled (+1 cost)</span>':''}
      </div>
      <button class="btn primary" onclick="endTurn()" ${c.phase!=='player'?'disabled':''}>End Turn</button>
    </div>
    <div class="hand">
      ${G.deck.hand.map((card,i)=>{
        const can = affordable(card) && c.phase==='player';
        const cc = currentCost(card);
        const discounted = cc < card.cost;
        return `<div class="card ${can?'':'unaffordable'}" onclick="${can?`selectCard(${i})`:''}">
          <span class="ccost" style="${discounted?'color:var(--accent);font-weight:bold':''}">${cc}</span>
          <div class="cname tag-${card.dtype||''}">${card.name}${discounted?' ⚡':''}</div>
          <div class="ceffect">${card.desc}</div>
          ${stanceNote(card)}
        </div>`;
      }).join("")}
    </div>
    <div id="log">${G.log.slice(0,8).map(l=>`<div>${l}</div>`).join("")}</div>`;
}

function renderCombatResult(){
  const win = G.combat.win;
  return `
    <div class="end-screen">
      <h2>${win? "Victory!" : "Defeated..."}</h2>
      <div id="log" style="max-width:500px;margin:16px auto">${G.log.slice(0,6).map(l=>`<div>${l}</div>`).join("")}</div>
      ${win ? `<button class="btn primary" onclick="afterCombatContinue()">Continue</button>`
            : `<button class="btn primary" onclick="restart()">Return to Captain Select</button>`}
    </div>`;
}

function renderReward(){
  return `
    <h2 class="center">Choose a card to add to your deck</h2>
    <div class="reward-cards">
      ${G.pendingReward.map((card,i)=>`
        <div class="card" style="width:160px;cursor:pointer" onclick="pickReward(${i})">
          <span class="ccost">${card.cost}</span>
          <div>${rarityBadge(cardRarity(card))}</div>
          <div class="cname tag-${card.dtype||''}">${card.name}</div>
          <div class="ceffect">${card.desc}</div>
        </div>`).join("")}
    </div>
    <div class="center" style="margin-top:16px"><button class="btn" onclick="pickReward(-1)">Skip</button></div>`;
}

function renderRemoval(){
  const counts = {};
  const example = {};
  for (const c of G.deck.all){
    counts[c.name] = (counts[c.name]||0) + 1;
    example[c.name] = c;
  }
  const uniqueNames = Object.keys(counts);
  return `
    <h2 class="center">The Siren claims a card. Choose which to remove</h2>
    <div class="reward-cards">
      ${uniqueNames.map(name=>{
        const c = example[name];
        return `<div class="card" style="width:160px;cursor:pointer" onclick="removeCardByName('${name.replace(/'/g,"\\'")}')">
          <span class="ccost">${c.cost}</span>
          <div class="cname tag-${c.dtype||''}">${name} (x${counts[name]})</div>
          <div class="ceffect">${c.desc}</div>
        </div>`;
      }).join("")}
    </div>`;
}
function removeCardByName(name){
  const idx = G.deck.all.findIndex(c=>c.name===name);
  if (idx>=0){
    G.deck.all.splice(idx,1);
    pushLogQuiet(`${name} leaves your deck.`);
  }
  G.pendingRemoval = null;
  if (G.pendingRemovalReturnsToShop){
    G.pendingRemovalReturnsToShop = false;
    G.pendingShop = G.savedShopState || rollShopInventory();
    G.savedShopState = null;
    render();
  } else {
    advanceFromCurrentNode();
  }
}

function renderEvent(){
  const ev = G.pendingEvent;
  return `
    <div id="eventBox">
      <h3>❓ Event</h3>
      <p>${ev.text}</p>
      <div class="choices">
        <button class="btn primary" onclick="resolveEvent('A')">${ev.choiceA}</button>
        <button class="btn" onclick="resolveEvent('B')">${ev.choiceB}</button>
        ${ev.choiceC ? `<button class="btn" onclick="resolveEvent('C')">${ev.choiceC}</button>` : ""}
      </div>
    </div>`;
}

function renderEndScreen(){
  return `
    <div class="end-screen">
      <h1>${G.won ? "🏆 You conquered Tremendous Sea!" : "☠️ Your voyage ends here."}</h1>
      <p style="color:var(--dim)">Playing as ${G.cap.name}, reached Act ${G.act}</p>
      <button class="btn primary" onclick="restart()">Play Again</button>
    </div>`;
}

render();


// Presentation snapshots only: the renderer never mutates these rules.
window.rileySupportSnapshot = () => G?.combat && !G.combat.over ? ({combat:G.combat,captain:G.captainKey,stance:G.player.stance,hp:G.player.hp,clarity:G.player.clarity,energy:G.combat.energy,negate:G.combat.immovableCharge.on,amp:!!G.combat.nextEntropyCardDoubled,phase:G.combat.phase}) : null;

// ============ NEW CARD MECHANICS (Jawbreaker Boxer, Popular Demand, Pack Hunt) ============
function applyScent(t, n){
  if (!t || !t.alive || !n) return;
  t.status.scent = (t.status.scent||0) + n;
  while (t.status.scent >= 5){
    t.status.scent -= 5;
    t.status.marked = true;
    pushLogQuiet(`${t.name} is Marked. The next hit on it deals double damage.`);
  }
}
function smokestackOn(t){
  if (!G.combat || !G.combat.smokestack || !t || !t.alive) return;
  applyEnflame(t, 3 * G.combat.smokestack);
  pushLogQuiet(`Smokestack: ${t.name} catches ${3 * G.combat.smokestack} Enflame.`);
}
function makeEcho(card){
  return {...card, cost:0, exhaust:true, echo:true, echoSelf:false, desc:"Echo: free, Exhausts. " + card.desc.replace(/^Echo: free, Exhausts\. /, "")};
}
function addEchoes(card, n){
  for (let i=0;i<n;i++){
    if (G.deck.hand.length >= 8) break;
    G.deck.hand.push(makeEcho(card));
  }
  if (n) pushLogQuiet(`${card.name} gets ${n > 1 ? n + " Echoes" : "an Echo"}.`);
}
function onNewCardPlayed(card, target){
  const c = G.combat;
  if (card.dmg > 0 && c.nextAttackDiscount && !card.nextAttackDiscount) c.nextAttackDiscount = 0;
  if (card.homeStance === "Entropy" && c.nextEntropyFree && isRiley()) c.nextEntropyFree = false;
  if (card.echo) c.echoPlayedThisTurn = true;
  if (!card.echo){
    let echoes = 0;
    if (card.echoSelf) echoes += 1;
    if (c.echoNext > 0){ echoes += c.echoNext; c.echoNext = 0; }
    if (c.echoNextAttack > 0 && card.dmg > 0){ echoes += c.echoNextAttack; c.echoNextAttack = 0; }
    if (c.popularDemand && (c.cardsPlayedThisTurnCount||0) === 1) echoes += c.popularDemand;
    addEchoes(card, echoes);
  }
  if (c.emberFlurry && card.dmg > 0 && c.attacksPlayedThisTurn % 3 === 0){
    const alive = c.enemies.filter(e=>e.alive);
    const t = (target && target.alive) ? target : alive[0];
    if (t){ applyEnflame(t, 3 * c.emberFlurry); }
    c.energy += c.emberFlurry;
    pushLogQuiet(`Ember Flurry: 3rd Attack! Enflame and +${c.emberFlurry} energy.`);
  }
  if (isBranch() && c.novaReady && isNovaPunch(card)){
    c.novaReady = false; c.heat = 0; c.novaCard = card;
    pushLogQuiet(`🔥 NOVA MIX UP! Branch unleashes the fire dragon.`);
  }
  if (isBroderick() && isClawCard(card) && !G.player.fullMoonActive && !(WOLF_ONCE_PER_FIGHT && c.wolfUsed)){
    c.moonlight = (c.moonlight||0) + 1;
    if (c.moonlight >= MOONLIGHT_MAX){ c.moonlight = 0; c.pendingWolf = true; }
  }
  if (c.packLeader && card.crew && isBroderick()){
    for (let i=0;i<c.packLeader;i++){
      const alive = c.enemies.filter(e=>e.alive);
      if (alive.length) applyScent(alive[Math.floor(Math.random()*alive.length)], 1);
      gainBlock(G.player, 2);
    }
    pushLogQuiet(`Pack Leader: the crew picks up a scent.`);
  }
}
function resolveNewPowerCard(card){
  const c = G.combat; let hit = false;
  if (card.emberFlurryPower){ c.emberFlurry = (c.emberFlurry||0) + 1; hit = true; }
  if (card.smokestackPower){ c.smokestack = (c.smokestack||0) + 1; hit = true; }
  if (card.popularDemandPower){ c.popularDemand = (c.popularDemand||0) + 1; hit = true; }
  if (card.healIfAnyEnflamed && c.enemies.some(e=>e.alive && e.status.enflame > 0)) healPlayer(card.healIfAnyEnflamed);
  if (card.drinkAllBleed){
    const got = healPlayer(fieldBleedHeal(card)); pushLogQuiet(got ? `${card.name} drinks from every wound. +${got} HP.` : `${card.name} finds nothing to drink.`);
  }
  if (card.choreographyPower){ c.choreography = (c.choreography||0) + 1; hit = true; }
  if (card.packLeaderPower){ c.packLeader = (c.packLeader||0) + 1; hit = true; }
  if (hit) pushLogQuiet(`${card.name} takes permanent effect.`);
  return hit;
}
function applyNewCardRiders(card, target){
  const c = G.combat;
  if (card.nextAttackDiscount) c.nextAttackDiscount = card.nextAttackDiscount;
  if (card.repeaterHand) c.repeaterQueued = true;
  if (card.turnAttackBonus) c.turnAttackBonus = (c.turnAttackBonus||0) + card.turnAttackBonus;
  if (card.echoNext) c.echoNext = (c.echoNext||0) + card.echoNext;
  if (card.echoNextAttack) c.echoNextAttack = (c.echoNextAttack||0) + card.echoNextAttack;
  if (card.nextEntropyFree) c.nextEntropyFree = true;
  if (card.drawIfEcho && c.echoPlayedThisTurn) drawCards(G.deck, card.drawIfEcho);
  if (card.drawIfFullMoon && G.player.fullMoonActive) drawCards(G.deck, card.drawIfFullMoon);
  if (card.scentAll) c.enemies.filter(e=>e.alive).forEach(e=>applyScent(e, card.scentAll));
  if (card.tireScented){
    const hit = c.enemies.filter(e=>e.alive && ((e.status.scent||0) > 0 || e.status.marked));
    hit.forEach(e=>{ applyTire(e); onPlayerAppliedDebuff(e, "tire"); });
    pushLogQuiet(hit.length ? `Yeller's Howl tires ${hit.length} scented ${hit.length>1?"enemies":"enemy"}.` : `No enemy has Scent yet.`);
  }
  if (card.fetch){
    const pick = [...G.deck.discard].reverse().find(x => x !== card);
    if (pick){ G.deck.discard.splice(G.deck.discard.lastIndexOf(pick),1); G.deck.hand.push(pick); pushLogQuiet(`Pluto fetches ${pick.name}.`); }
  }
  if (card.reloadBullet && isBroderick()){
    const clipMax = G.player.clipMax || 4;
    if (G.player.clip.length >= clipMax) G.player.clip.shift();
    G.player.clip.push(card.reloadBullet); noteReload();
    pushLogQuiet(`Loads a ${card.reloadBullet} bullet. Clip: [${G.player.clip.join(", ")}]`);
  }
  if (card.setLinedUpOnly){ c.linedUp = true; pushLogQuiet(`Lined up for the next shot.`); }
}
/** What Harmony's Refrain would heal right now. */
function fieldBleedHeal(card){ return Math.min(card.drinkCap||99, G.combat.enemies.filter(e=>e.alive).reduce((n,e)=>n+(e.status.bleed||0),0) * (card.drinkAllBleed||0)); }
window.fieldBleedHeal = fieldBleedHeal;
function resolveNewTargetEffects(card, t, ctx){
  if (card.scent) applyScent(t, card.scent);
  // Bleed the target had before the blow, so a killing hit still heals.
  if (card.drinkBleed && ctx.preBleed > 0){
    const got = healPlayer(Math.min(card.drinkCap||99, ctx.preBleed * card.drinkBleed)); if (got) pushLogQuiet(`${card.name} drinks the Bleed. +${got} HP.`);
  }
  if (!t.alive) return;
  if (card.dazeIfAttackN && G.combat.attacksPlayedThisTurn >= card.dazeIfAttackN){ applyDaze(t, 1); onPlayerAppliedDebuff(t, "daze"); pushLogQuiet(`${t.name} is Dazed!`); }
  if (ctx.knockout){ t.status.stun = true; pushLogQuiet(`Knockout! ${t.name} is stunned!`); smokestackOn(t); }
  if (card.heatCheck && ctx.preEnflame >= card.heatCheck && t.status.enflame > 0){
    const amt = t.status.enflame; t.status.enflame = 0;
    t.hp = Math.max(0, t.hp - amt); if (t.hp === 0) t.alive = false; ledgerKeeps(t, amt);
    pushLogQuiet(`Heat Check detonates ${amt} Enflame on ${t.name}!`);
    if (isBranch()) addHeat(amt);
  }
  if (card.tireThenStun){
    if (t.status.tire > 0){ t.status.stun = true; pushLogQuiet(`${t.name} was already Tired. ${card.name} stuns it!`); smokestackOn(t); }
    else { applyTire(t); onPlayerAppliedDebuff(t, "tire"); pushLogQuiet(`${t.name} is Tired.`); }
  }
  if (card.tireIfEnflameAtLeast && t.alive && t.status.enflame >= card.tireIfEnflameAtLeast){ applyTire(t); onPlayerAppliedDebuff(t, "tire"); }
  if (card.smogCloud && t.alive){
    if (ctx.preEnflame >= 8){ t.status.stun = true; pushLogQuiet(`Smog Cloud stuns ${t.name}!`); smokestackOn(t); }
    else { applyEnflame(t, 4); onPlayerAppliedDebuff(t, "enflame"); }
  }
  if (card.crimsonFinale && t.alive){
    const b = t.status.bleed || 0;
    if (b > 0){ t.status.bleed = 0; t.hp = Math.max(0, t.hp - b*2); if (t.hp===0) t.alive=false; pushLogQuiet(`Crimson Finale cashes in ${b} Bleed twice for ${b*2}!`); }
    else pushLogQuiet(`${t.name} isn't Bleeding.`);
  }
  if (card.healPerTargetBleed && ctx.preBleed > 0){
    let h = ctx.preBleed * card.healPerTargetBleed;
    if (G.player.healBonusPct) h = Math.round(h * (1+G.player.healBonusPct));
    const got = healPlayer(h); pushLogQuiet(`${card.name} heals ${got} from the Bleed.`);
  }
}

// ============ BRODERICK: LAST ROUND + MOONLIGHT WOLF FORM ============
const MOONLIGHT_MAX = 7;
var WOLF_CLAW_BONUS = 3, WOLF_HEAL_EVERY_HIT = true, WOLF_HOWL_DMG = 8, WOLF_HEAL = 6, WOLF_ONCE_PER_FIGHT = true;
function noteReload(){ if (G && G.combat) G.combat.shotStreak = 0; }
// Every 4th bullet fired in a row, with no reload in between, deals double.
function lastRoundMult(){
  if (!G || !G.combat || !isBroderick()) return 1;
  G.combat.shotStreak = (G.combat.shotStreak||0) + 1;
  if (G.combat.shotStreak % 4 === 0){ pushLogQuiet(`💥 Last Round! The 4th shot in a row deals double.`); G.combat.lastRoundFired = (G.combat.lastRoundFired||0)+1; return 2; }
  return 1;
}
function isClawCard(card){ return !!(card && (card.isClaw || (card.fullMoonBecomesClaw && G.player.fullMoonActive))); }
const isWolfBulletCard = c => !!(c.loadBullet || c.consumesBullets || c.reloadBullet || c.setLinedUpOnly);
function savageClawCopy(){
  const t = (G.deck.all.find(c=>c.name==="Savage Claw") || {id:"fmclaw",name:"Savage Claw",cost:1,dmg:4,dtype:"Slashing",heal:2,bleed:1,isClaw:true,desc:"Deal 4 dmg. Heal 2. Apply 1 Bleed."});
  return {...t, bleed:(t.bleed||0)};
}
function wolfHowl(){
  const alive = G.combat.enemies.filter(e=>e.alive);
  alive.forEach(e=>{ takeDamage(e, WOLF_HOWL_DMG, null, false); });
  pushLogQuiet(`🐺 Broderick howls! ${WOLF_HOWL_DMG} damage to every enemy.`);
  if (!G.combat.wolfHealed){
    G.combat.wolfHealed = true;
    const got = healPlayer(Math.round(WOLF_HEAL * (1 + (G.player.healBonusPct||0))));
    if (got) pushLogQuiet(`The change mends him. +${got} HP.`);
  }
}
function wolfSweepHand(){
  G.deck.hand = G.deck.hand.map(c => (isWolfBulletCard(c) && !c._wolfFrom) ? {...savageClawCopy(), _wolfFrom:c} : c);
}
function enterWolfForm(turns){
  if (G.player.fullMoonActive) return;
  G.player.fullMoonActive = true;
  G.combat.wolfTurns = turns; G.combat.wolfUsed = true;   // counts down at each turn start: this turn and the next, then it fades
  wolfSweepHand();
  pushLogQuiet(`🌕 Moonlight overflows! Broderick turns wolf for 2 turns.`);
  refreshWolfSprite();
  firePocketMoon();
  wolfHowl();
}
function leaveWolfForm(){
  if (G.player.fullMoonOriginalDeck) return;   // the Full Moon card made it permanent
  const restore = arr => arr.map(c => c._wolfFrom ? c._wolfFrom : c);
  G.deck.hand = restore(G.deck.hand); G.deck.draw = restore(G.deck.draw); G.deck.discard = restore(G.deck.discard);
  G.player.fullMoonActive = false;
  G.combat.moonlight = 0;
  pushLogQuiet(`🌙 The moonlight fades. Broderick's gear returns to his hands.`);
  refreshWolfSprite();
}
// The sprite swap waits while an attack animation is playing, so nudge it again once that finishes.
function refreshWolfSprite(){ [700, 1300, 2200].forEach(ms => setTimeout(() => { try { render(); } catch (e) {} }, ms)); }

// ============ BRANCH: HEAT + NOVA MIX UP ============
// 30 burn damage from Enflame ticks on enemies charges Heat; the next punch becomes Nova Mix Up.
var HEAT_MAX = 30, NOVA_BONUS = 15, NOVA_ENFLAME_MULT = 3;
const NOVA_PUNCHES = new Set(["Flame Jab","Cinder Fist","Charred Cross","Reckless Blaze","Phoenix Straight","Branch's Fury","Hot Hand","Sweet Jab","Jawbreaker","Clinch","Uppercut","Rock Candy - Tag Me In","Shadowboxing","Bark Knuckles","Phantom Punch"]);
function isNovaPunch(card){ return !!card && NOVA_PUNCHES.has(card.name); }
function addHeat(n){
  const c = G.combat; if (!c || c.novaReady) return;
  c.heat = Math.min(heatLimit(), (c.heat||0) + n);
  if (c.heat >= heatLimit()){ c.novaReady = true; pushLogQuiet(`☀ Overheat! Branch's next punch becomes Nova Mix Up.`); }
}

// ============ GEAR (reworked 2026-12-24) ============
// Everything a piece of Gear does in a fight goes through these helpers, so cards and bullets obey the same rules.
function heatLimit(){ return hasRelicHook("flameTalon") ? 20 : HEAT_MAX; }
function enchantNeeded(){ return hasRelicHook("conch") ? 4 : 5; }
function clarityLimit(){ return G.player.unbrokenFocusActive ? 12 : 6; }
function strongestEnemy(){ return G.combat.enemies.filter(e=>e.alive).reduce((a,b)=> !a || b.atk>a.atk ? b : a, null); }
function isAttackCard(card){ return !!(card.dmg>0 || card.consumesBullets || card.randomHits>0 || card.scaleWithClarity || card.consumeClarityForDamage>0 || card.consumeClarityMinForDamage>0); }
/** Older saves carry old Gear text and rules; swap each piece for its current version. Gear that was removed stops doing anything. */
function refreshSavedGear(g){
  if (!g.player || !g.player.relics) return;
  const now = new Map([...RELIC_POOL, ...BOSS_RELIC_POOL].map(r=>[r.id, r]));
  g.player.relics = g.player.relics.filter(r=>now.has(r.id)).map(r=>now.get(r.id));
}
/** Cards in a saved voyage follow the current rules too, so a card always does what its text says. Phoenix Ember was folded into Phoenix Straight. */
function refreshSavedCards(g){
  const cap = CAPTAINS[g.captainKey], now = new Map([...cap.starter, ...cap.pool].map(c=>[c.id, c]));
  const fresh = c => {
    if (!c || typeof c !== "object") return c;
    if (c._wolfFrom) return {...c, _wolfFrom:fresh(c._wolfFrom)};
    const n = now.get(c.id === "bme1" && g.captainKey === "Branch" ? "bpf" : c.id);
    return n && (n.name === c.name || c.name === "Phoenix Ember") ? {...c, ...n} : c;
  };
  if (g.deck) for (const k of ["all","draw","hand","discard"]) if (Array.isArray(g.deck[k])) g.deck[k] = g.deck[k].map(fresh);
  if (Array.isArray(g.pool)) g.pool = g.pool.filter(c=>c.name !== "Phoenix Ember").map(fresh);
  if (Array.isArray(g.pendingReward)) g.pendingReward = g.pendingReward.map(fresh);
}
/** Damage every attack or bullet deals, before the target matters. */
function gearDamage(n){
  if (n <= 0) return n;
  if (hasRelicHook("bittersweetHeart")) n += Math.max(0, (G.combat.turn||1) - 1);
  if (hasRelicHook("plunderersTaffy")) n += (G.killStackBonus||0);
  if (hasRelicHook("hardtack") && G.player.hp < G.player.maxHp*0.5) n += relicVal("hardtack");
  if (hasRelicHook("sugarbloodCrown")) n *= 1.4;
  if (hasRelicHook("deepLicorice")) n *= 2;
  if (hasRelicHook("twoFacedToffee")) n *= 1.5;
  return n;
}
/** One hit landing on one enemy. Returns the damage dealt, like takeDamage. */
function gearHit(t, n, dtype, ignoresBlock, card){
  if (n <= 0) return takeDamage(t, n, dtype, ignoresBlock);
  const s = t.status;
  if (hasRelicHook("moonstone") && s.stun){ n *= 2; pushLogQuiet(`Moonstone Shard: ${t.name} is hit in the back for double!`); }
  const kinds = (s.enflame>0?1:0)+(s.bleed>0?1:0)+(s.tire>0?1:0)+(s.daze>0?1:0);
  if (hasRelicHook("signetRing") && kinds >= 2) n += relicVal("signetRing");
  let dealt = takeDamage(t, n, dtype, ignoresBlock);
  if (hasRelicHook("cutlass") && card && !G.combat.usedCutlass && G.combat.gearAttacks <= 1){
    G.combat.usedCutlass = true;
    if (t.alive){ dealt += takeDamage(t, n/2, dtype, ignoresBlock); pushLogQuiet(`Chipped Cutlass strikes ${t.name} again.`); }
  }
  return dealt;
}
function gearNoteCard(card, target){
  if (isAttackCard(card)) G.combat.gearAttacks = (G.combat.gearAttacks||0) + 1;
}
function gearSpendDiscounts(card){
  const c = G.combat;
  if (c.switchDiscount) c.switchDiscount = false;
  if (c.freePunches > 0 && isNovaPunch(card)) c.freePunches--;
  if (card.loadBullet) c.usedJacket = true;
  if (G.player.fullMoonActive && card.name === "Savage Claw") c.usedBloodWine = true;
}
function gearAfterAttack(card, target){
  if (!G.combat || !isAttackCard(card)) return;
  if (hasRelicHook("sharpenedFocus") && G.combat.gearAttacks > 0 && G.combat.gearAttacks % 3 === 0){
    const t = target && target.alive ? target : G.combat.enemies.find(e=>e.alive);
    if (t){ applyDaze(t, 1); onPlayerAppliedDebuff(t, "daze"); pushLogQuiet(`Sharpened Focus Dazes ${t.name}.`); }
  }
}
function gearBlock(n){
  const was = window.applyingRileyBlock; window.applyingRileyBlock = true;
  try { gainBlock(G.player, n); } finally { window.applyingRileyBlock = was; }
}
function gearEndTurn(){
  const c = G.combat;
  if (hasRelicHook("crabShell") && !c.gearAttacks){ gearBlock(relicVal("crabShell")); pushLogQuiet(`Crab Shell Fragment gives ${relicVal("crabShell")} Block.`); }
  if (hasRelicHook("rustyHook") && G.player.block <= 0){ gearBlock(relicVal("rustyHook")); pushLogQuiet(`Rusty Hook gives ${relicVal("rustyHook")} Block.`); }
  c.savedEnergy = hasRelicHook("frayedKnot") ? Math.min(relicVal("frayedKnot"), Math.max(0, c.energy)) : 0;
}
function gearStartTurn(){
  const c = G.combat;
  if (c.savedEnergy){ c.energy += c.savedEnergy; pushLogQuiet(`Frayed Knot held on to ${c.savedEnergy} energy.`); c.savedEnergy = 0; }
  if (hasRelicHook("tidepool") && c.turn % 3 === 0){ c.energy += relicVal("tidepool"); pushLogQuiet(`Tidepool Marble gives ${relicVal("tidepool")} energy.`); }
  if (hasRelicHook("bottomlessCandyBag")) c.energy += 1;
  if (hasRelicHook("sugarRushSatchel")) c.energy += 1;
  c.gearAttacks = 0; c.usedCutlass = false; c.usedPearl = false; c.usedNetting = false; c.usedJacket = false; c.usedBloodWine = false; c.switchDiscount = false;
}
const GEAR_DEBUFFS = ["enflame","bleed","tire","daze","rattled","corrosion","muted"];
function gearDebuffs(){ return Object.fromEntries(GEAR_DEBUFFS.map(k=>[k, G.player.status[k]||0])); }
/** After an enemy acts: the Curse doubles what the enemy added by hand, then the Doubloon may send it all back. */
function gearAfterEnemy(e, before){
  const s = G.player.status;
  if (hasRelicHook("rockCandyCurse") && s.corrosion > before.corrosion) s.corrosion += s.corrosion - before.corrosion;
  if (!hasRelicHook("doubloon") || G.combat.usedDoubloon) return;
  const added = GEAR_DEBUFFS.filter(k => (s[k]||0) > before[k]);
  if (!added.length) return;
  G.combat.usedDoubloon = true;
  for (const k of added){
    const n = s[k] - before[k]; s[k] = before[k];
    if (!e.alive) continue;
    // Enemies have no Rattled, Corrosion or Muted, so those come back as the closest thing that hurts them.
    if (k === "enflame" || k === "corrosion") applyEnflame(e, n); else if (k === "bleed") applyBleed(e, n);
    else if (k === "tire" || k === "muted") applyTire(e, 2); else applyDaze(e, 1);
  }
  pushLogQuiet(`Cursed Doubloon sends it back to ${e.name}!`);
}
function ledgerKeeps(t, n){
  if (!hasRelicHook("markedLedger") || G.combat.usedLedger || !t.alive || !(n > 0)) return;
  G.combat.usedLedger = true; t.status.enflame = n;
  pushLogQuiet(`Marked Man's Ledger: ${t.name} is still burning for ${n}.`);
}
function chaosLocketBurst(){
  if (!hasRelicHook("chaosLocket")) return;
  G.combat.enemies.filter(e=>e.alive).forEach(e=>takeDamage(e, relicVal("chaosLocket"), null, false));
  pushLogQuiet(`Chaos-Bound Locket bursts for ${relicVal("chaosLocket")} damage to every enemy.`);
}
function crimsonTally(from, bonus){
  if (!isRiley() || !hasRelicHook("crimsonTally")) return;
  const n = Math.floor(bonus/2), others = G.combat.enemies.filter(e=>e.alive && e!==from);
  if (n <= 0 || !others.length) return;
  const t = others[Math.floor(Math.random()*others.length)];
  applyBleed(t, n); pushLogQuiet(`Crimson Tally spreads ${n} Bleed to ${t.name}.`);
}
function fireWolfReload(){
  if (!hasRelicHook("fireWolf") || G.player.clip.length >= (G.player.clipMax||4)) return;
  G.player.clip.unshift("Plain"); // goes to the bottom of the clip and does not count as a reload
  pushLogQuiet(`FireWolf Soul loads a free Plain bullet.`);
}
function firePocketMoon(){
  if (!hasRelicHook("pocketMoon") || !G.player.clip.length) return;
  const shots = G.player.clip.splice(0).reverse();
  for (const type of shots){
    const alive = G.combat.enemies.filter(e=>e.alive); if (!alive.length) break;
    fireOneBullet(type, bulletEffect(type), alive[Math.floor(Math.random()*alive.length)], 1, 1, false);
  }
  pushLogQuiet(`Pocket Moon empties the clip: ${shots.length} shots!`);
}
/** Runs whenever the fight is checked: finishes weakened enemies and passes on what the dead were carrying. */
function gearSweep(){
  const c = G.combat; if (!c || c.over || !c.enemies) return;
  const line = hasRelicHook("wishingGumball") ? 0.25 : hasRelicHook("executeThreshold") ? relicVal("executeThreshold") : 0;
  if (line && G.player.alive) for (const e of [...c.enemies]){
    if (!e.alive || e.hp >= e.maxHp*line || !(e.hp < e.maxHp)) continue;
    // Bosses with a second life must die through takeDamage so that it still triggers.
    if (e.tag === "true_yonk_shadow" || e.tag === "double_scoop"){ const mute = G.player.status.noAttack; G.player.status.noAttack = false; takeDamage(e, e.hp, null, true); G.player.status.noAttack = mute; }
    else { e.hp = 0; e.alive = false; }
    pushLogQuiet(`${e.name} is finished off.`);
  }
  for (const e of c.enemies){
    if (e.alive || e.gearMourned) continue;
    e.gearMourned = true;
    if (!hasRelicHook("fishhook")) continue;
    const next = c.enemies.filter(x=>x.alive), burn = e.status.enflame||0, bleed = e.status.bleed||0;
    if (!next.length || !(burn || bleed)) continue;
    const t = next[Math.floor(Math.random()*next.length)];
    t.status.enflame += burn; t.status.bleed += bleed;
    pushLogQuiet(`Bent Fishhook drags ${e.name}'s wounds over to ${t.name}.`);
  }
}
function gearVictory(){
  const c = G.combat;
  if (c.fightKind === "elite" && hasRelicHook("plunderersTaffy")){ G.killStackBonus = Math.floor(G.killStackBonus||0) + 1; pushLogQuiet(`Plunderer's Taffy: your attacks now deal ${G.killStackBonus} more damage.`); }
  if (hasRelicHook("goldTooth") && c.turn <= 3){ G.rubees += relicVal("goldTooth"); pushLogQuiet(`Fool's Gold Tooth: a quick win earns ${relicVal("goldTooth")} Rubees.`); }
}
