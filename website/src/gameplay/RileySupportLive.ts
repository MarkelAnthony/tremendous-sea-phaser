import Phaser from "phaser";
import { playRileyTransition } from "./RileyStanceTransitions";
import { RileySupportEffects, SUPPORT_CARDS, type Cue, type SupportCard } from "./rileySupportReview/RileySupportEffects";
import type { RileyStance } from "./RileyBlockAura";

type Snapshot = { combat: object; captain: string; stance: RileyStance; hp: number; clarity: number; energy: number; negate: boolean; amp: boolean; phase: string };
type Battle = Phaser.Scene & { playerBody?: Phaser.GameObjects.Sprite; playerContainer?: Phaser.GameObjects.Container; captainInfoText?: Phaser.GameObjects.Text; energyText?: Phaser.GameObjects.Text; playerHpText?: Phaser.GameObjects.Text };
interface Before { stance: RileyStance; hp: number; clarity: number; debuffs: boolean; doubled: boolean }
const g = window as unknown as Record<string, unknown>;
let effects: RileySupportEffects | undefined;
let owner: Phaser.GameObjects.Sprite | undefined;
let serial: number = 0;
let transition: boolean = false;
const snapshot = (): Snapshot | null => (g.rileySupportSnapshot as (() => Snapshot | null) | undefined)?.() ?? null;
const sceneNow = (): Battle | undefined => (g.game as Phaser.Game | undefined)?.scene.getScenes(true)[0] as Battle | undefined;
const busy = (): boolean => !!effects?.busy || transition;
g.rileySupportBusy = busy;
function ensure(scene: Battle, sprite: Phaser.GameObjects.Sprite): RileySupportEffects {
  if (owner === sprite && effects?.rear.active) return effects;
  owner = sprite;
  const fx = new RileySupportEffects(scene, sprite, () => !!(sprite.getData("clarityAttackPlaying") || sprite.getData("contactReviewCancel") || g.knuckleRapPending || (g.rileyBlockAuraState as (() => { aura?: {active?: boolean} }) | undefined)?.().aura?.active), `riley-support-live-${++serial}`);
  effects = fx;
  const parent = sprite.parentContainer;
  if (parent) { parent.addAt(fx.rear, parent.getIndex(sprite)); parent.addAt(fx.front, parent.getIndex(sprite) + 1); }
  const root = document.getElementById("hud-root")!;
  const status = document.createElement("div"); status.setAttribute("aria-label", "Riley power status");
  status.style.cssText = "position:absolute;pointer-events:none;color:#ffe19a;font:12px monospace;image-rendering:pixelated"; root.append(status);
  const overlay = document.createElement("canvas"); overlay.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated"; root.append(overlay);
  let flight: number = -1;
  let previousCombat = snapshot()?.combat;
  const pulses: { target: Phaser.GameObjects.Text; time: number; count: number }[] = [];
  const pulse = (target: Phaser.GameObjects.Text | undefined, count: number): void => { if (target) pulses.push({target,time:0,count}); };
  const pop = (text: string): void => { const t = scene.add.text(sprite.x, sprite.y - 155, text, {fontFamily:"monospace",fontSize:16,color:"#eeffcf"}).setOrigin(.5); if(parent)parent.add(t); scene.tweens.add({targets:t,y:t.y-30,alpha:0,duration:700,onComplete:()=>t.destroy()}); };
  fx.onStart = cue => { if (cue.hpCost !== undefined && cue.card !== "Encore for the Captain") { pop(`−${cue.hpCost} HP`); const hp=snapshot()?.hp; if(hp!==undefined)scene.playerHpText?.setText(scene.playerHpText.text.replace(/^\d+/,String(Math.max(0,hp-cue.hpCost)))); } };
  fx.onCost = cue => { if (cue.hpCost !== undefined) { pop(`−${cue.hpCost} HP`); scene.playerHpText?.setText(scene.playerHpText.text.replace(/^\d+/,"1")); } };
  fx.onPeak = cue => {
    if (cue.card === "Harmony's Lecture") pop(`+${cue.healed ?? 7} HP`);
    if (cue.card === "Harmony's Refrain" && cue.healed) pop(`+${cue.healed} HP`);
    if (cue.card === "Second Breath") flight = 0;
    if (cue.card === "Moment of Clarity" || cue.card === "Clarity's Turn") pulse(scene.captainInfoText, cue.card === "Moment of Clarity" ? 2 : 1);
  };
  const tick = (_time: number, delta: number): void => {
    if (!sprite.active) return;
    const snap = snapshot();
    if (!snap || snap.combat !== previousCombat) { fx.reset(); previousCombat = snap?.combat; }
    fx.update(delta);
    const state = fx.state as {card: string | null; ms: number; amp: boolean; powers: string[]};
    if (state.amp && state.card !== "Amp's Feedback" && !snap?.amp) fx.consumeAmp();
    const canvas = scene.game.canvas.getBoundingClientRect();
    const matrix = sprite.getWorldTransformMatrix();
    const labels = [...(state.amp ? ["▣ Amp ready"] : []), ...state.powers.map(n => n === "Above Time" ? "◷ Above Time" : n === "Unbroken Focus" ? "✦ Unbroken Focus" : "⚔ Blood Feud")];
    status.textContent = labels.join(" · "); status.style.left = `${canvas.left + matrix.tx * canvas.width / 1000 - 70}px`; status.style.top = `${canvas.top + (matrix.ty + 82) * canvas.height / 700}px`;
    // Screen-space particles use the same native pixel pitch as Riley, without filtering.
    const pitch = Math.abs(sprite.scaleX) * canvas.width / 1000;
    overlay.width = Math.ceil(innerWidth / pitch); overlay.height = Math.ceil(innerHeight / pitch);
    const ctx = overlay.getContext("2d")!; ctx.imageSmoothingEnabled = false;
    const point = (text: Phaser.GameObjects.Text | undefined): {x:number;y:number} => { const m = text?.getWorldTransformMatrix(); return {x:(canvas.left+(m?.tx ?? 150)*canvas.width/1000)/pitch,y:(canvas.top+(m?.ty ?? 460)*canvas.height/700)/pitch}; };
    const body = {x:(canvas.left+matrix.tx*canvas.width/1000)/pitch,y:(canvas.top+(matrix.ty-130)*canvas.height/700)/pitch};
    if (flight >= 0) { flight += delta; const p = Math.min(1, flight / 300), end = point(scene.energyText); const x=Math.round(body.x+(end.x-body.x)*p), y=Math.round(body.y+(end.y-body.y)*p); ctx.fillStyle="#fff1ac";ctx.fillRect(x-3,y,7,1);ctx.fillRect(x,y-3,1,7); if(p===1){flight=-1;pulse(scene.energyText,1);} }
    if ((state.card === "Amp's Feedback" || state.card === "Encore for the Captain") && state.ms > 240 && state.ms < 750) { const a=point(scene.captainInfoText);for(let i=0;i<12;i++){const p=((state.ms-240)/510+i/12)%1;ctx.fillStyle=i%2?"#ffe19a":"#ffffff";ctx.fillRect(Math.round(a.x+(body.x-a.x)*p),Math.round(a.y+(body.y-a.y)*p+i%3),2,2);} }
    if(state.card === "Encore for the Captain" && state.ms < 820){ctx.fillStyle="#080e20";for(let y=0;y<overlay.height;y+=3)for(let x=0;x<overlay.width;x+=3)if((x+y)%2===0)ctx.fillRect(x,y,1,1);}
    for(let i=pulses.length-1;i>=0;i--){const p=pulses[i];p.time+=delta;if(!p.target.active){pulses.splice(i,1);continue;}p.target.setTint(Math.floor(p.time/130)%2?0xffffff:0xffdf86);if(p.time>=p.count*260){p.target.clearTint();pulses.splice(i,1);}}
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE,tick);
  sprite.once(Phaser.GameObjects.Events.DESTROY,()=>{scene.events.off(Phaser.Scenes.Events.UPDATE,tick);status.remove();overlay.remove();fx.rear.destroy();fx.front.destroy();if(owner===sprite){effects=undefined;owner=undefined;transition=false;}});
  return fx;
}
g.queueRileySupport = (card: {name:string; hpCost?:number; heal?:number}, before: Before, resolve: () => void): boolean => {
  if (!(SUPPORT_CARDS as readonly string[]).includes(card.name)) return false;
  const scene=sceneNow(), sprite=scene?.playerBody;
  if(!scene || !sprite || sprite.getData("captain")!=="Riley")return false;
  const fx=ensure(scene,sprite);
  const cost=card.name === "Encore for the Captain" ? Math.max(0,before.hp-1) : card.hpCost ? card.hpCost*(before.doubled?2:1) : undefined;
  const cue: Cue={card:card.name as SupportCard,stance:before.stance,hpCost:cost,healed:card.name === "Harmony's Refrain" ? (g.fieldBleedHeal as (c: object) => number)(card) : card.heal,debuffs:before.debuffs,complete:()=>{
    g.rileySupportResolving=true;
    try{resolve();}finally{g.rileySupportResolving=false;}
  }};
  fx.enqueue(cue);return true;
};
g.queueRileyStanceTransition=(scene:Battle,sprite:Phaser.GameObjects.Sprite,stance:RileyStance,apply:()=>void):boolean=>{
  if(transition)return true;
  transition=true;
  const finish=():void=>{transition=false;if(sprite.active)apply();};
  if(playRileyTransition(scene,sprite,stance,finish))return true;
  transition=false;return false;
};
g.rileyNegateUsed=()=>effects?.negate();
g.rileyNegateExpired=()=>effects?.expire();
g.rileySupportState=()=>({busy:busy(),effects:effects?.state??null,charge:snapshot()?.negate??false,phase:snapshot()?.phase??null});
