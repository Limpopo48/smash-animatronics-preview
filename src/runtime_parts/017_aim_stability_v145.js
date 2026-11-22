// aim_stability_v145.js
(()=>{'use strict';
/* v1.47 — Beat-the-Boss style weapon orientation.
 * The original game treats weapons as directly dragged objects and keeps controls simple.
 * We therefore orient relative to the BOSS, not an invisible screen-center switch.
 * A broad hysteresis band prevents rapid mirror-flips, and the side is locked for the active gesture.
 */
const FALLBACK_CENTER=960;
const HALF_DEAD=165;
const ANGLE_RESPONSE=18;
// v2.30: visually level weapons (spring-glove reference). Projectiles still aim at actual cursor.
const POSE_UP_LIMIT=0, POSE_DOWN_LIMIT=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function bossX(sys){
  const g=sys?.game||window.__FNAF_GAME;
  if(!g)return FALLBACK_CENTER;
  try{const p=g.position?.('torso');if(p&&Number.isFinite(p.x))return p.x}catch{}
  try{const b=g.bodies?.torso,p=b?.getPosition?.();if(p&&Number.isFinite(p.x))return p.x*100}catch{}
  return FALLBACK_CENTER;
}
function facing(sys,x,locked=false){
  const cx=bossX(sys),L=cx-HALF_DEAD,R=cx+HALF_DEAD;
  let f=sys.__stableFacing;
  if(f!==1&&f!==-1)f=x>=cx?1:-1;
  if(!locked){
    if(f===1&&x<L)f=-1;
    else if(f===-1&&x>R)f=1;
  }
  sys.__stableFacing=f;
  sys.__stableBossCenter=cx;
  return f;
}
function angle(sys,desired,maxAngle=.38){
  const side=sys?.__stableFacing===-1?-1:1;
  // Mirrored weapons: up is negative for right-facing and positive for left-facing.
  const upward=Math.min(maxAngle,POSE_UP_LIMIT),downward=Math.min(maxAngle,POSE_DOWN_LIMIT);
  const minPitch=side===1?-upward:-downward,maxPitch=side===1?downward:upward;
  desired=clamp(desired,minPitch,maxPitch);
  // Weapons are held horizontally. Aiming of projectiles is independent from presentation.
  const now=performance.now();
  const f=sys.__stableFacing;
  if(sys.__aimFacing!==f||!Number.isFinite(sys.__stableAimAngle)){
    sys.__aimFacing=f;sys.__stableAimAngle=desired;sys.__stableAimStamp=now;return desired;
  }
  const last=sys.__stableAimStamp||now,dt=clamp((now-last)/1000,0,.05);
  // pose() may be queried several times in one browser frame; don't integrate repeatedly.
  if(dt<.006)return sys.__stableAimAngle;
  const a=1-Math.exp(-ANGLE_RESPONSE*dt);
  sys.__stableAimAngle+=(desired-sys.__stableAimAngle)*a;
  sys.__stableAimStamp=now;
  return clamp(sys.__stableAimAngle,minPitch,maxPitch);
}
function reset(sys){if(!sys)return;delete sys.__stableFacing;delete sys.__stableAimAngle;delete sys.__stableAimStamp;delete sys.__aimFacing;}
window.__FNAF_AIM={version:'2.36',facing,angle,reset,bossX,halfDead:HALF_DEAD,poseLimits:{up:POSE_UP_LIMIT,down:POSE_DOWN_LIMIT}};
console.info('[FNAF v2.36] Level weapon stance ready');
})();

;
