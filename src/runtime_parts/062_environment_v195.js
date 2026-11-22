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
function dot(c,x,y,r,on=false,color='#ffc35e'){
 c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=on?color:'#352014';if(on){c.shadowColor=color;c.shadowBlur=11;c.fill()}else c.fill();c.restore();
}
function glow(c,x,y,r,active){if(!active)return;c.save();const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,'rgba(255,194,87,.26)');g.addColorStop(1,'rgba(255,158,35,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.restore()}
function handle(c,x,y,on){c.save();c.translate(x,y);c.rotate(on?-.58:.45);c.shadowColor=on?'#efaa4a':'rgba(0,0,0,.9)';c.shadowBlur=on?9:2;c.fillStyle='#160f0c';c.strokeStyle='#bb8754';c.lineWidth=2;c.beginPath();c.roundRect(-5,-18,10,36,4);c.fill();c.stroke();c.strokeStyle='#f3be75';c.lineWidth=2;c.beginPath();c.moveTo(-2,-13);c.lineTo(-2,10);c.stroke();c.restore()}
function metalDial(c,x,y,r,angle){
 c.save();c.translate(x,y);
 const shadow=c.createRadialGradient(-r*.25,-r*.3,1,0,0,r);
 shadow.addColorStop(0,'#604735');shadow.addColorStop(.55,'#29221d');shadow.addColorStop(.92,'#0c0b0a');shadow.addColorStop(1,'#8b5e31');
 c.shadowColor='#050302';c.shadowBlur=4;c.fillStyle=shadow;c.strokeStyle='#966639';c.lineWidth=2;
 c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();
 c.rotate(angle);c.strokeStyle='#0d0a08';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(-r*.60,-r*.62);c.lineTo(r*.54,r*.68);c.stroke();
 c.strokeStyle='#cf9662';c.lineWidth=2.2;c.beginPath();c.moveTo(-r*.53,-r*.65);c.lineTo(r*.46,r*.57);c.stroke();
 c.restore();
}
function rocker(c,x,y,active){
 c.save();c.translate(x,y);c.fillStyle='#0b0908';c.strokeStyle='#603d25';c.lineWidth=2;
 c.beginPath();c.roundRect(-22,-21,44,42,5);c.fill();c.stroke();
 const gr=c.createLinearGradient(0,-18,0,18);if(active){gr.addColorStop(0,'#b26c35');gr.addColorStop(1,'#231813')}else{gr.addColorStop(0,'#39281c');gr.addColorStop(1,'#916039')}
 c.fillStyle=gr;c.beginPath();c.roundRect(-12,-15,24,30,3);c.fill();
 c.strokeStyle=active?'#ffc478':'#926443';c.lineWidth=2;c.beginPath();c.moveTo(-8,active?-9:10);c.lineTo(8,active?-9:10);c.stroke();c.restore();
}
function pressScale(s,now){
 const timeLeft=(s.pressedUntil||0)-now;
 if(timeLeft<=0||timeLeft>190)return 1;
 return 1-.075*Math.sin(Math.PI*(1-timeLeft/190));
}
function pressGroup(c,x,y,scale,fn){c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-x,-y);fn();c.restore()}
function pressIndent(c,x,y,r,s){
 if(s>=.999)return;
 const k=(1-s)/.075;
 c.save();const g=c.createRadialGradient(x,y,r*.25,x,y,r);
 g.addColorStop(0,`rgba(17,8,4,${.34*k})`);g.addColorStop(.82,`rgba(31,13,4,${.09*k})`);g.addColorStop(1,'rgba(0,0,0,0)');
 c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.restore();
}
function drawControl(c,d,now){const s=state[d.id],active=s.value>0,pressed=now<s.pressedUntil,scale=pressScale(s,now);
 switch(d.id){
 case 'gravity':{
  // Engraved knob remains in place; three small factory indicator lamps show L1–L3.
  pressGroup(c,1741,190,scale,()=>metalDial(c,1741,190,32,(s.value|0)*.52));
  // These centres are measured on the original 1920x1080 panel image.
  // Cover its permanent painted-on lights before drawing real OFF/ON indicators.
  // Align all three lamps at identical x and 30px pitch; status rendered after background art.
  if(active)glow(c,1745,191,52,true);break;
 }
 case 'slow':{
  // Rebuild only the 100x23 mm mechanical track; the painted snail and steel housing never move.
  c.save();c.fillStyle='#0d0b0b';c.strokeStyle='#55321e';c.lineWidth=2;
  c.beginPath();c.roundRect(1705,307,101,22,8);c.fill();c.stroke();
  c.fillStyle='#2c1c11';c.fillRect(1716,317,77,3);
  for(const x of [1719,1753,1787])dot(c,x,332,2.5,false);
  const x=[1719,1753,1787][clamp(s.value|0,0,2)];
  c.translate(x,318);c.scale(scale,scale);c.shadowBlur=active?9:3;c.shadowColor=active?'#fca940':'#000';c.fillStyle='#bd8350';c.strokeStyle='#e4b075';c.lineWidth=1.5;
  c.beginPath();c.roundRect(-6,-12,12,24,3);c.fill();c.stroke();c.fillStyle='#5b3420';c.fillRect(-3,-9,6,18);c.restore();
  if(active)glow(c,x,319,28,true);break;
 }
 case 'disco':glow(c,1745,420,active?55:0,active);if(pressed){c.save();c.fillStyle='rgba(10,4,0,.32)';c.beginPath();c.arc(1745,420,32*(2-scale),0,Math.PI*2);c.fill();c.restore()}break;
 case 'magnet':pressGroup(c,1754,524,scale,()=>metalDial(c,1754,524,27,active?-1.15:.28));glow(c,1750,531,active?60:0,active);break;
 case 'vacuum':pressGroup(c,1758,621,scale,()=>rocker(c,1758,621,active));glow(c,1757,626,active?53:0,active);break;
 case 'time_stop':pressIndent(c,1515,410,35,scale);dot(c,1515,363,4,active);if(active)glow(c,1515,411,45*scale,true);break;
 case 'trampoline':pressIndent(c,1573,789,51,scale);if(pressed)glow(c,1573,789,73,true);break;
 case 'garage':pressIndent(c,1731,777,48,scale);if(pressed)glow(c,1731,777,70,true);break;
 case 'workshop':pressIndent(c,1853,775,45,scale);if(pressed)glow(c,1853,775,65,true);break;
 }
 // Do not draw hover borders: a 3D instrument must not turn into a floating UI button.
}
// v2.06: background's former amber hardware was baked and blurred at screen scale.
// Hardware stays still: a crisp metallic bezel conceals each printed LED/lock.
function indicator(c,x,y,on){
 c.save();c.translate(Math.round(x),Math.round(y));
 const rim=c.createRadialGradient(-2,-2,2,0,0,15);rim.addColorStop(0,'#33231a');rim.addColorStop(.7,'#1b1512');rim.addColorStop(1,'#533a23');
 c.fillStyle=rim;c.strokeStyle='#704c2b';c.lineWidth=1.5;c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.fill();c.stroke();
 const lens=c.createRadialGradient(-2,-3,1,0,0,8);if(on){lens.addColorStop(0,'#fff6c7');lens.addColorStop(.38,'#ffd46b');lens.addColorStop(1,'#a95d1b');c.shadowColor='#ffb53a';c.shadowBlur=13}else{lens.addColorStop(0,'#382a23');lens.addColorStop(.55,'#221a18');lens.addColorStop(1,'#110f0e')}
 c.fillStyle=lens;c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fill();c.restore();
}
function cabinetMechanismIcons(c){
 // Tick-rate hardware is removed from the background texture itself.
 // Redraw crisp pictograms on the right control stack to replace blurry baked icons.
 const chips=[['gravity',1671,171],['slow',1669,283],['disco',1671,395],['magnet',1669,503],['vacuum',1669,611]];
 for(const [id,x,y] of chips){
  c.save();c.translate(x,y);
  c.fillStyle='#140f0d';c.strokeStyle='#7b5230';c.lineWidth=2;
  c.beginPath();c.roundRect(-28,-28,56,56,13);c.fill();c.stroke();
  c.strokeStyle='#e4be86';c.fillStyle='#e4be86';c.lineWidth=2.7;c.lineCap='round';
  if(id==='gravity'){c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.stroke();c.beginPath();c.ellipse(0,0,24,9,.42,0,Math.PI*2);c.stroke();c.beginPath();c.arc(14,-12,2.6,0,Math.PI*2);c.fill();}
  if(id==='slow'){c.beginPath();c.arc(-4,0,12,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(-4,0);c.lineTo(-4,-7);c.moveTo(-4,0);c.lineTo(3,4);c.stroke();c.beginPath();c.moveTo(10,7);c.bezierCurveTo(15,11,22,9,23,4);c.bezierCurveTo(24,-1,20,-6,15,-6);c.stroke();}
  if(id==='disco'){c.beginPath();c.arc(0,0,13,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(-13,0);c.lineTo(13,0);c.moveTo(0,-13);c.lineTo(0,13);c.moveTo(-9,-9);c.lineTo(9,9);c.moveTo(9,-9);c.lineTo(-9,9);c.stroke();}
  if(id==='magnet'){c.beginPath();c.moveTo(-12,-9);c.lineTo(-12,7);c.bezierCurveTo(-12,17,12,17,12,7);c.lineTo(12,-9);c.stroke();c.strokeStyle='#c9873f';c.beginPath();c.moveTo(-12,7);c.lineTo(-5,7);c.moveTo(12,7);c.lineTo(5,7);c.stroke();}
  if(id==='vacuum'){c.beginPath();c.moveTo(-13,-4);c.lineTo(2,-4);c.lineTo(2,-10);c.lineTo(13,0);c.lineTo(2,10);c.lineTo(2,4);c.lineTo(-13,4);c.stroke();}
  c.restore();
 }
}
function sharpLock(c,x,y,locked=true){
 // Same metal housing, centre and padding for every cabinet lock.
 if(!locked)return;
 c.save();c.translate(Math.round(x),Math.round(y));
 c.fillStyle="#15100e";c.strokeStyle="#78502d";c.lineWidth=1.6;
 c.beginPath();c.arc(0,-1,20,0,Math.PI*2);c.fill();c.stroke();c.shadowColor='rgba(0,0,0,.8)';c.shadowBlur=2;
 c.strokeStyle='#e4ac36';c.lineWidth=4;c.lineCap='round';
 c.beginPath();c.moveTo(-8,-4);c.lineTo(-8,-13);c.bezierCurveTo(-8,-23,8,-23,8,-13);c.lineTo(8,-4);c.stroke();
 c.fillStyle='#e9b43c';c.strokeStyle='#6d4314';c.lineWidth=1.3;c.beginPath();c.roundRect(-13,-6,26,22,3);c.fill();c.stroke();
 c.fillStyle='#42260b';c.beginPath();c.arc(0,2,2.4,0,Math.PI*2);c.fill();c.fillRect(-1.1,3,2.2,7);c.restore();
}
function cabinetStatus(c){
 const grav=state.gravity?.value|0;
 for(let i=0;i<3;i++)indicator(c,1810,160+i*31,i<grav&&!state.gravity?.locked);
 // Separate device states: only the active one illuminates its LED.
 indicator(c,1811,525,!!state.magnet?.value&&!state.magnet?.locked);
 indicator(c,1811,625,!!state.vacuum?.value&&!state.vacuum?.locked);
 // Action terminals are momentary. Their light fades with the existing tween.
 const now=performance.now();indicator(c,1712,708,(state.garage?.pressedUntil||0)>now);
 indicator(c,1834,710,(state.workshop?.pressedUntil||0)>now);
 // Sharp locks use their own tiny metal housing instead of resampling blurry base pixels.
 for(const [id,x,y] of [['gravity',1834,219],['slow',1834,332],['disco',1834,440],['magnet',1834,526],['vacuum',1834,631],['trampoline',1609,847],['garage',1741,831],['workshop',1851,840]])sharpLock(c,x,y,!!state[id]?.locked||(!state[id]?.value&&(state[id]?.pressedUntil||0)<=now));
}
function render(now=performance.now()){if(!ready)return;lastNow=now;ctx.clearRect(0,0,W,H);ctx.drawImage(base,0,0,W,H);for(const fn of [...painters])try{fn(ctx,now)}catch(e){console.warn('[Environment painter]',e)}cabinetMechanismIcons(ctx);for(const d of defs)drawControl(ctx,d,now);cabinetStatus(ctx);renderer.images.ui_background=surface}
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
 base=await new Promise((res,rej)=>{const im=new Image;im.onload=()=>res(im);im.onerror=rej;im.src=AS+'office_v199.webp'});
 surface=document.createElement('canvas');surface.width=W;surface.height=H;ctx=surface.getContext('2d',{alpha:false});ready=true;
 window.__FNAF_ENV_V195={version:'2.06-native-controls',defs,state,render,scheduleRender,captureEvent,onChange,addPainter,get(id){return state[id]||null},set(id,value,{unlock=true,reason='api'}={}){const d=defs.find(x=>x.id===id);if(!d)return false;if(unlock)state[id].locked=false;state[id].value=value;notify(d,reason);render();return true},reset(){dragSlider=null;capturedPointer=null;hover=null;for(const d of defs)state[d.id]={locked:false,value:0,pressedUntil:0};for(const d of defs)notify(d,'reset');render()}};
 render();document.documentElement.dataset.environmentV195='ready';console.info('[FNAF v1.99] 10 native-mounted environment controls ready');
}
boot().catch(e=>console.error('[FNAF v1.99] environment UI',e));
})();

;
