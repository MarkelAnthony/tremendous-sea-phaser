import Phaser from "phaser";
import { preloadRileyAttacks, rileyIdle, playRileyAttack } from "../SeaRileyAttacks";
import { RileyBlockAura, type RileyStance } from "../RileyBlockAura";
import { drawShipDeck } from "../SeaShipDeck";
import { RileySupportEffects, SUPPORT_CARDS, type SupportCard, type Cue } from "./RileySupportEffects";

const globals = window as unknown as Record<string, unknown>;
const errors: string[] = [];
window.addEventListener("error", e => errors.push(e.error?.stack ?? e.message));
window.addEventListener("unhandledrejection", e => errors.push(String(e.reason)));
const memory = new Map<string, string>();
Storage.prototype.getItem = function(k: string): string | null { return memory.get(k) ?? null; };
Storage.prototype.setItem = function(k: string, v: string): void { memory.set(k, String(v)); };
Storage.prototype.removeItem = function(k: string): void { memory.delete(k); };
// Only load existing rules, in this separate local document. No live module imports or patches.
for (const name of ["data", "engine", "ui"]) {
  await new Promise<void>((resolve, reject) => { const s = document.createElement("script"); s.src = new URL(`legacy/${name}.js`, document.baseURI).href; s.onload = () => resolve(); s.onerror = () => reject(Error(name)); document.head.append(s); });
}
const bridge = document.createElement("script");
bridge.textContent = `window.supportRules={cards:[...RILEY_STARTER,...RILEY_POOL].map(c=>({id:c.id,name:c.name})),snapshot(){return {hp:G.player.hp,clarity:G.player.clarity,energy:G.combat.energy,stance:G.player.stance,negate:G.combat.immovableCharge.on,amp:G.combat.nextEntropyCardDoubled,enemyHp:G.combat.enemies[0].hp,debuffs:Object.fromEntries(["tire","rattled","daze","enflame"].map(k=>[k,G.player.status[k]||0]))}},reset(stance){startGame('Riley');enterCombatFull({name:'Review target',hp:999,count:1,atk:8,tag:'review'},'common');G.player.hp=60;G.player.maxHp=200;G.player.clarity=8;G.player.stance=stance;G.combat.energy=99;return this.snapshot()},play(name){const card=[...RILEY_STARTER,...RILEY_POOL].find(c=>c.name===name);if(!card)throw Error(name);G.deck.hand=[{...card}];const before=this.snapshot();const gen=resolveCardEffects(0,G.combat.enemies[0],false);while(!gen.next().done){}return {before,after:this.snapshot(),card}},skipEnemy(){G.combat.enemies[0].status.stun=true},seedDebuff(){G.player.status.tire=2;return this.snapshot()},end(){endTurn()},attack(){enemyTurn(G.combat.enemies[0],G.player,G.combat.enemies,G.combat.immovableCharge,'Riley',()=>{},false,1);return this.snapshot()}};`;
document.head.append(bridge);
interface Snapshot { hp: number; clarity: number; energy: number; stance: RileyStance; negate: boolean; amp: boolean; enemyHp: number; debuffs: Record<string, number> }
interface Result { before: Snapshot; after: Snapshot; card: { hpCost?: number; heal?: number } }
const rules = globals.supportRules as { cards: {id: string;name: string}[]; snapshot: () => Snapshot; reset: (s: RileyStance) => Snapshot; play: (name: string) => Result; attack: () => Snapshot; seedDebuff: () => Snapshot; skipEnemy: () => void; end: () => void };
const controls = document.getElementById("review-controls")!;
controls.style.cssText = "padding:16px;line-height:1.7;max-width:1000px;margin:auto";
controls.innerHTML = `<b>RILEY · UNPUBLISHED LOCAL STUDY · NOT CONNECTED TO LIVE GAME</b><div>Approved sprite at scale 1.35. New effects are separate native-pixel layers. Existing Entropy entry is the sole sprite-motion exception, awaiting your decision.</div><div style="display:flex;flex-wrap:wrap;gap:8px"><select id="card">${SUPPORT_CARDS.map(n => `<option>${n}</option>`).join("")}</select><select id="stance"><option value="FourSword">Four Sword</option><option value="FistBlade">Fist Blade</option><option value="Entropy">Entropy</option></select><button id="play">Play selected card</button><button id="slow">Speed: normal</button><button id="negate">Immovable → incoming attack</button><button id="expire">Immovable → unused expiry</button><button id="amp">Amp → Entropy attack</button><button id="encore">Encore → Basic Slash</button><button id="whirl">Whirlwind both directions</button><button id="block">Support → Block (synthetic)</button><button id="queue">Attack → support (synthetic)</button></div><div id="counters" style="display:flex;gap:24px"><span id="hp"></span><span id="clarity"></span><span id="energy"></span></div><div id="power-status" aria-label="Riley status bar" style="min-height:28px"></div><canvas id="hud-fx" style="position:fixed;inset:0;pointer-events:none;image-rendering:pixelated;z-index:20"></canvas><output id="status"></output>`;
controls.querySelectorAll("button,select").forEach(el => (el as HTMLElement).style.cssText = "max-width:100%;background:#24374b;color:#edf6ff;border:1px solid #617e99;padding:8px;border-radius:5px");
class Review extends Phaser.Scene {
  playerBody!: Phaser.GameObjects.Sprite;
  fx!: RileySupportEffects;
  block!: RileyBlockAura;
  enemySprites: Record<number, {container: Phaser.GameObjects.Container}> = {};
  speed: number = 1;
  displayed!: Snapshot;
  dim!: Phaser.GameObjects.Graphics;
  pendingEntry: boolean = false;
  sequence: string = "idle";
  flight: number = -1;
  pulses: {id: string;left: number;count: number}[] = [];
  constructor() { super("RileySupportLocal"); }
  preload(): void {
    preloadRileyAttacks(this);
    this.load.image("riley-arena-backdrop", new URL("art/riley-arena/backdrop.png", document.baseURI).href);
    this.load.image("riley-arena-deck", new URL("art/riley-arena/deck.png", document.baseURI).href);
    for (let i = 0; i < 17; i++) this.load.image(`support-entry-${i}`, new URL(`art/riley-entropy-forward/${i * 2}.png`, document.baseURI).href);
  }
  create(): void {
    drawShipDeck(this, this.add.container(0, 0), "Riley");
    this.dim = this.add.graphics().setDepth(4);
    this.playerBody = this.add.sprite(360, 355, "riley-approved-FourSword-idle-0").setDepth(10);
    rileyIdle(this, this.playerBody, "FourSword");
    this.enemySprites[0] = {container: this.add.container(690, 355)};
    this.add.text(680, 290, "REVIEW\nTARGET", {fontSize: "16px", color: "#b0c4d4"});
    this.block = new RileyBlockAura(this, "support-review-block", 360, 355); this.block.image.setDepth(8);
    this.fx = new RileySupportEffects(this, this.playerBody, () => this.attackBusy() || this.pendingEntry || this.block.state.active, "support-local");
    this.fx.onStart = cue => {
      if (cue.hpCost !== undefined && cue.card !== "Encore for the Captain") { this.displayed.hp -= cue.hpCost; this.counterPulse("hp", 1); this.counters(); }
    };
    this.fx.onCost = () => { this.displayed.hp = 1; this.counterPulse("hp",1); this.counters(); };
    this.fx.onPeak = cue => this.peak(cue);
    globals.playContactReviewAttack = (scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, stance: RileyStance, index: number, advance: (contact: number, final: boolean) => void): boolean => playRileyAttack(scene, sprite, stance, index, undefined, () => { this.displayed = rules.snapshot(); this.counters(); this.sequence = "Encore: attack complete → Four Sword"; }, advance);
    this.displayed = rules.reset("FourSword"); this.counters();
    document.getElementById("play")!.onclick = () => this.demo((document.getElementById("card") as HTMLSelectElement).value as SupportCard);
    document.getElementById("slow")!.onclick = () => { this.speed = this.speed === 1 ? .25 : 1; document.getElementById("slow")!.textContent = `Speed: ${this.speed === 1 ? "normal" : "¼"}`; };
    document.getElementById("negate")!.onclick = () => this.scenario("negate");
    document.getElementById("expire")!.onclick = () => this.scenario("expire");
    document.getElementById("amp")!.onclick = () => this.scenario("amp");
    document.getElementById("encore")!.onclick = () => this.demo("Encore for the Captain");
    document.getElementById("whirl")!.onclick = () => this.scenario("whirl");
    document.getElementById("block")!.onclick = () => this.scenario("block");
    document.getElementById("queue")!.onclick = () => this.scenario("queue");
    globals.playtest = () => ({sequence: this.sequence, effects: this.fx.state, busy: this.busy(), display: this.displayed, rules: rules.snapshot(), block: this.block.state, sprite: {scale: this.playerBody.scaleX, x: this.playerBody.x, y: this.playerBody.y, origin: [this.playerBody.originX,this.playerBody.originY], stance: this.playerBody.getData("stance"), anim: this.playerBody.anims.currentAnim?.key, frame: this.playerBody.frame.texture.key, tint: this.playerBody.tintTopLeft}, errors});
    globals.supportDemo = (name: SupportCard, stance: RileyStance = "FourSword") => this.demo(name, stance);
    globals.supportScenario = (name: string) => this.scenario(name);
    globals.supportCards = SUPPORT_CARDS;
    globals.supportCleanse = (withDebuff: boolean) => { if(this.busy())return; this.reset("FistBlade"); if(withDebuff) rules.seedDebuff(); const result=rules.play("Harmony's Lecture");this.fx.enqueue({card:"Harmony's Lecture",stance:"FistBlade",healed:result.after.hp-result.before.hp,debuffs:Object.values(result.before.debuffs).some(n=>n>0)}); };
    globals.supportTransition = (to: RileyStance, attackOwnsMotion = false) => { const from=this.playerBody.getData("stance") as RileyStance; if(this.busy() || attackOwnsMotion || from===to || from==="Entropy" || to==="Entropy")return false;this.fx.enqueue({card:"Whirlwind Focus",stance:from,destination:to,complete:()=>rileyIdle(this,this.playerBody,to)});return true; };
    globals.supportRulesCoverage = rules.cards;
    globals.supportAuditPixels = () => [this.fx.rear, this.fx.front].map(image => { const c = (image.texture.getSourceImage() as HTMLCanvasElement).getContext("2d")!; const d = c.getImageData(0,0,192,192).data; let semi = 0, visible = 0; for(let i=3;i<d.length;i+=4){if(d[i] > 0)visible++;if(d[i] > 0 && d[i] < 255)semi++;}return {semi,visible}; });
  }
  attackBusy(): boolean { return !!(this.playerBody.getData("clarityAttackPlaying") || this.playerBody.getData("contactReviewCancel")); }
  busy(): boolean { return this.flight >= 0 || this.fx.busy || this.attackBusy() || this.pendingEntry || this.block.state.active; }
  reset(stance: RileyStance): void { this.fx.reset(); this.flight=-1; this.pulses=[]; this.dim.clear(); this.displayed = rules.reset(stance); if (this.playerBody.getData("stance") !== stance) rileyIdle(this, this.playerBody, stance); this.counters(); }
  demo(name: SupportCard, stance?: RileyStance, done?: () => void): void {
    if (this.busy()) return;
    this.reset(stance ?? (document.getElementById("stance") as HTMLSelectElement).value as RileyStance);
    this.sequence = name;
    if (name === "Encore for the Captain") {
      // Seed the real last-card binding with the unchanged resolver. The repeat's
      // real effects execute after the stage cue in this local harness only.
      rules.play("Basic Slash"); this.displayed = rules.snapshot();
      this.fx.enqueue({card: name, stance: this.playerBody.getData("stance"), hpCost: this.displayed.hp - 1, complete: () => {
        rules.play(name); this.displayed = rules.snapshot(); this.counters();
        this.sequence = "Encore: repeated Basic Slash attack";
        // The real Encore resolver has already launched its repeated card through
        // the review-only attack bridge above; never launch a duplicate attack.
        done?.();
      }}); return;
    }
    const result = rules.play(name), target = result.after.stance;
    this.fx.enqueue({card: name, stance: result.before.stance, hpCost: result.before.hp > result.after.hp ? result.before.hp - result.after.hp : undefined, healed: result.after.hp - result.before.hp, debuffs: Object.values(result.before.debuffs).some(n => n > 0), destination: target, complete: () => {
      if (name === "Embrace the Chaos" && result.before.stance !== "Entropy") this.entry(() => done?.());
      else { if (this.playerBody.getData("stance") !== target) rileyIdle(this, this.playerBody, target); done?.(); }
      this.displayed = {...result.after}; this.counters();
    }});
  }
  peak(cue: Cue): void {
    if (cue.card === "Harmony's Lecture") { this.displayed.hp = rules.snapshot().hp; this.pop(`+${Math.max(0, cue.healed ?? 0)} HP`); }
    if (cue.card === "Second Breath") this.flight = 0;
    if (cue.card === "Moment of Clarity" || cue.card === "Clarity's Turn") { this.displayed.clarity = rules.snapshot().clarity; this.counterPulse("clarity", cue.card === "Moment of Clarity" ? 2 : 1); }
    if (cue.card === "Amp's Feedback") { this.displayed.clarity = rules.snapshot().clarity; this.counterPulse("clarity", 1); }
    if (cue.card === "Encore for the Captain") { this.displayed.hp = 1; this.displayed.clarity = 0; this.counterPulse("hp", 1); this.counterPulse("clarity", 1); }
    this.counters();
  }
  entry(done: () => void): void {
    this.pendingEntry = true;
    const key = "support-approved-entropy-entry";
    if (!this.anims.exists(key)) this.anims.create({key, frames: Array.from({length:17}, (_,i) => ({key:`support-entry-${i}`})), frameRate:20, repeat:0});
    this.playerBody.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + key, () => { this.pendingEntry = false; rileyIdle(this,this.playerBody,"Entropy"); this.sequence = "Approved 850 ms entry completed"; done(); });
    this.playerBody.play(key);
  }
  scenario(name: string): void {
    if (this.busy()) return;
    if (name === "negate" || name === "expire") this.demo("Immovable", "FistBlade", () => this.time.delayedCall(300, () => { if (name === "negate") { const before = rules.snapshot(); const after = rules.attack(); this.fx.negate(); this.sequence = `Immovable negated real enemy attack: HP ${before.hp} → ${after.hp}`; } else { rules.skipEnemy(); rules.end(); this.fx.expire(); this.sequence = "Actual endTurn called; ring expires visually. Inspect rules.negate after enemy phase (rules unchanged)."; } }));
    if (name === "amp") this.demo("Amp's Feedback", "Entropy", () => this.time.delayedCall(300, () => { const result = rules.play("Twin Flame"); this.fx.consumeAmp(); this.displayed = result.after; this.counters(); playRileyAttack(this,this.playerBody,"Entropy",0,undefined,()=>{this.sequence="Amp consumed → unchanged Entropy attack complete";}); }));
    if (name === "whirl") this.demo("Whirlwind Focus","FourSword",()=>this.time.delayedCall(300,()=>{
      const result=rules.play("Whirlwind Focus");this.fx.enqueue({card:"Whirlwind Focus",stance:"FistBlade",destination:result.after.stance,complete:()=>{rileyIdle(this,this.playerBody,result.after.stance);this.sequence="Whirlwind: Four Sword → Fist Blade → Four Sword";}});
    }));
    if (name === "block") this.demo("Unbroken Focus","FourSword",()=>{this.block.start("FourSword",()=>this.pop("+6 Block · synthetic"));});
    if (name === "queue") { this.reset("FourSword"); this.sequence="Attack → queued support";playRileyAttack(this,this.playerBody,"FourSword",0,undefined,()=>{});this.fx.enqueue({card:"Second Breath",stance:"FourSword"}); }
  }
  counterPulse(id: string, count: number): void { this.pulses.push({id,left:0,count}); }
  counters(): void { for (const id of ["hp","clarity","energy"] as const) document.getElementById(id)!.textContent = `${id.toUpperCase()} ${this.displayed[id]}`; }
  pop(text: string): void { const el = document.createElement("span"); el.textContent = text; el.style.cssText="position:absolute;left:35%;top:220px;color:#c5ffe1;font-weight:bold;pointer-events:none";document.getElementById("review-controls")!.append(el); this.time.delayedCall(700,()=>el.remove()); }
  update(_time: number, delta: number): void {
    if (!this.fx) return;
    this.time.timeScale=this.speed; this.anims.globalTimeScale=this.speed;
    this.fx.update(delta*this.speed); this.block.update(delta*this.speed);
    const state=this.fx.state as {card: string | null;ms: number; powers: string[]; amp: boolean};this.dim.clear();
    const hudCanvas=document.getElementById("hud-fx") as HTMLCanvasElement;
    const grid=1.35, w=Math.ceil(innerWidth/grid), h=Math.ceil(innerHeight/grid);
    if(hudCanvas.width!==w||hudCanvas.height!==h){hudCanvas.width=w;hudCanvas.height=h;hudCanvas.style.width=`${w*grid}px`;hudCanvas.style.height=`${h*grid}px`;}
    const ctx=hudCanvas.getContext("2d")!;ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
    const point=(id:string)=>{const r=document.getElementById(id)!.getBoundingClientRect();return{x:(r.left+r.width/2)/grid,y:(r.top+r.height/2)/grid};};
    if(this.flight>=0){this.flight+=delta*this.speed;const p=Math.min(1,this.flight/300), canvas=this.game.canvas.getBoundingClientRect(), target=point("energy"),sx=(canvas.left+(this.playerBody.x+24)*canvas.width/1000)/grid,sy=(canvas.top+(this.playerBody.y-143)*canvas.height/494)/grid;const x=Math.round(sx+(target.x-sx)*p),y=Math.round(sy+(target.y-sy)*p);ctx.fillStyle="#fff1ac";ctx.fillRect(x-3,y,7,1);ctx.fillRect(x,y-3,1,7);if(p===1){this.flight=-1;this.displayed.energy=rules.snapshot().energy;this.counters();this.counterPulse("energy",1);}}
    if((state.card==="Amp's Feedback"||state.card==="Encore for the Captain") && state.ms>240 && state.ms<650){const a=point("clarity"),canvas=this.game.canvas.getBoundingClientRect();for(let i=0;i<9;i++){const p=((state.ms-240)/410+i/9)%1,x=Math.round(a.x+(canvas.left/grid+360-a.x)*p),y=Math.round(a.y+p*110+i%3);ctx.fillStyle=i%2?"#ffe19a":"#ffffff";ctx.fillRect(x,y,2,2);}}
    const status=document.getElementById("power-status")!;
    const labels=[...(state.amp?["▣ Amp ready"]:[]),...state.powers.map(n=>n==="Above Time"?"◷ Above Time":n==="Unbroken Focus"?"✦ Unbroken Focus":"⚔ Blood Feud")];
    if(status.textContent!==labels.join(" · "))status.textContent=labels.join(" · ");
    if (state.card === "Encore for the Captain" && state.ms < 820) {
      // Dithered darkness, no gradients. Spotlight is separate and behind Riley.
      this.dim.fillStyle(0x080e20,1);for(let y=0;y<494;y+=3)for(let x=0;x<1000;x+=3)if((x+y)%2===0)this.dim.fillRect(x,y,1,1);
    }
    this.pulses=this.pulses.filter(p=>{p.left+=delta*this.speed;const el=document.getElementById(p.id)!;el.style.color=Math.floor(p.left/130)%2===0?"#ffe19a":"#e2e8f0";el.style.outline=Math.floor(p.left/130)%2===0?"2px solid #ffe19a":"none";if(p.left>=p.count*260){el.style.outline="none";el.style.color="#e2e8f0";return false;}return true;});
    document.getElementById("status")!.textContent=`${this.sequence} · ${state.card ?? "idle"} ${state.ms} ms · ${this.busy()?"queued/playing":"ready"}`;
  }
}
const game=new Phaser.Game({type:Phaser.AUTO,parent:"review-stage",width:1000,height:494,pixelArt:true,roundPixels:true,backgroundColor:"#162433",scale:{mode:Phaser.Scale.NONE},scene:[Review]});globals.game=game;
document.getElementById("review-stage")!.style.cssText="width:1000px;max-width:100%;overflow:auto;margin:auto";
