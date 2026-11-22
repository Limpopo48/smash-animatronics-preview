// magnetic_objects_v208.js
(()=>{
'use strict';
/* v2.08: magnet pulls *existing* metallic VFX objects: no Box2D fixtures, no
   new per-particle rAF, and no changes to the active weapon or projectiles. */
const M={x:962,y:306,r:1000};let quakeUntil=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const getSources=()=>{
 const h=window.__FNAF_WEAPON_HUB?.systems||{};
 const sources=[];
 for(const id of ['pistol','rifle','shotgun','lmg']){
  const sys=h[id];if(!sys)continue;
  if(Array.isArray(sys.casings))sources.push([sys.casings,'casing']);
  if(Array.isArray(sys.mags))sources.push([sys.mags,'mag']);
 }
 const bolts=window.__FNAF_BOLT_V212?.debris;if(Array.isArray(bolts))sources.push([bolts,'fragment']);
 const fragments=window.__FNAF_WEAPON_PACK?.fragments;
 if(Array.isArray(fragments))sources.push([fragments,'fragment']);
 return sources;
};
function attract(obj,kind,dt){
 if(!obj||!Number.isFinite(obj.x)||!Number.isFinite(obj.y)||!Number.isFinite(obj.vx)||!Number.isFinite(obj.vy))return false;
 const dx=M.x-obj.x,dy=M.y-obj.y,d=Math.hypot(dx,dy);
 if(d>=M.r||d<1)return false;
 // Stronger near fixture, gradual deviation for distant casings and magazines.
 const t=1-d/M.r,acc=185+2250*t*t;
 obj.vx=clamp((obj.vx+dx/d*acc*dt)*Math.exp(-1.65*t*dt),-1700,1700);
 obj.vy=clamp((obj.vy+dy/d*acc*dt)*Math.exp(-1.65*t*dt),-1700,1700);
 // A one-time extension keeps magazines visible long enough to reach the magnet.
 if(kind==='mag'&&!obj.__magnetExtended&&Number.isFinite(obj.life)){
  obj.life+=3;obj.__magnetExtended=true;
 }
 // Prevent jitter at the center; keep a small, subtle floating orbit.
 if(d<23){obj.vx+=(M.y-obj.y)*.018*dt;obj.vy-=(M.x-obj.x)*.018*dt;
   obj.vx*=Math.exp(-3*dt);obj.vy*=Math.exp(-3*dt)}
 return true;
}
function detachedBodies(){
 const out=[];const multi=window.__FNAF_MULTI;
 const g=window.__FNAF_GAME,main=window.__FNAF_LIMBS_V127;
 if(g&&main?.detached)out.push({game:g,ids:main.detached});
 for(const slot of multi?.extras||[])if(slot.game&&slot.limbs?.detached)out.push({game:slot.game,ids:slot.limbs.detached});
 return out;
}
function attractDetached(dt){
 for(const {game,ids} of detachedBodies()){
  for(const id of ids){const b=game.bodies?.[id];if(!b)continue;
   try{const p=b.getWorldCenter(),v=b.getLinearVelocity(),dx=M.x-p.x*100,dy=M.y-p.y*100,d=Math.hypot(dx,dy);
    if(d>M.r||d<8)continue;const t=1-d/M.r,m=Math.max(.05,b.getMass());
    const ax=clamp((dx*.08-v.x*12)*(0.55+t),-80,80),ay=clamp((dy*.08-v.y*12)*(0.55+t)-10,-80,80);
    b.applyForceToCenter({x:ax*m,y:ay*m},true);b.setAwake(true);
   }catch{}
  }
 }
}
function tick(dt){
 const ctl=window.__FNAF_ENV_GAMEPLAY_V196;
 if(!ctl?.enabled?.('magnet')||window.__FNAF_PLATFORM_PAUSED)return;
 if(performance.now()<quakeUntil)return;
 dt=clamp(Number(dt)||0,0,.05);if(!dt)return;
 let count=0;for(const [objects,kind] of getSources()){
  // Upper bounds, no new arrays or particles allocated for this effect.
  const limit=kind==='fragment'?45:kind==='casing'?36:12;
  for(let i=Math.max(0,objects.length-limit);i<objects.length;i++){
   if(attract(objects[i],kind,dt))count++;
   if(count>=140)break;
  }
  if(count>=140)break;
 }
 attractDetached(dt);
}
function boot(){
 const c=window.__FNAF_ENV_GAMEPLAY_V196;
 if(!c?.update){setTimeout(boot,65);return}
 if(c.__magneticObjects208)return;
 c.__magneticObjects208=true;
 const original=c.update.bind(c);c.update=function(dt){const r=original(dt);tick(dt);return r};
 window.__FNAF_MAGNETIC_OBJECTS_V208={tick,attract,getSources,quake(power=1){
  const now=performance.now();quakeUntil=Math.max(quakeUntil,now+1050);
  // Small metal scraps fall away, never disturb a character's head hook.
  for(const [items,kind] of getSources())for(const o of items.slice(-45)){
   if(!o||!Number.isFinite(o.vx)||!Number.isFinite(o.vy))continue;
   o.vx+=(Math.random()-.5)*650*power;o.vy+=240*power+(Math.random()-.5)*260;
  }
 }};
 document.documentElement.dataset.magneticObjects='v208';
}
boot();
})();

;
