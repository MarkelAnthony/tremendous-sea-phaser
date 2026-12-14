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
const panel = document.createElement('div');
panel.style.cssText='position:fixed;top:36px;left:10px;z-index:9999;background:#172735eb;color:#e2e8f0;padding:8px;max-width:94vw;font:12px sans-serif;border:1px solid #527584';
panel.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:6px"><button data-case="four">Four Sword → target 2</button><button data-case="blocked">Fully blocked → target 2</button><button data-case="fist">Fist Blade → target 2</button><button data-case="multi">Four-hit card → target 1</button><button data-case="clarity">Clarity damage → target 2</button><button data-case="entropy">Entropy idle only</button><button id="review-play">Play card</button></div><div id="review-state" style="margin-top:6px"></div>';
document.body.append(panel);
const cases = {four:['FourSword',false,1,'rps2'], blocked:['FourSword',true,1,'rps2'], fist:['FistBlade',false,1,'rps2'], multi:['FourSword',false,0,'rff'], clarity:['FourSword',false,1,'rfso'], entropy:['Entropy',false,1,'rme2']};
panel.querySelectorAll('[data-case]').forEach(button => button.onclick=()=>window.setupRileyReview(...cases[button.dataset.case]));
panel.querySelector('#review-play').onclick=()=>window.playRileyReview();
let signature = '';
setInterval(()=>{
  const s=window.rileyPhase2State();
  const text=JSON.stringify({busy:s.busy,frame:s.attack?.frame,hp:s.hp,block:s.block,hand:s.hand,stance:s.stance,target:s.attack?.targetIndex,scale:s.scale,feetY:s.feetY});
  if (text !== signature){signature=text;window.rileyReviewTimeline?.push({at:Math.round(performance.now()),...JSON.parse(text)});}
  panel.querySelector('#review-state').textContent=`${s.busy?'ANIMATING — damage held':'READY'} · HP ${s.hp?.join(' / ')||'—'} · target ${s.selection ? s.selection.targetIndex+1:'—'} · frame ${s.attack?.frame||'—'} · scale ${s.scale||'—'}`;
},25);
