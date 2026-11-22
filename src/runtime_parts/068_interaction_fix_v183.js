// interaction_fix_v183.js
(()=>{
'use strict';
/* FNAF v1.83 — universal ragdoll drag takeover.
 * When the player grabs the animatronic, held/continuous weapon state is cancelled
 * and only the held weapon rendering is suppressed. World projectiles/VFX remain alive.
 */
const hub=()=>window.__FNAF_WEAPON_HUB;
const game=()=>window.__FNAF_GAME;
const patchedDraws=new WeakSet();
const hubRefs=()=>new Set(Object.values(hub()?.systems||{}).filter(Boolean));
function dragging(){return !!(window.__FNAF_RAGDOLL_DRAG_ACTIVE||game()?.drag)}
function stopObject(o){
  if(!o||typeof o!=='object')return;
  try{o.pointerDown=false}catch{}
  try{o.pointerId=null}catch{}
  try{if('charge' in o)o.charge=0}catch{}
  try{if('target' in o)o.target=null}catch{}
  try{if('contactPart' in o)o.contactPart=null}catch{}
  try{if('embedded' in o)o.embedded=null}catch{}
  try{if('tether' in o)o.tether=null}catch{}
  const fns=['stopActive','stopAudio','stopBlower','stopSpinner','stopBurstSound','onTriggerUp'];
  for(const k of fns)try{if(typeof o[k]==='function')o[k]()}catch{}
}
function candidateObjects(){
  const out=new Set(Object.values(hub()?.systems||{}).filter(Boolean));
  const explicit=['__FNAF_WEAPON_PACK','__FNAF_WEAPONS_V116','__FNAF_WEAPONS_V117','__FNAF_LMG','__FNAF_TESLA','__FNAF_HARPOON','__FNAF_LASER','__FNAF_CRYO','__FNAF_MINIGUN','__FNAF_FIREAXE','__FNAF_JACKHAMMER','__FNAF_BALLOON','__FNAF_FIREWORK','__FNAF_PAINT'];
  for(const k of explicit)try{if(window[k]&&typeof window[k]==='object')out.add(window[k])}catch{}
  for(const k of Object.getOwnPropertyNames(window)){
    if(!k.startsWith('__FNAF_'))continue;
    try{const o=window[k];if(o&&typeof o==='object'&&(typeof o.draw==='function'||typeof o.update==='function'))out.add(o)}catch{}
  }
  return [...out];
}
function cancelContinuous(){for(const o of candidateObjects())stopObject(o)}
function selectedChildren(o,refs){
  const arr=[];
  if(o&&typeof o.selected==='boolean')arr.push(o);
  if(!o||typeof o!=='object')return arr;
  for(const k of Object.keys(o)){
    let v;try{v=o[k]}catch{continue}
    if(v&&typeof v==='object'&&typeof v.selected==='boolean'&&(refs.has(v)||k==='blower'||k==='spinner'||k==='boomerang'||k==='hammer'||k==='grenade'||k==='chainsaw'||k==='spring'||k==='sawlauncher'))arr.push(v);
  }
  return [...new Set(arr)];
}
function patchDraw(o){
  if(!o||typeof o.draw!=='function'||patchedDraws.has(o))return;
  const refs=hubRefs(),targets=selectedChildren(o,refs);if(!targets.length)return;
  const old=o.draw.bind(o);o.__v183LegacyDraw=old;
  o.draw=function(...args){
    if(!dragging())return old(...args);
    const prev=targets.map(x=>x.selected);
    for(const x of targets)x.selected=false;
    try{return old(...args)}finally{targets.forEach((x,i)=>x.selected=prev[i])}
  };
  patchedDraws.add(o);
}
function patchAll(){for(const o of candidateObjects())patchDraw(o)}
function patchGame(){
  const g=game();if(!g||g.__v183DragPatched)return false;g.__v183DragPatched=true;
  const begin=g.beginDrag?.bind(g),end=g.endDrag?.bind(g);
  if(begin)g.beginDrag=function(...args){window.__FNAF_RAGDOLL_DRAG_ACTIVE=true;cancelContinuous();return begin(...args)};
  if(end)g.endDrag=function(...args){try{return end(...args)}finally{window.__FNAF_RAGDOLL_DRAG_ACTIVE=false}};
  return true;
}
// Patch synchronously, then retry briefly during boot for any late-created weapon systems.
// Do not scan all __FNAF_* globals every animation frame: that would add permanent mobile overhead.
let startupPass=0;
function startupPatch(){
  patchGame();patchAll();
  startupPass++;
  if(startupPass<24)setTimeout(startupPatch,180);
}
startupPatch();
window.__FNAF_INTERACTION_V183={version:'1.83.1',cancelContinuous,patchAll,get dragging(){return dragging()}};
document.documentElement.dataset.interactionV183='ready';
console.info('[FNAF v1.83] universal drag takeover ready');
})();

;
