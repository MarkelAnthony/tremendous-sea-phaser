// Isolated Phase 2 controls. This file is never loaded by startSea.
const allRileyCards = [...RILEY_STARTER, ...RILEY_POOL];
const attackCard = c => !!(c.name === 'Fraying Edge' || c.dmg > 0 || c.scaleWithClarity || c.consumeClarityForDamage > 0 || c.consumeClarityMinForDamage > 0);
function assignment(c) {
  if (attackCard(c)) return 'Current stance attack · approved Phase 1 contacts' + (c.name === 'Fraying Edge' ? ' · Bleed only at final contact' : '');
  if (c.repeatLastCard) return 'Current stance idle cue; repeated card retains its own routing';
  if (c.embraceChaos) return 'Entropy entry · 850 ms';
  if (c.stanceSwitchAlways || c.stanceSwitchTo) return 'Destination stance approved idle';
  return 'Current stance approved idle · restart in place';
}
const originalPlayCardPhase2 = playCard;
playCard = function(idx, target, repeated) {
  const card = repeated ? idx : G.deck.hand[idx];
  const sprite = window.game?.scene.getScenes(true)[0]?.playerBody;
  if (!card || sprite?.getData('clarityAttackPlaying') || (!repeated && !affordable(card))) return;
  const before = G.combat?.thisTurnCardNames.length;
  window.phase2PlayingCard = true;
  try { originalPlayCardPhase2(idx, target, repeated); }
  finally { window.phase2PlayingCard = false; }
  if (!attackCard(card) && G.captainKey === 'Riley' && (repeated || G.combat?.thisTurnCardNames.length !== before)) window.phase2IdleCue(G.player.stance);
};
const panel = document.createElement('section');
panel.style.cssText='position:relative;z-index:10;background:#172735;color:#e2e8f0;padding:12px;font:13px Arial;box-sizing:border-box;max-height:230px;overflow:auto';
panel.innerHTML=`<strong>PHASE 2 · ISOLATED LOCAL DRAFT · Live game unchanged</strong><div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0"><select id="p2stance"><option>FourSword</option><option>FistBlade</option><option>Entropy</option></select><select id="p2card" style="max-width:100%"></select><button id="p2load">Load card</button><button id="p2play">Play card</button><button id="p2slow">¼ speed: off</button></div><output id="p2state"></output><details><summary>Full card → animation list (66 entries)</summary><table><thead><tr><th align="left">Card / ID</th><th align="left">Review animation</th></tr></thead><tbody id="p2list"></tbody></table></details><details><summary>Entropy entry frame selection</summary>Source frames 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33. Each holds 50 ms; 850 ms total. Original pixels and anchor, no resizing.</details><details><summary>Entropy attack: all 17 original frames</summary><p>Review only: intentional merge into one large sword is retained. Source frames are shown unchanged; no polish has been applied.</p><div id="p2sheet" style="display:flex;flex-wrap:wrap;gap:4px"></div></details>`;
document.body.prepend(panel);
const app=document.getElementById('app');app.style.height='max(600px, calc(100vh - 230px))';app.style.marginTop='0';
const select=panel.querySelector('#p2card');
allRileyCards.forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=`${c.name} (${c.id})`;select.append(o);const row=document.createElement('tr');const a=document.createElement('td'),b=document.createElement('td');a.textContent=`${c.name} · ${c.id}`;b.textContent=assignment(c);a.style.padding=b.style.padding='4px 10px';row.append(a,b);panel.querySelector('#p2list').append(row);});
window.phase2Assignments=allRileyCards.map(c=>({id:c.id,name:c.name,clip:assignment(c)}));
let slow=false;
panel.querySelector('#p2slow').onclick=()=>{slow=!slow;const scene=window.game.scene.getScenes(true)[0];scene.time.timeScale=slow?.25:1;scene.anims.globalTimeScale=slow?.25:1;panel.querySelector('#p2slow').textContent=`¼ speed: ${slow?'on':'off'}`;};
window.setupRileyPhase2=(stance='FourSword',cardId='rgu1',block=0)=>{
 const scene=window.game.scene.getScenes(true)[0];
 if(scene.playerBody?.getData('clarityAttackPlaying'))return false;
 scene.playerBody?.getData('contactReviewCancel')?.();
 startGame('Riley');enterCombatFull({name:'Review target',hp:500,count:3,atk:0,tag:'review'},'common');
 G.player.stance=stance;G.player.clarity=8;G.combat.energy=99;
 const card=allRileyCards.find(c=>c.id===cardId);if(!card)throw Error('Unknown review card');
 G.deck.hand=[{...card}];G.combat.enemies.forEach(e=>e.block=block);
 panel.querySelector('#p2stance').value=stance;select.value=cardId;render();
 window.phase2IdleCue(stance);scene.playerBody?.setData('phase2Cue','Ready');return true;
};
window.playRileyPhase2=()=>playCard(0,G.combat.enemies[1]);
window.rileyPhase2State=()=>{const s=window.game?.scene.getScenes(true)[0]?.playerBody;return {stance:G?.player?.stance,hp:G?.combat?.enemies.map(e=>e.hp),bleed:G?.combat?.enemies.map(e=>e.status.bleed),block:G?.player?.block,hand:G?.deck?.hand.length,scale:s?.scaleX,feetY:s?.y,swords:s?.getData('swords'),busy:!!s?.getData('clarityAttackPlaying'),cue:s?.getData('phase2Cue'),cueCount:s?.getData('phase2CueCount'),attack:s?.getData('rileyAttack'),animation:s?.anims.currentAnim?.key,errors:window.gameErrors.getErrors()};};
window.playtest=window.rileyPhase2State;
panel.querySelector('#p2load').onclick=()=>window.setupRileyPhase2(panel.querySelector('#p2stance').value,select.value);
panel.querySelector('#p2play').onclick=window.playRileyPhase2;
panel.querySelector('#p2state').style.cssText='display:block;overflow-wrap:anywhere';
setInterval(()=>{const s=window.rileyPhase2State();panel.querySelector('#p2state').textContent=`${s.busy?'ANIMATING':'READY'} · ${s.stance} · ${s.cue} · scale ${s.scale} · deck anchor ${s.feetY} · enemy HP ${s.hp?.join(' / ')} · errors ${s.errors.length}`;},100);
fetch(new URL('art/riley-phase3-retry.json',document.baseURI)).then(r=>r.json()).then(clip=>clip.frames.forEach((src,i)=>{const f=document.createElement('figure');f.style.margin='0';const image=document.createElement('img');image.src=new URL(src,document.baseURI).href;image.width=128;image.height=128;image.style.imageRendering='pixelated';const cap=document.createElement('figcaption');cap.textContent=`Frame ${i+1}`;f.append(image,cap);panel.querySelector('#p2sheet').append(f);}));
window.setupRileyPhase2();
