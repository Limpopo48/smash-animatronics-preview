// environment_v195.js
(()=>{
'use strict';
/* Environment v1.99 — in-world controls, anchored to actual instruments in the 1920x1080 art.
 * The background contains the hardware. Only lamp glow and the moving mechanisms are redrawn.
 * No replacement panels, sprite-sheet fragments, rescale-on-hover or skew transforms.
 */
const W=1920,H=1080,AS='assets/environment/v195/';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const defs=[
 {id:'gravity',type:'gravity',x:1618,y:139,w:239,h:115,label:'planet knob'},
 {id:'slow',type:'slider',x:1618,y:255,w:239,h:111,label:'snail slider'},
 {id:'disco',type:'toggle',x:1618,y:367,w:239,h:101,label:'globe button'},
 {id:'magnet',type:'toggle',x:1618,y:468,w:239,h:102,label:'horseshoe magnet'},
 {id:'vacuum',type:'toggle',x:1618,y:572,w:239,h:100,label:'vent rocker'},
 {id:'trampoline',type:'action',x:1508,y:669,w:145,h:214,label:'big red launch button'},
 {id:'garage',type:'terminal',x:1655,y:669,w:139,h:214,label:'garage bay'},
 {id:'workshop',type:'terminal',x:1794,y:669,w:125,h:214,label:'workshop tools'}
];
// Environment purchase economy is intentionally not enabled yet: one press = one action in playtest.
const state={};for(const d of defs)state[d.id]={locked:false,value:0,pressedUntil:0};
const listeners=new Set(),painters=new Set();
let canvas,renderer,ui,base,surface,ctx,ready=false,hover=null,dragSlider=null,capturedPointer=null,lastNow=0,renderQueued=false;
function notify(d,reason='change'){const s=state[d.id];for(const fn of [...listeners])try{fn({id:d.id,type:d.type,...s,reason})}catch(e){console.warn('[Environment onChange]',e)}}
function onChange(fn){if(typeof fn==='function')listeners.add(fn);return()=>listeners.delete(fn)}
function addPainter(fn){if(typeof fn==='function')painters.add(fn);scheduleRender();return()=>painters.delete(fn)}
const art={};
function sprite(c,n,x,y,w,h){const im=art[n];if(im)c.drawImage(im,x,y,w,h)}
function lamp(c,x,y,on){sprite(c,'lamp',x-8,y-8,16,16);if(on){c.save();const g=c.createRadialGradient(x-2,y-2,0,x,y,7);g.addColorStop(0,'#fff9cf');g.addColorStop(.4,'#ffcb42');g.addColorStop(1,'#c45b08');c.fillStyle=g;c.shadowColor='#ffad25';c.shadowBlur=9;c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();c.restore()}}
function drawControl(c,d,now){const s=state[d.id],v=s.locked?0:s.value|0,pressed=now<s.pressedUntil;const {x,y,w,h}=d;const terminal=h>150;const cx=terminal?x+w/2:x+119,cy=terminal?y+119:y+h/2;
 sprite(c,'plate',x,y,w,h);sprite(c,d.id,terminal?x+w/2-34:x+10,terminal?y+15:y+h/2-30,terminal?68:60,terminal?68:60);
 if(d.id==='gravity'||d.id==='magnet'){c.save();c.translate(cx,cy);c.rotate(d.id==='gravity'?(-.75+v*.5):(-.55+v*1.1));sprite(c,'dial',-29,-29,58,58);c.restore()}
 else if(d.id==='slow'){sprite(c,'track',1705,cy-11,101,22);c.save();c.fillStyle='#ffae24';c.fillRect(1719,cy-3,v*34,6);c.restore();sprite(c,'thumb',1719+v*34-7,cy-14,14,28)}
 else if(d.id==='vacuum'){sprite(c,'rocker',cx-20,cy-28,40,56);if(v){c.save();c.fillStyle='rgba(255,155,25,.35)';c.fillRect(cx-13,cy-19,26,38);c.restore()}}
 else if(d.type==='terminal'){c.fillStyle='#17110d';c.fillRect(cx-30,cy-17,60,34);for(let i=0;i<3;i++)lamp(c,cx-18+i*18,cy,pressed)}
 else {const r=terminal?36:28;const k=pressed?.91:1;sprite(c,'button',cx-r*k,cy-r*k,2*r*k,2*r*k);if(v||pressed){c.save();const g=c.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,120,25,.55)');g.addColorStop(1,'rgba(255,30,0,0)');c.fillStyle=g;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill();c.restore()}}
 if(!terminal){const count=d.id==='gravity'?3:d.id==='slow'?2:1;for(let i=0;i<count;i++)lamp(c,x+w-42,y+23+i*23,v>i)}
 if(s.locked)sprite(c,'lock',x+w-30,y+h-35,23,29);
}
function render(now=performance.now()){if(!ready)return;lastNow=now;ctx.clearRect(0,0,W,H);ctx.drawImage(base,0,0,W,H);for(const d of defs)drawControl(ctx,d,now);for(const fn of [...painters])try{fn(ctx,now)}catch(e){console.warn('[Environment painter]',e)}renderer.images.ui_background=surface}
function scheduleRender(){
 if(renderQueued||!ready)return;
 renderQueued=true;requestAnimationFrame(now=>{
  renderQueued=false;render(now);
  if(defs.some(d=>state[d.id].pressedUntil>now))scheduleRender();
 });
}
function mapClient(ev){const r=canvas.getBoundingClientRect(),n=Math.min(r.width/W,r.height/H);return{x:(ev.clientX-r.left-(r.width-W*n)/2)/n,y:(ev.clientY-r.top-(r.height-H*n)/2)/n}}
function inverseCamera(p){const camera=window.__FNAF_GAMEFEEL?.camera,g=window.__FNAF_GAME;const q=camera?.last||camera?.state?.(g)||{x:0,y:0,rot:0,scale:1};const dx=p.x-960-(+q.x||0),dy=p.y-540-(+q.y||0),ca=Math.cos(-(+q.rot||0)),sa=Math.sin(-(+q.rot||0)),sc=(+q.scale||1);return{x:960+(dx*ca-dy*sa)/sc,y:540+(dx*sa+dy*ca)/sc}}
function hit(p){for(let i=defs.length-1;i>=0;i--){const d=defs[i];if(p.x>=d.x&&p.x<=d.x+d.w&&p.y>=d.y&&p.y<=d.y+d.h)return d}return null}
function activate(d,now){const s=state[d.id];s.pressedUntil=now+190;if(s.locked){s.locked=false;s.value=0;notify(d,'unlock')}
 if(d.type==='toggle')s.value=s.value?0:1;
 else if(d.type==='gravity')s.value=(s.value+1)%4;
 else if(d.type==='slider')s.value=(s.value+1)%3;
 else{notify(d,'trigger');scheduleRender();return}
 notify(d,'change');scheduleRender();
}
function sliderFromPoint(p){const d=defs.find(x=>x.id==='slow'),s=state.slow;s.pressedUntil=performance.now()+190;const prev=s.value;const x=clamp(p.x,1719,1787);s.value=x<1736?0:x<1770?1:2;if(prev!==s.value)notify(d,'change');scheduleRender()}
function captureEvent(type,ev){if(!ready||window.__FNAF_ENV_MODAL_OPEN||ui?.modal||ui?.panel>.35)return false;
 const p=inverseCamera(mapClient(ev)),active=capturedPointer===ev.pointerId;
 if(type==='pointerdown'){
  if(ev.button!=null&&ev.button>0)return false;const d=hit(p);if(!d)return false;
  // Priority: active weapon control (detonator), then a physical ragdoll, then cabinet controls.
  const satchel=window.__FNAF_SATCHEL;
  if(satchel?.selected&&satchel.inDet?.(p))return false;
  try{const g=window.__FNAF_MULTI?.facade||window.__FNAF_GAME;if(g?.pick?.(p.x,p.y)||window.__FNAF_CONTROL_V167?.pickSurface?.(p.x,p.y))return false}catch{}
  capturedPointer=ev.pointerId;hover=d.id;canvas.style.cursor='pointer';
  if(d.id==='slow'&&p.x>=1705&&p.y>=291&&p.y<=343){dragSlider='slow';sliderFromPoint(p)}else activate(d,performance.now());
  return true;
 }
 if(type==='pointermove'){
  if(active){if(dragSlider)sliderFromPoint(p);hover=hit(p)?.id||dragSlider||null;canvas.style.cursor='pointer';return true}
  const d=hit(p);hover=d?.id||null;canvas.style.cursor=d?'pointer':'default';return false;
 }
 if((type==='pointerup'||type==='pointercancel')&&active){dragSlider=null;capturedPointer=null;hover=hit(p)?.id||null;canvas.style.cursor=hover?'pointer':'default';return true}
 return false;
}
async function boot(){canvas=document.getElementById('game');renderer=window.__FNAF_RENDERER;ui=window.__FNAF_UI;
 if(!canvas||!renderer||!ui||!document.documentElement.dataset.background){setTimeout(boot,50);return}if(window.__FNAF_ENV_V195)return;
 base=await new Promise((res,rej)=>{const im=new Image;im.onload=()=>res(im);im.onerror=rej;im.src=AS+'office_v199_clean007.webp'});
 await Promise.all(['plate','gravity','slow','disco','magnet','vacuum','trampoline','garage','workshop','dial','button','rocker','track','thumb','lamp','lock'].map(n=>new Promise((res,rej)=>{const im=new Image;im.onload=()=>{art[n]=im;res()};im.onerror=rej;im.src=AS+'panel007/'+n+'.png'})));
 surface=document.createElement('canvas');surface.width=W;surface.height=H;ctx=surface.getContext('2d',{alpha:false});ready=true;
 window.__FNAF_ENV_V195={version:'2.07-layered-controls',defs,state,render,scheduleRender,captureEvent,onChange,addPainter,get(id){return state[id]||null},set(id,value,{unlock=true,reason='api'}={}){const d=defs.find(x=>x.id===id);if(!d)return false;if(unlock)state[id].locked=false;state[id].value=value;notify(d,reason);render();return true},reset(){dragSlider=null;capturedPointer=null;hover=null;for(const d of defs)state[d.id]={locked:false,value:0,pressedUntil:0};for(const d of defs)notify(d,'reset');render()}};
 render();document.documentElement.dataset.environmentV195='ready';console.info('[FNAF v1.99] 10 native-mounted environment controls ready');
}
boot().catch(e=>console.error('[FNAF v1.99] environment UI',e));
})();

;
