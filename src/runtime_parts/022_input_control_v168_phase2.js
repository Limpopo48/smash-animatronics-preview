// input_control_v168_phase2.js
(()=>{
'use strict';
/* FNAF v1.68 — Control Core phase 2.
 * Migrates every weapon not owned by v1.67 to the same single-gesture-owner policy.
 * Legacy weapon listeners remain physically registered but never receive gameplay pointer events
 * for migrated IDs because this capture listener claims/stops them first.
 */
const PHASE1=new Set(['pistol','rifle','awp','shotgun','paint','minigun','railgun','ram','sonic']);
const TARGETS=new Set(['bottles','darts','hammer','bowling','grenade','chainsaw','spring','sawlauncher','flamethrower','rpg','nailgun','boomerang','blower','fan','spinner','yoyo','lmg','tesla','tank','laser','fireaxe','jackhammer','firework','glue','balloon','gas','airstrike','seismic','cluster','incendiary','nuke','bouncebomb','satchel','shuriken','shredder','singularity','press','morphizer','slap','tennis','piratecannon','drones','orbital']);
const CSS_MOUSE=8,CSS_TOUCH=12,INTENT_MOUSE=140,INTENT_TOUCH=170,MAX_THROW=4600;
const canvas=()=>document.getElementById('game'), hub=()=>window.__FNAF_WEAPON_HUB, game=()=>window.__FNAF_GAME, ui=()=>window.__FNAF_UI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let owner=null,gestureSeq=0,lastPaused=false;
const cancelledPointers=new Set();
function now(){return performance.now()/1000}
function C(){return window.__FNAF_CONTROL_V167}
function ctx(ev,cam=null){return C()?.context?.(ev,cam)||null}
function pickGrab(x,y){return C()?.pickGrab?.(x,y)||game()?.pick?.(x,y)||null}
function pickSurface(x,y){return C()?.pickSurface?.(x,y)||null}
function active(){const id=window.__FNAF_ACTIVE_WEAPON,s=hub()?.systems?.[id];return id&&TARGETS.has(id)&&s?.selected?{id,registry:s}:null}
function blocked(c){const U=ui();if(!c||!c.inside||!U||window.__FNAF_PLATFORM_PAUSED)return true;if(U.modal||U.panel>.35)return true;return !!U.hit?.(c.sceneX,c.sceneY)}
function swallow(e,prevent=true){if(prevent)e.preventDefault?.();e.stopImmediatePropagation?.();e.stopPropagation?.()}
function cap(id){try{canvas()?.setPointerCapture?.(id)}catch{}}
function uncap(id){try{canvas()?.releasePointerCapture?.(id)}catch{}}

/* Fixed handedness + stateless angle for phase-2 owners. */
(function patchAim(){const A=window.__FNAF_AIM;if(!A){setTimeout(patchAim,20);return}if(A.__v168Fixed)return;A.__v168Fixed=true;const oldF=A.facing?.bind(A),oldA=A.angle?.bind(A);A.facing=function(sys,...args){if(sys?.__fnafFixedHand)return sys.__fnafFixedHand;return oldF?oldF(sys,...args):1};A.angle=function(sys,target,max){if(sys?.__fnafFixedHand)return Number.isFinite(target)?target:0;return oldA?oldA(sys,target,max):target};})();

const marker=document.createElement('div');marker.id='aim-v168';Object.assign(marker.style,{position:'fixed',left:'0',top:'0',width:'16px',height:'16px',marginLeft:'-8px',marginTop:'-8px',border:'2px solid rgba(255,58,58,.98)',borderRadius:'50%',boxSizing:'border-box',boxShadow:'0 0 8px rgba(255,38,38,.62),0 0 0 1px rgba(0,0,0,.85)',pointerEvents:'none',zIndex:'36',display:'none'});const md=document.createElement('div');Object.assign(md.style,{position:'absolute',width:'4px',height:'4px',left:'4px',top:'4px',borderRadius:'50%',background:'#ff3434'});marker.appendChild(md);document.body.appendChild(marker);
const NO_MARKER=new Set(['hammer','chainsaw','spring','bowling','fan','spinner','yoyo','fireaxe','jackhammer','trap','press','morphizer','slap','lunar','laser']);
function markerAt(c,grab=false,id=window.__FNAF_ACTIVE_WEAPON){if(!c||c.pointerType==='touch'||blocked(c)||owner?.mode==='drag'||NO_MARKER.has(id)){marker.style.display='none';return}marker.style.display='block';marker.style.transform=`translate(${c.clientX}px,${c.clientY}px)`;marker.style.borderColor=grab?'rgba(255,45,45,.98)':'rgba(255,58,58,.98)';canvas().style.cursor='none'}
function hideMarker(){marker.style.display='none'}

function resolve(id){
  if(['hammer','grenade','chainsaw','spring','sawlauncher'].includes(id))return window.__FNAF_WEAPON_PACK;
  if(['flamethrower','rpg','nailgun'].includes(id))return window.__FNAF_WEAPONS_V116;
  if(['boomerang','blower','spinner'].includes(id))return window.__FNAF_WEAPONS_V117;
  if(['yoyo','bowling','fan'].includes(id))return window.__FNAF_WEAPONS_V130;
  return hub()?.systems?.[id]||null;
}
function point(c){return{x:c.worldX,y:c.worldY}}
function scenePoint(c){return{x:c.sceneX,y:c.sceneY}}
function setAim(ctrl,c){if(!ctrl)return;ctrl.__fnafFixedHand=1;if(typeof ctrl.setAimContext==='function'){ctrl.setAimContext(c);return}if(typeof ctrl.updateAim==='function'&&ctrl===window.__FNAF_WEAPON_PACK)ctrl.updateAim(point(c));else{ctrl.aimX=c.worldX;ctrl.aimY=c.worldY}}
function setPointer(ctrl,c,on){if(!ctrl)return;ctrl.pointerDown=!!on;ctrl.pointerId=on?c.pointerId:null}

/* Source-side legacy methods that encoded side directly from X rather than __FNAF_AIM. */
function patchSpecials(){
 const list=[window.__FNAF_WEAPON_PACK,window.__FNAF_WEAPONS_V116,window.__FNAF_WEAPONS_V117,window.__FNAF_WEAPONS_V130,window.__FNAF_FIREAXE,window.__FNAF_SHREDDER];
 for(const s of list)if(s)s.__fnafFixedHand=1;
}

function interactive(id,c){const sys=resolve(id),p=point(c);if(id==='satchel'&&sys?.inDet?.(p))return true;if(id==='morphizer'&&sys?.buttonAt?.(p))return true;if((id==='tank'||id==='laser')&&sys?.buttonAt?.(scenePoint(c)))return true;return false}

function directBegin(id,s,c){const t=now(),p=point(c),bp=(id==='tank'||id==='laser')?scenePoint(c):p,button=s?.buttonAt?.(bp);if((id==='tank'||id==='laser')&&button){s.onButton?.(bp,t);return}setAim(s,c);
 if(id==='laser'){s.pointerDown=false;s.beginAim?.(t,p,c.pointerType);return}setPointer(s,c,true);
 switch(id){
  case'lmg': if(!s.reloading)s.fire?.(t);break;
  case'tesla': s.lastTick=t-.2;break;
  case'tank': s.fire?.(t,p);break;
  
  default:s.onDown?.(t,p);break;
 }}
function directRelease(id,s,c){const t=now(),p=point(c),bp=(id==='tank'||id==='laser')?scenePoint(c):p,button=s?.buttonAt?.(bp);if(!button)setAim(s,c);setPointer(s,c,false);
 switch(id){
  case'tesla':s.target=null;break;
  case'tank':s.release?.();break;
  case'laser':s.endAim?.(t,p);break;
  
  default:s.onUp?.(t,p);break;
 }}
function directCancel(id,s){if(!s)return;s.pointerDown=false;s.pointerId=null;
 switch(id){case'tesla':s.target=null;break;case'tank':s.release?.();break;case'laser':s.endAim?.();break;case'jackhammer':s.contactPart=null;s.stopAudio?.();break;case'glue':s.acc=0;break;case'fireaxe':s.embedded=null;break;}
}

function groupedBegin(id,s,c){const t=now(),p=point(c);setAim(s,c);setPointer(s,c,true);
 if(s===window.__FNAF_WEAPON_PACK){if(id==='hammer')s.startHammer(t,p.x,p.y);else if(id==='grenade')s.throwGrenade(t,p.x,p.y);else if(id==='chainsaw')s.startSaw();else if(id==='spring')s.startPunch(t,p.x,p.y);else if(id==='sawlauncher')s.fireSawLauncher(t);return}
 if(s===window.__FNAF_WEAPONS_V116){if(id==='flamethrower')s.startFlame();else if(id==='rpg')s.fireRpg(t);else if(id==='nailgun')s.fireNail(t);return}
 if(s===window.__FNAF_WEAPONS_V117){if(id==='boomerang')s.throwBoomerang(t,p.x,p.y);else if(id==='blower')s.startBlower();else if(id==='spinner')s.startSpinner();return}
 if(s===window.__FNAF_WEAPONS_V130){s.lastPointer={x:p.x,y:p.y,t:performance.now()};s.pointerVX=s.pointerVY=0;if(id==='yoyo')s.startYoyo(p.x,p.y);else if(id==='bowling')s.startBowling(p.x,p.y);else if(id==='fan')s.startFan(p.x,p.y);return}
}
function groupedMove(id,s,c){const p=point(c);if(s===window.__FNAF_WEAPON_PACK){s.updateAim(p);return}s.aimX=p.x;s.aimY=p.y;
 if(s===window.__FNAF_WEAPONS_V130){const ms=performance.now(),lp=s.lastPointer,dt=lp?clamp((ms-lp.t)/1000,.005,.08):.016;if(lp){s.pointerVX=s.pointerVX*.35+(p.x-lp.x)/dt*.65;s.pointerVY=s.pointerVY*.35+(p.y-lp.y)/dt*.65}s.lastPointer={x:p.x,y:p.y,t:ms};if(s.chain){s.chain.anchorX=p.x;s.chain.anchorY=p.y}if(s.ball?.held){s.ball.x=clamp(p.x,55,1865);s.ball.y=clamp(p.y,55,995)}if(s.fanObj?.held){s.fanObj.x=clamp(p.x,155,1765);s.fanObj.y=clamp(p.y,155,845);s.fanObj.vx=s.pointerVX;s.fanObj.vy=s.pointerVY;s.fanObj.angle=clamp(s.pointerVX*.00016,-.48,.48)}}
}
function groupedRelease(id,s){s.pointerDown=false;s.pointerId=null;if(s===window.__FNAF_WEAPON_PACK){s.stopSaw();return}if(s===window.__FNAF_WEAPONS_V116){s.stopFlame();return}if(s===window.__FNAF_WEAPONS_V117){s.stopBlower();s.stopSpinner();return}if(s===window.__FNAF_WEAPONS_V130){s.release();s.resetPointer();return}}
function groupedCancel(id,s){if(!s)return;s.pointerDown=false;s.pointerId=null;if(s===window.__FNAF_WEAPON_PACK){s.stopSaw();return}if(s===window.__FNAF_WEAPONS_V116){s.stopFlame();return}if(s===window.__FNAF_WEAPONS_V117){s.stopBlower();s.stopSpinner();return}if(s===window.__FNAF_WEAPONS_V130){if(id==='yoyo')s.chain=null;if(id==='bowling'&&s.ball?.held){s.ball.held=false;s.ball.vx=s.ball.vy=0}if(id==='fan'&&s.fanObj?.held){s.fanObj.held=false;s.fanObj.vx=s.fanObj.vy=s.fanObj.av=0}s.resetPointer();return}}
function isGrouped(s){return s===window.__FNAF_WEAPON_PACK||s===window.__FNAF_WEAPONS_V116||s===window.__FNAF_WEAPONS_V117||s===window.__FNAF_WEAPONS_V130}
function adapter(id){patchSpecials();const s=resolve(id);if(!s)return null;s.__fnafFixedHand=1;const overButton=c=>(id==='tank'||id==='laser')&&s?.buttonAt?.(scenePoint(c));return{id,sys:s,setAim(c){if(!overButton(c))setAim(s,c)},begin(c){isGrouped(s)?groupedBegin(id,s,c):directBegin(id,s,c)},move(c){if(!overButton(c)){isGrouped(s)?groupedMove(id,s,c):setAim(s,c);s.onMove?.(now(),point(c))}},release(c){isGrouped(s)?groupedRelease(id,s):directRelease(id,s,c)},cancel(){isGrouped(s)?groupedCancel(id,s):directCancel(id,s)},tap(c){this.begin(c);this.release(c)}}}

function addSample(o,c){o.maxClientDistance=Math.max(o.maxClientDistance||0,Math.hypot(c.clientX-o.startClientX,c.clientY-o.startClientY));o.samples.push({x:c.clientX,y:c.clientY,t:c.eventTime});const cutoff=c.eventTime-120;o.samples=o.samples.filter(q=>q.t>=cutoff)}
function throwVel(o){const s=o.samples;if(s.length<2)return{x:0,y:0};const last=s[s.length-1];let first=s[0];for(const q of s){if(last.t-q.t<=95){first=q;break}}const dt=(last.t-first.t)/1000;if(dt<.012)return{x:0,y:0};const sc=o.viewportScale||1;let vx=(last.x-first.x)/sc/dt,vy=(last.y-first.y)/sc/dt,m=Math.hypot(vx,vy);if(m>MAX_THROW){const k=MAX_THROW/m;vx*=k;vy*=k}return{x:vx,y:vy}}
function startDrag(o,c){clearTimeout(o.timer);o.timer=0;o.mode='drag';o.cameraLock=o.cameraLock||c.camera;addSample(o,c);o.adapter?.cancel?.('ragdoll-takeover');try{game().beginDrag(o.part,o.startWorldX,o.startWorldY);game().moveDrag(c.worldX,c.worldY)}catch{cancelOwner('drag-failed');return}window.__FNAF_RAGDOLL_DRAG_ACTIVE=true;hideMarker()}
function finishDrag(o,cancel=false){const v=cancel?{x:0,y:0}:throwVel(o);try{game()?.endDrag?.(v.x,v.y,cancel)}catch{}window.__FNAF_RAGDOLL_DRAG_ACTIVE=false}
function cancelOwner(reason='cancel'){const o=owner;if(!o)return;owner=null;clearTimeout(o.timer);if(o.mode==='drag')finishDrag(o,true);else if(o.mode==='weapon')o.adapter?.cancel?.(reason);uncap(o.pointerId);hideMarker()}
function commitWeapon(o,c){if(owner!==o||o.mode!=='pending')return;clearTimeout(o.timer);o.timer=0;if(o.maxClientDistance>=o.threshold){startDrag(o,c);return}o.mode='weapon';o.adapter.begin(c)}
function intent(gid){const o=owner;if(!o||o.gestureId!==gid||o.mode!=='pending')return;const A=active();if(!A||A.id!==o.weaponId||window.__FNAF_PLATFORM_PAUSED||ui()?.modal||ui()?.panel>.35){cancelOwner('intent-invalid');return}if(o.maxClientDistance>=o.threshold)startDrag(o,o.latest);else commitWeapon(o,o.latest)}

function onDown(e){if(e.__fnafRouterPass||e.target!==canvas()||e.button>0)return;if(cancelledPointers.has(e.pointerId)){swallow(e);return}const A=active();if(!A)return;let c=ctx(e);if(!c||blocked(c))return;patchSpecials();
 if(e.isPrimary===false&&c.pointerType==='touch'){const part=pickGrab(c.worldX,c.worldY);if(owner?.mode==='weapon'&&part){const old=owner;old.adapter?.cancel?.('touch-transfer');cancelledPointers.add(old.pointerId);owner=null;uncap(old.pointerId);const o={gestureId:++gestureSeq,pointerId:c.pointerId,weaponId:A.id,adapter:adapter(A.id),mode:'drag',part,startWorldX:c.worldX,startWorldY:c.worldY,startClientX:c.clientX,startClientY:c.clientY,maxClientDistance:0,samples:[],viewportScale:c.viewportScale,cameraLock:c.camera,latest:c};owner=o;cap(c.pointerId);try{game().beginDrag(part,c.worldX,c.worldY);game().moveDrag(c.worldX,c.worldY)}catch{}window.__FNAF_RAGDOLL_DRAG_ACTIVE=true;hideMarker();swallow(e);return}return}
 if(e.isPrimary===false||owner)return;const ad=adapter(A.id);if(!ad)return;const forceWeapon=interactive(A.id,c),part=forceWeapon?null:pickGrab(c.worldX,c.worldY);const o={gestureId:++gestureSeq,pointerId:c.pointerId,weaponId:A.id,adapter:ad,mode:part?'pending':'weapon',part,startWorldX:c.worldX,startWorldY:c.worldY,startClientX:c.clientX,startClientY:c.clientY,maxClientDistance:0,samples:[],viewportScale:c.viewportScale,cameraLock:c.camera,latest:c,threshold:c.pointerType==='touch'?CSS_TOUCH:CSS_MOUSE,timer:0};owner=o;addSample(o,c);cap(c.pointerId);if(part)o.timer=setTimeout(()=>intent(o.gestureId),c.pointerType==='touch'?INTENT_TOUCH:INTENT_MOUSE);else ad.begin(c);swallow(e)}
function onMove(e){const A=active();if(!A)return;if(cancelledPointers.has(e.pointerId)){swallow(e,false);return}const o=owner;if(!o){if(e.target!==canvas())return;const c=ctx(e);if(!c||blocked(c)){hideMarker();return}const ad=adapter(A.id);ad?.setAim(c);markerAt(c,!!pickGrab(c.worldX,c.worldY),A.id);swallow(e,false);return}if(o.pointerId!==e.pointerId)return;const c=ctx(e,o.mode==='drag'?o.cameraLock:null);if(!c)return;o.latest=c;addSample(o,c);if(o.mode==='pending'){if(o.maxClientDistance>=o.threshold)startDrag(o,c);else markerAt(c,true,A.id);swallow(e);return}if(o.mode==='drag'){try{game()?.moveDrag?.(c.worldX,c.worldY)}catch{}swallow(e);return}if(o.mode==='weapon'){o.adapter.move(c);markerAt(c,false,A.id);swallow(e)}}
function onUp(e){if(cancelledPointers.has(e.pointerId)){cancelledPointers.delete(e.pointerId);swallow(e);return}const o=owner;if(!o||o.pointerId!==e.pointerId)return;const c=ctx(e,o.mode==='drag'?o.cameraLock:null)||o.latest;if(!c){cancelOwner('bad-up');swallow(e);return}o.latest=c;addSample(o,c);if(e.type!=='pointerup'){cancelOwner(e.type);swallow(e);return}owner=null;clearTimeout(o.timer);if(o.mode==='pending'){if(o.maxClientDistance>=o.threshold){owner=o;startDrag(o,c);const d=owner;if(d){owner=null;finishDrag(d,false);uncap(d.pointerId)}}else{o.adapter.tap(c);uncap(o.pointerId)}}else if(o.mode==='drag'){finishDrag(o,false);uncap(o.pointerId)}else{o.adapter.release(c);uncap(o.pointerId)}markerAt(c,false,o.weaponId);swallow(e)}
function onLost(e){if(owner?.pointerId===e.pointerId)cancelOwner('lostpointercapture')}
window.addEventListener('pointerdown',onDown,true);window.addEventListener('pointermove',onMove,true);window.addEventListener('pointerup',onUp,true);window.addEventListener('pointercancel',onUp,true);canvas()?.addEventListener('lostpointercapture',onLost,true);window.addEventListener('blur',()=>cancelOwner('blur'),true);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelOwner('hidden')},true);window.addEventListener('resize',()=>cancelOwner('resize'),true);

