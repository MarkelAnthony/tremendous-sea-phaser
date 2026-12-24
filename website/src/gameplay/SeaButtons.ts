/** Points the button styles at their hand-pixelled pictures, wherever the game is hosted. */
import "./SeaButtons.css";
const root = document.documentElement.style;
const set = (name: string, file: string) => { const url = new URL(`art/ui/${file}.png`, document.baseURI).href; root.setProperty(`--sea-ui-${name}`, `url("${url}")`); new Image().src = url; };
for (const kind of ["plain", "primary", "danger"]) { set(kind, `plank-${kind}`); set(`${kind}-b`, `plank-${kind}-b`); }
set("hatch", "hatch");
