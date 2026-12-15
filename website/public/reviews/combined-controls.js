// Review-only battle setup: never loaded by the live entry point.
window.setupRileyReview = (stance = 'FourSword', blocked = false, targetIndex = 1, cardId = 'rps2') => {
  const scene = window.game?.scene.getScenes(true)[0];
  if (scene?.playerBody?.getData('clarityAttackPlaying')) return false;
  startGame('Riley');
  enterCombatFull({name:'Review target', hp:200, count:2, atk:0, tag:'review'}, 'common');
  G.player.stance = stance;
  G.player.clarity = 2;
  G.combat.energy = 99;
  G.deck.hand = [{...RILEY_POOL.find(c => c.id === cardId)}];
  G.combat.enemies.forEach(e => { e.block = blocked ? 999 : 0; });
  window.rileyReviewSelection = {stance, blocked, targetIndex, cardId};
  render();
  window.rileyReviewTimeline = [];
  return true;
};
window.playRileyReview = () => {
  if (!G?.combat || !G.deck.hand.length) return false;
  playCard(0, G.combat.enemies[window.rileyReviewSelection?.targetIndex ?? 1]);
  return true;
};
window.rileyPhase2State = () => {
  const sprite = window.game?.scene.getScenes(true)[0]?.playerBody;
  return {selection:window.rileyReviewSelection, hp:G?.combat?.enemies.map(e=>e.hp), block:G?.combat?.enemies.map(e=>e.block), energy:G?.combat?.energy,
    hand:G?.deck?.hand.length, stance:G?.player?.stance, attack:sprite?.getData('rileyAttack'), busy:!!sprite?.getData('clarityAttackPlaying'),
    scale:sprite?.scaleX, feetY:sprite?.y, swords:sprite?.getData('swords'), fourCount:sprite?.getData('clarityAttackCount')||0, fistCount:sprite?.getData('fistAttackCount')||0};
};

window.setupBranchPhase4=(name="Solar Flare",zero=true)=>{
 const scene=window.game?.scene.getScenes(true)[0];
 if(scene?.playerBody?.getData('clarityAttackPlaying'))return false;
 const card=[...BRANCH_STARTER,...BRANCH_POOL].find(c=>c.name===name);
 if(!card)throw Error('Unknown review card: '+name);
 startGame('Branch');
 enterCombatFull({name:'Review target',hp:9999,count:2,atk:0,tag:'review'},'common');
 G.combat.energy=99;G.player.hp=zero?G.player.maxHp:Math.max(1,G.player.maxHp-30);
 G.player.enflame=zero?0:10;
 G.combat.enemies.forEach(e=>{e.block=0;e.enflame=zero?0:10;});
 G.deck.hand=[{...card}];
 window.branchPhase4Selection={name,zero};render();return true;
};
window.playBranchPhase4=()=>{if(!G?.combat||!G.deck.hand.length)return false;playCard(0,G.combat.enemies[1]);return true;};
window.branchPhase4State=()=>{
 const sprite=window.game?.scene.getScenes(true)[0]?.playerBody;
 return {selection:window.branchPhase4Selection,clip:sprite?.getData('approvedClip'),animation:sprite?.anims.currentAnim?.key,frame:sprite?.anims.currentFrame?.index,busy:!!sprite?.getData('clarityAttackPlaying'),hp:G?.player?.hp,energy:G?.combat?.energy,block:G?.player?.block,hand:G?.deck?.hand.length,history:window.branchAnimationState?.().history.slice(-4)};
};

const root=document.getElementById('hud-root');
const panel=document.createElement('section');
panel.style.cssText='position:fixed;top:0;left:0;right:0;z-index:99999;background:#172735f5;color:#e2e8f0;padding:8px;font:12px system-ui;pointer-events:auto';
panel.innerHTML=`<strong>COMBINED ISOLATED REVIEW · Live gameplay & live saves untouched</strong><div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"><select id="combined-case" style="max-width:100%"></select><button id="combined-load">Load case</button><button id="combined-play">Play card</button><button id="combined-slow">¼ speed: off</button><a href="riley-phase3-retry.html" target="_blank" style="color:#81e6d9">Accepted Entropy clip (separate playback)</a></div><div id="combined-state">Loading…</div>`;
root.append(panel);
const cases=[['Riley · Four Sword / target 2','riley','FourSword',false,1,'rps2'],['Riley · Fully blocked / target 2','riley','FourSword',true,1,'rps2'],['Riley · Fist Blade / target 2','riley','FistBlade',false,1,'rps2'],['Riley · Multi-hit / target 1','riley','FourSword',false,0,'rff'],['Riley · Clarity / target 2','riley','FourSword',false,1,'rfso'],...[...window.branchPhase4Assignments.cast,...Object.keys(window.branchPhase4Assignments.support),'Phoenix Straight','Twin Strike','Hot Hand'].map(name=>['Branch · '+name,'branch',name])];
const select=panel.querySelector('select');
cases.forEach((c,i)=>{const o=document.createElement('option');o.value=i;o.textContent=c[0];select.append(o);});
let active='riley',slow=false;
window.setupCombinedReview=(index=Number(select.value))=>{
 const sprite=window.game?.scene.getScenes(true)[0]?.playerBody;
 if(sprite?.getData('clarityAttackPlaying'))return false;
 const c=cases[index];if(!c)return false;select.value=index;active=c[1];
 return active==='riley'?window.setupRileyReview(...c.slice(2)):window.setupBranchPhase4(c[2],true);
};
window.playCombinedReview=()=>active==='riley'?window.playRileyReview():window.playBranchPhase4();
window.combinedReviewState=()=>({reviewOnly:true,active,riley:window.rileyPhase2State(),branch:window.branchPhase4State(),errors:window.combinedReviewErrors||[]});
window.playtest=window.combinedReviewState;
panel.querySelector('#combined-load').onclick=()=>window.setupCombinedReview();
panel.querySelector('#combined-play').onclick=()=>window.playCombinedReview();
panel.querySelector('#combined-slow').onclick=e=>{slow=!slow;const scene=window.game.scene.getScenes(true)[0];scene.time.timeScale=slow?.25:1;scene.anims.globalTimeScale=slow?.25:1;scene.tweens.timeScale=slow?.25:1;e.target.textContent='¼ speed: '+(slow?'on':'off');};
setInterval(()=>{const s=window.combinedReviewState(),v=s.active==='riley'?s.riley:s.branch;panel.querySelector('#combined-state').textContent=cases[Number(select.value)][0]+' · '+(v.busy?'PLAYING':'READY')+' · HP '+(s.riley.hp||[]).join(' / ')+' · '+(v.clip||v.attack?.stance||'idle');},50);
window.setupCombinedReview(0);
