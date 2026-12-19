import Phaser from 'phaser';
import { assetUrl } from '../pixellab/templateAssetPaths';
import { BRODERICK_CLIPS, type BroderickClip, type BroderickClipCfg } from './BroderickClipConfig';

type Battle = Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite };
type Card = { name: string; loadBullet?: string; consumesBullets?: number; autoLoadIfEmpty?: string; fullMoonSweep?: boolean; isClaw?: boolean; fullMoonBecomesClaw?: boolean; block?: number; dmg?: number; dtype?: string; randomHits?: number };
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
  sprite.setData('shotShook',false);
  const token=++serial; sprite.setData('broderickBusy',true).setData('clarityAttackPlaying',true).setData('broderickClip',quick?'quick-reload':clip);
  sprite.anims.stop(); sprite.play(animation(scene,clip,duration)); record(quick?'quick-reload':clip,'start');
  const homeX=sprite.x;
  // Melee: dash to the enemy (speed lines + afterimages), strike, dash back home.
  const melee=['claw','bite','rake'].includes(clip)&&!quick;
  const parentScale=sprite.parentContainer?sprite.parentContainer.getWorldTransformMatrix().scaleX:1;
  const startWorld=sprite.getWorldTransformMatrix().tx;
  const stop=(clip==='rake'?118:92);
  const dashDX=melee&&target?Math.max(0,(target.x-stop-startWorld)/parentScale):0;
  const contactMs=cfg.contact*duration, outEnd=Math.min(150,contactMs*0.8), backStart=contactMs+130, backEnd=Math.min(duration-10,backStart+170);
  const ghosts:Phaser.GameObjects.Image[]=[];
  if(dashDX>20){for(let i=0;i<3;i++){const gimg=scene.add.image(homeX,sprite.y,sprite.texture.key).setOrigin(sprite.originX,sprite.originY).setScale(sprite.scaleX,sprite.scaleY).setFlipX(sprite.flipX).setTint(0xcfe6ff).setAlpha(0).setVisible(false);
    if(sprite.parentContainer){const pc=sprite.parentContainer;pc.addAt(gimg,pc.getIndex(sprite));}else gimg.setDepth(sprite.depth-1);ghosts.push(gimg);}}
  const trail:number[]=[];
  const rear=scene.add.graphics(),front=scene.add.graphics(),fx=scene.add.graphics().setDepth(1000);
  if(sprite.parentContainer){const p=sprite.parentContainer;p.addAt(rear,p.getIndex(sprite));p.add(front);}else{rear.setDepth(sprite.depth-1);front.setDepth(sprite.depth+1);}
  let elapsed=0,applied=false,finished=false;
  const contact=()=>{if(applied)return;applied=true;record(clip,'contact');resolving=true;sprite.setData('clarityAttackPlaying',false);try{apply();}finally{resolving=false;if(sprite.active)sprite.setData('clarityAttackPlaying',true);}};
  let gone=false;
  const finish=()=>{if(finished)return;finished=true;scene.events.off(Phaser.Scenes.Events.UPDATE,tick);
    // If the battle is being torn down (e.g. the last enemy just died), never touch the dying sprite;
    // clean up our effect layers on the next frame instead of mid-teardown.
    if(gone||!sprite.active||!sprite.anims){const cleanup=()=>{rear.destroy();front.destroy();fx.destroy();ghosts.forEach(x=>x.destroy());};if(scene.sys?.isActive())scene.time.delayedCall(0,cleanup);else cleanup();record(clip,'complete');return;}
    rear.destroy();front.destroy();fx.destroy();ghosts.forEach(x=>x.destroy());if(sprite.active){if(cfg.width)sprite.setOrigin(61.5/128,122/128);sprite.setX(homeX).setData('broderickBusy',false).setData('clarityAttackPlaying',false);broderickIdle(sprite);}record(clip,'complete');};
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
    if(clip==='shot'&&!quick&&cfg.flash!==undefined){
      const tf=elapsed-cfg.flash;
      // Recoil: a sharp kick back on the flash, easing home.
      sprite.setX(homeX-(tf>=0&&tf<220?Math.round(7*(tf<40?tf/40:1-(tf-40)/180)):0));
      if(tf>=0&&!(sprite.getData('shotShook'))){sprite.setData('shotShook',true);scene.cameras.main.shake(70,.0025);}
      drawShot(fx,sprite,target,bullet,tf,elapsed-peak*duration);
    }
    if(melee&&target)drawSlash(fx,target,elapsed-peak*duration,bullet);
    if(melee){
      let x=homeX, moving=0;
      if(dashDX>20){
        if(elapsed<outEnd){const u=elapsed/outEnd;x=homeX+dashDX*(1-Math.pow(1-u,3));moving=1;}
        else if(elapsed<backStart)x=homeX+dashDX;
        else if(elapsed<backEnd){const u=(elapsed-backStart)/(backEnd-backStart);x=homeX+dashDX*(1-(u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2));moving=-1;}
        drawSpeedLines(rear,sprite,x,moving,elapsed<outEnd?elapsed/outEnd:(elapsed-backStart)/Math.max(1,backEnd-backStart),height);
        trail.unshift(x);if(trail.length>12)trail.pop();
        ghosts.forEach((gimg,i)=>{const gx=trail[(i+1)*3];const on=moving!==0&&gx!==undefined&&Math.abs(gx-x)>6;gimg.setVisible(on);if(on)gimg.setPosition(Math.round(gx),sprite.y).setFrame(sprite.frame.name).setAlpha(.38-i*.11);});
      } else x=homeX+Math.sin(p*Math.PI)*(clip==='rake'?28:16);
      sprite.setX(Math.round(x));
    }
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
  let c=idx>=0?sprites?.[idx]?.container:undefined;
  if(!c&&sprites){const g=(window as unknown as {G?:{combat?:{enemies:{alive:boolean}[]}}}).G;const i=g?.combat?.enemies.findIndex(e=>e.alive)??-1;c=i>=0?sprites[i]?.container:undefined;}
  if(!c?.active)return null;
  const m=c.getWorldTransformMatrix();return {x:m.tx,y:m.ty-10};
}
/** World position of a pixel in the sprite's current frame. */
function framePoint(sprite: Phaser.GameObjects.Sprite, fx: number, fy: number): {x:number;y:number} {
  const out=new Phaser.Math.Vector2();
  sprite.getWorldTransformMatrix().transformPoint(fx-sprite.displayOriginX,fy-sprite.displayOriginY,out);
  return {x:out.x,y:out.y};
}
/** Small deterministic noise so particle bursts look hand-placed and never flicker between frames. */
function rnd(n: number): number { const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); }
const px=(gfx: Phaser.GameObjects.Graphics,x:number,y:number,w:number,h:number,c:number,a=1)=>gfx.fillStyle(c,a).fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
/** Rifle blast: pixel muzzle bloom, outlined tracer, ejected shell, type-coloured impact, smoke. t = ms since the flash. */
function drawShot(gfx: Phaser.GameObjects.Graphics, sprite: Phaser.GameObjects.Sprite, target: {x:number;y:number}|null, bullet: string, t: number, sinceHit: number): void {
  if(t<0)return;
  const muzzle=framePoint(sprite,160,37), color=BULLET_COLORS[bullet]??BULLET_COLORS.Plain;
  const hot=bullet==='Fire'?0xffe066:bullet==='Magic'?0xf2e6ff:0xfff6d8;
  const end=target??{x:muzzle.x+360,y:muzzle.y};
  // Muzzle bloom: white core, four long rays and four short diagonal sparks, shrinking over 90 ms.
  if(t<90){
    const k=1-t/90, L=Math.round(36*k+8), T=Math.max(2,Math.round(6*k));
    px(gfx,muzzle.x-2,muzzle.y-T/2-1,L+4,T+2,0x2a1530,.55*k);
    px(gfx,muzzle.x,muzzle.y-T/2,L,T,color,1);px(gfx,muzzle.x,muzzle.y-1,L*.7,2,hot,1);
    px(gfx,muzzle.x-T/2,muzzle.y-L*.45,T,L*.9,color,.9);
    for(const [dx,dy] of [[1,-1],[1,1],[-1,-1],[-1,1]]) px(gfx,muzzle.x+dx*9*k-2,muzzle.y+dy*9*k-2,4,4,hot,k);
    px(gfx,muzzle.x-6,muzzle.y-6,12,12,0xffffff,k);
    if(t<60){const R=Math.round(10+t/3);for(let i=0;i<12;i++){const ang=i*Math.PI/6;px(gfx,muzzle.x+Math.cos(ang)*R-1,muzzle.y+Math.sin(ang)*R-1,3,3,hot,1-t/60);}}
  }
  // Tracer: dark outline, bullet colour, hot core, with a fading afterglow tail.
  if(t<110){
    const k=Math.min(1,t/90), hx=muzzle.x+(end.x-muzzle.x)*k, hy=muzzle.y+(end.y-muzzle.y)*k;
    const tail=Math.max(0,k-.45), tx=muzzle.x+(end.x-muzzle.x)*tail, ty=muzzle.y+(end.y-muzzle.y)*tail;
    gfx.lineStyle(14,color,.28).lineBetween(Math.round(tx),Math.round(ty),Math.round(hx),Math.round(hy));
    gfx.lineStyle(8,0x2a1530,.8).lineBetween(Math.round(tx),Math.round(ty),Math.round(hx),Math.round(hy));
    gfx.lineStyle(5,color,1).lineBetween(Math.round(tx),Math.round(ty),Math.round(hx),Math.round(hy));
    gfx.lineStyle(2,hot,1).lineBetween(Math.round((tx+hx)/2),Math.round((ty+hy)/2),Math.round(hx),Math.round(hy));
    if(k<1){px(gfx,hx-5,hy-4,10,8,0x2a1530,.8);px(gfx,hx-4,hy-3,8,6,0xffffff,1);}
    if(bullet==='Fire')for(let i=0;i<6;i++){const u=Math.max(0,k-i*.07),ex=muzzle.x+(end.x-muzzle.x)*u,ey=muzzle.y+(end.y-muzzle.y)*u;px(gfx,ex-1,ey-1+(rnd(i)*6-3)+i,3,3,i%2?0xff8a2a:0xffd24a,1-i*.14);}
    if(bullet==='Magic')for(let i=0;i<4;i++){const u=Math.max(0,k-i*.1),ex=muzzle.x+(end.x-muzzle.x)*u,ey=muzzle.y+(end.y-muzzle.y)*u;px(gfx,ex-1,ey-5+(i%2)*10,2,2,0xffffff,1-i*.2);}
  }
  // Brass shell kicks up and back out of the action, tumbling to the deck.
  if(t<420){
    const ej=framePoint(sprite,96,34), u=t/420, sx=ej.x-38*u, sy=ej.y-38*u+95*u*u, flip=Math.floor(t/50)%2;
    px(gfx,sx-1,sy-1,(flip?9:5)+2,(flip?5:9)+2,0x2a1530,.85);px(gfx,sx,sy,flip?9:5,flip?5:9,0xd9a441,1);px(gfx,sx,sy,3,2,0xfff0b0,1);
  }
  // Impact, coloured by the bullet.
  if(target&&sinceHit>=0&&sinceHit<300){
    const a=1-sinceHit/300, r=8+sinceHit/4;
    if(sinceHit<80){const S=Math.round(22-sinceHit/8);px(gfx,target.x-S/2-2,target.y-S/2-2,S+4,S+4,0x2a1530,.6*(1-sinceHit/80));px(gfx,target.x-S/2,target.y-S/2,S,S,0xffffff,1-sinceHit/80);}
    if(sinceHit<140){const R=Math.round(10+sinceHit/2.2);for(let i=0;i<20;i++){const ang=i*Math.PI/10;px(gfx,target.x+Math.cos(ang)*R-2,target.y+Math.sin(ang)*R-2,4,4,i%2?color:hot,1-sinceHit/140);}}
    for(let i=0;i<14;i++){
      const ang=i*Math.PI/7+rnd(i)*.4, d=r*(0.8+rnd(i+20)*.6), gy=bullet==='Fire'?sinceHit*sinceHit/4000:0;
      const cx=target.x+Math.cos(ang)*d, cy=target.y+Math.sin(ang)*d+gy, sz=i%3===0?6:4;
      px(gfx,cx-sz/2-1,cy-sz/2-1,sz+2,sz+2,0x2a1530,a*.7);px(gfx,cx-sz/2,cy-sz/2,sz,sz,i%2?color:hot,a);
    }
    if(bullet==='Magic'){const R=Math.round(6+sinceHit/6);for(let i=0;i<16;i++){const ang=i*Math.PI/8;px(gfx,target.x+Math.cos(ang)*R-1,target.y+Math.sin(ang)*R-1,3,3,i%2?0xb38cff:0xffffff,a);}}
    if(bullet==='Fire')for(let i=0;i<6;i++){const fx2=target.x-15+i*6, h=Math.round((16+rnd(i)*16)*a);px(gfx,fx2-1,target.y+10-h-1,7,h+2,0x2a1530,a*.6);px(gfx,fx2,target.y+10-h,5,h,i%2?0xff8a2a:0xffd24a,a);}
  }
  // Smoke rolling off the barrel.
  if(t<560){
    const a=.7*(1-t/560), m=framePoint(sprite,150,37);
    const puffs:[number,number,number][]=[[0,0,8],[8,-4,7],[3,-9,6],[14,-10,5],[-5,-6,5],[20,-4,4]];
    for(const [dx,dy,sz] of puffs){
      const grow=Math.round(sz+t/55), x=Math.round(m.x+dx+t/22-grow/2), y=Math.round(m.y+dy-t/18-grow/2);
      px(gfx,x+1,y+1,grow,grow,0x4c4440,a*.55);
      px(gfx,x,y,grow,grow,bullet==='Magic'?0xe4dcff:bullet==='Fire'?0xffd6b0:0xe9e5dc,a);
    }
  }
}
/** Horizontal speed streaks behind Broderick while he dashes (local coordinates of his container). */
function drawSpeedLines(gfx: Phaser.GameObjects.Graphics, sprite: Phaser.GameObjects.Sprite, x: number, dir: number, u: number, height: number): void {
  if(!dir)return;
  const a=Math.max(0,1-Math.abs(u-.4)*1.6), top=sprite.y-height*.92;
  for(let i=0;i<9;i++){
    const y=Math.round(top+height*.85*(i+.5)/9+(rnd(i+7)*8-4)), len=Math.round(40+rnd(i)*70);
    const sx=dir>0?x-30-len-rnd(i+3)*30:x+30+rnd(i+3)*30;
    px(gfx,sx,y,len,i%3===0?3:2,i%2?0xffffff:0xcfe6ff,a*(.55+rnd(i+11)*.4));
  }
}
/** Three claw rakes across the target at contact, outlined so they read on any background. t = ms since contact. */
function drawSlash(gfx: Phaser.GameObjects.Graphics, target: {x:number;y:number}, t: number, bullet?: string): void {
  if(t<0||t>300)return;
  const a=t<200?1:1-(t-200)/100, grow=Math.min(1,t/50);
  const core=bullet==='Fire'?0xffb347:bullet==='Magic'?0xd7b8ff:0xffffff;
  for(const [w,c] of [[7,0x2a0f12],[3,core]] as [number,number][]){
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
  const typeBullet=card.dtype==='Fire'?'Fire':card.dtype==='Magical'?'Magic':'Plain';
  const gunCard=!card.isClaw&&!!card.dmg&&(card.dtype==='Magical'||/shot|round|takedown|reckoning|barrage|etherfall|storm|reload/i.test(card.name));
  const clawCard=card.isClaw||(moon&&card.fullMoonBecomesClaw)||(!!card.dmg&&!gunCard);
  let clip:BroderickClip|null=null, shotBullet=bullet||'Plain';
  if(card.loadBullet||(card.consumesBullets&&empty&&card.autoLoadIfEmpty))clip='reload';
  else if(card.consumesBullets)clip=moon?'rake':'shot';
  else if(gunCard){clip=moon?'rake':'shot';shotBullet=typeBullet;}
  else if(clawCard){clip=moon?'rake':/bite|maw|fang/i.test(card.name)?'bite':'claw';shotBullet=typeBullet;}
  else if(card.block)clip=moon?'moon-block':'block';
  return clip?play(clip,resolve,false,targetIdx,shotBullet):false;
};
g.broderickQuickReload=()=>{const state=current();if(state&&!state.sprite.getData('fullMoonArt'))play('reload',()=>{},true);};
g.broderickAnimationState=()=>({busy:!!current()?.sprite.getData('broderickBusy'),clip:current()?.sprite.getData('broderickClip'),history:history.slice(-12)});
g.previewBroderickClip=(clip:BroderickClip)=>play(clip);
