# Enemy art — philosophy and rules (approved by the user)

## Act 1 philosophy: the sea's washouts
Act 1 (Ocean of Tears) is the bottom of the food chain: scrappy small-timers and wannabes in a bright,
sunny swashbuckler sea. A real threat in a fight, a bit comic to look at. Act 2 escalates (candy-coated
power, the Navy, crime bosses); Act 3 turns wrong.

## Rules for every enemy
1. Silhouette first: one exaggerated signature feature per enemy, readable at game size.
2. The design shows what the enemy does (shielded enemies look armoured, status enemies look like their status, pairs look linked).
3. Candy only as a small touch (one accent max). Exception: Rock Candy Brute's armour.
4. Same art style as the captains: generate with the three captains as the style reference.
5. Size tiers (captains: Branch ~176 px, Riley ~158, Broderick ~130 tall in fights):
   small groups 50–70 px, commons 110–150 px, elites 170–210 px (group elites smaller so three fit).
6. Stand out on every ship: one strong main colour; avoid navy and warm brown as the main colour.
7. Face left toward the captain (generated facing right like the captains, then mirrored).
8. Groups are one design, slightly recoloured per member in code.
9. Never use the word "barnacle". Enemies are not bound by the crew casting rule, BUT:
10. Human pirates are Caribbean, Haitian-inspired (e.g. deep brown skin, madras plaid head wraps).
11. RAW, HAND-PIXELLED LOOK IS THE TOP PRIORITY. Generate designs with a hard palette cap (10 colours for
    small sprites, 14 for commons, 16 for elites) and a style note asking for flat 2–3 tone shading, hard
    shadows, no gradients or gloss. Every animation frame is palette-locked to its design's own colours,
    and baked swooshes/particles are removed (effects are drawn in code as crisp pixel squares).

## Animation
- Every enemy: idle + attack. Damage lands on the attack's contact frame (rules resolve then).
- Enemies with a signature move get one special clip.
- Hurt and death are code-only: white hit flash + shake, then fade and sink.

## How it's built
- `website/src/gameplay/SeaEnemyArt.ts`: registry (frame size, feet anchor, scale, lunge, clips, per-frame timings, contact ms).
- Art lives in `website/public/art/enemies/<enemy>/{idle,attack}.png` (horizontal strips, already facing left).
- `resolveEnemyPhase` in `legacy/ui.js` runs enemies one at a time; enemies with art resolve at contact,
  enemies without art resolve instantly as before. A watchdog guarantees the turn never stalls.
- Enemies without art keep the placeholder rectangle.

## Done (Act 1, user-picked options)
- Grunt Pirate (option 2, Haitian Caribbean edit), redrawn in the hand-pixelled style with the same look.
- Commons: Reef Crab 2, Squabbling Gull 1, Sand Viper Fish 2 (ground patch erased by hand), Drowned Sailor 2,
  Mermaid Enchantress 4 (drawn facing left, so not mirrored), Bilge Crab Swarm 3/14/2 (three different crabs).
- Elites: Middle Class Merman 4, Rock Candy Brute 3, Reef Witch 4, Iron-Hulled Coast Bandit 3 (fights from his
  own little iron boat — he never got his sea legs), Drowned Choir 1, Anchor Brothers 3 & 4 (two different brothers).
- Specials: Sand Viper sand spit (Tire turns), Mermaid song (Rattled), Merman flex (Building Fury),
  Rock Candy Brute crystal throw (Shell Fragments), Reef Witch spell (Tire/Rattled). Bandit fires a cannonball,
  the Choir wails (sound waves).

## Bosses

### Failed Dread Pirate Scott (Act 1)
- Look: Black Haitian would-be legend, comically oversized tricorn and scarlet coat dragging on the floor, madras sash, gold-foil chocolate-coin "medals", gold-tooth grin, stuffed toy parrot (button eye and stitches hand-pixelled). Hand style, 16 colours.
- Art: `public/art/enemies/scott/` (idle, attack, tide, toll, laststand, death); shown at 1.6x.
- Moves (by intent text, `moves` in SeaEnemyArt.ts): Attack → slash; Rising Tide → power pose + gold flecks + flood surge; THE TOLL → points and flicks a chocolate coin (code fx); Captain's Last Stand → leaping two-handed slam + splash + big shake.
- Death: custom clip (hat tumbles off, collapses), then sinks; the victory screen waits for it.
- Arena: `public/art/arenas/scott-flagship.png` (500x248, drawn at 2x) via SeaBossArena.ts. Flooding = 10 cumulative overlays in `scott-flood/` revealed by missing HP, creeping in from the right. Captain stands at x=280 on this deck.
- Rules: The Toll deals current Harden then Harden −1; Last Stand keeps his Harden.

