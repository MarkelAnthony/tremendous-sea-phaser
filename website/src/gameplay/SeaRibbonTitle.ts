const SVG_NS = "http://www.w3.org/2000/svg";
let nextRibbonId = 0;

/** One vector baseline shared by hand and reward cards; no panel covers the art. */
export function createRibbonTitle(name: string): HTMLElement {
  const title = document.createElement("strong");
  title.className = "sea-ribbon-title";
  title.setAttribute("aria-label", name);
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 260 380");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("preserveAspectRatio", "none");
  const defs = document.createElementNS(SVG_NS, "defs");
  const path = document.createElementNS(SVG_NS, "path");
  const id = `sea-ribbon-${nextRibbonId++}`;
  path.id = id;
  path.setAttribute("d", "M36 50 Q130 37 224 50");
  defs.append(path);
  const text = document.createElementNS(SVG_NS, "text");
  text.setAttribute("text-anchor", "middle");
  text.setAttribute("font-size", "23");
  text.setAttribute("font-family", "Georgia, serif");
  text.setAttribute("font-weight", "700");
  const curved = document.createElementNS(SVG_NS, "textPath");
  curved.setAttribute("href", `#${id}`);
  curved.setAttribute("startOffset", "50%");
  curved.textContent = name;
  text.append(curved);
  svg.append(defs, text);
  title.append(svg);
  return title;
}

/** Measure the real letters on this device, so a long name is always shown whole. A hidden or late-loading title measures as 0, so a canvas gives a second opinion. */
const ruler = document.createElement("canvas").getContext("2d")!;
export function fitRibbonTitles(root: HTMLElement): void {
  root.querySelectorAll<SVGTextElement>(".sea-ribbon-title text").forEach(text => {
    text.setAttribute("font-size", "23");
    ruler.font = "700 23px Georgia, serif";
    const wide = Math.max(1, text.getComputedTextLength(), ruler.measureText(text.textContent || "").width);
    text.setAttribute("font-size", String(Math.min(23, 23 * 164 / wide)));
    if (wide > 164) { text.setAttribute("textLength", "164"); text.setAttribute("lengthAdjust", "spacingAndGlyphs"); } else text.removeAttribute("textLength");
  });
}
