import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
test('live UI matches tested combined rules while keeping live saves',()=>{
 const live=read('../public/legacy/ui.js');
 const review=read('../public/reviews/combined-ui.js').replace('tremendousSeaCombinedAnimationReviewSave','tremendousSeaSave');
 assert.equal(live,review);
});
test('accepted Entropy retry retains every frame and timing',()=>{
 const clip=JSON.parse(read('../public/art/riley-phase3-retry.json'));
 assert.equal(clip.frames.length,17);assert.equal(clip.durations.reduce((a,b)=>a+b),1230);
 assert.ok(Math.min(...clip.durations)>=50);
 assert.ok(read('../src/gameplay/SeaCaptainArt.ts').includes('stance === "FourSword" || stance === "Entropy"'));
 assert.ok(read('../src/gameplay/SeaRileyAttacks.ts').includes('"phase3-retry"'));
});
