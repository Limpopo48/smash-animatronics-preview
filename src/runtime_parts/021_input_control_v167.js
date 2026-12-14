// input_control_v167.js
(()=>{
'use strict';
/* FNAF v1.67 — Control Core, phase 1.
 * One gesture owner for the migrated weapon families, CSS-pixel intent thresholds,
 * fixed handedness, camera-aware aim, surface-point ballistic/paint hits and strict cancel.
 * Non-migrated weapons intentionally fall through to input_router_v141 + legacy handlers.
 */
const W=1920,H=1080;
const TARGETS=new Set(['pistol','rifle','awp','shotgun','paint','minigun','ram','sonic']);
const CSS_MOUSE=8,CSS_TOUCH=12,INTENT_MOUSE=140,INTENT_TOUCH=170;
const MAX_THROW=4600;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const canvas=()=>document.getElementById('game');
const hub=()=>window.__FNAF_WEAPON_HUB;
const game=()=>window.__FNAF_GAME;
const ui=()=>window.__FNAF_UI;
let frameId=0; requestAnimationFrame(function tick(){frameId++;requestAnimationFrame(tick)});
let owner=null, gestureSeq=0, lastWeapon=null, lastPaused=false;
const cancelledPointers=new Set();

function cameraSnapshot(){
  const c=window.__FNAF_GAMEFEEL?.camera;
  const q=c?.last||c?.state?.(game())||{x:0,y:0,rot:0,scale:1};
  return {x:+q.x||0,y:+q.y||0,rot:+q.rot||0,scale:+q.scale||1};
}
function viewport(){
  const c=canvas();if(!c)return null;const r=c.getBoundingClientRect();
  const s=Math.min(r.width/W,r.height/H)||1,ox=(r.width-W*s)/2,oy=(r.height-H*s)/2;
  return {r,s,ox,oy};
}
function sceneFromClient(clientX,clientY){
  const v=viewport();if(!v)return null;
  const x=(clientX-v.r.left-v.ox)/v.s,y=(clientY-v.r.top-v.oy)/v.s;
  return {x,y,inside:x>=0&&x<=W&&y>=0&&y<=H,scale:v.s};
}
function inverseCamera(p,q){
  q=q||cameraSnapshot();const dx=p.x-960-q.x,dy=p.y-540-q.y,ca=Math.cos(-q.rot),sa=Math.sin(-q.rot),s=q.scale||1;
  return {x:960+(dx*ca-dy*sa)/s,y:540+(dx*sa+dy*ca)/s};
}
function context(ev,q=null){
  const scene=sceneFromClient(ev.clientX,ev.clientY);if(!scene)return null;
  const cam=q||cameraSnapshot(),world=inverseCamera(scene,cam);
  return {pointerId:ev.pointerId,pointerType:ev.pointerType||'mouse',isPrimary:ev.isPrimary!==false,clientX:ev.clientX,clientY:ev.clientY,sceneX:scene.x,sceneY:scene.y,worldX:world.x,worldY:world.y,inside:scene.inside,viewportScale:scene.scale,eventTime:ev.timeStamp||performance.now(),frameId,weaponId:window.__FNAF_ACTIVE_WEAPON||null,gestureId:owner?.gestureId||0,camera:cam,event:ev};
}
function activeTarget(){const id=window.__FNAF_ACTIVE_WEAPON,sys=hub()?.systems?.[id];return id&&TARGETS.has(id)&&sys?.selected?{id,sys}:null}
function blocked(ctx){const U=ui();if(!ctx||!ctx.inside||!U||window.__FNAF_PLATFORM_PAUSED)return true;if(U.modal||U.panel>.35)return true;return !!U.hit?.(ctx.sceneX,ctx.sceneY)}
function swallow(ev,prevent=true){if(prevent)ev.preventDefault?.();ev.stopImmediatePropagation?.();ev.stopPropagation?.()}
function setCapture(id){try{canvas()?.setPointerCapture?.(id)}catch{}}
function releaseCapture(id){try{canvas()?.releasePointerCapture?.(id)}catch{}}
function now(){return performance.now()/1000}

/* ---- marker: screen-space, never camera-shaken ---- */
const marker=document.createElement('div');marker.id='aim-v167';
Object.assign(marker.style,{position:'fixed',left:'0',top:'0',width:'16px',height:'16px',marginLeft:'-8px',marginTop:'-8px',border:'2px solid rgba(255,58,58,.98)',borderRadius:'50%',boxSizing:'border-box',boxShadow:'0 0 8px rgba(255,38,38,.62),0 0 0 1px rgba(0,0,0,.85)',pointerEvents:'none',zIndex:'36',display:'none'});
const dot=document.createElement('div');Object.assign(dot.style,{position:'absolute',width:'4px',height:'4px',left:'4px',top:'4px',borderRadius:'50%',background:'#ff3434'});marker.appendChild(dot);document.body.appendChild(marker);
function markerAt(ctx,grab=false){if(!ctx||ctx.pointerType==='touch'||blocked(ctx)||owner?.mode==='drag'){marker.style.display='none';return}marker.style.display='block';marker.style.transform=`translate(${ctx.clientX}px,${ctx.clientY}px)`;marker.style.borderColor=grab?'rgba(255,45,45,.98)':'rgba(255,58,58,.98)';const c=canvas();if(c)c.style.cursor='none'}
function hideMarker(){marker.style.display='none';const c=canvas();if(c&&activeTarget())c.style.cursor='default'}

/* ---- visible-sprite surface picking ---- */
const alphaCache=new WeakMap();
function alphaMask(im){
  if(!im?.complete||!im.naturalWidth)return null;let m=alphaCache.get(im);if(m)return m;
  try{const c=document.createElement('canvas');c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data,a=new Uint8Array(c.width*c.height);for(let i=0,j=3;i<a.length;i++,j+=4)a[i]=d[j];m={w:c.width,h:c.height,a};alphaCache.set(im,m);return m}catch{return null}
}
function baseSprites(G,images){
  if(window.__FNAF_RENDER_HELPERS?.sprites)return window.__FNAF_RENDER_HELPERS.sprites(G,images);
  if(window.__FNAF_CLASSIC_RIG?.has?.(G.animatronicId))return window.__FNAF_CLASSIC_RIG.sprites(G,images);
  const out=[];
  for(const sp of G.rig?.specs||[]){
    let p;try{p=G.position(sp.id)}catch{continue}if(!p)continue;const stage=G.stage?.(sp.id)??0,reaction=sp.id==='head'?(G.reaction??0):-1,art=sp.art||sp.id;
    const key=reaction>=0?`s${stage}_r${reaction}_${String(art).split('_')[0]}`:`s${stage}_${art}`,im=images[key];if(!im)continue;
    const v=sp.visual||{w:sp.w,h:sp.h,x:0,y:0,angle:0},ca=Math.cos(p.a),sa=Math.sin(p.a),vx=v.x||0,vy=v.y||0;
    out.push({id:sp.id,part:art,bodyId:sp.id,key,stage,reaction,x:p.x+vx*ca-vy*sa,y:p.y+vx*sa+vy*ca,a:p.a+(v.angle||0),w:v.w||sp.w,h:v.h||sp.h,layer:sp.layer||0,rect:[0,0,im.width,im.height]});
  }
  const fixed=window.__FNAF_ART?.fix?.(G,images,out)||out;return fixed.sort((a,b)=>(a.layer||0)-(b.layer||0));
}
function pickSurface(x,y){
  const G=game(),R=window.__FNAF_RENDERER,images=R?.images;if(!G||!images)return null;let sprites;
  try{sprites=baseSprites(G,images)}catch{return fallbackSurface(x,y)}
  for(let i=sprites.length-1;i>=0;i--){const s=sprites[i],im=images[s.key],body=G.bodies?.[s.bodyId||s.id];if(!im||!body||!s.w||!s.h)continue;
    const dx=x-s.x,dy=y-s.y,ca=Math.cos(s.a||0),sa=Math.sin(s.a||0),lx=dx*ca+dy*sa,ly=-dx*sa+dy*ca;if(lx< -s.w/2||lx>s.w/2||ly< -s.h/2||ly>s.h/2)continue;
    const rect=s.rect||[0,0,im.width,im.height],u=(lx+s.w/2)/s.w,v=(ly+s.h/2)/s.h,sx=clamp(Math.floor(rect[0]+u*rect[2]),0,(im.width||1)-1),sy=clamp(Math.floor(rect[1]+v*rect[3]),0,(im.height||1)-1),m=alphaMask(im);
    if(m){let opaque=false;for(let oy=-1;oy<=1&&!opaque;oy++)for(let ox=-1;ox<=1;ox++){const xx=clamp(sx+ox,0,m.w-1),yy=clamp(sy+oy,0,m.h-1);if(m.a[yy*m.w+xx]>36){opaque=true;break}}if(!opaque)continue}
    return {id:s.bodyId||s.id,body,x,y,point:{x:x/100,y:y/100},sprite:s};
  }
  return null;
}
function fallbackSurface(x,y){const G=game(),id=G?.pick?.(x,y),body=id&&G.bodies?.[id];return body?{id,body,x,y,point:{x:x/100,y:y/100},fallback:true}:null}
function pickGrab(x,y){return game()?.pick?.(x,y)||pickSurface(x,y)?.id||null}
// Warm alpha masks off the input path. A character swap replaces the standard image refs;
// the watchdog notices the sentinel and prepares masks in small idle chunks.
let maskSentinel=null,maskWarmToken=0;
function warmSurfaceMasks(){const images=window.__FNAF_RENDERER?.images,sentinel=images?.s0_torso;if(!images||!sentinel||sentinel===maskSentinel)return;maskSentinel=sentinel;const token=++maskWarmToken,queue=Object.values(images).filter(im=>im instanceof HTMLImageElement);let i=0;const run=deadline=>{if(token!==maskWarmToken)return;let n=0;while(i<queue.length&&n<6&&(!deadline||deadline.timeRemaining?.()>2)){alphaMask(queue[i++]);n++}if(i<queue.length){if(window.requestIdleCallback)requestIdleCallback(run,{timeout:180});else setTimeout(()=>run(null),20)}};if(window.requestIdleCallback)requestIdleCallback(run,{timeout:180});else setTimeout(()=>run(null),20)}

/* ---- stable fixed-handedness pose ---- */
const PROFILES={
 pistol:{muzzle:[152,-62],gap:[70,55],recoil:11},rifle:{muzzle:[156,-12],gap:[78,58],recoil:10},awp:{muzzle:[210,-12],gap:[86,60],recoil:13},shotgun:{muzzle:[309,-41],gap:[82,58],recoil:18},
 paint:{muzzle:[245,-8],gap:[76,58],recoil:10},minigun:{muzzle:[250,-2],gap:[88,64],recoil:8},railgun:{muzzle:[275,0],gap:[85,60],recoil:18},sonic:{muzzle:[245,0],gap:[82,62],recoil:16},ram:{muzzle:[430,0],gap:[18,18],recoil:10}
};
function stablePose(sys,id){
  const p=PROFILES[id];if(!p)return null;
  const fid=frameId,stamp=`${fid}|${sys.aimX}|${sys.aimY}|${sys.recoil||0}|${sys.strike||0}`;
  if(sys.__v167PoseStamp===stamp)return sys.__v167Pose;
  // Stage19: the later input-controller override is the authoritative
  // presentation geometry. Move the muzzle onto the cursor's Y-axis;
  // keep the sprite strictly level instead of steering its nose upwards.
  const tx=clamp(sys.aimX,0,W),ty=clamp(sys.aimY,0,H);
  const k=(sys.recoil||0)*p.recoil;
  let out;
  if(id==='awp')out={facing:1,gx:385-4*(sys.recoil||0),gy:992+2*(sys.recoil||0),angle:0};
  else{
    const gap=Math.min(p.gap[0],Math.max(10,tx-18));
    out={facing:1,gx:tx-gap-p.muzzle[0]-k,gy:clamp(ty-p.muzzle[1],125,920),angle:0};
  }
  sys.__v167PoseStamp=stamp;sys.__v167Pose=out;return out;
}
function patchPose(id,sys){if(!sys||sys.__v167PosePatched)return;sys.__v167PosePatched=true;sys.__v167LegacyPose=sys.pose?.bind(sys);sys.pose=function(){return stablePose(this,id)||this.__v167LegacyPose?.()};}
function setAim(sys,ctx){sys.aimX=ctx.worldX;sys.aimY=ctx.worldY;delete sys.__v167PoseStamp}

/* v2.01: preserve weapon-native swept rayCast collision.
 * v1.67 previously applied artificial point-of-aim damage on fire(), marked
 * bullets "consumed" and disabled rayHit until AFTER aim distance. That meant
 * projectiles visually traversed ragdolls with their real collision suppressed.
 * Native bullet/pellet update() handles collision, damage and ricochets once.
 */
function patchSurfaceGun(id,sys){
  if(!sys||sys.__v167SurfacePatched)return;
  sys.__v167SurfacePatched=true;
  // Paint is a deliberately cursor-targeted surface tool, not a flying bullet.
  if(id==='paint'){
    const old=sys.shoot?.bind(sys);if(!old)return;
    sys.__v167LegacyShoot=old;
    sys.shoot=function(t){
      const before=this.balls.length;old(t);
      if(this.balls.length<=before)return;
      const h=pickSurface(this.aimX,this.aimY);
      if(h){const b=this.balls.pop();this.addSplat?.({id:h.id,body:h.body,point:{x:h.x/100,y:h.y/100},normal:{x:0,y:-1},fraction:1},h.x,h.y,b.col,b)}
    };
  }
}
function patchSystem(id,sys){patchPose(id,sys);patchSurfaceGun(id,sys)}

/* ---- adapters ---- */
function adapter(id,sys){
  patchSystem(id,sys);
  const A={id,sys,setAim:ctx=>setAim(sys,ctx),begin(ctx){this.setAim(ctx);const t=now();sys.pointerId=ctx.pointerId;
    if(id==='pistol'||id==='awp'||id==='shotgun'){sys.pointerDown=false;sys.fire?.(t);return}
    if(id==='rifle'){sys.pointerDown=true;sys.fire?.(t);return}
    if(id==='paint'){sys.pointerDown=true;sys.onDown?.(t,{x:ctx.worldX,y:ctx.worldY});return}
    if(id==='minigun'){sys.pointerDown=true;sys.onTriggerDown?.();return}
    sys.pointerDown=true;sys.onDown?.(t,{x:ctx.worldX,y:ctx.worldY});
  },move(ctx){this.setAim(ctx);sys.onMove?.(now(),{x:ctx.worldX,y:ctx.worldY})},release(ctx){this.setAim(ctx);const t=now();
    if(id==='rifle'){sys.pointerDown=false;sys.pointerId=null;sys.stopBurstSound?.();return}
    if(id==='paint'){sys.pointerDown=false;sys.pointerId=null;return}
    if(id==='minigun'){sys.pointerDown=false;sys.pointerId=null;sys.onTriggerUp?.();return}
    if(id==='pistol'||id==='awp'||id==='shotgun'){sys.pointerDown=false;sys.pointerId=null;return}
    sys.pointerDown=false;sys.pointerId=null;sys.onUp?.(t,{x:ctx.worldX,y:ctx.worldY});
  },cancel(){
    sys.pointerDown=false;sys.pointerId=null;
    if(id==='rifle')sys.stopBurstSound?.();if(id==='minigun')sys.onTriggerUp?.();
    if(id==='railgun'||id==='ram'||id==='sonic')sys.charge=0;
  },tap(ctx){this.setAim(ctx);const t=now();
    if(id==='minigun'){sys.onTriggerDown?.();sys.spin=Math.min(1,(sys.spin||0)+.08);sys.onTriggerUp?.();return}
    if(id==='railgun'||id==='ram'||id==='sonic'){sys.pointerDown=true;sys.onDown?.(t,{x:ctx.worldX,y:ctx.worldY});sys.charge=Math.max(sys.charge||0,.18);sys.pointerDown=false;sys.onUp?.(t,{x:ctx.worldX,y:ctx.worldY});return}
    if(id==='rifle'){sys.pointerDown=false;sys.fire?.(t);sys.stopBurstSound?.();return}
    if(id==='paint'){sys.pointerDown=false;sys.onDown?.(t,{x:ctx.worldX,y:ctx.worldY});return}
    if(id==='pistol'||id==='awp'||id==='shotgun'){sys.pointerDown=false;sys.fire?.(t);return}
    this.begin(ctx);this.release(ctx);
  }};return A;
}

function sysAdapter(id){const sys=hub()?.systems?.[id];return sys?adapter(id,sys):null}
function addSample(o,ctx){o.maxClientDistance=Math.max(o.maxClientDistance||0,Math.hypot(ctx.clientX-o.startClientX,ctx.clientY-o.startClientY));o.samples.push({x:ctx.clientX,y:ctx.clientY,t:ctx.eventTime});const cutoff=ctx.eventTime-120;o.samples=o.samples.filter(s=>s.t>=cutoff)}
function estimateThrow(o){const s=o.samples;if(s.length<2)return{x:0,y:0};const last=s[s.length-1];let first=s[0];for(const q of s){if(last.t-q.t<=95){first=q;break}}const dt=(last.t-first.t)/1000;if(dt<.012)return{x:0,y:0};const scale=o.viewportScale||1;let vx=(last.x-first.x)/scale/dt,vy=(last.y-first.y)/scale/dt,mag=Math.hypot(vx,vy);if(mag>MAX_THROW){const k=MAX_THROW/mag;vx*=k;vy*=k}return{x:vx,y:vy}}
function startDrag(o,ctx){clearTimeout(o.timer);o.timer=0;o.mode='drag';o.cameraLock=o.cameraLock||ctx.camera;addSample(o,ctx);o.adapter?.cancel?.('ragdoll-takeover');try{game().beginDrag(o.part,o.startWorldX,o.startWorldY);game().moveDrag(ctx.worldX,ctx.worldY)}catch(e){console.error('[v1.67] beginDrag',e);cancelOwner('drag-failed');return}window.__FNAF_RAGDOLL_DRAG_ACTIVE=true;hideMarker()}
function finishDrag(o,cancel=false){const v=cancel?{x:0,y:0}:estimateThrow(o);try{game()?.endDrag?.(v.x,v.y,cancel)}catch{}window.__FNAF_RAGDOLL_DRAG_ACTIVE=false}
function cancelOwner(reason='cancel'){const o=owner;if(!o)return;owner=null;clearTimeout(o.timer);if(o.mode==='drag')finishDrag(o,true);else if(o.mode==='weapon')o.adapter?.cancel?.(reason);releaseCapture(o.pointerId);hideMarker()}
function finishOwnerRelease(ctx){const o=owner;if(!o||o.pointerId!==ctx.pointerId)return;owner=null;clearTimeout(o.timer);if(o.mode==='drag'){addSample(o,ctx);finishDrag(o,false)}else if(o.mode==='weapon')o.adapter?.release?.(ctx);releaseCapture(o.pointerId)}

function commitWeapon(o,ctx){if(owner!==o||o.mode!=='pending')return;clearTimeout(o.timer);o.timer=0;if(o.maxClientDistance>=o.threshold){startDrag(o,ctx);return}o.mode='weapon';o.adapter.begin(ctx)}
function onIntent(id){const o=owner;if(!o||o.gestureId!==id||o.mode!=='pending')return;const A=activeTarget();if(!A||A.id!==o.weaponId||window.__FNAF_PLATFORM_PAUSED||ui()?.modal||ui()?.panel>.35){cancelOwner('intent-invalid');return}const ctx=o.latest;if(!ctx)return;if(o.maxClientDistance>=o.threshold)startDrag(o,ctx);else commitWeapon(o,ctx)}

function onDown(ev){
  if(ev.__fnafRouterPass||ev.target!==canvas()||ev.button>0)return;
  if(cancelledPointers.has(ev.pointerId)){swallow(ev);return}
  const A=activeTarget();if(!A)return;let ctx=context(ev);if(!ctx||blocked(ctx))return;patchSystem(A.id,A.sys);setAim(A.sys,ctx);
  // Explicit second-touch transfer from weapon to ragdoll.
  if(ev.isPrimary===false&&ctx.pointerType==='touch'){
    const part=pickGrab(ctx.worldX,ctx.worldY);if(owner?.mode==='weapon'&&part){const old=owner;old.adapter?.cancel?.('touch-transfer');cancelledPointers.add(old.pointerId);owner=null;releaseCapture(old.pointerId);const o={gestureId:++gestureSeq,pointerId:ctx.pointerId,weaponId:A.id,adapter:sysAdapter(A.id),mode:'drag',part,startWorldX:ctx.worldX,startWorldY:ctx.worldY,startClientX:ctx.clientX,startClientY:ctx.clientY,maxClientDistance:0,samples:[],viewportScale:ctx.viewportScale,cameraLock:ctx.camera,latest:ctx};owner=o;setCapture(ctx.pointerId);try{game().beginDrag(part,ctx.worldX,ctx.worldY);game().moveDrag(ctx.worldX,ctx.worldY)}catch{};window.__FNAF_RAGDOLL_DRAG_ACTIVE=true;hideMarker();swallow(ev);return}return;
  }
  if(ev.isPrimary===false||owner)return;
  const part=pickGrab(ctx.worldX,ctx.worldY),ad=sysAdapter(A.id);if(!ad)return;
  const o={gestureId:++gestureSeq,pointerId:ctx.pointerId,weaponId:A.id,adapter:ad,mode:part?'pending':'weapon',part,startWorldX:ctx.worldX,startWorldY:ctx.worldY,startClientX:ctx.clientX,startClientY:ctx.clientY,maxClientDistance:0,samples:[],viewportScale:ctx.viewportScale,cameraLock:ctx.camera,latest:ctx,threshold:ctx.pointerType==='touch'?CSS_TOUCH:CSS_MOUSE,timer:0};owner=o;addSample(o,ctx);setCapture(ctx.pointerId);
  if(part){const ms=ctx.pointerType==='touch'?INTENT_TOUCH:INTENT_MOUSE;o.timer=setTimeout(()=>onIntent(o.gestureId),ms)}else ad.begin(ctx);
  swallow(ev);
}
function onMove(ev){
  const A=activeTarget();if(!A)return;
  if(cancelledPointers.has(ev.pointerId)){swallow(ev,false);return}
  const o=owner;if(!o){if(ev.target!==canvas())return;const ctx=context(ev);if(!ctx||blocked(ctx)){hideMarker();return}patchSystem(A.id,A.sys);setAim(A.sys,ctx);markerAt(ctx,!!pickGrab(ctx.worldX,ctx.worldY));swallow(ev,false);return}
  if(o.pointerId!==ev.pointerId)return;const ctx=context(ev,o.mode==='drag'?o.cameraLock:null);if(!ctx)return;o.latest=ctx;addSample(o,ctx);
  if(o.mode==='pending'){if(o.maxClientDistance>=o.threshold)startDrag(o,ctx);else markerAt(ctx,true);swallow(ev);return}
  if(o.mode==='drag'){try{game()?.moveDrag?.(ctx.worldX,ctx.worldY)}catch{}swallow(ev);return}
  if(o.mode==='weapon'){o.adapter.move(ctx);markerAt(ctx,false);swallow(ev);return}
}
function onUp(ev){
  if(cancelledPointers.has(ev.pointerId)){cancelledPointers.delete(ev.pointerId);swallow(ev);return}
  const o=owner;if(!o||o.pointerId!==ev.pointerId)return;const ctx=context(ev,o.mode==='drag'?o.cameraLock:null)||o.latest;if(!ctx){cancelOwner('bad-up');swallow(ev);return}o.latest=ctx;addSample(o,ctx);
  if(ev.type!=='pointerup'){cancelOwner(ev.type);swallow(ev);return}
  if(o.mode==='pending'){clearTimeout(o.timer);if(o.maxClientDistance>=o.threshold){startDrag(o,ctx);const d=owner;if(d){owner=null;finishDrag(d,false);releaseCapture(d.pointerId)}}else{o.adapter.tap(ctx);owner=null;releaseCapture(o.pointerId)}markerAt(ctx,false);swallow(ev);return}
  finishOwnerRelease(ctx);markerAt(ctx,false);swallow(ev);
}
function onLost(ev){if(owner?.pointerId===ev.pointerId)cancelOwner('lostpointercapture')}

window.addEventListener('pointerdown',onDown,true);
window.addEventListener('pointermove',onMove,true);
window.addEventListener('pointerup',onUp,true);
window.addEventListener('pointercancel',onUp,true);
canvas()?.addEventListener('lostpointercapture',onLost,true);
window.addEventListener('blur',()=>cancelOwner('blur'),true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelOwner('hidden')},true);
window.addEventListener('resize',()=>cancelOwner('resize'),true);

// Hub selection/reset/pause lifecycle. Poll because this module is intentionally loaded before weapon.js.
const patchTimer=setInterval(()=>{const H=hub();if(!H)return;if(!H.__v167SelectPatched){H.__v167SelectPatched=true;const old=H.select.bind(H);H.select=function(name){if(owner)cancelOwner('weapon-change');const r=old(name);lastWeapon=name||null;hideMarker();return r}}const G=game();if(G&&!G.__v167ResetPatched){G.__v167ResetPatched=true;const old=G.reset.bind(G);G.reset=function(...args){cancelOwner('reset');return old(...args)}}if(H&&G)clearInterval(patchTimer)},40);
(function watchdog(){const H=hub();if(H)for(const id of TARGETS){const sys=H.systems?.[id];if(sys)patchSystem(id,sys)}warmSurfaceMasks();const A=window.__FNAF_ACTIVE_WEAPON||null,P=!!window.__FNAF_PLATFORM_PAUSED;if(owner&&(A!==owner.weaponId||P&&!lastPaused))cancelOwner(P?'platform-pause':'weapon-change');lastWeapon=A;lastPaused=P;requestAnimationFrame(watchdog)})();

window.__FNAF_CONTROL_V167={version:'1.67',targets:[...TARGETS],config:{dragMouseCssPx:CSS_MOUSE,dragTouchCssPx:CSS_TOUCH,intentMouseMs:INTENT_MOUSE,intentTouchMs:INTENT_TOUCH,maxThrow:MAX_THROW},get frameId(){return frameId},context,pickSurface,pickGrab,cancel:cancelOwner,profiles:PROFILES,debug:{get owner(){return owner},stablePose}};
document.documentElement.dataset.controlV167='ready';
console.info('[FNAF v1.67] Control Core phase 1 ready');
})();

;
