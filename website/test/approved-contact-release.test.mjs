import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('approved Branch durations retain all drawn steps',()=>{
 const root='src/gameplay/approvedCombat/';
 assert.match(read(root+'SeaBranchHaymaker.ts'),/FRAME_MS = 1800 \/ 33/);
 assert.match(read(root+'SeaBranchMegaton.ts'),/FRAME_MS = 1800 \/ 32/);
 const evis=read(root+'SeaBranchEviscerate.ts');
 assert.match(evis,/elapsed >= 2560/);assert.match(evis,/elapsed \/ 40/);
 assert.ok(evis.includes('launch.f + 6)) * 40'));
 assert.match(read(root+'SeaBranchFury.ts'),/reviewElapsed \* \(4800 \/ 2500\)/);
});
test('live retains support animations, original saves and final-impact Eviscerate resolution',()=>{
 const ui=read('public/legacy/ui.js');
 assert.match(ui,/tremendousSeaSave/);
 assert.match(ui,/beginBranchCardAnimation\?\.\(card, isBranch\(\), true\)/);
 assert.match(ui,/if \(final\) window.endBranchCardAnimation/);
 assert.match(read('src/gameplay/approvedCombat/BranchContact.ts'),/\[EVISCERATE_FINAL_IMPACT_MS\]/);
 assert.match(read('public/legacy/phaser-scene.js'),/phase1BranchCancel/);
});
