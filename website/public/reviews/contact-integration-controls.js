// Isolated integration harness. All card data and effects originate in live data/ui sources.
const panel = document.createElement('section');
panel.style.cssText='position:fixed;top:0;left:0;right:0;z-index:99999;background:#172735f5;color:#e2e8f0;padding:8px;font:12px monospace;pointer-events:auto';
panel.innerHTML=`<strong>RILEY · REAL-CARD CONTACT REVIEW · separate save · live game unchanged</strong><div style="display:flex;flex-wrap:wrap;gap:5px;margin:6px 0"><select id="stance"><option>FourSword</option><option>FistBlade</option><option>Entropy</option></select><select id="card"></select><label>Block <input id="block" type="number" value="0" min="0" style="width:60px;max-width:100%"></label><button id="load">Load battle</button><button id="play">Play real card</button><button id="slow">¼ speed: off</button><a href="reviews/riley-contact/" style="color:#81e6d9">Old vs new / timing table</a></div><output id="state"></output><details><summary>Contact measurements / limitations</summary><pre id="events" style="max-height:140px;overflow:auto;white-space:pre-wrap"></pre><p>33/17/17 approved frames; 1320/680/1000 ms. All frames ≥40 ms. No art or scale changes. Real resolver suspended between hits; overflow and trailing effects finish at last contact. Early card setup effects still need a full audit. Area hits currently resolve in target order, not simultaneously. Review only; not release-ready.</p></details>`;
document.getElementById('hud-root').append(panel);
const cards=[...RILEY_STARTER,...RILEY_POOL].filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i && (c.dmg>0||c.scaleWithClarity||c.consumeClarityForDamage||c.consumeClarityMinForDamage));
cards.forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.name;panel.querySelector('#card').append(o);});
let history=[],started=0,slow=false;
window.contactReviewRecord=(index,final)=>{const scene=window.game.scene.getScenes(true)[0];history.push({contact:index+1,final,ms:Math.round(scene.time.now-started),hp:G.combat.enemies.map(e=>e.hp),block:G.combat.enemies.map(e=>e.block),clarity:G.player.clarity,hand:G.deck.hand.length,unlocked:!scene.playerBody?.getData('clarityAttackPlaying')});};
window.setupContactReview=(stance='FourSword',cardId='rff',block=0,hp=200)=>{
 const scene=window.game?.scene.getScenes(true)[0];
 scene?.playerBody?.getData('contactReviewCancel')?.();
 startGame('Riley');enterCombatFull({name:'Review target',hp,count:2,atk:0,tag:'review'},'common');
 G.player.stance=stance;G.player.clarity=2;G.combat.energy=99;
 const card=cards.find(c=>c.id===cardId);if(!card)throw Error('Unknown review card '+cardId);
 G.deck.hand=[{...card},{...card}];G.combat.enemies.forEach(e=>e.block=block);
 panel.querySelector('#stance').value=stance;panel.querySelector('#card').value=cardId;panel.querySelector('#block').value=block;
 history=[];render();return true;
};
window.playContactReview=()=>{if(!G?.combat||G.combat.over||!G.deck.hand.length)return false;const scene=window.game.scene.getScenes(true)[0];if(scene.playerBody?.getData('clarityAttackPlaying'))return false;started=scene.time.now;playCard(0,G.combat.enemies.find(e=>e.alive));return true;};
window.playtest=()=>{const s=window.game?.scene.getScenes(true)[0],p=s?.playerBody;return {reviewOnly:true,stance:G?.player.stance,hp:G?.combat?.enemies.map(e=>e.hp),block:G?.combat?.enemies.map(e=>e.block),energy:G?.combat?.energy,hand:G?.deck?.hand.length,busy:!!p?.getData('clarityAttackPlaying'),attack:p?.getData('rileyAttack'),scale:p?.scaleX,feetY:p?.y,history,errors:window.gameErrors.getErrors()};};
panel.querySelector('#load').onclick=()=>window.setupContactReview(panel.querySelector('#stance').value,panel.querySelector('#card').value,Number(panel.querySelector('#block').value));
panel.querySelector('#play').onclick=window.playContactReview;
panel.querySelector('#slow').onclick=e=>{slow=!slow;const s=window.game.scene.getScenes(true)[0];s.time.timeScale=slow?.25:1;s.anims.globalTimeScale=slow?.25:1;s.tweens.timeScale=slow?.25:1;e.target.textContent='¼ speed: '+(slow?'on':'off');};
setInterval(()=>{const s=window.playtest();panel.querySelector('#state').textContent=`${s.busy?'INPUT LOCKED':'INPUT READY'} · HP ${s.hp?.join(' / ')} · Block ${s.block?.join(' / ')} · Hand ${s.hand} · Scale ${s.scale} · ${s.attack?.active?'return/attack':'home'}`;panel.querySelector('#events').textContent=JSON.stringify(history,null,2);},50);
window.setupContactReview();

// Deterministic return-home regression: same approved sprite and isolated attack module.
window.checkRileyReturn = async (stance = 'FourSword', chain = false) => {
 window.setupContactReview(stance, 'rps2', 0, 999);
 const scene = window.game.scene.getScenes(true)[0], body = scene.playerBody;
 const home = {x:body.x,y:body.y,scaleX:body.scaleX,scaleY:body.scaleY};
 const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
 const completed = [];
 let chained = false;
 const launch = () => window.playContactReviewAttack(scene,body,stance,0,(_index,final)=>{
   if(final && chain && !chained){chained=true;queueMicrotask(launch);}
 });
 if(!launch()) throw Error('Attack did not start');
 for(let i=0;i<160;i++){
   await wait(25);
   const attack = body.getData('rileyAttack');
   if(!body.active) throw Error('Riley body destroyed');
   if(!attack?.active){completed.push({x:body.x,y:body.y,scaleX:body.scaleX,scaleY:body.scaleY});break;}
 }
 const end = completed[0];
 const result = {stance,chain,chained,home,end,pass:!!end && (!chain || chained) && Object.keys(home).every(k=>home[k]===end[k])};
 window.rileyReturnResults = [...(window.rileyReturnResults || []),result];
 return result;
};
const returnCheck = document.createElement('button');
returnCheck.textContent = 'Check all stance returns';
returnCheck.onclick = async () => {
 returnCheck.disabled=true; returnCheck.textContent='Checking returns…';
 try { window.rileyReturnResults=[];
 for(const stance of ['FourSword','FistBlade','Entropy']) for(const chain of [false,true]) await window.checkRileyReturn(stance,chain);
 const passed=window.rileyReturnResults.filter(r=>r.pass).length;
 returnCheck.textContent=`Return checks: ${passed}/6 passed`;
 } catch(e) {returnCheck.textContent='Return check failed: '+e.message;} finally {returnCheck.disabled=false;}
};
panel.querySelector('#slow').after(returnCheck);
