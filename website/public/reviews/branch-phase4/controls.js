// Review only. No live entry point loads this file.
const root = document.getElementById('hud-root');
const panel = document.createElement('section');
panel.style.cssText='position:absolute;top:4px;left:2%;width:96%;z-index:9999;background:#172735ee;color:#e2e8f0;padding:8px;box-sizing:border-box;font:13px system-ui;pointer-events:auto';
panel.innerHTML='<strong>PHASE 4 · ISOLATED REVIEW · Live game unchanged</strong><div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"><select id="branch-card" style="max-width:100%"></select><button id="branch-setup">Load card</button><button id="branch-play">Play card</button><button id="branch-slow">Slow motion: off</button><label><input id="branch-zero" type="checkbox"> Zero heat / full HP</label><a href="branch-phase4-review.html" style="color:#81e6d9">Full audit & timings</a></div><div id="branch-state"></div>';
root.append(panel);
const assignments=window.branchPhase4Assignments;
const names=[...assignments.cast,...Object.keys(assignments.support),'Phoenix Straight','Twin Strike','Hot Hand','Scorch Kick','Wildfire Haymaker',"Branch's Fury",'Wraithfire Bolt','Fireball Candy - Megaton','Fireball Candy - Eviscerate'];
const select=panel.querySelector('select');
names.forEach(name=>{const option=document.createElement('option');option.value=name;option.textContent=name+' → '+(assignments.support[name]||(assignments.cast.includes(name)?'fire/cast':['Phoenix Straight','Twin Strike','Hot Hand'].includes(name)?'jab':'existing approved clip'));select.append(option);});
window.setupBranchPhase4=(name=select.value,zero=true)=>{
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
panel.querySelector('#branch-setup').onclick=()=>window.setupBranchPhase4(select.value,panel.querySelector('#branch-zero').checked);
panel.querySelector('#branch-play').onclick=()=>window.playBranchPhase4();
let slow=false;
panel.querySelector('#branch-slow').onclick=e=>{slow=!slow;const scene=window.game.scene.getScenes(true)[0];scene.time.timeScale=slow?.25:1;scene.anims.globalTimeScale=slow?.25:1;scene.tweens.timeScale=slow?.25:1;e.target.textContent='Slow motion: '+(slow?'on (¼ speed)':'off');};
setInterval(()=>{const s=window.branchPhase4State();panel.querySelector('#branch-state').textContent=`${s.selection?.name||'Choose a card, then Load card'} · ${s.busy?'PLAYING':'READY'} · ${s.clip||'—'} · frame ${s.frame||'—'} · HP ${s.hp??'—'} · energy ${s.energy??'—'} · block ${s.block??'—'}`;},40);
