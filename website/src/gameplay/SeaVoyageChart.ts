// The voyage chart. The whole act is on show: every port, every route. Wide screens sail left to right, upright phones sail upwards.
import "./SeaVoyageMap.css";
import { hash, paintChart, type Kind, type Lane, type Spot } from "./SeaMapPaint";
import { mountSailing, shipName, preloadSailing } from "./SeaSailing";
import { holdToRead } from "./SeaCardFaces";
import { isWideScreen, uiScale } from "./SeaWide";
preloadSailing();

interface SeaNode { id: string; floor: number; lane: number; lanes?: number; kind: string; connectsTo: string[] }
interface SeaState { act: number; captainKey: string; cap: { name: string }; player: { hp: number; maxHp: number; relics?: Array<{ id: string; name: string; desc: string }> }; rubees: number; deck: { all: unknown[] }; mapFloors: SeaNode[][]; visitedNodeIds: Set<string>; pendingMapChoice: boolean; chartSeed?: number; chartSeedAct?: number }
const PORTS: Record<string, [name: string, text: string]> = { common: ["Fight", "Win Rubees and a card."], elite: ["Elite Fight", "A harder fight that also pays in Gear."], event: ["Mystery", "Anything could happen."], shop: ["Emporium", "Spend your Rubees."], oasis: ["Oasis", "Rest and heal."], boss: ["Boss Fight", "The end of the act."] };
const HEADING: Record<string, string> = { common: "a Fight", elite: "an Elite Fight", event: "a Mystery", shop: "the Emporium", oasis: "an Oasis", boss: "the Boss" };
const art = (p: string) => new URL(p, document.baseURI).href;
const nodeIcon = (kind: string) => art(`art/map/icon-${({ common: "fight", elite: "elite", boss: "boss", event: "event", shop: "shop", oasis: "oasis" } as Record<string, string>)[kind] || "fight"}.png`);
const shipIcon = (captain: string) => art(`art/map/ship-${captain.toLowerCase()}.png`);
const actName = (act: number) => act === 1 ? "Ocean of Tears" : act === 2 ? "Candied Ocean" : "The Eternal Dark";
const escape = (s: string) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]!));
let layer: HTMLDivElement | undefined, sailing = false, activeState: SeaState | undefined, arrivalTimer: ReturnType<typeof setTimeout> | undefined, again: (() => void) | undefined;
function root(): HTMLDivElement {
  if (!layer) { layer = document.createElement("div"); for (const t of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"]) layer.addEventListener(t, e => e.stopPropagation()); document.getElementById("hud-root")!.append(layer); }
  layer.className = `sea-map ${isWideScreen() || window.innerWidth > window.innerHeight ? "wide" : "tall"}`;
  return layer;
}
function sail(destination: SeaNode, choose: (id: string) => void): void {
  if (sailing || !activeState?.pendingMapChoice) return;
  sailing = true;
  const target = root();
  target.innerHTML = `<div class="sea-sail"><div class="sea-sail-title"><small>${escape(shipName(activeState.captainKey))} · Under way</small><h2>Sailing to ${HEADING[destination.kind] || "Port"}</h2><p>${actName(activeState.act)} · Act ${activeState.act}</p></div><div class="sea-sail-caption">The wind carries us onward.<div class="sea-sail-bar"><i></i></div></div></div>`;
  const stopSail = mountSailing(target.querySelector(".sea-sail") as HTMLElement, activeState.captainKey, 2600);
  arrivalTimer = setTimeout(() => { sailing = false; stopSail(); target.hidden = true; choose(destination.id); }, 2600);
}
/** Ports in map pixels. Lanes and a little drift place them; nothing sits on a grid line. */
function layout(state: SeaState, wide: boolean, w: number, h: number, seed: number): Map<string, [number, number]> {
  const rows = state.mapFloors, last = rows.length - 1, at = new Map<string, [number, number]>();
  const head = wide ? 58 : 60, tail = wide ? 118 : 118, side = wide ? 46 : 52, long = (wide ? w : h) - head - tail, across = (wide ? h : w) - side * 2 - (wide ? 26 : 0);
  rows.forEach((row, f) => row.forEach((n, i) => {
    const lanes = n.lanes || Math.max(2, row.length), share = n.lanes ? n.lane / (lanes - 1) : row.length === 1 ? .5 : i / (row.length - 1), solo = row.length === 1;
    const step = (long - 132) / Math.max(1, last - 1), a = hash(seed + f * 31 + n.lane * 101) - .5, b = hash(seed + f * 57 + n.lane * 211 + 9) - .5;
    const along = (f === last ? head + long : head + f * step) + (solo ? 0 : a * step * (wide ? .16 : .3)), cross = side + share * across + (solo ? 0 : b * across / lanes * .5 + Math.sin(f * .9 + seed % 7) * across * .025);
    at.set(n.id, wide ? [Math.round(along), Math.round(Math.max(side - 8, Math.min(h - side - 32, cross)))] : [Math.round(Math.max(side - 8, Math.min(w - side + 8, cross))), Math.round(h - along)]);
  }));
  // Crowded ports push each other apart, mostly sideways, so every island has water around it.
  const all = rows.flat().map(n => ({ n, p: at.get(n.id)! })), gapL = wide ? 84 : 80, gapA = wide ? 68 : 92, lo = side - 8, hi = (wide ? h : w) - side + (wide ? -32 : 8);
  for (let k = 0; k < 90; k++) for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const A = all[i], B = all[j]; if (Math.abs(A.n.floor - B.n.floor) > 1) continue;
    const l = wide ? 0 : 1, c = 1 - l, big = rows[A.n.floor].length === 1 || rows[B.n.floor].length === 1, dl = (B.p[l] - A.p[l]) / gapL, da = (B.p[c] - A.p[c]) / gapA, d = Math.hypot(dl, da); if (d >= 1) continue;
    const dir = da || (A.n.lane / (A.n.lanes || 1) <= B.n.lane / (B.n.lanes || 1) ? 1 : -1), push = (1 - d) * gapA * .22 * Math.sign(dir), pl = (1 - d) * gapL * .06 * Math.sign(dl);
    if (big) { if (rows[A.n.floor].length > 1) A.p[c] = Math.max(lo, Math.min(hi, A.p[c] - push)); if (rows[B.n.floor].length > 1) B.p[c] = Math.max(lo, Math.min(hi, B.p[c] + push)); continue; }
    A.p[c] = Math.max(lo, Math.min(hi, A.p[c] - push)); B.p[c] = Math.max(lo, Math.min(hi, B.p[c] + push)); A.p[l] -= pl; B.p[l] += pl;
  }
  all.forEach(a => { a.p[0] = Math.round(a.p[0]); a.p[1] = Math.round(a.p[1]); });
  return at;
}
function draw(state: SeaState, current: SeaNode | null, choose: (id: string) => void): void {
  if (sailing) return;
  activeState = state; again = () => draw(state, current, choose);
  if (state.chartSeedAct !== state.act || !state.chartSeed) { state.chartSeedAct = state.act; state.chartSeed = 1 + Math.floor(Math.random() * 1e6); }
  const seed = state.chartSeed, target = root(), wide = target.classList.contains("wide"); target.hidden = false;
  const nodes = state.mapFloors.flat(), byId = new Map(nodes.map(n => [n.id, n])), reachable = new Set(state.pendingMapChoice ? current?.connectsTo || [] : []);
  // Everything still ahead of the ship. The rest of the sea dims, because you can no longer sail there.
  const ahead = new Set<string>(), queue = current ? [current.id] : nodes.slice(0, 1).map(n => n.id);
  while (queue.length) { const id = queue.pop()!; if (ahead.has(id)) continue; ahead.add(id); byId.get(id)?.connectsTo.forEach(t => queue.push(t)); }
  const gear = state.player.relics || [], stages = state.mapFloors.length, left = current ? stages - 1 - current.floor : 0;
  target.innerHTML = `<header class="sea-map-top"><div class="who"><img src="${shipIcon(state.captainKey)}" alt=""><b>${escape(state.cap.name)}</b><span><img src="${art("art/ui/icon/heal.png")}" alt="HP">${state.player.hp}/${state.player.maxHp}</span><span><img src="${art("art/ui/icon/rubee.png")}" alt="Rubees">${state.rubees}</span><span class="cards"><img src="${art("art/ui/icon/card.png")}" alt="Cards">${state.deck?.all?.length ?? 0}</span></div>
      <div class="act"><small>Act ${state.act}${left > 1 ? ` · ${left} stops to the boss` : left === 1 ? " · The boss is next" : ""}</small><h2>${actName(state.act)}</h2></div>
      <div class="gear">${gear.slice(-10).map((g, i) => `<button data-gear="${i}" title="${escape(g.name)}\n${escape(g.desc)}"><img src="${art(`art/gear/${g.id}.png`)}" alt="${escape(g.name)}"></button>`).join("")}</div></header>
    <div class="sea-map-scroll" tabindex="0" role="region" aria-label="Voyage chart"><div class="sea-map-body"><canvas></canvas><svg shape-rendering="crispEdges" aria-hidden="true"></svg></div></div>
    <footer class="sea-map-foot"><p class="tip"></p><ul>${["common", "elite", "event", "shop", "oasis", "boss"].map(k => `<li><img src="${nodeIcon(k)}" alt=""><b>${PORTS[k][0]}</b><span>${PORTS[k][1]}</span></li>`).join("")}</ul></footer>`;
  const scroll = target.querySelector<HTMLDivElement>(".sea-map-scroll")!, body = target.querySelector<HTMLDivElement>(".sea-map-body")!, tip = target.querySelector<HTMLElement>(".tip")!;
  const need = wide ? stages * 66 + 250 : stages * 88 + 180;
  // One map pixel is the same size as everywhere else; long acts zoom out a touch rather than hide the far end.
  const m = wide ? Math.max(isWideScreen() ? .76 : 1, Math.min(uiScale(), scroll.clientWidth / need)) : Math.max(1, scroll.clientWidth / 420), w = Math.round(wide ? Math.max(need, scroll.clientWidth / m) : scroll.clientWidth / m), h = Math.round(wide ? scroll.clientHeight / m : Math.max(need, scroll.clientHeight / m));
  body.style.cssText = `width:${w * m}px;height:${h * m}px;--m:${m}`; body.classList.toggle("small", m < 1);
  const at = layout(state, wide, w, h, seed);
  const spots = new Map<string, Spot>(nodes.map(n => { const [x, y] = at.get(n.id)!; return [n.id, { id: n.id, x, y, kind: n.kind as Kind, start: n.floor === 0, open: ahead.has(n.id) || state.visitedNodeIds.has(n.id) }]; }));
  const lanes: Lane[] = nodes.flatMap(n => n.connectsTo.map(t => {
    const a = spots.get(n.id)!, b = spots.get(t)!, past = state.visitedNodeIds.has(n.id) && state.visitedNodeIds.has(t), live = current?.id === n.id && reachable.has(t), oy = 12, d: Array<[number, number]> = [];
    const big = b.kind === "boss" ? 74 : 34, x1 = a.x, y1 = a.y + oy, x2 = b.x, y2 = b.y + oy, bend = .45;
    for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u, cx1 = wide ? x1 + (x2 - x1) * bend : x1, cy1 = wide ? y1 : y1 + (y2 - y1) * bend, cx2 = wide ? x2 - (x2 - x1) * bend : x2, cy2 = wide ? y2 : y2 - (y2 - y1) * bend, p: [number, number] = [v * v * v * x1 + 3 * v * v * u * cx1 + 3 * v * u * u * cx2 + u * u * u * x2, v * v * v * y1 + 3 * v * v * u * cy1 + 3 * v * u * u * cy2 + u * u * u * y2]; if (Math.hypot((p[0] - x1) / 1, (p[1] - y1) * 1.35) > (live ? 14 : 34) && Math.hypot(p[0] - x2, (p[1] - y2) * 1.35) > (live ? big - 6 : big)) d.push(p); }
    return { a, b, d, state: past ? "past" : live ? "live" : ahead.has(n.id) ? "open" : "closed" } as Lane;
  }));
  void paintChart(body.querySelector("canvas")!, { w, h, act: state.act, seed, wide, spots: [...spots.values()], lanes });
  const svg = body.querySelector("svg")!; svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  const line = (l: Lane, cls: string) => `<polyline class="${cls}" points="${l.d.map(p => p.map(Math.round).join()).join(" ")}"/>`;
  const live = lanes.filter(l => l.state === "live" && l.d.length).map(l => line(l, "under") + line(l, "live")).join("");
  svg.innerHTML = `<g class="now">${live}</g><g class="plan"></g>`;
  /** Point at any port still ahead and every way of reaching it lights up. */
  const plan = (id?: string) => {
    const g = svg.querySelector(".plan")!, n = id ? byId.get(id) : undefined;
    body.querySelectorAll(".on-plan").forEach(e => e.classList.remove("on-plan"));
    if (!n) { g.innerHTML = ""; tip.innerHTML = state.pendingMapChoice ? `<b>Choose your next port.</b> ${matchMedia("(hover:hover)").matches ? "Point at any port to see the way there." : "Tap a far one to plan."}` : "<b>Your voyage so far.</b>"; return; }
    const to = new Set([n.id]); for (let f = n.floor - 1; f >= (current?.floor ?? 0); f--) state.mapFloors[f].forEach(x => { if (ahead.has(x.id) && x.connectsTo.some(t => to.has(t))) to.add(x.id); });
    g.innerHTML = ahead.has(n.id) && n.id !== current?.id ? lanes.filter(l => to.has(l.a.id) && to.has(l.b.id) && l.d.length && l.state !== "past").map(l => line(l, "under") + line(l, "way")).join("") : "";
    if (ahead.has(n.id)) to.forEach(t => body.querySelector(`[data-node-id="${t}"]`)?.classList.add("on-plan"));
    tip.innerHTML = `<b>${PORTS[n.kind][0]}.</b> ${state.visitedNodeIds.has(n.id) ? "You have been here." : ahead.has(n.id) ? PORTS[n.kind][1] : "You can no longer sail here."}`;
  };
  nodes.forEach(n => {
    const s = spots.get(n.id)!, here = n.id === current?.id, been = state.visitedNodeIds.has(n.id), next = reachable.has(n.id), el = document.createElement("button"); el.type = "button";
    el.className = `sea-chart-node${next ? " reachable" : ""}${been ? " visited" : ""}${here ? " current" : ""}${n.kind === "boss" ? " boss" : ""}${s.open ? "" : " gone"}`;
    el.style.left = `${s.x / w * 100}%`; el.style.top = `${s.y / h * 100}%`; el.dataset.nodeId = n.id; el.dataset.kind = n.kind; el.dataset.revealed = "true";
    el.setAttribute("aria-label", `${here ? "You are here: " : been ? "Visited: " : next ? "Sail to " : ""}${PORTS[n.kind][0]}, stop ${n.floor + 1}`);
    el.innerHTML = here ? `<img class="ship" src="${shipIcon(state.captainKey)}" alt="${escape(state.cap.name)}'s ship">` : been ? `<i class="flag"></i>` : `<img class="mark" src="${nodeIcon(n.kind)}" alt="">${next ? `<span>${PORTS[n.kind][0]}</span>` : ""}`;
    el.onmouseenter = el.onfocus = () => plan(n.id); el.onmouseleave = el.onblur = () => plan();
    el.onclick = () => next ? sail(n, choose) : plan(n.id);
    body.append(el);
  });
  target.querySelectorAll<HTMLElement>("[data-gear]").forEach(b => { const g = gear.slice(-10)[Number(b.dataset.gear)]; holdToRead(b, g.name, g.desc); });
  plan();
  const me = current ? spots.get(current.id)! : undefined;
  if (me) { if (wide) scroll.scrollLeft = me.x * m - scroll.clientWidth * .25; else scroll.scrollTop = me.y * m - scroll.clientHeight * .74; }
}
let resizeTimer = 0;
window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(() => { if (layer && !layer.hidden && !sailing) again?.(); }, 160); });
const globals = window as unknown as Record<string, unknown>;
globals.drawSeaChart = draw;
globals.hideSeaChart = () => { if (!sailing && layer) layer.hidden = true; };
globals.voyageState = () => ({ sailing, durationMs: 2600, chartVisible: !!layer && !layer.hidden, current: layer?.querySelector(".current")?.getAttribute("data-node-id"), nodes: layer?.querySelectorAll(".sea-chart-node").length || 0, reachable: [...layer?.querySelectorAll<HTMLButtonElement>(".reachable") || []].map(el => el.dataset.nodeId) });
globals.sailToNode = (id: string) => layer?.querySelector<HTMLButtonElement>(`.reachable[data-node-id="${CSS.escape(id)}"]`)?.click();
window.addEventListener("pagehide", () => clearTimeout(arrivalTimer));
