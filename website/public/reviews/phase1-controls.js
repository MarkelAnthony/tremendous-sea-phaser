// Phase 1 isolated test controls; no live save is used.
const panel=document.createElement('section');
panel.style.cssText='position:relative;z-index:10;background:#172735;color:#e2e8f0;padding:10px;font:12px Arial;pointer-events:auto;box-sizing:border-box;max-height:180px;overflow:auto';
panel.innerHTML=`<strong>${location.pathname.includes('baseline')?'CURRENT LIVE BASELINE':'PHASE 1 DRAFT — NOT RELEASE READY'}</strong><div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0"><select id="captain"><option>Riley</option><option>Branch</option></select><select id="stance"><option>FourSword</option><option>FistBlade</option><option>Entropy</option></select><select id="card" style="max-width:100%"></select><label>Block <input id="block" type="number" value="0" style="width:55px"></label><button id="load">Load battle</button><button id="play">Play card</button><button id="slow">¼ speed: off</button></div><output id="state"></output><details><summary>Contact log</summary><pre id="events" style="white-space:pre-wrap"></pre></details>`;
document.body.prepend(panel);
// Reserve real layout space rather than covering targets with fixed controls.
const app=document.getElementById('app');app.style.height='max(600px, calc(100vh - 180px))';app.style.marginTop='0';
let history=[],started=0,slow=false,playbackMs=0,previousSceneMs=0;
// Report animation time, not wall-clock time, including quarter-speed playback.
const reviewClockScene=window.game.scene.getScenes(true)[0];
reviewClockScene.events.on('update',()=>{const now=reviewClockScene.time.now;if(started)playbackMs+=(now-previousSceneMs)*reviewClockScene.time.timeScale;previousSceneMs=now;});
const cards=()=>panel.querySelector('#captain').value==='Branch'?[...BRANCH_STARTER,...BRANCH_POOL]:[...RILEY_STARTER,...RILEY_POOL];
function fill(){const select=panel.querySelector('#card');select.replaceChildren();cards().filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i).forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.name;select.append(o);});}
fill();panel.querySelector('#captain').onchange=fill;
window.contactReviewRecord=(index,final)=>{const scene=window.game.scene.getScenes(true)[0];history.push({contact:index+1,final,ms:Math.round(playbackMs),hp:G.combat.enemies.map(e=>e.hp),block:G.combat.enemies.map(e=>e.block),statuses:G.combat.enemies.map(e=>({...e.status})),unlocked:!scene.playerBody?.getData('clarityAttackPlaying')});};
window.setupPhase1=(captain='Riley',stance='FourSword',cardId=null,block=0,hp=200)=>{
 window.game?.scene.getScenes(true)[0]?.playerBody?.getData('contactReviewCancel')?.();
 window.game?.scene.getScenes(true)[0]?.playerBody?.getData("phase1BranchCancel")?.();
 panel.querySelector('#captain').value=captain;fill();
 startGame(captain);enterCombatFull({name:'Review target',hp,count:3,atk:0,tag:'review'},'common');
 if(captain==='Riley'){G.player.stance=stance;G.player.clarity=2;}
 G.combat.energy=99;const card=cards().find(c=>c.id===cardId)||cards().find(c=>c.dmg>0);
 G.deck.hand=[{...card},{...card}];G.combat.enemies.forEach(e=>e.block=block);
 panel.querySelector('#stance').value=stance;panel.querySelector('#card').value=card.id;history=[];render();return card;
};
window.playPhase1=()=>{if(!G?.combat||G.combat.over||!G.deck.hand.length)return false;const scene=window.game.scene.getScenes(true)[0];if(scene.playerBody?.getData('clarityAttackPlaying'))return false;started=scene.time.now;playbackMs=0;previousSceneMs=scene.time.now;playCard(0,G.combat.enemies.find(e=>e.alive));return true;};
window.playtest=()=>{const s=window.game?.scene.getScenes(true)[0],p=s?.playerBody;return {reviewOnly:true,slow,playbackMs:Math.round(playbackMs),captain:G?.captainKey,stance:G?.player.stance,hp:G?.combat?.enemies.map(e=>e.hp),block:G?.combat?.enemies.map(e=>e.block),energy:G?.combat?.energy,hand:G?.deck?.hand.length,busy:!!p?.getData('clarityAttackPlaying'),attack:p?.getData('rileyAttack'),branch:p?.getData('phase1BranchContact'),scale:p?.scaleX,feetY:p?.y,history,errors:window.gameErrors.getErrors()};};
panel.querySelector('#load').onclick=()=>window.setupPhase1(panel.querySelector('#captain').value,panel.querySelector('#stance').value,panel.querySelector('#card').value,Number(panel.querySelector('#block').value));
panel.querySelector('#play').onclick=window.playPhase1;
window.setPhase1Slow=value=>{slow=value;const s=window.game.scene.getScenes(true)[0];s.time.timeScale=slow?.25:1;s.anims.globalTimeScale=slow?.25:1;s.tweens.timeScale=slow?.25:1;panel.querySelector('#slow').textContent='¼ speed: '+(slow?'on':'off');};
panel.querySelector('#slow').onclick=()=>window.setPhase1Slow(!slow);
setInterval(()=>{const s=window.playtest();panel.querySelector('#state').textContent=`${s.busy?'INPUT LOCKED':'INPUT READY'} · HP ${s.hp?.join(' / ')} · Block ${s.block?.join(' / ')} · Scale ${s.scale}`;panel.querySelector('#events').textContent=JSON.stringify(history,null,2);},50);
window.setupPhase1();
// Deterministic local regression. Run in the review frame, not the live game.
window.runPhase1Checks=async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const results=[];
 const cases=[
 ['Riley','FourSword','rff',0,999],['Riley','FourSword','rps2',999,999],
 ['Riley','FistBlade','rps2',0,999],['Riley','Entropy','rps2',0,999],
 ['Riley','FourSword','rtb',0,999],['Riley','FourSword','rme5',0,999],
 ['Riley','FourSword','rps2',0,1],['Branch','FourSword','bwh',0,999],
 ['Branch','FourSword','bfe',0,999],['Branch','FourSword','bme6',0,999],
 ];
 for(const args of cases){
  window.setupPhase1(...args);await wait(200);
  const p=window.game.scene.getScenes(true)[0].playerBody;
  const home={x:p.x,y:p.y,scale:p.scaleX};
  window.playPhase1();const before=G.combat.enemies.map(e=>e.hp);
  const noEarlyDamage=before.every(v=>v===args[4]);
  await wait(args[0]==='Branch'?3600:1300);
  const s=window.playtest();
  results.push({args,noEarlyDamage,hp:s.hp,history:s.history.map(h=>({ms:h.ms,hp:h.hp,block:h.block,unlocked:h.unlocked})),homeRestored:p.x===home.x&&p.y===home.y&&p.scaleX===home.scale,errors:s.errors});
 }
 window.phase1Checks=results;return results;
};
