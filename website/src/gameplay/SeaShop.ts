// F&J Emporium: a glass display case of cards and gear in a candypunk shop,
// flanked by its keepers, Flotsam and Jetsam (harmless heralds of Yellow Yonka).
import { cardArt, cardFace, faceText, fullWording, holdToRead, rich, shortName } from "./SeaCardFaces";
import "./SeaShop.css";
import { uiScale } from "./SeaWide";
import { gearIcon } from "./SeaGearPick";
type Card = { name: string; desc: string; cost?: number; shopPrice: number };
type Gear = { id: string; name: string; desc: string; rarity?: string; shopPrice: number };
type Shop = { cards: Card[]; gear: Gear[] };
type Ctx = { shop: Shop; rubees: number; hp: number; maxHp: number; healPrice: number; removalPrice: number; rarity: (c: Card) => string;
  buyCard: (i: number) => void; buyGear: (i: number) => void; heal: () => void; remove: () => void; leave: () => void };
let el: HTMLDivElement | undefined;
let lastLine = "";
const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]!));
const art = (f: string) => new URL(`art/shop/${f}`, document.baseURI).href;
const GREET = [
  ["Flotsam", "Fascinating! Fresh specimens, fished up from the deep this very tide."],
  ["Jetsam", "Sweetness be upon you, traveler. Browse with a calm belly."],
  ["Flotsam", "Every item calibrated, candied and certified. Mostly certified."],
  ["Jetsam", "Yellow Yonka smiles on those who spend wisely. And on those who spend."],
];
export function hideShop(): void { el?.remove(); el = undefined; hideShopTip(); }
let tip: HTMLDivElement | undefined;
function showShopTip(target: HTMLElement, title: string, body: string, note: string): void {
  if (!tip) { tip = document.createElement("div"); tip.className = "sea-gear-tip sea-shop-tip"; document.body.append(tip); }
  tip.innerHTML = `<b>${esc(title)}</b>${esc(body)}${note ? `<i>${esc(note)}</i>` : ""}`;
  const r = target.getBoundingClientRect();
  const z = uiScale(); tip.style.left = `${(r.left + r.width / 2) / z}px`; tip.style.top = `${(r.bottom + 8) / z}px`; tip.hidden = false;
  // Stay on the screen: slide in from the edges, and go above the card when there is no room below.
  const t = tip.getBoundingClientRect(), half = t.width / 2;
  tip.style.left = `${Math.max(half + 8, Math.min(window.innerWidth - half - 8, r.left + r.width / 2)) / z}px`;
  if (r.bottom + 8 + t.height > window.innerHeight - 8) tip.style.top = `${Math.max(8, r.top - t.height - 8) / z}px`;
}
function hideShopTip(): void { if (tip) tip.hidden = true; }
export function showShop(c: Ctx): void {
  hideShop();
  if (!lastLine) lastLine = JSON.stringify(GREET[Math.floor(Math.random() * GREET.length)]);
  const [who, line] = JSON.parse(lastLine) as [string, string];
  const afford = (p: number) => c.rubees >= p;
  el = document.createElement("div"); el.className = "sea-shop";
  el.innerHTML = `
    <img class="sea-shop-bg" src="${art("emporium.png")}" alt="">
    <div class="sea-shop-sign"><small>Heralds of Yellow Yonka</small><h1>F&amp;J Emporium</h1></div>
    <div class="sea-shop-purse"><span>♥ ${c.hp}/${c.maxHp}</span><span><i></i>${c.rubees} Rubees</span></div>
    <img class="sea-shop-keeper sea-shop-flotsam" src="${art("flotsam.png")}" alt="Flotsam">
    <img class="sea-shop-keeper sea-shop-jetsam" src="${art("jetsam.png")}" alt="Jetsam">
    <div class="sea-shop-bar">
      <button class="sea-shop-service" data-svc="heal" ${afford(c.healPrice) ? "" : "data-poor"}><b>Flotsam’s Patch-Up</b><span>Heal 50% of max HP</span><em>${c.healPrice} Rubees</em></button>
      <div class="sea-shop-line"><b>${esc(who)}:</b> “${esc(line)}”</div>
      <button class="sea-shop-service" data-svc="remove" ${afford(c.removalPrice) ? "" : "data-poor"}><b>Jetsam’s Blessing</b><span>Remove a card</span><em>${c.removalPrice} Rubees</em></button>
    </div>
    <div class="sea-shop-case">
      <div class="sea-shop-shelf sea-shop-cards">${c.shop.cards.map((card, i) => `
        <button class="sea-shop-card${cardFace(card.name) ? " sea-shop-faced" : ""}" data-i="${i}" data-rarity="${esc(c.rarity(card).toLowerCase())}" ${afford(card.shopPrice) ? "" : "data-poor"}>
          <span class="sea-shop-cost">${card.cost ?? 0}</span>
          <span class="sea-shop-card-rarity">${esc(c.rarity(card))}</span>
          ${cardFace(card.name) ? `<img class="sea-shop-art" src="${cardArt(cardFace(card.name)!)}" alt="">` : ""}
          <span class="sea-shop-card-name">${esc(shortName(card.name))}</span>
          <span class="sea-shop-card-desc">${rich(faceText(card.name, card.desc))}</span>
          <span class="sea-shop-tag">${card.shopPrice}</span>
        </button>`).join("") || `<span class="sea-shop-empty">Sold out!</span>`}</div>
      <div class="sea-shop-shelf sea-shop-gear">${c.shop.gear.map((g, i) => `
        <button class="sea-shop-item" data-i="${i}" data-rarity="${esc((g.rarity || "Common").toLowerCase())}" ${afford(g.shopPrice) ? "" : "data-poor"}>
          <img src="${gearIcon(g.id)}" alt="">
          <span class="sea-shop-item-name">${esc(g.name)}</span>
          <span class="sea-shop-item-desc">${esc(g.desc)}</span>
          <span class="sea-shop-tag">${g.shopPrice}</span>
        </button>`).join("") || `<span class="sea-shop-empty">Sold out!</span>`}</div>
    </div>
    <button class="sea-shop-leave">Set sail ⟶</button>`;
  const say = (w: string, l: string) => { lastLine = JSON.stringify([w, l]); };
  el.querySelectorAll<HTMLButtonElement>(".sea-shop-card").forEach(b => {
    const card = c.shop.cards[Number(b.dataset.i)];
    b.onmouseenter = () => showShopTip(b, `${shortName(card.name)} · ${card.cost ?? 0} energy`, fullWording(card.desc), afford(card.shopPrice) ? `${card.shopPrice} Rubees` : `${card.shopPrice} Rubees · not enough Rubees`);
    b.onmouseleave = hideShopTip;
    holdToRead(b, shortName(card.name), fullWording(card.desc));
    b.onclick = () => { if (!afford(card.shopPrice)) { say("Flotsam", "Ah. Insufficient Rubees. A tragic little equation."); hideShop(); c.buyCard(-1); return; }
      say("Jetsam", `May ${shortName(card.name)} serve you sweetly.`); hideShop(); c.buyCard(Number(b.dataset.i)); };
  });
  el.querySelectorAll<HTMLButtonElement>(".sea-shop-item").forEach(b => {
    const g = c.shop.gear[Number(b.dataset.i)];
    b.onmouseenter = () => showShopTip(b, g.name, g.desc, afford(g.shopPrice) ? `${g.shopPrice} Rubees` : `${g.shopPrice} Rubees · not enough Rubees`);
    b.onmouseleave = hideShopTip;
    b.onclick = () => { if (!afford(g.shopPrice)) { say("Jetsam", "Patience, friend. Sweet things come to full purses."); hideShop(); c.buyGear(-1); return; }
      say("Flotsam", `Excellent choice! The ${g.name} is one of my finest finds.`); hideShop(); c.buyGear(Number(b.dataset.i)); };
  });
  (el.querySelector('[data-svc="heal"]') as HTMLButtonElement).onclick = () => { if (!afford(c.healPrice)) return; say("Flotsam", "Hold still. This candy-stitch tingles a bit."); hideShop(); c.heal(); };
  (el.querySelector('[data-svc="remove"]') as HTMLButtonElement).onclick = () => { if (!afford(c.removalPrice)) return; say("Jetsam", "Let go of what weighs you down."); hideShop(); c.remove(); };
  (el.querySelector(".sea-shop-leave") as HTMLButtonElement).onclick = () => { lastLine = ""; hideShop(); c.leave(); };
  document.getElementById("hud-root")!.append(el);
  layoutShop();
}
// Keepers are drawn at the background's own pixel scale and stand on the shop floor,
// in front of the display case, so pixel density and footing match the room.
const BG_W = 640, BG_H = 360, FLOOR = 0.965;
function layoutShop(): void {
  if (!el) return;
  const W = el.clientWidth, H = el.clientHeight;
  const px = Math.max(W / BG_W, H / BG_H);
  const caseEl = el.querySelector<HTMLElement>(".sea-shop-case")!;
  const bar = el.querySelector<HTMLElement>(".sea-shop-bar")!;
  const imgs = [...el.querySelectorAll<HTMLImageElement>(".sea-shop-keeper")];
  if (imgs.some(i => !i.complete || !i.naturalWidth)) { imgs.forEach(i => { i.onload = () => layoutShop(); }); return; }
  const [fl, je] = imgs;
  const wF = fl.naturalWidth * px, wJ = je.naturalWidth * px;
  // Keepers tuck a little behind the case; on narrow screens they tuck further (up to 30% of
  // their width) and the case slims down so neither keeper is cut off by the screen edge.
  const margin = W * 0.01, minOv = 6 * px;
  let cw = Math.min(560, W * 0.58);
  const side = () => (W - cw) / 2 - margin;
  let ovF = Math.max(minOv, wF - side()), ovJ = Math.max(minOv, wJ - side());
  const excess = Math.max(ovF - 0.3 * wF, ovJ - 0.3 * wJ, 0);
  if (excess > 0) { cw = Math.max(320, cw - 2 * excess); ovF = Math.max(minOv, wF - side()); ovJ = Math.max(minOv, wJ - side()); }
  if (W > 700) caseEl.style.width = `${cw}px`; else caseEl.style.width = "";
  const hr = el.getBoundingClientRect(), cr = caseEl.getBoundingClientRect();
  const floor = H * FLOOR;
  bar.style.width = W > 700 ? `${cw}px` : "";
  const put = (img: HTMLImageElement, x: number) => {
    const w = img.naturalWidth * px, h = img.naturalHeight * px;
    Object.assign(img.style, { width: `${w}px`, height: `${h}px`, top: `${floor - h}px`, left: `${Math.max(-w * 0.1, Math.min(W - w * 0.9, x))}px` });
  };
  const z = uiScale(); // measured in screen pixels, placed in the shop's own scaled ones
  put(fl, (cr.left - hr.left) / z - wF + ovF);
  put(je, (cr.right - hr.left) / z - ovJ);
}
window.addEventListener("resize", () => layoutShop());
Object.assign(window as unknown as Record<string, unknown>, { showShop, hideShop });
