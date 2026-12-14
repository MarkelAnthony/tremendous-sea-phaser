import { voyageSeaArt, voyageFoam } from '../SeaChartIllustrations';
import { assetUrl } from '../../pixellab/templateAssetPaths';
import '../SeaVoyageChart.css';
import '../SeaVoyageRefinements.css';
import './review.css';

const ship = new Image();
ship.src = assetUrl('objects', '7007be3e-78ee-4820-8c8e-aa11a26e9bc4', 'base', 'rotations', 'unknown.png');
const root = document.getElementById('hud-root')!;
root.innerHTML = `<header><small>PHASE 2 · ISOLATED VISUAL STUDY · NOT LIVE</small><h1>Sailing: pixel treatment</h1><p>Same ship, destination text and composition. Sailing transition only; route chart and gameplay are not loaded or modified.</p><button id="pause">Pause both</button> <button id="restart">Restart passage</button></header><main><section><h2>Before · current sailing renderer</h2><div class="viewport"><div class="before sea-chart-screen"><div class="sea-voyage">${voyageSeaArt()}<div class="sea-voyage-title"><small>THE KINDLEROOT · UNDER WAY</small><h2>Sailing to Fight</h2><p>Ocean of Tears · Act 1</p></div><div class="sea-voyage-vessel"><div class="sea-voyage-hull-clip"><img src="${ship.src}" alt="Approved Kindleroot ship"/></div>${voyageFoam()}</div><div class="sea-voyage-caption">The wind carries us onward.<div class="sea-voyage-progress"></div></div></div></div></div></section><section><h2>After · native 640 × 360</h2><div class="viewport"><canvas width="640" height="360" aria-label="Proposed pixel sailing transition"></canvas></div></section></main><article><h2>Audit → changes</h2><ul><li>Sky and sea SVG gradients → five opaque, flat palette bands.</li><li>Curved, translucent waves and foam → placed rectangular clusters, four stepped poses.</li><li>Sub-pixel travel, eased bob and fractional rotation → rounded positions; no rotation.</li><li>Viewport-dependent image sizing → fixed 640 × 360 framebuffer, nearest-neighbor, integer display scale only. Small screens scroll rather than shrink.</li><li>Soft text shadows → hard dark backing and squared trim using existing combat timber/gold/sea colors.</li><li>Regular serif/sans text → pixel-grid rasterized lettering in this proposal. Current combat does not have a shared pixel-font asset; true shared-font integration remains a separate approval decision.</li></ul><p><b>No generated art: 0 art generations.</b> Existing ship art is preserved and rendered with nearest-neighbor; it has not been repainted or palette-reduced. Accordingly it retains its own palette/detail level. This study is not a claim that the whole sailing screen now uses a single limited palette.</p><p>Before reproduces the live SVG/CSS composition with the existing approved ship source. The live ship also has a small display-only bulb cleanup, not applied in this study. Both panels loop the 2.6-second passage for comparison. No routes, saves, combat, or Riley assets are changed. Builder usage is billed separately.</p></article>`;
const canvas = root.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;
const colors = ['#203d50','#436d7d','#163b40','#102d41','#96c7c8','#f0dfb5','#302016','#c8ac70'];
let elapsed = 0, paused = false, previous = performance.now();
const glyphCanvas = document.createElement('canvas'); glyphCanvas.width=640; glyphCanvas.height=24;
const gc=glyphCanvas.getContext('2d')!;
function text(label:string,y:number,size=12):void {
 gc.clearRect(0,0,640,24);gc.font=`bold ${size}px monospace`;gc.textAlign='center';gc.textBaseline='top';gc.fillStyle='#ffffff';gc.fillText(label,320,0);
 const data=gc.getImageData(0,0,640,24);for(let i=0;i<data.data.length;i+=4){data.data[i]=240;data.data[i+1]=223;data.data[i+2]=181;data.data[i+3]=data.data[i+3]>=110?255:0;}gc.putImageData(data,0,0);ctx.drawImage(glyphCanvas,0,y);
}
function rect(x:number,y:number,w:number,h:number,c:string):void{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
function render():void {
 const t=elapsed%2600, pose=Math.floor(t/240)%4;
 rect(0,0,640,360,colors[0]);rect(0,112,640,88,colors[1]);rect(0,200,640,38,colors[2]);rect(0,238,640,122,colors[3]);
 for(const [x,y,w] of [[25,97,93],[284,134,120],[493,104,81]]){rect(x,y,w,3,colors[4]);rect(x+12,y-3,w-26,3,colors[4]);}
 rect(0,199,640,1,colors[4]);
 for(let row=0;row<9;row++)for(let col=0;col<7;col++){
  const x=(col*103+row*31-pose*3+640)%680-20,y=211+row*16;
  rect(x,y,18+(col%3)*5,1,colors[1]);rect(x+7,y+2,12,1,colors[4]);
 }
 const shipSize=185, sx=Math.round(227+(-.08+.20*t/2600)*shipSize),sy=78+[0,1,1,0][pose];
 for(let i=0;i<8;i++){const x=sx-70+i*21-pose*2,y=sy+151+(i%3)*3;rect(x,y,24,2,colors[4]);rect(x+6,y+2,13,1,colors[5]);}
 if(ship.complete&&ship.naturalWidth){ctx.save();ctx.beginPath();ctx.rect(sx,sy,shipSize,Math.floor(shipSize*.88));ctx.clip();ctx.drawImage(ship,sx,sy,shipSize,shipSize);ctx.restore();}
 rect(134,15,372,70,colors[6]);rect(134,15,372,2,colors[7]);rect(134,83,372,2,colors[7]);
 text('THE KINDLEROOT - UNDER WAY',23,10);text('Sailing to Fight',42,16);text('Ocean of Tears - Act 1',65,10);
 rect(182,302,276,30,colors[6]);text('The wind carries us onward.',310,12);rect(275,340,90,2,colors[1]);rect(275,340,Math.floor(90*t/2600),2,colors[5]);
}
function fit():void{const scale=Math.max(1,Math.floor((innerWidth-48)/640));canvas.style.width=`${640*scale}px`;canvas.style.height=`${360*scale}px`;root.querySelectorAll<HTMLElement>('.viewport').forEach(e=>e.style.minHeight=`${360*scale}px`);const before=root.querySelector<HTMLElement>('.before')!;before.style.transform=`scale(${640*scale/1000},${360*scale/700})`;}
window.addEventListener('resize',fit);fit();
const before=root.querySelector<HTMLElement>('.before')!;
document.getElementById('pause')!.onclick=()=>{paused=!paused;root.classList.toggle('paused',paused);document.getElementById('pause')!.textContent=paused?'Resume both':'Pause both';};
document.getElementById('restart')!.onclick=()=>{elapsed=0;before.querySelectorAll<HTMLElement>('*').forEach(e=>{e.style.animation='none';});void before.offsetHeight;before.querySelectorAll<HTMLElement>('*').forEach(e=>e.style.animation='');render();};
function loop(now:number):void{if(!paused)elapsed+=Math.min(100,now-previous);previous=now;render();requestAnimationFrame(loop);}requestAnimationFrame(loop);
Object.assign(window,{playtest:()=>({review:'sailing-pixel',liveChanged:false,native:[canvas.width,canvas.height],display:[canvas.clientWidth,canvas.clientHeight],integerScale:canvas.clientWidth/640,paused,elapsed:Math.round(elapsed),pose:Math.floor((elapsed%2600)/240)%4,shipLoaded:ship.complete&&ship.naturalWidth>0,generatedArt:0}),sailingReviewPause:()=>document.getElementById('pause')!.click()});
