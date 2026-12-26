// Paints a voyage: a quiet sea, an island under every port, and dotted routes between them. Everything is drawn pixel by pixel
// from the route itself, so ports always sit on land and no two voyages look alike.
export type Kind = "common" | "elite" | "event" | "shop" | "oasis" | "boss";
export interface Spot { id: string; x: number; y: number; kind: Kind; start?: boolean; open: boolean }
export interface Lane { a: Spot; b: Spot; d: Array<[number, number]>; state: "past" | "live" | "open" | "closed" }
export interface Chart { w: number; h: number; act: number; seed: number; wide: boolean; spots: Spot[]; lanes: Lane[] }
type RGB = [number, number, number];
const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const hash = (n: number): number => { let x = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
const cell = (x: number, y: number, s: number) => hash(Math.imul(x, 374761393) + Math.imul(y, 668265263) + s * 9176 | 0);
function noise(x: number, y: number, s: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (cell(xi, yi, s) * (1 - a) + cell(xi + 1, yi, s) * a) * (1 - b) + (cell(xi, yi + 1, s) * (1 - a) + cell(xi + 1, yi + 1, s) * a) * b;
}
const INK: RGB = [21, 13, 28];
interface Look { sea: string[]; wave: string; shallow: [string, string]; foam: string; land: Record<Kind, [string, string, string, string]>; dot: string; far: string; rim: string }
// sea: near water to deep water. land: shore, ground, high ground, cliff.
const ACTS: Record<number, Look> = {
  1: { sea: ["#1f5560", "#1b4a59", "#183f50", "#143445", "#102a3a"], wave: "#2f6d77", shallow: ["#2f7f82", "#4aa39c"], foam: "#d8f0e2", dot: "#f4e4bd", far: "#5f8b8c", rim: "#0b1722",
    land: { common: ["#a8916a", "#7c7568", "#99907c", "#45404a"], elite: ["#7a4038", "#5a2a30", "#84393a", "#2e1420"], event: ["#a893a0", "#6a5580", "#8a719c", "#3a2a4e"], shop: ["#ecd193", "#dcb673", "#f2dca4", "#8c5f36"], oasis: ["#ecd193", "#6f9a4a", "#8fb85a", "#4b5a30"], boss: ["#5a5364", "#3f394c", "#575066", "#221d2e"] } },
  2: { sea: ["#5a3f6c", "#503865", "#45315d", "#392953", "#2d2146"], wave: "#745388", shallow: ["#8d5f94", "#c07fa6"], foam: "#ffe3ea", dot: "#ffe9c4", far: "#8b729c", rim: "#160e24",
    land: { common: ["#e6b7a0", "#b07f7c", "#cb9a8c", "#5d3a4c"], elite: ["#a83a50", "#7c2540", "#c0485a", "#3e1228"], event: ["#cba3d6", "#8b63aa", "#ac84c6", "#4a2f66"], shop: ["#ffd9a8", "#f2b48c", "#ffe6bd", "#9c5a50"], oasis: ["#ffd9c4", "#7fb68a", "#a2d3a0", "#4a6a58"], boss: ["#7a4a6a", "#54304f", "#74466a", "#2c1630"] } },
  3: { sea: ["#2b2632", "#26212e", "#201b29", "#1a1523", "#130f1b"], wave: "#403847", shallow: ["#5a4a34", "#8a6c2c"], foam: "#e6c04a", dot: "#f0d68a", far: "#5d5563", rim: "#07050c",
    land: { common: ["#6d6470", "#4b4552", "#625a69", "#26212e"], elite: ["#6e2c34", "#481a28", "#7e2f38", "#240c18"], event: ["#6d5c86", "#46385f", "#625080", "#251b38"], shop: ["#c9a14a", "#94722f", "#ddb95c", "#4a3418"], oasis: ["#8d8360", "#4f6146", "#6b7d58", "#2a3328"], boss: ["#d0a030", "#8c6418", "#e6be4a", "#3a260c"] } },
};
// Small hand-drawn things that stand on the shore. One letter is one pixel.
const BIT: Record<string, string> = { g: "#5f9a42", G: "#35682f", l: "#93c455", n: "#8a5a34", N: "#5a3620", s: "#9a93a0", S: "#67606f", d: "#463f4e", r: "#e2525a", R: "#9a2436", w: "#fff3e0", W: "#d8c4b8", p: "#f2a0c0", P: "#b8587e", y: "#ffd25a", Y: "#c08a26", c: "#6fd0c8", o: "#ff9a3a" };
const BITS: Record<string, string[]> = {
  palm: ["..ggg..gg...", ".gllgggllgg.", "gg.gglGgg.gg", "g..gGngGg..g", "..gg.nn.gg..", "..g..nn..g..", ".....nN.....", "....nn......", "....nN......", "....nN......", "...nnN......"],
  rock: ["..sss...", ".sssSS..", "ssssSSd.", "sssSSSdd"], stone: [".ss.", "ssSd"],
  mast: ["....N...", ".wwwN...", ".wWwNw..", "..wwNww.", "....N...", "....N...", "nnnnNnn.", ".nNNNNNn"],
  crate: ["nnnnnn", "nNnnNn", "nnNNnn", "nNnnNn", "nnnnnn"], barrel: [".nnnn.", "NNNNNN", "nnnnnn", "nnnnnn", "NNNNNN", ".nnnn."],
  bones: ["ww....ww", ".wWwwWw.", "..WwwW..", "ww....ww"], coral: ["r..r.r", "rr.rrr", ".rrrR.", "..rR..", "..rR.."],
  lolly: [".pwp.", "pwwpp", "wpppw", "ppwwp", ".pwp.", "..W..", "..W..", "..W.."], cane: [".rww.", "w...r", "w...r", "....w", "....w", "....r", "....w"], gum: [".yyy.", "yywyY", "yyyyY", ".YYY."],
  bigcane: ["..rwwr..", ".rw..wr.", ".w....w.", ".w....r.", "......r.", "......w.", "......w.", "......r.", "......r.", "......w.", "......w.", "......r."],
  drops: ["....pp......", "...pwpp.....", "..ppppPP.yy.", "..pppppPywyY", ".pppppPPyyyY", ".PpppPPPyyYY"], swirl: ["..pppp..", ".pwwwwp.", "pwwppwwp", "pwpwwpwp", "pwpwwwwp", "pwwppppp", ".pwwwwp.", "..pppp..", "...WW...", "...WW...", "...WW...", "...WW..."],
  drip: ["..yy..", ".yyyy.", ".yYyy.", "yyYyyy", ".Y..Y.", "....Y."], cap: ["..rrrr..", ".rwrrwR.", "rrrrrrRR", "..WwwW..", "...ww...", "...ww..."],
};
const DRESS: Record<number, Record<Kind, string[]>> = {
  1: { common: ["rock", "mast", "stone", "barrel"], elite: ["bones", "rock", "bones"], event: ["cap", "coral", "stone"], shop: ["crate", "barrel", "palm", "crate"], oasis: ["palm", "palm", "stone"], boss: ["rock", "bones", "rock"] },
  2: { common: ["bigcane", "mast", "drops", "rock"], elite: ["bones", "bigcane", "bones"], event: ["swirl", "cap", "drops"], shop: ["crate", "swirl", "barrel"], oasis: ["palm", "drops", "palm"], boss: ["bones", "cane", "rock"] },
  3: { common: ["rock", "mast", "bones"], elite: ["bones", "drip", "bones"], event: ["cap", "drip", "stone"], shop: ["crate", "drip", "barrel"], oasis: ["palm", "stone"], boss: ["drip", "bones", "drip"] },
};
const picture = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL(src, document.baseURI).href; });
const marks: Record<string, Promise<HTMLImageElement | null>> = {};
let lair: Promise<HTMLImageElement | null> | undefined;

