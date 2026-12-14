// input_control_v169_final.js
(()=>{
'use strict';
/* FNAF v1.69 — final aim / muzzle geometry polish.
 * Keeps v1.67/v1.68 gesture ownership intact, removes remaining legacy pose-angle clamps
 * from aimed phase-2 weapons, calibrates fixed-right muzzle geometry, and exposes final QA metadata.
 */
const W=1920,H=1080;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hub=()=>window.__FNAF_WEAPON_HUB;
const core=()=>window.__FNAF_CONTROL_V167;

// muzzle is expressed in the same logical draw units used by each weapon's local()/localToWorld().
// gap is the desired screen/world-space offset from aim to muzzle before edge compensation.
const DIRECT={
  lmg:{muzzle:[193,-11],gap:[82,58]},
  tesla:{muzzle:[173,-3],gap:[74,56]},
  laser:{muzzle:[200,-4],gap:[78,57]},
  firework:{muzzle:[255,-5],gap:[86,61]},
  glue:{muzzle:[170,-67],gap:[82,59]},
  balloon:{muzzle:[185,-6],gap:[76,56]},
  gas:{muzzle:[151,-6],gap:[84,60]},
  cluster:{muzzle:[107,-55],gap:[76,57]},
  shredder:{muzzle:[175,0],gap:[76,57]},
  singularity:{muzzle:[150,0],gap:[72,55]},
  morphizer:{muzzle:[178,-12],gap:[94,54]}
};
const patched=new Set();
const EXPECTED=['lmg','tesla','laser','firework','glue','balloon','gas','cluster','shredder','singularity','morphizer','flamethrower','rpg','nailgun','blower','sawlauncher'];

function frameId(){return core()?.frameId||0}
function finalPose(sys,id,profile){
  const f=frameId(),tx=clamp(+sys.aimX||960,0,W),ty=clamp(+sys.aimY||520,0,H);
  const stamp=`${id}|${f}|${tx.toFixed(3)}|${ty.toFixed(3)}`;
  if(sys.__v169PoseStamp===stamp&&sys.__v169Pose)return sys.__v169Pose;
  // Stage19: horizontally mounted weapon; the cursor determines vertical
  // placement rather than rotating the sprite. Effects originate at muzzle.
  const gap=Math.min(profile.gap[0],Math.max(10,tx-18));
  const p={facing:1,gx:tx-gap-profile.muzzle[0],gy:clamp(ty-profile.muzzle[1],125,920),angle:0};
  sys.__v169PoseStamp=stamp;sys.__v169Pose=p;return p;
}
function patchDirect(id){
  const sys=hub()?.systems?.[id],p=DIRECT[id];
  if(!sys||!p||sys.__v169PosePatched)return false;
  // Only patch real controllers. Registry placeholders used by grouped systems have no pose/local.
  if(typeof sys.pose!=='function')return false;
  sys.__v169PosePatched=true;sys.__v169LegacyPose=sys.pose.bind(sys);sys.__fnafFixedHand=1;
  sys.pose=function(){return finalPose(this,id,p)};
  patched.add(id);return true;
}
function patchGrouped(){
  const v116=window.__FNAF_WEAPONS_V116;
  if(v116&&!v116.__v169PosePatched){
    v116.__v169PosePatched=true;v116.__v169LegacyPose=v116.pose.bind(v116);v116.__fnafFixedHand=1;
    const meta={rpg:{muzzle:[200,0],gap:[84,60]},flamethrower:{muzzle:[188,0],gap:[88,62]},nailgun:{muzzle:[137,-47],gap:[76,56]}};
    v116.pose=function(kind){const q=meta[kind]||meta.nailgun,p=finalPose(this,'v116:'+kind,q);return{...p,muzzleX:q.muzzle[0],muzzleY:q.muzzle[1]}};
    patched.add('flamethrower');patched.add('rpg');patched.add('nailgun');
  }
  const v117=window.__FNAF_WEAPONS_V117;
  if(v117&&!v117.__v169PosePatched){
    v117.__v169PosePatched=true;v117.__v169LegacyPose=v117.pose.bind(v117);v117.__fnafFixedHand=1;
    v117.pose=function(back=345,muzzle=132){return finalPose(this,'blower',{muzzle:[muzzle,13],gap:[88,62]})};
    patched.add('blower');
  }
  const wp=window.__FNAF_WEAPON_PACK;
  if(wp&&!wp.__v169LauncherPosePatched&&typeof wp.launcherPose==='function'){
    wp.__v169LauncherPosePatched=true;wp.__v169LegacyLauncherPose=wp.launcherPose.bind(wp);wp.__fnafFixedHand=1;
    wp.launcherPose=function(){return finalPose(this,'sawlauncher',{muzzle:[122,-5],gap:[82,59]})};
    patched.add('sawlauncher');
  }
}
function patchAll(){for(const id of Object.keys(DIRECT))patchDirect(id);patchGrouped()}

// The v1.68 aim helper already gives fixed handedness to migrated controllers. Keep its result
// stateless for v1.69 profiles; all finalPose() users calculate orientation from the real muzzle.
patchAll();
// v2.22: only 16 profiles exist. Old >=18 condition kept this timer alive
// forever, and a second requestAnimationFrame watchdog repeated the same work.
// The controllers are loaded asynchronously once; stop polling when all are bound.
let patchTimer=null;
if(EXPECTED.some(id=>!patched.has(id))){
  patchTimer=setInterval(()=>{patchAll();if(EXPECTED.every(id=>patched.has(id))){clearInterval(patchTimer);patchTimer=null}},140);
}

window.__FNAF_CONTROL_V169={
  version:'1.69-final',
  directProfiles:DIRECT,
  expectedPatchIds:[...EXPECTED],
  get patched(){return [...patched]},
  get missing(){return EXPECTED.filter(id=>!patched.has(id))},
  finalPose
};
document.documentElement.dataset.controlV169='ready';
console.info('[FNAF v1.69] final aim/muzzle geometry polish ready');
})();

;
