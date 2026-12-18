# Broderick test pass — local only

No deployment, runtime integration, new generation, canon edits, or Riley/Branch edits.

## Passed
- TypeScript: `website/node_modules/.bin/tsc --project website/tsconfig.json --noEmit` passes.
- Both locked master SHA-256 values match BRODERICK_CANON.md.
- Precision idle: 18 source frames, all 128x128. Alpha identical to master across all frames. Exact matching first/last frame. Only 2 unique poses, 22 changed interior pixels maximum.
- GIF loads in a real browser at native 128x128. Infinite loop; encoded holds 400/800/600ms total 1800ms.
- Local real Broderick fight: Rifle Fire reduced first enemy HP 18 -> 15 and energy 3 -> 2.
- Normal still: measured visible model height 130; deck feet y=355. Screenshot captured and visually reviewed.
- Existing Full Moon card hook activated real form flag and art selection; measured height 220, feet y=355. Screenshot captured and visually reviewed.
- End turn: HP 80 -> 72; player phase returned; Full Moon retained with feet y=355.

## Failures / limitations
- `npm --prefix website test`: 21 pass, 1 fail. Existing `phase1-review.test.mjs` production-source check rejects contactReview/Phase1Branch/BaselineBranch references. Left untouched.
- Local Vite preload produced two JSON parse runtime errors (HTML response instead of JSON). Gameplay nevertheless ran; not a clean runtime pass. Local assets required a temporary symlink to synced assets; removed afterward. No runtime files changed.
- Precision idle is NOT a finished breathing/ear-twitch animation: only two poses with long holds; no ear twitch or glint. Pixel stability and loop timing do not establish natural motion.
- Draft was not installed on the combat sprite: approved stills only were tested in real fights. Therefore idle playback in combat and frame-driven contact timing remain untested.
- Other Tier 1 clips and requested routing/display changes do not exist yet and cannot be certified. No further clip generated.
- Visual review saw no hard clipping; Full Moon name label is crowded near head and background props. Existing enemy placeholders remain.

Evidence: pixel-audit.json, unit-tests.txt, typecheck.txt, normal-fight.png, fullmoon-fight.png, idle-browser.png.
