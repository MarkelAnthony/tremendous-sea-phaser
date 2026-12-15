import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
test('live Phase 1 resolver preserves production saves and contact gates',()=>{
 const live=read('../public/legacy/ui.js');
 assert.match(live,/tremendousSeaSave/);
 assert.match(live,/function\* resolveCardEffects/);
 assert.match(live,/window.playContactReviewAttack/);
 assert.match(live,/window.playPhase1BranchAttack/);
});
test('accepted Entropy retry retains every frame and timing',()=>{
 const clip=JSON.parse(read('../public/art/riley-phase3-retry.json'));
 assert.equal(clip.frames.length,17);assert.equal(clip.durations.reduce((a,b)=>a+b),1230);
 assert.ok(Math.min(...clip.durations)>=50);
 assert.ok(read('../src/gameplay/SeaCaptainArt.ts').includes('stance === "FourSword" || stance === "Entropy"'));
 assert.ok(read('../src/gameplay/SeaRileyAttacks.ts').includes('"phase3-retry"'));
});
