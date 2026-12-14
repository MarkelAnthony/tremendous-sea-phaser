import { frameTime, totalTime, reviewState, travelAmount } from './timeline.mjs';
const data = await fetch('./data.json').then(r=>r.json());
const $ = id => document.getElementById(id);
const images = {};
await Promise.all(Object.entries(data).map(async ([stance,clip]) => {
 images[stance] = await Promise.all(clip.frames.map(path => new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Missing approved frame: '+path));image.src=new URL('../../..'+'/'+path.replace(/^\.\//,''),location.href).href;})));
}));
let elapsed=0, running=false, slow=false, last=performance.now();
const read = proposed => reviewState(data[$('stance').value],proposed,elapsed,Number($('hits').value),Number($('block').value));
function draw(proposed) {
 const id=proposed?'new':'old',canvas=$(id),ctx=canvas.getContext('2d');
 const stance=$('stance').value,clip=data[stance],state=read(proposed);
 ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,560,300);
 ctx.fillStyle='#192c40';ctx.fillRect(0,0,560,300);ctx.fillStyle='#714c3a';ctx.fillRect(0,240,560,60);
 ctx.fillStyle='#a78157';for(let y=240;y<300;y+=16)ctx.fillRect(0,y,560,1);
 const x=100+travelAmount(clip,proposed,elapsed,stance)*205,frame=images[stance][state.frame];
 ctx.drawImage(frame,Math.round(x-clip.anchor[0]*1.35),Math.round(240-clip.anchor[1]*1.35),frame.width*1.35,frame.height*1.35);
 const hit=state.schedule.some(t=>elapsed>=t&&elapsed<t+80);
 ctx.fillStyle=hit?'#fff1bc':'#758b9e';ctx.fillRect(420,145,55,95);
 ctx.fillStyle='#213c2f';ctx.fillRect(405,115,100,10);ctx.fillStyle='#83ce92';ctx.fillRect(405,115,state.hp,10);
 ctx.fillStyle='#e2e8f0';ctx.font='13px monospace';ctx.fillText(`HP ${state.hp} Block ${state.block}`,375,100);
 if(hit){ctx.fillStyle='#ffdc7c';ctx.fillText(state.block>0?'BLOCK':'−10',420,75);}
 ctx.fillStyle=state.inputUnlocked?'#81e6b0':'#e7b65e';ctx.fillText(state.inputUnlocked?'NEXT CARD READY':'INPUT LOCKED',15,25);
 $(id+'-state').textContent=`${Math.floor(elapsed)} ms · frame ${state.frame+1}/${clip.frames.length} · hits ${state.landed} · ${state.returnedHome?'home':'moving'} · effects ${state.effectsApplied?'applied':'pending'}`;
}
function render(){draw(false);draw(true);}
for(const [stance,clip] of Object.entries(data))for(const proposed of [false,true]){
 const d=proposed?clip.proposed:clip.old, end=totalTime(d), contacts=clip.contacts.map(i=>`${i+1}: ${frameTime(d,i)}`).join(', '), unlock=proposed?frameTime(d,clip.contacts.at(-1)):end;
 const row=document.createElement('tr');for(const value of [stance,proposed?'Proposed':'Live',end,contacts,proposed?'Per contact; overflow on final':`${end} (all together)`,unlock]){const cell=document.createElement('td');cell.textContent=String(value);row.append(cell);} $('measurements').append(row);
}
$('play').onclick=()=>{elapsed=0;running=true;last=performance.now();};
$('slow').onclick=()=>{slow=!slow;$('slow').textContent='¼ speed: '+(slow?'on':'off');};
$('step').onclick=()=>{running=false;elapsed+=40;render();};
for(const id of ['stance','hits','block'])$(id).onchange=()=>{elapsed=0;running=false;render();};
function tick(now){if(running){elapsed+=(now-last)*(slow?.25:1);if(elapsed>Math.max(totalTime(data[$('stance').value].old),totalTime(data[$('stance').value].proposed))+250)running=false;}last=now;render();requestAnimationFrame(tick);}requestAnimationFrame(tick);
window.playtest=()=>({reviewOnly:true,prototype:true,stance:$('stance').value,elapsed,old:read(false),proposed:read(true)});
window.seekRileyContactReview=ms=>{running=false;elapsed=ms;render();return window.playtest();};
