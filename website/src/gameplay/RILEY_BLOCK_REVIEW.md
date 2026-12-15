# Riley Block aura — unpublished local draft

User hold: do not deploy, publish a new version, integrate into live, modify Branch, resize Riley, or edit character pixels. No generation used.

Entry: website/riley-block-review.html, served locally by Vite at http://localhost:5173/riley-block-review.html. Intentionally absent from production Vite inputs and all live imports. The current live game is untouched.

RileyBlockAura.ts draws native-grid separate rear-layer VFX: rays 0–100 ms, rise 100–250, apply callback 200, three-frame flicker through 550, shrink through 700. Pixel coverage is binary alpha, nearest texture filtering; same 1.35 native-pixel scale as unchanged approved sprites. All three stances side by side on the existing Riley arena layers. Existing idles run without restarting for aura playback. Buttons for normal/quarter speed, replay, zero, synthetic attack → Block, Knuckle Rap.

Scope limitation: presentation review only, not wired into production gainBlock. Displayed Block counters are isolated review counters, not a full combat integration. Attack + Block is explicitly synthetic: current Riley cards have no direct attack+Block card. Uses unchanged live approved attack playback and queues VFX on full return callback, including contactReviewCancel lifetime rather than the earlier input-release flag.

Knuckle Rap diagnosis: switchStance() in legacy/ui.js returns while clarityAttackPlaying. Non-final contact advances can reach the card's switch before the final contact releases that flag, so the effect is rejected. The local demo resolves the unchanged card after approved attack completion, confirming destination FistBlade. This is NOT a full live correction: eventual integration should queue the requested switch safely without deferring unrelated damage/effects or bypassing busy guards globally.

Local checks: TypeScript noEmit passed. Browser verified all scales 1.35, fixed home x/y, untinted body, approved stance idle keys, no runtime errors. Synthetic sequence at 300 ms: Block 0, attack busy, aura inactive; at 1200 ms: attack finished, Block 6, aura active. Zero-value example visibly runs with all counters zero at aura 450 ms in quarter speed. Knuckle demo ends FistBlade with approved FistBlade idle at original scale/home. Screenshots inspected locally; adjusted side spikes so gold visibly rises behind shoulders. Narrow browser shows two stances with horizontal scroll for third; no character auto-fit scaling.

Cards: Guard Up (both copies), Read the Strike, Parry Step, Arcane Guard, Retaliate, Overwhelming Guard, Riley's Bulwark, Clear the Mind, Iron Perimeter, Clarity's Shield, Belt's Backup, Spectral Guard, Measured Response, Unshaken, Focused Barrier. Encore if repeating a qualifying card. Read the Strike grants should aggregate within one card burst. Production must retain original computed values/restrictions, including zero and prevented grants, and avoid delaying authoritative combat logic without approval of timing architecture.

Proposed only, NOT built: Honed Clarity 400 ms smaller half-height pulse (peak 120, hold to 280, collapse to 400); faint persistent foot-level effect while Block > 0. No triggers connected.

Publication authorized: user explicitly requested publishing only the isolated Riley Block review page. Added its standalone HTML entry to production Vite inputs. Live imports and combat remain unchanged; aura integration and Knuckle Rap correction still await approval.

## Approved live release
User approved Knuckle Rap correction and Block aura integration. Knuckle Rap uses the approved Fist Blade punch from all three stances and explicitly ends in Fist Blade, including exit from Entropy. Both copies match by card name. No damage values or assets changed.
RileyBlockLive queues card Block grants until attack return completes, applies the existing calculated grant at aura peak (200 ms) and shows the Block popup there. Read the Strike aggregates its grants. Honed Clarity remains unchanged with no aura. No persistent aura added. Card input/end turn waits for the 700 ms presentation; Branch art/combat untouched.
Live measured timing: Block 0 at 117 ms, Block 6 at 272 ms. Prevented grant test: one burst with lastAmount 0 and Block remains 0. Visual browser check saw gold aura behind the unchanged sprite without obscuring her body. Knuckle Rap tested from all three stances: three punch increments, all ending Fist Blade at scale 1.35 with no runtime errors.