const patchTimer=setInterval(()=>{patchSpecials();const H=hub();if(H&&!H.__v168SelectPatched){H.__v168SelectPatched=true;const old=H.select.bind(H);H.select=function(name){if(owner)cancelOwner('weapon-change');const r=old(name);hideMarker();return r}}const G=game();if(G&&!G.__v168ResetPatched){G.__v168ResetPatched=true;const old=G.reset.bind(G);G.reset=function(...a){cancelOwner('reset');return old(...a)}}if(H&&G)clearInterval(patchTimer)},40);
(function watchdog(){patchSpecials();const A=window.__FNAF_ACTIVE_WEAPON,P=!!window.__FNAF_PLATFORM_PAUSED;if(A&&TARGETS.has(A)){const s=resolve(A);if(s)s.__fnafFixedHand=1}if(owner&&(A!==owner.weaponId||P&&!lastPaused||ui()?.modal||ui()?.panel>.35))cancelOwner(P?'platform-pause':'ui-or-weapon-change');lastPaused=P;if(owner?.mode==='weapon'&&owner.weaponId==='nailgun'){const s=resolve('nailgun');if(s?.pointerDown)s.fireNail?.(now())}requestAnimationFrame(watchdog)})();
window.__FNAF_CONTROL_V168={version:'1.68-phase2',targets:[...TARGETS],phase1:[...PHASE1],get owner(){return owner},cancel:cancelOwner,resolve,adapter,config:{dragMouseCssPx:CSS_MOUSE,dragTouchCssPx:CSS_TOUCH,intentMouseMs:INTENT_MOUSE,intentTouchMs:INTENT_TOUCH}};
document.documentElement.dataset.controlV168='ready';console.info('[FNAF v1.68] Control Core phase 2 ready — 40 additional IDs migrated');
})();

;
