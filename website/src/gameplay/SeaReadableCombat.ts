/** Readable DOM card faces and intent labels; the combat rules remain untouched. */
import Phaser from "phaser";
import { intentSymbols, statusSymbols, symbolHtml } from "./SeaCombatSymbols";
import "./SeaReadableChoices.css";
import "./SeaCandyCards.css";
import "./SeaJewelCards.css";
import "./SeaAmethystCards.css";
import { isTallScreen, syncTallBattle, tallLayout } from "./SeaTallPhone";
import { isWideScreen, wideLayout } from "./SeaWide";
import { createRibbonTitle, fitRibbonTitles } from "./SeaRibbonTitle";
import { mountHeatMeter } from "./SeaHeatMeter";
import { mountBattleHud } from "./SeaBattleHud";
import { placeReward, rewardCell } from "./SeaReward";
import { cardArt, cardFace, faceText, fullWording, holdToRead, plain, preloadFaces, rich, shortName } from "./SeaCardFaces";

interface ReadableInfo { kind: "card" | "choice" | "intent" | "enemy"; name: string; text: string; card?: string; desc?: string; cost?: number; width: number; height: number; offsetY?: number; lift?: boolean; playable?: boolean; index?: number; rarity?: string; dtype?: string; status?: Record<string, number | boolean>; armored?: boolean }
export function mountSeaReadability(game: Phaser.Game): void {
  const layer = document.createElement("div");
  layer.className = "sea-readability";
  layer.style.setProperty("--jewel-card-art", `url("${new URL("art/ribbon-card-dark.svg", document.baseURI).href}")`);
  document.getElementById("hud-root")!.appendChild(layer);
  preloadFaces();
  mountHeatMeter(game);
  mountBattleHud(game);
  // Deck planks under an upright phone's hand. First child, so every button stays above it.
  const floor = document.createElement("div");
  floor.className = "sea-tall-floor";
  floor.hidden = true;
  document.getElementById("hud-root")!.prepend(floor);
  let signature = "";
  game.events.on("poststep", () => {
    const tall = syncTallBattle(game);
    const items: {info: ReadableInfo; x: number; y: number; choose?: () => void}[] = [];
    const visit = (object: Phaser.GameObjects.GameObject, px = 0, py = 0) => {
      const node = object as Phaser.GameObjects.Container;
      if (!node.active || !node.visible) return;
      const x = px + (node.x || 0), y = py + (node.y || 0);
      const info = node.getData("readableInfo") as ReadableInfo | undefined;
      if (info) items.push({info, x, y: y + (info.offsetY || 0), choose: node.getData("readableChoose") as (() => void) | undefined});
      const enemy = node.getData("enemyHoverInfo") as ReadableInfo | undefined;
      if (enemy) items.push({info: {...enemy, kind: "enemy"}, x, y});
      if (Array.isArray(node.list)) node.list.forEach(child => visit(child, x, y));
    };
    game.scene.getScenes(true)[0]?.children.list.forEach(child => visit(child));
    const rect = game.canvas.getBoundingClientRect();
    const next = JSON.stringify([items, rect.width, rect.height, rect.left, rect.top, tall, window.innerWidth, window.innerHeight]);
    if (next === signature) return;
    signature = next;
    layer.replaceChildren();
    const sx = rect.width / 1000, sy = rect.height / 700;
    const handItems = items.filter(item => item.info.kind === "card");
    const phone = tall ? tallLayout(rect, handItems.length) : isWideScreen() ? wideLayout(handItems.length) : null;
    floor.hidden = !tall;
    if (phone) floor.style.top = `${phone.floor}px`;
    placeReward(items.some(item => item.info.kind === "choice"));
    if (handItems.length) {
      const usableWidth = Math.min(Math.max(1, Math.min(window.innerWidth - 12, rect.left + 800 * sx) - Math.max(12, rect.left + 20 * sx)), 1120);
      // Keep a five-card footprint even as cards are played; never grow into the action.
      const handSlots = Math.max(5, handItems.length);
      const cardHeight = Math.min(220, (usableWidth - 8 * (handSlots - 1)) / handSlots) * (328 / 224);
      // The stage is painted down to y=494, so the tray never starts below that (no gap over a full hand).
      const trayTop = phone ? 490 : Math.min(490, Math.max(440, 700 - (cardHeight + 6 * sy) / sy - 12));
      const scene = game.scene.getScenes(true)[0];
      const adjustTray = (object: Phaser.GameObjects.GameObject) => {
        if (object.getData("compactHandTray")) {
          const tray = object as Phaser.GameObjects.Graphics;
          tray.clear().fillGradientStyle(0x302016, 0x3d291b, 0x100e0c, 0x211a15, 1).fillRect(0, trayTop, 1000, 700 - trayTop);
          for (let y = trayTop + 26; y < 700; y += 35) tray.lineStyle(1, 0xb18043, .18).lineBetween(0, y, 1000, y);
          for (let i = 0; i < 144; i++) tray.lineStyle(3, i % 2 ? 0x907044 : 0xc4a372, .9).lineBetween(i * 7, trayTop, i * 7 + 6, trayTop + 7);
        }
        const container = object as Phaser.GameObjects.Container;
        if (Array.isArray(container.list)) container.list.forEach(adjustTray);
      };
      scene?.children.list.forEach(adjustTray);
    }
    for (const {info, x, y, choose} of items) {
      const el = document.createElement(info.kind === "card" || info.kind === "choice" ? "button" : "div");
      el.className = `sea-readable-${info.kind}`;
      const hand = items.filter(item => item.info.kind === "card");
      const isHand = info.kind === "card";
      const gap = 8;
      // Match the canvas's reserved End Turn gutter, including focus/hover outlines.
      // Both the visible faces and their click targets must stay left of the button.
      const handLeft = Math.max(12, rect.left + 20 * sx);
      const handRight = Math.min(window.innerWidth - 12, rect.left + 800 * sx);
      const handWidth = Math.min(Math.max(1, handRight - handLeft), 1120);
      const handSlots = Math.max(5, hand.length);
      const width = isHand && phone ? phone.width : isHand ? Math.min(220, (handWidth - gap * (handSlots - 1)) / handSlots) : info.width * sx;
      const height = isHand || info.kind === "choice" ? width * (328 / 224) : info.height * sy;
      // Anchor the compact hand to the game, not to empty space below a fitted canvas.
      const top = isHand ? rect.bottom - height - 6 * sy : info.kind === "choice" ? rect.top + y * sy - height / 2 : rect.top+(y-info.height/2)*sy;
      const handIndex = hand.findIndex(item => item.info === info);
      const totalWidth = hand.length * width + (hand.length - 1) * gap;
      const left = isHand ? handLeft + (handWidth - totalWidth) / 2 + handIndex * (width + gap) : rect.left+(x-info.width/2)*sx;
      const pick = info.kind === "choice" ? rewardCell(items.filter(item => item.info.kind === "choice").findIndex(item => item.info === info), items.filter(item => item.info.kind === "choice").length) : null;
      const cell = pick || (isHand && phone ? phone.card(handIndex) : { left, top });
      const w = pick?.width ?? width, h = pick ? pick.width * (328 / 224) : height;
      el.style.cssText = `left:${cell.left}px;top:${cell.top}px;width:${w}px;height:${h}px;--read-scale:${Math.min(sx, 1.2)};--card-width:${w}px;`;
      // On an upright phone, or over a two-line name, the icons grow upward from just above the name, so they never cover it.
      if (info.kind === "intent") { el.style.top = `${Math.max(isWideScreen() ? 46 * Number(getComputedStyle(document.documentElement).getPropertyValue("--u")) : 0, rect.top + (y + 24) * sy)}px`; el.style.transform = "translateY(-100%)"; }
      if (info.kind === "choice") {
        const cost = document.createElement("b");
        cost.className = "sea-choice-cost";
        cost.textContent = String(info.cost ?? 0);
        cost.setAttribute("aria-label", `${info.cost ?? 0} energy`);
        cost.title = `${info.cost ?? 0} energy · ${info.rarity}`;
        const title = createRibbonTitle(shortName(info.name));
        const desc = document.createElement("span");
        desc.className = "sea-choice-description";
        const words = faceText(info.name, info.text);
        paintFace(el, desc, info.name, words);
        if (info.rarity) { const r = document.createElement("i"); r.className = "sea-choice-rarity"; r.textContent = info.rarity; el.append(r); }
        const action = document.createElement("small");
        action.textContent = "Add to deck";
        el.append(cost, title, desc, action);
        appendTypeTag(el, info.dtype || cardFace(info.name)?.kind);
        el.setAttribute("aria-label", `Choose ${shortName(info.name)}. ${info.cost} energy. ${plain(words)}`);
        el.title = fullWording(info.text);
        holdToRead(el, shortName(info.name), fullWording(info.text));
        el.dataset.rarity = String(info.rarity || "").toLowerCase();
        el.onclick = () => choose?.();
        layer.append(el);
        continue;
      }
      if (info.kind !== "card") {
        el.tabIndex = 0;
        const detail = document.createElement("div");
        detail.className = "sea-symbol-tooltip";
        detail.setAttribute("role", "tooltip");
        if (info.kind === "intent") {
          const intents = intentSymbols(info.text);
          const statuses = statusSymbols(info.status, info.armored);
          const symbols = document.createElement("span");
          symbols.className = "sea-intent-symbols";
          symbols.innerHTML = symbolHtml(intents);
          el.append(symbols);
          if (statuses.length && !document.querySelector(".sea-hud")) {
            const row = document.createElement("span");
            row.className = "sea-status-symbols";
            row.innerHTML = symbolHtml(statuses);
            el.append(row);
          }
          detail.textContent = `${info.name} · Next action\n${intents.map(s => s.n ? `${s.label} ${s.n}` : s.label).join("\n")}\n${info.text.replace(/\s*\(0 dmg\)/, "")}${statuses.length ? `\n\nActive statuses\n${statuses.map(s => s.label).join("\n")}` : ""}`;
          el.dataset.attack = String(intents.some(s => s.label === "Attack"));
        } else {
          detail.textContent = `${info.name}\n${info.text}`;
          el.onclick = () => (window as unknown as {chooseSeaTarget: (index: number) => void}).chooseSeaTarget(info.index!);
          let hoverTimer: ReturnType<typeof setTimeout> | undefined;
          const cancelHover = () => { clearTimeout(hoverTimer); el.removeAttribute("data-inspected"); };
          const beginHover = () => {
            cancelHover();
            hoverTimer = setTimeout(() => {
              if (el.isConnected && (el.matches(":hover") || document.activeElement === el)) el.dataset.inspected = "true";
            }, 3000);
          };
          el.onmouseenter = beginHover;
          el.onmouseleave = cancelHover;
          el.onfocus = beginHover;
          el.onblur = cancelHover;
        }
        el.setAttribute("aria-label", detail.textContent || info.name);
        el.append(detail);
        layer.append(el);
        continue;
      }
      const title = createRibbonTitle(shortName(info.name));
      const desc = document.createElement("span");
      const base = info.card ?? info.name;
      const words = faceText(base, info.desc ?? info.text, info.text);
      paintFace(el, desc, base, words);
      el.append(title, desc);
      if (info.kind === "card") {
        const cost = document.createElement("b");
        cost.className = "sea-readable-cost";
        cost.textContent = String(info.cost ?? 0);
        cost.setAttribute("aria-label", `${info.cost ?? 0} energy`);
        el.prepend(cost);
        appendTypeTag(el, info.dtype || cardFace(base)?.kind);
        el.setAttribute("aria-label", `${shortName(info.name)}. ${info.cost} energy. ${plain(words)}${info.playable ? "" : ". Cannot play now"}`);
        el.title = `${shortName(info.name)} · ${info.cost} energy\n${fullWording(info.text)}`;
        holdToRead(el, shortName(info.name), fullWording(info.text) + typeNote(info.dtype));
        el.dataset.playable = String(info.playable);
        el.dataset.nova = String(info.name === "Nova Mix Up");
        el.onclick = () => { if (info.playable) (window as unknown as {chooseSeaCard: (index: number, shown: string) => void}).chooseSeaCard(info.index!, info.name); };
        const detail = document.createElement("div");
        detail.className = "sea-card-inspect";
        detail.style.bottom = `${window.innerHeight - top + 10}px`; 
        detail.textContent = `${info.name} · ${info.cost} energy${info.dtype ? ` · ${info.dtype}` : ""}\n${info.text}${typeNote(info.dtype)}`;
        el.append(detail);
      } else {
        el.dataset.attack = String(/attack|damage/i.test(info.text));
        el.setAttribute("aria-label", `${info.name}: ${info.text}`);
      }
      layer.appendChild(el);
    }
    // Fit live lettering inside the approved blank ribbon and lilac rules panel.
    // Never stretch the frame or introduce a scrolling text box.
    fitRibbonTitles(layer);
    layer.querySelectorAll<HTMLElement>(".sea-readable-card > span, .sea-choice-description").forEach(text => {
      let size = parseFloat(getComputedStyle(text).fontSize);
      const words = text.querySelector<HTMLElement>(".sea-face-words");
      const spills = () => words ? words.offsetHeight > text.clientHeight || words.scrollWidth > text.clientWidth + 1 : text.scrollHeight > text.clientHeight + 1 || text.scrollWidth > text.clientWidth + 1;
      while (spills() && size > (isTallScreen() || window.innerHeight <= 500 ? 6 : 8.5)) {
        size -= 0.5;
        text.style.setProperty("font-size", `${size}px`, "important");
      }
    });
    if (phone) return;
    // A shared baseline and height keep the hand looking like a coherent card row.
    const faces = [...layer.querySelectorAll<HTMLElement>(".sea-readable-card")];
    const rowHeight = Math.max(0, ...faces.map(face => face.offsetHeight));
    faces.forEach(face => {
      face.style.height = `${rowHeight}px`;
      face.style.top = `${Math.max(8, rect.bottom - rowHeight - 6 * sy)}px`;
    });
  });
}
(window as unknown as Record<string, unknown>).mountSeaReadability = mountSeaReadability;

