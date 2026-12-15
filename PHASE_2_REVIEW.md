# Phase 2 — Riley attack triggers (staged review only)

Phase 1 approved. Phase 2 is being prepared for review only. No deployment or new live version is authorized.

Scope: attack-before-damage sequencing, blocked attacks, chosen target, approved Fist Blade attack routing, and canon sword metadata. No Entropy attack, no art edits, no scale or feet-placement changes, no Branch changes.

Implementation and verification results will be recorded here before approval.
## Prepared implementation
- Isolated runtime copies under `website/src/gameplay/rileyPhase2/`; review-only rules under `website/public/reviews/riley-phase2/`. Live entry and legacy rules unchanged.
- One animation per attack-card play, before card effects, numbers and HP updates; callback resolves effects after controlled recovery. Existing damage/Clarity mechanics remain unchanged.
- Explicit selected target index; no enemy-0 fallback. AoE uses selected/first living enemy as the visual anchor while retaining existing all-enemy damage. Random-hit cards retain their existing random damage rules.
- Fully blocked attacks animate, independent of damage dealt. Fist Blade routes through playSeaFistBladeAttack. Clarity gain is no longer an animation trigger.
- Existing busy gate blocks extra cards/end turn; review stance-switch guard added. Callback checks battle identity before resolving.
- Sword metadata set even on approved-idle early return: Four Sword held red/green, floating gold/blue; Entropy four floating gold; Fist Blade none held.
- Approved Phase 1 timing included in isolated renderer (1,297 ms; all 33 frames and four contacts retained). Proposed canon copy fixes contradictory timings without modifying live canon before release.
- Scale, origins, sprite frame files and feet anchoring unchanged. Entropy attack and Branch untouched.

## Local review
Open `/riley-phase2-review.html` through Vite. This entry is intentionally not added to the production build. The page has scenarios for target 2, blocked damage, Fist Blade, four hits, Clarity damage, Entropy idle, Play Card, and slow motion. Review saves use a separate storage key.

## Verification
- TypeScript check passed (`tsc -p website/tsconfig.json`).
- Six automated trigger/sequence regression tests passed.
- Actual local Phaser browser: target 2 stayed 200 HP throughout the Four Sword animation, then changed to 179; target 1 stayed 200. Attack count increased once, all four contacts recorded, returned home.
- Blocked case: animation ran, HP stayed 200/200, card resolved afterward.
- Fist Blade: one approved attack, target 2 changed 200 → 186 only after completion.
- Four-hit card: one animation, four contacts, target 1 changed 200 → 176. Existing Clarity auto-shift reached Entropy after resolution.
- Clarity-consuming card: attack ran before target 2 changed 200 → 185.
- Entropy: no attack started; existing card rules ran immediately.
- Scale stayed 1.35, feet coordinate stayed 75 relative to captain container.
- Local screenshot inspected: battlefield and Riley visible on deck; review controls did not cover combatants. Enemies are review dummy rectangles.

## Release status
User authorized publishing the isolated review page only. Published at /riley-phase2-review.html; live entry, live runtime, and root RILEY_CANON.md remain untouched. Phase 2 is not approved for live integration.

Hosted browser verification: Four Sword and Fist Blade kept both enemies at 200 HP while busy, then damaged only selected target 2 (179 and 186 HP respectively). Fully blocked Four Sword animated with HP remaining 200/200. Four contacts retained; both attacks returned home. Scale remained 1.35 and feetY remained 75; visual check showed feet aligned with deck. Slow-motion button toggled to quarter speed. No visible errors. Six regression tests passed.
