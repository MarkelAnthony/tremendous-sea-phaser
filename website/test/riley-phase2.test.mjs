import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../public/reviews/riley-phase2/ui.js', import.meta.url), 'utf8');
const wrapper = source.slice(source.indexOf('function playCard(idx,'), source.indexOf('function resolveCardEffects('));
function fixture({stance='FourSword',blocked=false}={}) {
  const enemy0={hp:100,alive:true}, enemy1={hp:100,alive:true};
  const state={captainKey:'Riley', player:{stance,status:{}}, combat:{enemies:[enemy0,enemy1]}, deck:{hand:[{dmg:8}]}};
  let done, calls=0, resolutions=0, chosen;
  const sprite={getData:()=>false};
  const context={G:state,isRiley:()=>true,affordable:()=>true,window:{game:{scene:{getScenes:()=>[{playerBody:sprite}]}},playSeaRileyDefaultAttack:(_s,_p,_stance,target,cb)=>{calls++;chosen=target;done=cb;return stance!=='Entropy';}},resolveCardEffects:()=>{resolutions++;if(!blocked)enemy1.hp-=8;}};
  vm.createContext(context); vm.runInContext(wrapper,context);
  return {run:()=>context.playCard(0,enemy1),finish:()=>done(),context,get info(){return {calls,resolutions,chosen,hp:enemy1.hp};}};
}
for(const stance of ['FourSword','FistBlade']) test(`${stance}: chosen target and damage deferred`,()=>{
  const f=fixture({stance});f.run();assert.deepEqual(f.info,{calls:1,resolutions:0,chosen:1,hp:100});f.finish();assert.equal(f.info.hp,92);assert.equal(f.info.resolutions,1);
});
test('fully blocked card still animates',()=>{const f=fixture({blocked:true});f.run();assert.equal(f.info.calls,1);assert.equal(f.info.resolutions,0);f.finish();assert.equal(f.info.resolutions,1);assert.equal(f.info.hp,100);});
test('Entropy does not add an attack',()=>{const f=fixture({stance:'Entropy'});f.run();assert.equal(f.info.resolutions,1);});
test('cancelled battle cannot resolve into another combat',()=>{const f=fixture();f.run();f.context.G.combat={enemies:[]};f.finish();assert.equal(f.info.resolutions,0);});
test('Clarity gain and hit loop cannot start duplicate attacks',()=>{
 const gain=source.slice(source.indexOf('function gainClarity('),source.indexOf('function switchStance('));
 assert.equal(gain.includes('playSeaClarityAttack'),false);
 assert.equal((source.match(/playSeaRileyDefaultAttack/g)||[]).length,1);
});