/** Adds the picture and highlighted words; a card without a face keeps the plain text. */
function paintFace(el: HTMLElement, desc: HTMLElement, name: string, words: string): void {
  const face = cardFace(name);
  if (!face) { desc.textContent = plain(words); return; }
  el.classList.add("sea-has-face");
  const art = document.createElement("img");
  art.className = "sea-face-art"; art.alt = ""; art.draggable = false; art.decoding = "sync"; art.src = cardArt(face);
  el.append(art);
  desc.innerHTML = `<span class="sea-face-words">${rich(words)}</span>`;
}

const TYPE_NOTES: Record<string, string> = {
  Magical: "Magical damage builds Enchant. 5 Enchant = +1 energy.",
  Bullet: "Takes the type of the bullet it fires: Plain is Blunt, Fire is Fire, Magic is Magical.",
};
function typeNote(dtype?: string): string { return dtype && TYPE_NOTES[dtype] ? `\n\n${TYPE_NOTES[dtype]}` : ""; }
function appendTypeTag(el: HTMLElement, dtype?: string): void {
  if (!dtype) return;
  const tag = document.createElement("i");
  tag.className = "sea-card-type";
  tag.dataset.type = dtype;
  tag.textContent = dtype === "Magical" ? "Magical ✦" : dtype;
  tag.title = TYPE_NOTES[dtype] || `${dtype} damage`;
  el.append(tag);
}
