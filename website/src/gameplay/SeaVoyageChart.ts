import { assetUrl } from "../pixellab/templateAssetPaths";
import "./SeaVoyageChart.css";
import "./SeaVoyageRefinements.css";
import "./SeaVoyageScroll.css";
import "./SeaCandyChartFrame.css";
import "./SeaPixelChart.css";
import { mountSailing, shipName, preloadSailing } from "./SeaSailing";
preloadSailing();

interface SeaNode { id: string; floor: number; lane: number; kind: string; connectsTo: string[] }
interface SeaState {
  act: number; captainKey: string; cap: { name: string }; player: { hp: number; maxHp: number };
  rubees: number; deck: { all: unknown[] }; mapFloors: SeaNode[][]; revealedChartAct?: number;
  visitedNodeIds: Set<string>; pendingMapChoice: boolean; revealedChartNodes?: string[];
}
const labels: Record<string, string> = {common:"Fight", elite:"Elite Fight", boss:"Boss Fight", oasis:"Oasis", event:"Mystery", shop:"Emporium"};
// This path is filled from the completed Object receipt, never from its job ID.
let shipArt = assetUrl("objects", "7007be3e-78ee-4820-8c8e-aa11a26e9bc4", "base", "rotations", "unknown.png");
// Display-only cleanup: keep the synced original untouched, replace pendant gold
// with small colored bulbs rather than spending another generation.
const exterior = new Image();
exterior.onload = () => {
  const canvas = document.createElement("canvas"); canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext("2d")!; ctx.drawImage(exterior, 0, 0);
  const pixels = ctx.getImageData(0, 0, 256, 256);
  for (const [x,y,w,h] of [[8,88,14,42],[14,138,16,40],[124,108,14,34]]) {
    for (let py=y;py<y+h;py++) for(let px=x;px<x+w;px++) {
      const i=(py*256+px)*4, r=pixels.data[i], g=pixels.data[i+1], b=pixels.data[i+2];
      if(r>115 && g>80 && b<g*.75 && r>g*1.08) pixels.data[i+3]=0;
    }
  }
  ctx.putImageData(pixels,0,0);
  [[30,66,"#df6e79"],[57,55,"#9edeb4"],[82,61,"#89cde5"],[104,51,"#c099e1"],[119,72,"#de7377"]].forEach(([x,y,color])=>{ctx.fillStyle=String(color);ctx.fillRect(Number(x),Number(y),2,2);});
  shipArt=canvas.toDataURL();
};
exterior.src=shipArt;
let layer: HTMLDivElement | undefined;
let sailing = false;
let activeState: SeaState | undefined;
let arrivalTimer: ReturnType<typeof setTimeout> | undefined;
function root(): HTMLDivElement {
  if (!layer) { layer = document.createElement("div"); layer.className = "sea-chart-screen"; document.getElementById("hud-root")!.append(layer); }
  const canvas = document.querySelector("canvas")?.getBoundingClientRect();
  // An upright phone gives the chart the whole screen.
  if (window.innerWidth <= 700 && window.innerHeight > window.innerWidth) layer.style.cssText = "left:0;top:0;width:100vw;height:100dvh;";
  else if (canvas) layer.style.cssText = `left:${canvas.left}px;top:${canvas.top}px;width:${canvas.width}px;height:${canvas.height}px;`;
  return layer;
}
const escape = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]!));
function sail(destination: SeaNode, choose: (id: string) => void): void {
  if (sailing || !activeState?.pendingMapChoice) return;
  sailing = true;
  const target = root();
  // Each captain's own ship crossing a pixel sea, with house-style lettering.
  const ship = shipName(activeState.captainKey);
  target.innerHTML = `<div class="sea-sail"><div class="sea-sail-title"><small>${escape(ship)} · Under way</small><h2>Sailing to ${escape(labels[destination.kind] || destination.kind)}</h2><p>${actName(activeState.act)} · Act ${activeState.act}</p></div><div class="sea-sail-caption">The wind carries us onward.<div class="sea-sail-bar"><i></i></div></div></div>`;
  const stopSail = mountSailing(target.querySelector(".sea-sail") as HTMLElement, activeState.captainKey, 2600);
  arrivalTimer = setTimeout(() => {
    sailing = false;
    stopSail();
    target.hidden = true;
    choose(destination.id);
  }, 2600);
}
// ---- Pixel sea chart (Act maps) ----
const SEA_BACKDROPS = ["art/map/sea-1.png", "art/map/sea-2.png", "art/map/sea-3.png"];
// Where the voyage starts on each backdrop: open water just past the dock's end,
// so the captain's ship is moored in the sea instead of parked on the planks.
const SEA_MOORINGS: Array<[number, number]> = [[588, 1880], [618, 1805], [494, 1715]];
const SEA_ASPECT = 768 / 340; // backdrop art is 340x768
const art = (p: string) => new URL(p, document.baseURI).href;
const LEGEND: Array<[string, string]> = [["common", "Win Rubees and a card."], ["elite", "A harder fight that also pays in Gear."], ["event", "Anything could happen."], ["shop", "Spend your Rubees."], ["oasis", "Rest and heal."], ["boss", "The end of the act."]];
const FIGURE: Record<string, string> = { Branch: "art/branch-approved-redraw.png", Riley: "art/riley-approved-master.png", Broderick: "art/broderick/normal-master.png" };
/** Big screens only: the captain's log on the left, what each port means on the right. */
function sides(state: SeaState): string {
  const s = state as unknown as { captainKey: string; cap: { name: string }; player: { hp: number; maxHp: number; relics?: Array<{ id: string; name: string }> }; rubees: number; deck?: { all?: unknown[] } }, gear = s.player.relics || [];
  return `<aside class="sea-chart-side log"><img class="who" src="${art(FIGURE[s.captainKey] || FIGURE.Branch)}" alt=""><h3>${escape(s.cap.name)}</h3><div class="facts"><span><img src="${art("art/ui/icon/heal.png")}" alt="">${s.player.hp}/${s.player.maxHp} HP</span><span><img src="${art("art/ui/icon/rubee.png")}" alt="">${s.rubees} Rubees</span><span><img src="${art("art/ui/icon/card.png")}" alt="">${s.deck?.all?.length ?? 0} cards</span></div>${gear.length ? `<ul>${gear.map(g => `<li><img src="${art(`art/gear/${g.id}.png`)}" alt=""><b>${escape(g.name)}</b></li>`).join("")}</ul>` : ""}</aside>
  <aside class="sea-chart-side legend"><h3>Ports</h3><ul>${LEGEND.map(([k, t]) => `<li><img src="${nodeIcon(k)}" alt=""><b>${labels[k]}</b><span>${t}</span></li>`).join("")}</ul></aside>`;
}
const nodeIcon = (kind: string) => art(`art/map/icon-${({common:"fight", elite:"elite", boss:"boss", event:"event", shop:"shop", oasis:"oasis"} as Record<string,string>)[kind] || "fight"}.png`);
const shipIcon = (captain: string) => art(`art/map/ship-${["branch","riley","broderick"].includes(captain.toLowerCase()) ? captain.toLowerCase() : "branch"}.png`);
const actName = (act: number) => act===1 ? "Ocean of Tears" : act===2 ? "Candied Ocean" : "The Eternal Dark";
type ChartState = SeaState & { chartSeaAct?: number; chartSeaIndex?: number };
function draw(state: SeaState, current: SeaNode | null, choose: (id: string) => void): void {
  if (sailing) return;
  activeState = state;
  const cs = state as ChartState;
  // One of the sea charts is rolled per act and kept for the whole act (saved with the run).
  if (cs.chartSeaAct !== state.act || cs.chartSeaIndex === undefined) { cs.chartSeaAct = state.act; cs.chartSeaIndex = Math.floor(Math.random() * SEA_BACKDROPS.length); }
  const target = root(); target.hidden = false;
  target.classList.add("pixel-chart");
  const nodes = state.mapFloors.flat();
  const reachable = new Set(state.pendingMapChoice ? current?.connectsTo || [] : []);
  const revealed = new Set(state.revealedChartAct === state.act ? state.revealedChartNodes || [] : []);
  state.revealedChartAct = state.act;
  state.visitedNodeIds.forEach(id => revealed.add(id));
  reachable.forEach(id => revealed.add(id));
  state.revealedChartNodes = [...revealed];
  // Design space: 1000 wide, as tall as the backdrop art. Ports run up the open water
  // from the harbour dock (bottom) to the skull lair (top); island margins stay clear.
  const H = Math.round(1000 * SEA_ASPECT);
  const floors = state.mapFloors.length;
  const [moorX, moorY] = SEA_MOORINGS[cs.chartSeaIndex!] || [500, H - 215];
  const bottomY = moorY, topY = 330;
  const step = floors > 1 ? (bottomY - topY) / (floors - 1) : 0;
  const positions = new Map(nodes.map(node => {
    const row = state.mapFloors[node.floor];
    const laneCount = row.length, laneIndex = row.indexOf(node);
    const drift = laneCount > 1 ? Math.sin(node.floor * 1.35) * 12 : 0;
    if (node.floor === 0 && laneCount === 1) return [node.id, {x: moorX, y: moorY}];
    return [node.id, {x: 500 + (laneIndex - (laneCount - 1) / 2) * (330 / Math.max(2, laneCount - 1)) + drift, y: bottomY - node.floor * step}];
  }));
  let routes = "";
  nodes.forEach(node => node.connectsTo.forEach(id => {
    const a = positions.get(node.id), b = positions.get(id); if (!a || !b) return;
    const available = current?.id === node.id && reachable.has(id);
    const visited = state.visitedNodeIds.has(node.id) && state.visitedNodeIds.has(id);
    const d = `M${a.x} ${a.y} C${a.x} ${(a.y+b.y)/2},${b.x} ${(a.y+b.y)/2},${b.x} ${b.y}`;
    // A dark under-stroke keeps every route readable over busy water.
    routes += `<path d="${d}" fill="none" stroke="#0b1a2a" stroke-width="${available ? 7 : 5}" opacity="${available ? .55 : visited ? .45 : .3}" vector-effect="non-scaling-stroke" ${available || visited ? "" : 'stroke-dasharray="4 8"'}/>`;
    routes += `<path d="${d}" fill="none" stroke="${available ? "#ffd86a" : "#f6ecd2"}" stroke-width="${available ? 3.5 : 2}" opacity="${available ? 1 : visited ? .85 : .6}" vector-effect="non-scaling-stroke" ${available ? 'class="route-live"' : visited ? 'stroke-dasharray="8 6"' : 'stroke-dasharray="4 8"'}/>`;
  }));
  target.innerHTML = `<header class="sea-chart-header"><small>TREMENDOUS SEA · ACT ${state.act}</small><h2>${actName(state.act)}</h2><p>${escape(state.cap.name)} <span>♥ ${state.player.hp}/${state.player.maxHp} · ${state.rubees} Rubees</span></p></header>${sides(state)}<div class="sea-chart-scroll" tabindex="0" role="region" aria-label="Voyage chart, scroll to explore the journey"><div class="sea-chart-body" style="background-image:url('${art(SEA_BACKDROPS[cs.chartSeaIndex!])}')"><svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none" aria-hidden="true">${routes}</svg></div></div><footer class="sea-chart-footer"><b>${state.pendingMapChoice ? "Choose your next port" : "Your journey"}</b><span>Gold routes lead onward · Scroll to explore</span></footer>`;
  const body = target.querySelector<HTMLDivElement>(".sea-chart-body")!;
  const scroller = target.querySelector<HTMLDivElement>(".sea-chart-scroll")!;
  const fit = () => { body.style.height = `${Math.round(body.clientWidth * SEA_ASPECT)}px`; body.style.setProperty("--map-px", String(body.clientWidth / 340)); };
  fit();
  nodes.forEach(node => {
    const p = positions.get(node.id)!; const known = revealed.has(node.id), visited = state.visitedNodeIds.has(node.id), here = node.id === current?.id;
    const el = document.createElement("button"); el.type = "button";
    el.className = `sea-chart-node${reachable.has(node.id) ? " reachable" : ""}${visited ? " visited" : ""}${here ? " current" : ""}${node.kind === "boss" ? " boss" : ""}`;
    el.style.cssText = `left:${p.x/10}%;top:${p.y/H*100}%;`;
    el.disabled = !reachable.has(node.id);
    el.dataset.nodeId = node.id; el.dataset.revealed = String(known); el.dataset.kind = node.kind;
    el.setAttribute("aria-label", known ? `${here ? "Current port: " : visited ? "Visited: " : "Sail to "}${labels[node.kind] || node.kind}, stage ${node.floor+1}` : `Uncharted port, stage ${node.floor+1}`);
    el.innerHTML = `${known ? `<img class="sea-chart-icon" src="${nodeIcon(node.kind)}" alt="">` : `<span class="sea-chart-dot"></span>`}${reachable.has(node.id) ? `<span class="sea-chart-label">${labels[node.kind]}</span>` : ""}${here ? `<img class="sea-chart-ship" src="${shipIcon(state.captainKey)}" alt="${escape(state.cap.name)}'s ship">` : ""}`;
    el.onclick = () => sail(node, choose);
    body.append(el);
  });
  const hereY = (current ? positions.get(current.id)?.y : bottomY) ?? bottomY;
  requestAnimationFrame(() => { fit(); scroller.scrollTop = Math.max(0, hereY / H * body.clientHeight - scroller.clientHeight + 150); });
}
const globals = window as unknown as Record<string, unknown>;
globals.drawSeaChart = draw;
globals.hideSeaChart = () => { if (!sailing && layer) layer.hidden = true; };
globals.voyageState = () => ({sailing, durationMs:2600, chartVisible:!!layer && !layer.hidden, current:layer?.querySelector(".current")?.getAttribute("data-node-id"), nodes:layer?.querySelectorAll(".sea-chart-node").length || 0, revealed:layer?.querySelectorAll('[data-revealed="true"]').length || 0, reachable:[...layer?.querySelectorAll<HTMLButtonElement>(".reachable") || []].map(el => el.dataset.nodeId), shipArt});
globals.sailToNode = (id: string) => layer?.querySelector<HTMLButtonElement>(`[data-node-id="${CSS.escape(id)}"]:not(:disabled)`)?.click();
window.addEventListener("pagehide", () => clearTimeout(arrivalTimer));