export async function paintChart(canvas: HTMLCanvasElement, c: Chart): Promise<void> {
  const { w, h, seed } = c, L = ACTS[c.act] || ACTS[1];
  canvas.width = w; canvas.height = h; const ctx = canvas.getContext("2d")!, im = ctx.createImageData(w, h), px = im.data;
  const put = (x: number, y: number, k: RGB) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; px[i] = k[0]; px[i + 1] = k[1]; px[i + 2] = k[2]; px[i + 3] = 255; };
  const night = .8, sea = L.sea.map(k => rgb(k).map(v => v * night) as RGB), wave = rgb(L.wave).map(v => v * (.5 + night / 2)) as RGB, rim = rgb(L.rim);
  const deep = (x: number, y: number) => c.wide ? x / w : 1 - y / h;   // the sea darkens towards the boss
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = deep(x, y) * 3.6 + (noise(x / 74, y / 40, seed) - .5) * 2.1 + (((x + y) & 1) ? .13 : -.13);
    put(x, y, sea[Math.max(0, Math.min(4, Math.round(t)))]);
  }
  // Short, sparse wave marks. Never bright: the ports and routes must win.
  for (let i = 0; i < w * h / 1500; i++) { const x = Math.floor(hash(seed + i * 7) * w), y = Math.floor(hash(seed + i * 13 + 1) * h / 7) * 7, n = 5 + Math.floor(hash(seed + i * 17) * 9); for (let k = 0; k < n; k++) put(x + k, y + (k === 0 || k === n - 1 ? 1 : 0), wave); }
  // Islands: how far inside the shore each pixel is, with a wobbly edge.
  const inside = new Float32Array(w * h).fill(-9), owner = new Int16Array(w * h).fill(-1);
  c.spots.forEach((s, n) => {
    const big = s.kind === "boss", thin = c.wide ? (c.act > 1 ? 7 : 5) : 0, rx = big ? 88 : s.start ? 40 - thin : s.kind === "shop" || s.kind === "oasis" ? 36 - thin : 33 - thin, ry = big ? 58 : s.start ? 24 : 21, oy = big ? 16 : 14, sd = seed + n * 77, size = big || s.start ? 1 : (s.open ? .94 + hash(sd + 3) * .14 : .74), lobe = hash(sd + 8) * 6.28, reach = big ? 0 : .1 + hash(sd + 12) * .16;
    for (let y = Math.floor(s.y + oy - ry * 1.5 - 16); y < s.y + oy + ry * 1.5 + 16; y++) for (let x = Math.floor(s.x - rx * 1.5 - 14); x < s.x + rx * 1.5 + 14; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const dx = (x - s.x) / rx / size, dy = (y - s.y - oy) / ry / size, a = Math.atan2(dy, dx), edge = .80 + .30 * noise(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7 + 5, sd) + .1 * noise(x / 5, y / 5, sd) + reach * Math.max(0, Math.cos(a - lobe)) ** 3 - reach * .3, v = (edge - Math.hypot(dx, dy)) * Math.min(rx, ry), i = y * w + x;
      if (v > inside[i]) { inside[i] = v; owner[i] = n; }
    }
  });
  const shallow = L.shallow.map(rgb), foam = rgb(L.foam), dim = (k: RGB, f: number): RGB => [k[0] * f + sea[3][0] * (1 - f), k[1] * f + sea[3][1] * (1 - f), k[2] * f + sea[3][2] * (1 - f)];
  // Ordinary fights happen on bare rock, on sand or on overgrown ground, so they do not all look stamped from one mould.
  const ROUGH: Record<number, string[][]> = { 1: [["#c9b283", "#a8906a", "#bfa67a", "#6b5038"], ["#8f9468", "#5c7048", "#71875a", "#3a4636"]], 2: [["#ffd0c0", "#e09a9c", "#f0b4b0", "#7c4660"], ["#d9c7ea", "#a583c4", "#c0a2da", "#5a3f78"]], 3: [["#8f7a4c", "#66542f", "#7d683c", "#33281a"], ["#56505f", "#38333f", "#4a4452", "#1c1822"]] };
  const ground = (s: Spot, n: number): string[] => { const k = Math.floor(hash(seed + n * 61) * 3); return s.kind === "common" && k ? ROUGH[c.act]?.[k - 1] || L.land.common : L.land[s.kind]; };
  const blood = rgb("#ff5a4a"), ember = rgb("#8a2c34");
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, v = inside[i]; if (v < -8.5) continue; const s = c.spots[owner[i]], f = s.open ? 1 : .32, land = ground(s, owner[i]).map(k => dim(rgb(k), f));
    if (v < 0) {
      const above = y >= 5 && inside[i - 5 * w] > 0;                                   // the cliff under the southern shore
      if (above) { put(x, y, y >= 6 && inside[i - 2 * w] > 0 && (x + y * 3) % 7 > 1 ? land[3] : rim); continue; }
      if (v > -2.2) { put(x, y, rim); continue; }
      if (v > -5.6 && v < -4 && noise(x / 6, y / 6, seed + 5) > .5) { put(x, y, dim(s.kind === "elite" && s.open ? blood : foam, f * .9)); continue; }
      if (v > -4.4 || ((x + y) & 1)) put(x, y, dim(s.kind === "elite" && s.open ? ember : shallow[v > -4.4 ? 1 : 0], f));
      continue;
    }
    const g = noise(x / 7, y / 6, seed + owner[i]);
    put(x, y, v < 3.4 + g * 2 ? land[0] : g > .62 ? land[2] : land[1]);
    if (v < 1) put(x, y, rim);
  }
  for (const s of c.spots) { if (!s.open) continue; const R = s.kind === "boss" ? 150 : 58, k = s.kind === "elite" ? blood : s.kind === "boss" ? blood : rgb(L.shallow[1]);
    for (let y = Math.floor(s.y - R); y < s.y + R; y++) for (let x = Math.floor(s.x - R); x < s.x + R; x++) { if (x < 0 || y < 0 || x >= w || y >= h || inside[y * w + x] > -7) continue; const d = Math.hypot(x - s.x, (y - s.y - 14) * 1.35) / R; if (d > 1) continue; const q = Math.floor((1 - d) * 4 + (((x & 1) ^ (y & 1)) ? .5 : 0)) / 4 * .3, i = (y * w + x) * 4; for (let j = 0; j < 3; j++) px[i + j] = px[i + j] * (1 - q) + k[j] * q; } }
  // Routes. Past: solid. Still open to you: clear dots. Closed: barely there.
  for (const l of [...c.lanes].sort((p, q) => (p.state === "closed" ? 0 : 1) - (q.state === "closed" ? 0 : 1))) {
    const col = l.state === "past" ? rgb("#ffc46b") : l.state === "closed" ? rgb(L.far) : rgb(L.dot), pts = along(l.d, l.state === "past" ? 2 : l.state === "closed" ? 11 : 7);
    if (l.state === "past") for (const [x, y] of pts) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) put(Math.round(x) + a, Math.round(y) + b, rim);
    for (const [x, y] of pts) { const X = Math.round(x), Y = Math.round(y), under = Math.max(0, Math.min(h - 1, Y)) * w + Math.max(0, Math.min(w - 1, X)); if (inside[under] > -5 && c.spots[owner[under]] !== l.a && c.spots[owner[under]] !== l.b) continue; if (l.state === "closed") { put(X, Y, col); put(X + 1, Y, col); continue; }
      if (l.state !== "past") for (let a = -1; a <= 3; a++) for (let b = -1; b <= 3; b++) if (!((a === -1 || a === 3) && (b === -1 || b === 3))) put(X + a - 1, Y + b - 1, rim);
      const r = l.state === "past" ? 1 : 1; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) put(X + a, Y + b, col); }
  }
  ctx.putImageData(im, 0, 0);
  // Things on the shore, either side of the port's own mark.
  const bit = (name: string, x: number, y: number, f: number) => { const rows = BITS[name], W = rows[0].length, H = rows.length, at = (i: number, j: number) => rows[j]?.[i] && rows[j][i] !== "."; for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) { const on = at(i, j); if (!on && !(at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) continue; const k = on ? dim(rgb(BIT[rows[j][i]]), f) : INK; ctx.fillStyle = `rgb(${k.map(Math.round).join()})`; ctx.fillRect(Math.round(x) + i, Math.round(y) - H + j, 1, 1); } };
  // Emporiums have a jetty to tie up at.
  c.spots.forEach(s => { if (s.kind !== "shop" || !s.open) return; const f = s.open ? 1 : .5, X = Math.round(s.x) - 5, Y = Math.round(s.y) + 27, q = (x: number, y: number, W: number, H: number, k: RGB) => { ctx.fillStyle = `rgb(${dim(k, f).map(Math.round).join()})`; ctx.fillRect(x, y, W, H); };
    q(X - 2, Y, 14, 20, INK); for (let i = 0; i < 6; i++) { q(X - 1, Y + i * 3, 12, 2, rgb(c.act === 2 ? (i % 2 ? "#e8b878" : "#cf9458") : i % 2 ? "#a06c40" : "#8a5a34")); } for (const e of [-3, 10]) { q(X + e, Y + 13, 4, 10, INK); q(X + e + 1, Y + 14, 2, 8, rgb(c.act === 2 ? "#fff3e0" : "#b98250")); if (c.act === 2) for (const r of [0, 4]) q(X + e + 1, Y + 14 + r, 2, 2, rgb("#e2525a")); } });
  c.spots.forEach((s, n) => { if (s.kind === "boss" || !s.open) return; const set = DRESS[c.act]?.[s.kind] || DRESS[1][s.kind], f = (s.open ? 1 : .5), a = Math.floor(hash(seed + n * 5) * set.length);
    bit(set[a], s.x - (c.wide ? 33 : 36) + hash(seed + n) * 4, s.y + 20 + hash(seed + n * 3) * 6, f); if (hash(seed + n * 9) > .3) bit(set[(a + 1) % set.length], s.x + (c.wide ? 18 : 23) + hash(seed + n * 2) * 4, s.y + 18 + hash(seed + n * 4) * 8, f); });
  // Landmarks: the wrecks, ships, lighthouse and peppermint skull from the old charts, wherever the sea is truly empty.
  const names = { 1: ["wreck", "light", "brig", "galleon"], 2: ["pepper", "wreck", "pepper", "light"], 3: ["wreck", "pepper", "galleon"] }[c.act] || ["wreck"], first = Math.floor(hash(seed + 71) * names.length), solid = [...c.spots.map(s => [s.x, s.y + 8, s.kind === "boss" ? 126 : s.open ? 88 : 76]), ...c.lanes.filter(l => l.state !== "closed").flatMap(l => along(l.d, 14).map(([x, y]) => [x, y, 46]))];
  for (let i = 0, put = 0; i < 700 && put < (c.wide ? 5 : 7); i++) {
    const x = 34 + hash(seed + i * 101) * (w - 68), y = 46 + hash(seed + i * 103) * (h - 84); if (solid.some(([a, b, r]) => Math.hypot(a - x, b - y) < r)) continue;
    const name = names[(first + put) % names.length], pic = await (marks[name] ??= picture(`art/map/lm-${name}.png`)); put++; solid.push([x, y, 230]); if (!pic) continue;
    const X = Math.round(x - pic.width / 2), Y = Math.round(y + 30 - pic.height), base = Y + pic.height - 5, rw = pic.width * (name === "light" ? .72 : .5), light = shallow[1].map(v => Math.round(v * .8));
    for (let b = -9; b <= 9; b++) for (let a = -Math.ceil(rw); a <= rw; a++) { const d = Math.hypot(a / rw, b / 9); if (d > 1 || (d > .75 && (a + b) & 1)) continue; const rock = name === "light" && d < .66; ctx.fillStyle = rock ? (d > .56 ? "#150d1c" : b > 1 ? "#463f4e" : "#67606f") : `rgb(${light.join()})`; ctx.fillRect(Math.round(x) + a, base + b, 1, 1); }
    ctx.filter = `brightness(${c.act === 3 ? .5 : .64})`; ctx.drawImage(pic, X, Y); ctx.filter = "none";
  }
  // Lonely rocks in open water, well away from anything you need to read.
  const busy = [...c.spots.map(s => [s.x, s.y + 10, 62]), ...solid.filter(t => t[2] === 230).map(t => [t[0], t[1], 60]), ...c.lanes.flatMap(l => along(l.d, 22).map(([x, y]) => [x, y, 24]))];
  for (let i = 0; i < 26; i++) { const x = 14 + hash(seed + i * 41) * (w - 28), y = 20 + hash(seed + i * 43) * (h - 30); if (busy.some(([a, b, r]) => Math.hypot(a - x, b - y) < r)) continue; const pool = c.act === 2 ? ["swirl", "rock", "drops", "bigcane"] : c.act === 3 ? ["stone", "rock", "drip"] : ["rock", "stone", "stone", "coral"]; bit(pool[i % pool.length], x, y, .62); busy.push([x, y, 70]); }
  // The boss waits in a skull mountain, cut from the old charts.
  const boss = c.spots.find(s => s.kind === "boss"); lair ??= picture("art/map/lair.png"); const im2 = await lair;
  if (boss && im2) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im2, Math.round(boss.x - im2.width / 2), Math.round(boss.y + 44 - im2.height)); ctx.filter = "none";
    // Each act does something different to the mountain: grass, then icing, then syrup. Its eyes are always lit.
    const X = Math.round(boss.x - im2.width / 2), Y = Math.round(boss.y + 44 - im2.height), part = ctx.getImageData(X, Y, im2.width, im2.height), q = part.data, top = { 2: [[255, 226, 236], [244, 166, 198], [196, 104, 150]], 3: [[255, 226, 120], [226, 170, 50], [150, 100, 24]] }[c.act];
    for (let i = 0; i < q.length; i += 4) { const [r, g, b] = [q[i], q[i + 1], q[i + 2]], x = i / 4 % im2.width, y = Math.floor(i / 4 / im2.width);
      if (top && g > r + 12 && g > b + 12 && y < im2.height - 28) { const t = top[g > 188 ? 0 : g > 165 ? 1 : 2]; [q[i], q[i + 1], q[i + 2]] = t; if (c.act === 2 && cell(x >> 1, y >> 1, seed) > .93) [q[i], q[i + 1], q[i + 2]] = [[226, 82, 90], [111, 208, 200], [255, 210, 90]][(x >> 1) % 3]; }
      else if (c.act === 3 && r > 40) { q[i] *= .72; q[i + 1] *= .66; q[i + 2] *= .74; } }
    ctx.putImageData(part, X, Y);
    for (const ex of [58, 99]) for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const d = Math.hypot(x, y * 1.15); if (d > 9 || (d > 6 && (x + y) & 1)) continue; ctx.fillStyle = d < 2.2 ? "#fff3cf" : d < 4 ? "#ffd25a" : d < 6 ? "#ff7a3a" : "#a8323a"; ctx.fillRect(X + ex + x, Y + 77 + y, 1, 1); } }
}
/** Evenly spaced points along a route, starting clear of the port it leaves and stopping short of the one it reaches. */
export function along(d: Array<[number, number]>, gap: number): Array<[number, number]> {
  const out: Array<[number, number]> = []; let left = 0;
  for (let i = 1; i < d.length; i++) { const [ax, ay] = d[i - 1], [bx, by] = d[i], n = Math.hypot(bx - ax, by - ay); let t = left; while (t < n) { out.push([ax + (bx - ax) * t / n, ay + (by - ay) * t / n]); t += gap; } left = t - n; }
  return out;
}
