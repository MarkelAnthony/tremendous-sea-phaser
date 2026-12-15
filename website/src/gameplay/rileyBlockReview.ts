import Phaser from "phaser";
import { preloadRileyAttacks, rileyIdle, playRileyAttack } from "./SeaRileyAttacks";
import { drawShipDeck } from "./SeaShipDeck";
import { RileyBlockAura, type RileyStance } from "./RileyBlockAura";

const globals = window as unknown as Record<string, unknown>;
const errors: string[] = [];
window.addEventListener("error", e => errors.push(e.message));
window.addEventListener("unhandledrejection", e => errors.push(String(e.reason)));
// In-memory saves; no live storage or live entry-point imports.
const memory = new Map<string,string>();
Storage.prototype.getItem = function(k: string): string | null { return memory.get(k) ?? null; };
Storage.prototype.setItem = function(k: string,v: string): void { memory.set(k,String(v)); };
Storage.prototype.removeItem = function(k: string): void { memory.delete(k); };
for (const name of ["data", "engine", "ui"]) {
  await new Promise<void>((resolve,reject) => { const s=document.createElement("script"); s.src=new URL(`legacy/${name}.js`,document.baseURI).href; s.onload=()=>resolve(); s.onerror=()=>reject(Error(name)); document.head.append(s); });
}
// Classic-script bridge can see the original rule bindings; no copied card values.
const bridge=document.createElement("script");
bridge.textContent=`window.blockReviewRules={cards:[...RILEY_STARTER,...RILEY_POOL].filter(c=>c.block||c.consumeClarityForBlock||c.consumeClarityMinForBlock).map(c=>({id:c.id,name:c.name})),knuckle(start){startGame('Riley');enterCombatFull({name:'Review target',hp:500,count:1,atk:0,tag:'review'},'common');G.player.stance=start;G.player.clarity=0;G.combat.energy=99;G.deck.hand=[{...RILEY_STARTER.find(c=>c.id==='rkr0')}];const run=resolveCardEffects(0,G.combat.enemies[0],false);while(!run.next().done){}return {stance:G.player.stance,block:G.player.block};}};`;
document.head.append(bridge);
const rules=globals.blockReviewRules as {cards:{id:string;name:string}[];knuckle:(start:RileyStance)=>{stance:RileyStance;block:number}};
const controls=document.getElementById("review-controls")!;
controls.style.cssText="padding:18px;line-height:1.6;max-width:1100px;margin:auto";
controls.innerHTML=`<strong>RILEY · UNPUBLISHED LOCAL REVIEW</strong><div>Original approved sprites, scale 1.35 and idle loops. Separate rear-layer aura · 700 ms · Block at 200 ms.</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0"><button id="burst">Replay all three</button><button id="zero">Zero Block</button><button id="slow">Speed: normal</button><button id="attack">Attack → Block (synthetic sequencing test)</button><button id="knuckle">Knuckle Rap: punch from every stance → Fist Blade</button></div><output id="review-status">Loading approved artwork…</output><details><summary>Cards that would trigger the aura</summary><p id="card-list"></p><p>Encore also triggers it when repeating a Block-granting card. Read the Strike's multiple grants should share one burst. Knuckle Rap's existing stance-switch Block is Honed Clarity, excluded pending approval.</p></details><details><summary>Proposals only — not wired</summary><p>Honed Clarity: 400 ms, half-height burst; peak at 120 ms, brief hold to 280 ms, then collapse. Persistent Block: a small faint foot-level pixel shimmer while Block is above zero. Neither is built or enabled.</p></details><p>No live changes. The attack-plus-Block example is synthetic: Riley currently has no direct attack + Block card. Card rules are not altered by that demonstration.</p>`;
document.getElementById("card-list")!.textContent=[...new Set(rules.cards.map(c=>c.name))].join(" · ");
controls.querySelectorAll("button").forEach(b=>b.style.cssText="background:#233b4e;color:#eef6ff;border:1px solid #68849b;border-radius:6px;padding:8px 12px;cursor:pointer");
const stances: RileyStance[]=["FourSword","FistBlade","Entropy"];
class Review extends Phaser.Scene {
  sprites: Phaser.GameObjects.Sprite[]=[];
  auras: RileyBlockAura[]=[];
  blocks: number[]=[0,0,0];
  popups: Phaser.GameObjects.Text[]=[];
  enemySprites: Record<number,{container:Phaser.GameObjects.Container}>={};
  speed: number=1;
  pending: {index:number;amount:number}[]=[];
  sequence: string="idle";
  constructor(){super("RileyBlockReview");}
  preload():void {
    preloadRileyAttacks(this);
    this.load.image("riley-arena-backdrop",new URL("art/riley-arena/backdrop.png",document.baseURI).href);
    this.load.image("riley-arena-deck",new URL("art/riley-arena/deck.png",document.baseURI).href);
  }
  create():void {
    const root=this.add.container(0,0); drawShipDeck(this,root,"Riley");
    stances.forEach((stance,i)=>{
      const x=185+i*310;
      this.add.text(x,38,["FOUR SWORD","FIST BLADE","ENTROPY"][i],{fontFamily:"Arial",fontSize:18,color:"#fff3d5"}).setOrigin(.5);
      const aura=new RileyBlockAura(this,`block-aura-${i}`,x,355); this.auras.push(aura);
      const sprite=this.add.sprite(x,355,"riley-approved-FourSword-idle-0"); rileyIdle(this,sprite,stance); this.sprites.push(sprite);
      this.popups.push(this.add.text(x,394,"Block 0",{fontFamily:"Arial",fontSize:18,color:"#fff3d5"}).setOrigin(.5));
      this.enemySprites[i]={container:this.add.container(x+110,355)};
    });
    document.getElementById("burst")!.onclick=()=>this.burst(6);
    document.getElementById("zero")!.onclick=()=>this.burst(0);
    document.getElementById("slow")!.onclick=()=>{this.speed=this.speed===1?.25:1;this.anims.globalTimeScale=this.speed;document.getElementById("slow")!.textContent=`Speed: ${this.speed===1?"normal":"¼ slow motion"}`;};
    document.getElementById("attack")!.onclick=()=>this.attack();
    document.getElementById("knuckle")!.onclick=()=>this.knuckle();
    globals.playtest=()=>({sequence:this.sequence,speed:this.speed,blocks:this.blocks,auras:this.auras.map(a=>a.state),sprites:this.sprites.map(s=>({stance:s.getData("stance"),scale:s.scaleX,x:s.x,y:s.y,animation:s.anims.currentAnim?.key,frame:s.frame.texture.key,busy:!!s.getData("contactReviewCancel"),tint:s.tintTopLeft})),errors});
    globals.reviewBurst=(amount=6)=>this.burst(Number(amount));
    globals.reviewAttack=()=>this.attack(); globals.reviewKnuckle=()=>this.knuckle();
    this.burst(6);
  }
  busy():boolean{return this.sprites.some(s=>s.getData("contactReviewCancel"))||this.auras.some(a=>a.state.active)||this.pending.length>0;}
  burst(amount:number):void {
    if(this.busy())return; this.resetStances(); this.blocks=[0,0,0];this.sequence="block";
    this.popups.forEach(p=>p.setText("Block 0"));
    stances.forEach((_,index)=>this.pending.push({index,amount}));
  }
  attack():void {
    if(this.busy())return;this.resetStances();this.blocks=[0,0,0];this.popups.forEach(p=>p.setText("Block 0"));this.sequence="synthetic attack → block";
    playRileyAttack(this,this.sprites[0],"FourSword",0,undefined,()=>{this.pending.push({index:0,amount:6});});
  }
  knuckle():void {
    if(this.busy())return;this.sequence="Knuckle Rap: punch from each stance";this.blocks=[0,0,0];
    // Review-only correction: Knuckle Rap always uses the approved Fist Blade punch,
    // whatever stance Riley starts in, then always settles into Fist Blade idle.
    stances.forEach((start,i)=>{
      const sprite=this.sprites[i];
      if(sprite.getData("stance")!==start)rileyIdle(this,sprite,start);
      this.popups[i].setText(`${["Four Sword","Fist Blade","Entropy"][i]} → punch…`);
      const settle=():void=>{
        const result=rules.knuckle(start);rileyIdle(this,sprite,"FistBlade");this.blocks[i]=result.block;
        this.popups[i].setText(`Punch → Fist Blade (rules: ${result.stance})`);
        if(i===2)this.sequence="Knuckle Rap: all three ended in Fist Blade";
      };
      playRileyAttack(this,sprite,"FistBlade",i,()=>rileyIdle(this,sprite,"FistBlade"),settle);
    });
  }
  resetStances():void{stances.forEach((stance,i)=>{if(this.sprites[i].getData("stance")!==stance)rileyIdle(this,this.sprites[i],stance);});}
  update(_time:number,delta:number):void {
    this.pending=this.pending.filter(job=>{
      const sprite=this.sprites[job.index];if(sprite.getData("contactReviewCancel")||this.auras[job.index].state.active)return true;
      this.auras[job.index].start(sprite.getData("stance") as RileyStance,()=>{
        this.blocks[job.index]+=job.amount;this.popups[job.index].setText(`+${job.amount} Block · total ${this.blocks[job.index]}`);
      });return false;
    });
    this.auras.forEach(a=>a.update(delta*this.speed));
    // The approved attack uses scene time; idle speed remains its own unchanged 10 fps at 1×.
    this.time.timeScale=this.speed;
    const state=this.auras.map(a=>a.state.ms).join(" / ");
    document.getElementById("review-status")!.textContent=`${this.sequence} · aura ms ${state} · Block ${this.blocks.join(" / ")}`;
  }
}
const game=new Phaser.Game({type:Phaser.AUTO,parent:"review-stage",width:1000,height:494,pixelArt:true,roundPixels:true,backgroundColor:"#162433",scale:{mode:Phaser.Scale.NONE},scene:[Review]});
globals.game=game;
const stage=document.getElementById("review-stage")!;stage.style.cssText="overflow:auto;max-width:100%;margin:auto;width:1000px";