### Rejected Sirens (Act 1, trio)
- Look: anglerfish-diva sirens, Black Haitian women: unhinging needle-tooth jaws, glowing anglerfish lure, cyan bioluminescent markings, eel locs with fish bones, coiled indigo eel tails, swirl-lollipop microphones. Chunky hand style, 11 colours, 128 px canvas, shown at 1.3x.
- Trio order: shriek (`siren-shriek`), lead (`siren-lead`, centre, pretty until she sings), feral (`siren-feral`). The lead's design already faced left (not mirrored).
- Moves: Attack → cyan sound waves (fx `siren`); Harmony (+12 Block) → cyan glints (fx `harmony`); Solo Aria → big waves + shake (fx `aria`). Custom deaths (collapse, sink).
- Intents (ui.js) mirror engine.js: only the lowest-HP sister acts; the others show "Waiting (her sister sings)".
- Arena: `public/art/arenas/sirens-outcrop.png` — moonlit rock outcrop, cracked ledge stage. Captain at x=200, sisters spread 440–860.

### Fix: Mermaid Enchantress facing
- Her strips faced right; mirrored all three to face west (ox 98 → 59). spec.py now flips her.

### Krabby Twins (Act 1, duo)
- Look: hermit-crab pirates in huge swirled ribbon-candy shells, wobbly eye stalks (one eyepatch), toothy drooling mouths, giant crusher claw, hand-pixelled candy-cane cutlass. Chunky hand style, 128 px canvas, shown at 1.3x.
- Twins: `krabby-red` (option 1) and `krabby-blue` (option 3, red tones palette-swapped to blue on the finished strips).
- Moves: Attack → claw snap + cutlass; Braces → retreats into the closed shell (fx `shell` glints); Twin Fury → frenzied flurry (fx `claws`, big shake). Custom deaths (topple onto the shell).
- Rule: the twins keep their Block between turns but lose 1 at the start of each of their turns (engine.js, twins only).
- Arena: `public/art/arenas/krabby-cove.png` — tidepool cove at golden hour, their candy-shell home behind. Captain x=220, twins at 480 and 730.

## Event enemies (Act 1)
- Sugarplum Cyclops (`ev-cyclops`), Gingerbread Man (`ev-ginger`), Choir's Herald (`ev-herald`, drawn facing west, not mirrored). Chunky hand style, 128 px canvas, shown at 1.2x.
- They borrow a random elite's stats and behaviour, so each has idle, attack and a generic power-up `special` that plays on any "(0 dmg" intent (EVENT_SPECIAL). Multi-member elites give several copies, each with its own sprite.
- Renamed from "The Gingerbread Man" / "The Choir's Herald" (no "The" in names).

## Event screen (Act 1)
- `public/art/arenas/event-act1.png` (500x248 at 2x): candy coast at dusk. drawEventScreen puts the story on a dark gold-edged panel with centred choices. Acts without a backdrop keep the plain text screen.


## Acts 2 and 3 (added December 2026, creator asked for them to be finished without check-ins)
- 43 designs from the approved text in docs/handoff/ART_DIRECTION.md, drawn with Pro Flash using the Grunt Pirate as style reference, 10 to 16 colours.
- Registry: `website/src/gameplay/SeaEnemyArtLate.ts` (generated). Every enemy has idle and attack; bosses also have special and death clips. Swoosh arcs are removed and frames are palette-locked, as in Act 1.
- Form changes: Uncounted Veil and True Yonk's Shadow swap to "<name>: True Form" art (`seaEnemyForm`). Double Scoop splits into Vanilla and Cookie Dough.
- Boss arenas, Act 2 and 3 event backdrops and the oasis camp are in `public/art/arenas/`. Crew portraits are in `public/art/crew/`.
- `SeaMenus.ts`: oasis campfire, pause, act intro, end of voyage, crew memory, card removal, deck viewer.
- Act 3 ends with one of three bosses, then True Yonk's Shadow always appears as the finale.
- Not yet drawn: separate sprites for True Yonk's Shadow phases 2 and 3 (phases 1 to 3 share one).
