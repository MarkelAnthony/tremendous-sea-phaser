// Compare complete combat outcomes against the untouched live resolver.
window.runPhase1Parity=async()=>{
 const source=await(await fetch('reviews/pre-phase1-ui.js')).text();
 const start=source.indexOf('function resolveCardEffects('),end=source.indexOf('\nfunction endTurn()',start);
 const baseline=Function('return ('+source.slice(start,end).replace('if (G.captainKey === "Branch") {','if (false) {')+')')();
 const originalRender=render;render=()=>{};
 const results=[];
 try {
 for(const [captain,id] of [['Riley','rff'],['Riley','rtb'],['Riley','rme5'],['Riley','rps2'],['Branch','bwh'],['Branch','bfe'],['Branch','bfcmt'],['Branch','bbf']]){
  for(const hp of [999,1]){
   const run=modern=>{
    window.setupPhase1(captain,'FourSword',id,0,hp);
    G.combat.enemies.forEach(e=>{e.status.enflame=5;e.status.bleed=3;});
    G.player.relics=[{hook:'sugarbloodCrown'},{hook:'cinderglassVial'}];
    const random=Math.random;Math.random=()=>.42;
    try{if(modern){const it=resolveCardEffects(0,G.combat.enemies[0],false);while(!it.next().done){}}else baseline(0,G.combat.enemies[0],false);
    return JSON.stringify({hp:G.player.hp,clarity:G.player.clarity,energy:G.combat.energy,enemies:G.combat.enemies.map(e=>({hp:e.hp,block:e.block,status:e.status,alive:e.alive})),fire:G.player.fireDamageBonus});
    }finally{Math.random=random;}
   };
   const old=run(false),next=run(true);results.push({captain,id,hp,pass:old===next,...(old===next?{}:{old,next})});
  }
 }
 }finally{render=originalRender;}
 window.phase1ParityResults=results;return results;
};
