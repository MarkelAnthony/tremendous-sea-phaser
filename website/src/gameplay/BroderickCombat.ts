import Phaser from 'phaser';
import { assetUrl } from '../pixellab/templateAssetPaths';
import { BRODERICK_CLIPS, type BroderickClip, type BroderickClipCfg } from './BroderickClipConfig';

type Battle = Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite };
type Card = { name: string; loadBullet?: string; consumesBullets?: number; autoLoadIfEmpty?: string; fullMoonSweep?: boolean; isClaw?: boolean; block?: number; dmg?: number };
const g = window as unknown as Record<string, unknown>;
let resolving = false;
let serial = 0;
const history: { clip: string; event: string; time: number }[] = [];
function record(clip: string, event: string): void { history.push({clip,event,time:Math.round(performance.now())}); if(history.length>100)history.shift(); }
function current(): {scene: Battle; sprite: Phaser.GameObjects.Sprite} | null {
  const scene = (g.game as Phaser.Game | undefined)?.scene.getScenes(true)[0] as Battle | undefined;
  const sprite = scene?.playerBody;
  return scene && sprite?.active && sprite.getData('captain') === 'Broderick' ? {scene,sprite} : null;
}
export function preloadBroderickCombat(scene: Phaser.Scene): void {
  scene.load.audio('broderick-roar',assetUrl('audio','7c0c476b-312d-4fde-9fc2-fef893896a1b','broderick-full-moon-transformation-roar.wav'));
  for (const [clip, cfg] of Object.entries(BRODERICK_CLIPS)) scene.load.spritesheet(`broderick-${clip}`,new URL(`art/broderick/${clip}.png`,document.baseURI).href,{frameWidth:(cfg as BroderickClipCfg).width??cfg.size,frameHeight:cfg.size});
}
function animation(scene: Phaser.Scene, clip: BroderickClip, duration: number, repeat = 0): string {
  const cfg = BRODERICK_CLIPS[clip] as BroderickClipCfg, key = `broderick-action-${clip}-${duration}`;
  if(!scene.anims.exists(key)){
    const frames=scene.anims.generateFrameNumbers(`broderick-${clip}`,{start:0,end:cfg.frames-1});
    // Hand-timed clips keep their exact per-frame durations at their native length.
    if(cfg.durations&&duration===cfg.duration)frames.forEach((f,i)=>{f.duration=cfg.durations![i];});
    scene.anims.create({key,frames,frameRate:cfg.frames*1000/duration,repeat});
  }
  return key;
}
export function broderickIdle(sprite: Phaser.GameObjects.Sprite): void {
  const moon=!!sprite.getData('fullMoonArt');
  sprite.play(moon?animation(sprite.scene,'moon-idle',1800,-1):'broderick-normal-idle');
}
function play(clip: BroderickClip, apply: () => void = () => {}, quick = false, targetIdx = -1, bulletType = 'Plain'): boolean {
  const active=current(); if(!active)return false;
  const {scene,sprite}=active;
  if(sprite.getData('broderickBusy'))return false;
  const cfg=BRODERICK_CLIPS[clip] as BroderickClipCfg, duration=quick?340:cfg.duration;
  const target=targetPoint(scene,targetIdx), bullet=bulletType;
  if(cfg.width)sprite.setOrigin(61.5/cfg.width,122/128);
  const token=++serial; sprite.setData('broderickBusy',true).setData('clarityAttackPlaying',true).setData('broderickClip',quick?'quick-reload':clip);
  sprite.anims.stop(); sprite.play(animation(scene,clip,duration)); record(quick?'quick-reload':clip,'start');
  const homeX=sprite.x;
  const rear=scene.add.graphics(),front=scene.add.graphics(),fx=scene.add.graphics().setDepth(1000);
  if(sprite.parentContainer){const p=sprite.parentContainer;p.addAt(rear,p.getIndex(sprite));p.add(front);}else{rear.setDepth(sprite.depth-1);front.setDepth(sprite.depth+1);}
  let elapsed=0,applied=false,finished=false;
  const contact=()=>{if(applied)return;applied=true;record(clip,'contact');resolving=true;sprite.setData('clarityAttackPlaying',false);try{apply();}finally{resolving=false;if(sprite.active)sprite.setData('clarityAttackPlaying',true);}};
  let gone=false;
  const finish=()=>{if(finished)return;finished=true;scene.events.off(Phaser.Scenes.Events.UPDATE,tick);
    // If the battle is being torn down (e.g. the last enemy just died), never touch the dying sprite;
    // clean up our effect layers on the next frame instead of mid-teardown.
    if(gone||!sprite.active||!sprite.anims){const cleanup=()=>{rear.destroy();front.destroy();fx.destroy();};if(scene.sys?.isActive())scene.time.delayedCall(0,cleanup);else cleanup();record(clip,'complete');return;}
    rear.destroy();front.destroy();fx.destroy();if(sprite.active){if(cfg.width)sprite.setOrigin(61.5/128,122/128);sprite.setX(homeX).setData('broderickBusy',false).setData('clarityAttackPlaying',false);broderickIdle(sprite);}record(clip,'complete');};
  const tick=(_time:number,delta:number)=>{
    if(!sprite.active){finish();return;}elapsed+=delta;
    const p=Math.min(1,elapsed/duration), peak=cfg.contact;
    rear.clear();front.clear();fx.clear();
    const moon=!!sprite.getData('fullMoonArt'), height=moon?220:130;
    if(clip==='block'||clip==='moon-block'){
      const strength=Math.max(0,1-Math.abs(p-.5)*2), color=moon?0xf5bddf:0xcadfff;
      rear.fillStyle(color,.26*strength);rear.fillEllipse(homeX,sprite.y-height*.5,100*strength,height*1.2);
      rear.lineStyle(3,color,strength);rear.strokeEllipse(homeX,sprite.y-height*.5,100*strength,height*1.15);
      for(let i=0;i<12;i++){const a=i*Math.PI/6;rear.fillStyle(i%2?0xffffff:color,strength);rear.fillRect(Math.round(homeX+Math.cos(a)*60*strength),Math.round(sprite.y-height*.5+Math.sin(a)*height*.6),3,3);}
    }
    if(clip==='shot'&&!quick&&cfg.flash!==undefined)drawShot(fx,sprite,target,bullet,elapsed-cfg.flash,elapsed-peak*duration);
    if(clip==='claw'&&!quick&&target)drawSlash(fx,target,elapsed-peak*duration);
    if(['claw','bite','rake'].includes(clip))sprite.setX(homeX+Math.sin(p*Math.PI)*(clip==='rake'?28:16));
    if(p>=peak)contact();
    if(typeof g.freezeBroderickAt === 'number' && p >= g.freezeBroderickAt){g.freezeBroderickAt=undefined;scene.scene.pause();}
    if(p>=1&&token===serial)finish();
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE,tick);
  sprite.once(Phaser.GameObjects.Events.DESTROY,()=>{gone=true;finish();});
  return true;
}
const BULLET_COLORS: Record<string, number> = { Plain: 0xe8c36a, Fire: 0xff8a2a, Magic: 0xb38cff };
function targetPoint(scene: Battle, idx: number): {x:number;y:number}|null {
  const sprites=(scene as unknown as {enemySprites?:Record<number,{container:Phaser.GameObjects.Container}>}).enemySprites;
  const c=idx>=0?sprites?.[idx]?.container:undefined;
  if(!c?.active)return null;
  const m=c.getWorldTransformMatrix();return {x:m.tx,y:m.ty-10};
}
/** World position of a pixel in the sprite's current frame. */
function framePoint(sprite: Phaser.GameObjects.Sprite, fx: number, fy: number): {x:number;y:number} {
  const out=new Phaser.Math.Vector2();
  sprite.getWorldTransformMatrix().transformPoint(fx-sprite.displayOriginX,fy-sprite.displayOriginY,out);
  return {x:out.x,y:out.y};
}
/** Tracer from the muzzle to the target, then a drifting pixel smoke puff. t = ms since the flash. */
function drawShot(gfx: Phaser.GameObjects.Graphics, sprite: Phaser.GameObjects.Sprite, target: {x:number;y:number}|null, bullet: string, t: number, sinceHit: number): void {
  if(t<0)return;
  const muzzle=framePoint(sprite,160,37), color=BULLET_COLORS[bullet]??BULLET_COLORS.Plain;
  const end=target??{x:muzzle.x+360,y:muzzle.y};
  if(t<90){
    const k=t/90, hx=muzzle.x+(end.x-muzzle.x)*k, hy=muzzle.y+(end.y-muzzle.y)*k;
    const tx=muzzle.x+(end.x-muzzle.x)*Math.max(0,k-.35), ty=muzzle.y+(end.y-muzzle.y)*Math.max(0,k-.35);
    gfx.lineStyle(3,color,1).lineBetween(Math.round(tx),Math.round(ty),Math.round(hx),Math.round(hy));
    gfx.fillStyle(0xffffff,1).fillRect(Math.round(hx)-2,Math.round(hy)-2,4,4);
  }
  if(target&&sinceHit>=0&&sinceHit<160){
    const a=1-sinceHit/160, r=6+sinceHit/10;
    gfx.fillStyle(color,a);for(let i=0;i<8;i++){const ang=i*Math.PI/4;gfx.fillRect(Math.round(target.x+Math.cos(ang)*r)-2,Math.round(target.y+Math.sin(ang)*r)-2,4,4);}
    gfx.fillStyle(0xffffff,a).fillRect(Math.round(target.x)-3,Math.round(target.y)-3,6,6);
  }
  if(t>=0&&t<480){
    // Small cluster of pixel smoke rising from the muzzle and fading.
    const a=.75*(1-t/480), m=framePoint(sprite,144,37);
    const puffs:[number,number,number][]=[[0,0,8],[8,-4,7],[3,-9,6],[13,-10,5],[-5,-6,5]];
    for(const [dx,dy,sz] of puffs){
      const grow=Math.round(sz+t/60), x=Math.round(m.x+dx+t/25-grow/2), y=Math.round(m.y+dy-t/20-grow/2);
      gfx.fillStyle(0x6f6a66,a*.6).fillRect(x+1,y+1,grow,grow);
      gfx.fillStyle(bullet==='Magic'?0xe4dcff:0xe9e5dc,a).fillRect(x,y,grow,grow);
    }
  }
}
/** Three diagonal claw marks on the target at contact, outlined so they read on any background. t = ms since contact. */
function drawSlash(gfx: Phaser.GameObjects.Graphics, target: {x:number;y:number}, t: number): void {
  if(t<0||t>300)return;
  const a=t<200?1:1-(t-200)/100, grow=Math.min(1,t/50);
  for(const [w,c] of [[7,0x2a0f12],[3,0xffffff]] as [number,number][]){
    for(let i=-1;i<=1;i++){
      const ox=target.x+i*13, oy=target.y;
      gfx.lineStyle(w,c,a).lineBetween(Math.round(ox+16),Math.round(oy-30),Math.round(ox+16-32*grow),Math.round(oy-30+60*grow));
    }
  }
}
export function transformBroderick(sprite: Phaser.GameObjects.Sprite, swap:()=>void): void {
  const scene=sprite.scene; sprite.setData('broderickBusy',true).setData('clarityAttackPlaying',true);record('transformation','start');
  const rear=scene.add.graphics(), flash=scene.add.graphics(); const parent=sprite.parentContainer;
  if(parent){parent.addAt(rear,parent.getIndex(sprite));parent.add(flash);}else{rear.setDepth(sprite.depth-1);flash.setDepth(sprite.depth+1);}
  let elapsed=0,swapped=false;
  const tick=(_time:number,delta:number)=>{
    if(!sprite.active){scene.events.off(Phaser.Scenes.Events.UPDATE,tick);rear.destroy();flash.destroy();return;}
    elapsed+=delta;rear.clear();flash.clear();
    const a=elapsed<400?elapsed/400:Math.max(0,1-(elapsed-400)/350);
    rear.fillStyle(0xd5eaff,a*.65);rear.fillTriangle(sprite.x-32,sprite.y-430,sprite.x-105,sprite.y,sprite.x+105,sprite.y);rear.fillTriangle(sprite.x+32,sprite.y-430,sprite.x-105,sprite.y,sprite.x+105,sprite.y);
    if(elapsed>300&&elapsed<600){sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);flash.fillStyle(0xf2eeff,Math.max(0,1-Math.abs(elapsed-400)/200));flash.fillEllipse(sprite.x,sprite.y-110,160,270);}else sprite.clearTint();
    if(!swapped&&elapsed>=400){swapped=true;swap();sprite.play(animation(scene,'transform',1100));record('transformation','swap');if(scene.cache.audio.exists('broderick-roar'))scene.sound.play('broderick-roar',{volume:.65});scene.cameras.main.shake(180,.003);}
    if(elapsed>=1500){scene.events.off(Phaser.Scenes.Events.UPDATE,tick);rear.destroy();flash.destroy();sprite.clearTint().setData('broderickBusy',false).setData('clarityAttackPlaying',false);broderickIdle(sprite);record('transformation','complete');}
  };scene.events.on(Phaser.Scenes.Events.UPDATE,tick);
}
g.queueBroderickCard=(card:Card,empty:boolean,resolve:()=>void,targetIdx=-1,bullet='Plain'):boolean=>{
  if(resolving)return false; const state=current();if(!state)return false;
  if(state.sprite.getData('broderickBusy'))return true;
  if(card.fullMoonSweep)return false;
  const moon=!!state.sprite.getData('fullMoonArt');
  const clip:BroderickClip|null=card.loadBullet||(card.consumesBullets&&empty&&card.autoLoadIfEmpty)?'reload':card.consumesBullets?'shot':card.isClaw?(moon?'rake':/bite|maw/i.test(card.name)?'bite':'claw'):card.block?(moon?'moon-block':'block'):null;
  return clip?play(clip,resolve,false,targetIdx,bullet||'Plain'):false;
};
g.broderickQuickReload=()=>{const state=current();if(state&&!state.sprite.getData('fullMoonArt'))play('reload',()=>{},true);};
g.broderickAnimationState=()=>({busy:!!current()?.sprite.getData('broderickBusy'),clip:current()?.sprite.getData('broderickClip'),history:history.slice(-12)});
g.previewBroderickClip=(clip:BroderickClip)=>play(clip);
