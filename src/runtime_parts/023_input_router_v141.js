// input_router_v141.js
(()=>{
'use strict';
/* Beat-the-Boss style input arbitration.
 * - UI always wins.
 * - With no weapon selected, stock game input remains untouched.
 * - With a weapon selected, a press that begins on the ragdoll enters a short
 *   intent window: move immediately => grab/throw; stay still => weapon input.
 * This keeps hold/contact weapons usable while restoring direct ragdoll play.
 */
const LOGICAL_W=1920, LOGICAL_H=1080;
const COMMIT_MOUSE_MS=82;
const COMMIT_TOUCH_MS=105;
const DRAG_MOUSE_PX=9;
const DRAG_TOUCH_PX=14;
const MAX_THROW_SPEED=4600;
const states=new Map();
const canvas=()=>document.getElementById('game');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function map(ev){
  const c=canvas(); if(!c)return null;
  const r=c.getBoundingClientRect();
  const n=Math.min(r.width/LOGICAL_W,r.height/LOGICAL_H)||1;
  return {
    x:(ev.clientX-r.left-(r.width-LOGICAL_W*n)/2)/n,
    y:(ev.clientY-r.top-(r.height-LOGICAL_H*n)/2)/n,
    clientX:ev.clientX, clientY:ev.clientY
  };
}
function blocked(p){
  const ui=window.__FNAF_UI;
  if(!p||!ui||window.__FNAF_PLATFORM_PAUSED)return true;
  if(ui.modal||ui.panel>.35)return true;
  return !!ui.hit?.(p.x,p.y);
}
function activeWeapon(){
  const name=window.__FNAF_ACTIVE_WEAPON;
  // v1.67 migrated families have a single owner in input_control_v167.js.
  // Never let the legacy router create a second pending/synthetic gesture for them.
  if(window.__FNAF_CONTROL_V167?.targets?.includes?.(name))return null;
  // v2.26 owns full press/hold gestures for its three replacement slots.
  if(window.__FNAF_WEAPONS_V226?.systems?.[name])return null;
  const sys=window.__FNAF_WEAPON_HUB?.systems?.[name];
  return name&&sys?.selected?name:null;
}
function swallow(ev){
  ev.preventDefault?.();
  ev.stopImmediatePropagation?.();
  ev.stopPropagation?.();
}
function synthetic(type,s,source){
  const c=canvas(); if(!c)return;
  let ev;
  const init={
    bubbles:true,cancelable:true,composed:true,
    pointerId:s.id,pointerType:s.pointerType||'mouse',isPrimary:s.isPrimary!==false,
    clientX:s.clientX,clientY:s.clientY,
    button:type==='pointerdown'?0:(source?.button??0),
    buttons:type==='pointerdown'?1:0,
    pressure:type==='pointerdown'?.5:0,
    width:source?.width||1,height:source?.height||1,
    ctrlKey:!!source?.ctrlKey,shiftKey:!!source?.shiftKey,altKey:!!source?.altKey,metaKey:!!source?.metaKey
  };
  try{ev=new PointerEvent(type,init)}catch{ev=new MouseEvent(type,{...init,bubbles:true,cancelable:true})}
  try{Object.defineProperty(ev,'__fnafRouterPass',{value:true})}catch{ev.__fnafRouterPass=true}
  c.dispatchEvent(ev);
}
function setDragVisual(on){
  document.documentElement.classList.toggle('fnaf-ragdoll-drag',!!on);
  const c=canvas(); if(c)c.classList.toggle('fnaf-ragdoll-drag-cursor',!!on);
  window.__FNAF_RAGDOLL_DRAG_ACTIVE=!!on;
}
function beginDrag(s,p,ev){
  clearTimeout(s.timer); s.timer=0;
  s.mode='drag'; s.lastTime=ev.timeStamp||performance.now();
  s.x=p.x;s.y=p.y;s.clientX=ev.clientX;s.clientY=ev.clientY;
  s.vx=0;s.vy=0;
  try{window.__FNAF_INPUT?.cancel?.()}catch{}
  try{
    window.__FNAF_GAME.beginDrag(s.part,s.startX,s.startY);
    window.__FNAF_GAME.moveDrag(p.x,p.y);
  }catch(err){console.error('[Input v1.41] beginDrag failed',err);s.mode='cancelled';return}
  setDragVisual(true);
  const c=canvas(); if(c)c.style.cursor='grabbing';
}
function commitWeapon(s,source){
  if(s.mode!=='pending')return;
  s.mode='weapon';
  clearTimeout(s.timer);s.timer=0;
  synthetic('pointerdown',s,source||s.source);
}
function syncWeaponAim(x,y){const name=window.__FNAF_ACTIVE_WEAPON,sys=window.__FNAF_WEAPON_HUB?.systems?.[name];if(sys){if(Number.isFinite(x))sys.aimX=x;if(Number.isFinite(y))sys.aimY=y}}
function finishDrag(s,cancel=false){
  let vx=cancel?0:s.vx,vy=cancel?0:s.vy;
  const now=performance.now();
  if(now-s.lastTime>100){vx=0;vy=0}
  vx=clamp(vx,-MAX_THROW_SPEED,MAX_THROW_SPEED);
  vy=clamp(vy,-MAX_THROW_SPEED,MAX_THROW_SPEED);
  try{window.__FNAF_GAME.endDrag(vx,vy,cancel)}catch(err){console.error('[Input v1.41] endDrag failed',err)}
  syncWeaponAim(s.x,s.y);
  setDragVisual(false);
  const c=canvas();if(c){const over=!cancel&&window.__FNAF_GAME?.pick?.(s.x,s.y);c.classList.toggle('fnaf-grab-hover',!!over);c.style.cursor=over?'grab':'crosshair'}
}
function clearState(id,cancelDrag=false){
  const s=states.get(id);if(!s)return;
  clearTimeout(s.timer);
  if(cancelDrag&&s.mode==='drag')finishDrag(s,true);
  states.delete(id);
}

function onDown(ev){
  if(ev.__fnafRouterPass||ev.target!==canvas()||ev.button>0||ev.isPrimary===false)return;
  const game=window.__FNAF_GAME,ui=window.__FNAF_UI;
  if(!game||!ui||!activeWeapon())return; // stock input if no weapon is selected
  const p=map(ev);if(blocked(p))return;
  const part=game.pick?.(p.x,p.y);if(!part)return; // empty arena => weapon behaves normally
  const s={
    id:ev.pointerId,part,weapon:activeWeapon(),mode:'pending',
    startX:p.x,startY:p.y,x:p.x,y:p.y,clientX:ev.clientX,clientY:ev.clientY,
    vx:0,vy:0,lastTime:ev.timeStamp||performance.now(),pointerType:ev.pointerType||'mouse',
    isPrimary:ev.isPrimary!==false,source:ev,timer:0
  };
  states.set(s.id,s);
  try{canvas()?.setPointerCapture?.(ev.pointerId)}catch{}
  const ms=s.pointerType==='mouse'?COMMIT_MOUSE_MS:COMMIT_TOUCH_MS;
  s.timer=setTimeout(()=>{if(states.get(s.id)===s&&s.mode==='pending')commitWeapon(s,s.source)},ms);
  swallow(ev);
}
function onMove(ev){
  if(ev.__fnafRouterPass)return;
  const s=states.get(ev.pointerId),p=map(ev),game=window.__FNAF_GAME,ui=window.__FNAF_UI,c=canvas();
  if(!s){
    // Purely visual hint: grab cursor when a weapon is selected but the pointer is over ragdoll.
    if(ev.target===c&&p&&game&&ui&&activeWeapon()&&!blocked(p)&&game.pick?.(p.x,p.y))c.classList.add('fnaf-grab-hover');
    else c?.classList.remove('fnaf-grab-hover');
    return;
  }
  if(!p)return;
  s.clientX=ev.clientX;s.clientY=ev.clientY;
  if(s.mode==='pending'){
    const threshold=s.pointerType==='mouse'?DRAG_MOUSE_PX:DRAG_TOUCH_PX;
    if(Math.hypot(p.x-s.startX,p.y-s.startY)>=threshold){beginDrag(s,p,ev)}
    swallow(ev);
    return;
  }
  if(s.mode==='drag'){
    const now=ev.timeStamp||performance.now(),dt=clamp((now-s.lastTime)/1000,.005,.08);
    s.vx=s.vx*.35+((p.x-s.x)/dt)*.65;
    s.vy=s.vy*.35+((p.y-s.y)/dt)*.65;
    s.x=p.x;s.y=p.y;s.lastTime=now;
    try{window.__FNAF_GAME.moveDrag(p.x,p.y)}catch{}
    if(c)c.style.cursor='grabbing';
    swallow(ev);
    return;
  }
  // mode==='weapon': real move continues to the normal weapon handlers.
}
function onUp(ev){
  if(ev.__fnafRouterPass)return;
  const s=states.get(ev.pointerId);if(!s)return;
  if(s.mode==='pending'){
    clearTimeout(s.timer);s.timer=0;
    if(ev.type!=='pointerup'){
      states.delete(ev.pointerId);
      try{canvas()?.releasePointerCapture?.(ev.pointerId)}catch{}
      swallow(ev);
      return;
    }
    // Fast tap: commit weapon while the native pointer is still alive, then allow
    // this real pointerup to reach the normal weapon handler.
    commitWeapon(s,ev);
    states.delete(ev.pointerId);
    return;
  }
  if(s.mode==='drag'){
    if(ev.type==='pointerup'){const p=map(ev);if(p){const now=ev.timeStamp||performance.now(),dt=clamp((now-s.lastTime)/1000,.005,.08);s.vx=s.vx*.35+((p.x-s.x)/dt)*.65;s.vy=s.vy*.35+((p.y-s.y)/dt)*.65;s.x=p.x;s.y=p.y;s.lastTime=now}}
    finishDrag(s,ev.type!=='pointerup');
    states.delete(ev.pointerId);
    try{canvas()?.releasePointerCapture?.(ev.pointerId)}catch{}
    swallow(ev);
    return;
  }
  // weapon already owns the gesture; let the real up/cancel through.
  states.delete(ev.pointerId);
}
function cancelAll(){for(const [id,s] of [...states]){clearTimeout(s.timer);if(s.mode==='drag')finishDrag(s,true);states.delete(id)}setDragVisual(false)}

window.addEventListener('pointerdown',onDown,true);
window.addEventListener('pointermove',onMove,true);
window.addEventListener('pointerup',onUp,true);
window.addEventListener('pointercancel',onUp,true);
window.addEventListener('blur',cancelAll,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAll()},true);

const style=document.createElement('style');
style.id='fnaf-input-router-v141-style';
style.textContent=`
#game.fnaf-grab-hover{cursor:grab!important}
#game.fnaf-ragdoll-drag-cursor{cursor:grabbing!important}
`;
document.head.appendChild(style);
window.__FNAF_INPUT_ROUTER={version:'1.48',states,map,activeWeapon,cancelAll,config:{commitMouseMs:COMMIT_MOUSE_MS,commitTouchMs:COMMIT_TOUCH_MS,dragMousePx:DRAG_MOUSE_PX,dragTouchPx:DRAG_TOUCH_PX,maxThrowSpeed:MAX_THROW_SPEED},_debug:{onDown,onMove,onUp}};
document.documentElement.dataset.inputRouterV148='ready';
console.info('[FNAF v1.48] Drag keeps world VFX visible');
})();

;
