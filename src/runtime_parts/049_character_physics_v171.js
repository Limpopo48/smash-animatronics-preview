// character_physics_v171.js
/* FNAF v1.71 — Character Physics Core, phase 2.
 * One authoritative physics profile service for all 30 animatronics.
 * Builds on v1.70 core; weapon/input routing v1.67-v1.69 is preserved.
 * Profiles are deterministic and recomputed from immutable targets on reset. */
(()=>{
'use strict';
const M0=52.7, WORLD_G=14.2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const ENABLED=new Set(['freddy', 'bonnie', 'chica', 'foxy', 'golden_freddy', 'toy_freddy', 'toy_bonnie', 'toy_chica', 'mangle', 'balloon_boy', 'puppet', 'withered_freddy', 'withered_bonnie', 'withered_chica', 'withered_foxy', 'old_golden_freddy', 'springtrap', 'nightmare_freddy', 'nightmare_bonnie', 'nightmare_chica', 'nightmare_foxy', 'nightmare_golden_freddy', 'phantom_freddy', 'phantom_chica', 'phantom_puppet', 'phantom_balloon_boy', 'phantom_bonnie', 'circus_baby', 'glamrock_freddy', 'roxanne_wolf']);
const DISTS={
 N:{torso:.30,pelvis:.14,head:.10,arms:.18,legs:.28},
 T:{torso:.32,pelvis:.10,head:.18,arms:.18,legs:.22},
 L:{torso:.24,pelvis:.22,head:.08,arms:.12,legs:.34},
 D:{torso:.25,pelvis:.10,head:.08,arms:.24,legs:.33},
 H:{torso:.23,pelvis:.13,head:.24,arms:.14,legs:.26},
 A:{torso:.30,pelvis:.14,head:.10,arms:.18,legs:.28}
};
const TABLE={
 freddy:[1.00,'N',.80,.75,.45,.08,.60,1.00,2.6],bonnie:[.86,'D',1.10,.48,.28,.13,.50,1,2.3],chica:[1.18,'T',.65,.85,.70,.06,.65,1,3.2],foxy:[.72,'D',.55,.48,.22,.10,.43,1,2.1],golden_freddy:[1.25,'L',.38,.95,.95,.03,.68,1,4.0],
 toy_freddy:[1.20,'L',1,.58,.48,.19,.60,1,2.7],toy_bonnie:[.70,'D',1.35,.40,.22,.22,.42,1,1.9],toy_chica:[.82,'N',1,.60,.35,.16,.45,1,2.2],mangle:[.56,'A',.38,.42,.16,.13,.38,1,3.3],balloon_boy:[.58,'H',1.20,.43,.30,.32,.40,1,2.3],puppet:[.46,'D',.28,.70,.18,.03,.36,1,3.5],
 withered_freddy:[1.40,'L',.48,.90,.85,.04,.66,1,4.0],withered_bonnie:[.82,'A',.42,.70,.38,.06,.45,1,3.7],withered_chica:[1.35,'T',.48,.95,.95,.04,.65,1,4.4],withered_foxy:[.62,'A',.32,.52,.18,.07,.35,1,3.0],old_golden_freddy:[1.65,'L',.25,1.00,1.15,.02,.70,1,5.0],springtrap:[1.25,'A',.60,.90,.65,.07,.64,1,3.7],
 nightmare_freddy:[1.70,'N',1.15,.80,.65,.08,.68,1,3.2],nightmare_bonnie:[1.30,'D',1.65,.43,.30,.21,.48,1,2.4],nightmare_chica:[1.80,'T',1,.88,.80,.05,.65,1,3.9],nightmare_foxy:[.95,'D',.65,.42,.16,.12,.32,1,2.5],nightmare_golden_freddy:[2.15,'L',1.20,.95,.90,.04,.72,1,4.2],
 phantom_freddy:[.66,'N',.45,.72,.24,.04,.28,.82,3.2],phantom_chica:[.76,'T',.48,.78,.34,.05,.34,.85,3.4],phantom_puppet:[.38,'D',.22,.65,.12,.02,.24,.65,4.0],phantom_balloon_boy:[.48,'H',1.05,.43,.24,.25,.30,.78,2.7],phantom_bonnie:[.60,'D',1.25,.40,.20,.14,.26,.80,2.8],
 circus_baby:[1.32,'N',.88,.70,.52,.07,.60,1,3.0],glamrock_freddy:[1.65,'L',.82,.90,.80,.045,.68,1,3.55],roxanne_wolf:[.78,'D',1.18,.46,.24,.12,.44,1,2.25]
};
const TUNING={
 freddy:{linearDamping:.12,dragHz:6.1,dragDamping:.92,passiveCap:.085,balance:.82,freeHit:.68,freeExplosion:1.05,settle:.34,recoveryStyle:'neutral',groups:{}},
 bonnie:{linearDamping:.10,dragHz:6.7,dragDamping:.88,passiveCap:.110,balance:.70,freeHit:.68,freeExplosion:1.08,settle:.30,recoveryStyle:'spring',airPassive:.92,groups:{neck:.78,spine:.95,shoulder:1.28,elbow:1.32,wrist:1.08,hip:1.06,knee:1.22,ankle:1.18}},
 chica:{linearDamping:.16,dragHz:5.7,dragDamping:.96,passiveCap:.075,balance:.68,freeHit:.78,freeExplosion:1.18,settle:.43,recoveryStyle:'heavySide',groups:{neck:.92,spine:1.08,shoulder:.63,elbow:.68,wrist:.72,hip:1.02,knee:.96,ankle:.98}},
 foxy:{linearDamping:.08,dragHz:7.0,dragDamping:.86,passiveCap:.045,balance:.50,freeHit:.84,freeExplosion:1.22,settle:.32,recoveryStyle:'side',airPassive:.70,groups:{neck:.55,spine:.68,shoulder:.50,elbow:.54,wrist:.50,hip:.72,knee:.86,ankle:.90}},
 golden_freddy:{linearDamping:.25,dragHz:5.0,dragDamping:.98,passiveCap:.025,balance:.30,freeHit:.98,freeExplosion:1.32,settle:.52,recoveryStyle:'heavyFold',airPassive:.54,groups:{neck:.35,spine:.42,shoulder:.30,elbow:.34,wrist:.38,hip:.52,knee:.56,ankle:.60}},
 toy_freddy:{linearDamping:.11,dragHz:6.0,dragDamping:.91,passiveCap:.100,balance:.76,freeHit:.64,freeExplosion:1.04,settle:.28,recoveryStyle:'compact',airPassive:.90,groups:{neck:.95,spine:1.08,shoulder:1.02,elbow:1.08,wrist:1.02,hip:1.18,knee:1.20,ankle:1.22}},
 toy_bonnie:{linearDamping:.08,dragHz:7.3,dragDamping:.84,passiveCap:.135,balance:.66,freeHit:.62,freeExplosion:1.00,settle:.24,recoveryStyle:'spring',airPassive:1.02,groups:{neck:.82,spine:1.04,shoulder:1.34,elbow:1.42,wrist:1.18,hip:1.20,knee:1.42,ankle:1.36}},
 toy_chica:{linearDamping:.11,dragHz:6.8,dragDamping:.89,passiveCap:.078,balance:.61,freeHit:.72,freeExplosion:1.10,settle:.32,recoveryStyle:'smooth',airPassive:.80,groups:{neck:.78,spine:.92,shoulder:.88,elbow:.90,wrist:.90,hip:.88,knee:.94,ankle:.96}},
 mangle:{linearDamping:.08,dragHz:7.2,dragDamping:.84,passiveCap:.034,balance:.34,freeHit:.94,freeExplosion:1.34,settle:.50,recoveryStyle:'asymFold',airPassive:.55,asymSide:'R',groups:{neck:.46,spine:.52,shoulder:.42,elbow:.42,wrist:.44,hip:.48,knee:.55,ankle:.58}},
 balloon_boy:{linearDamping:.10,dragHz:7.0,dragDamping:.88,passiveCap:.11,balance:.66,freeHit:.62,freeExplosion:1.00,settle:.28,recoveryStyle:'compact',airPassive:.92,groups:{neck:1.18,spine:1.05,shoulder:1.05,elbow:1.08,hip:1.08,knee:1.14,ankle:1.12}},
 puppet:{linearDamping:.10,dragHz:7.3,dragDamping:.86,passiveCap:.022,balance:.26,freeHit:1.02,freeExplosion:1.42,settle:.54,recoveryStyle:'fold',airPassive:.42,groups:{neck:.38,spine:.34,shoulder:.30,elbow:.34,wrist:.38,hip:.34,knee:.42,ankle:.45}},
 withered_freddy:{linearDamping:.22,dragHz:5.3,dragDamping:.97,passiveCap:.036,balance:.48,freeHit:.92,freeExplosion:1.30,settle:.54,recoveryStyle:'heavyFold',airPassive:.58,groups:{neck:.52,spine:.72,shoulder:.48,elbow:.52,wrist:.58,hip:.78,knee:.82,ankle:.84}},
 withered_bonnie:{linearDamping:.13,dragHz:6.3,dragDamping:.92,passiveCap:.030,balance:.38,freeHit:.96,freeExplosion:1.34,settle:.52,recoveryStyle:'asymFold',airPassive:.52,asymSide:'R',groups:{neck:.48,spine:.62,shoulder:.42,elbow:.48,wrist:.50,hip:.62,knee:.68,ankle:.72}},
 withered_chica:{linearDamping:.23,dragHz:5.1,dragDamping:.98,passiveCap:.030,balance:.40,freeHit:1.00,freeExplosion:1.38,settle:.60,recoveryStyle:'heavySide',airPassive:.50,groups:{neck:.55,spine:.82,shoulder:.38,elbow:.44,wrist:.48,hip:.72,knee:.74,ankle:.78}},
 withered_foxy:{linearDamping:.09,dragHz:6.8,dragDamping:.88,passiveCap:.045,balance:.48,freeHit:.82,freeExplosion:1.25,settle:.42,recoveryStyle:'asymFold',airPassive:.58,asymSide:'R',groups:{neck:.72,spine:.70,shoulder:.58,elbow:.55,wrist:.55,hip:.68,knee:.72,ankle:.78}},
 old_golden_freddy:{linearDamping:.29,dragHz:4.8,dragDamping:.99,passiveCap:.018,balance:.20,freeHit:1.10,freeExplosion:1.46,settle:.68,recoveryStyle:'heavyFold',airPassive:.38,groups:{neck:.26,spine:.32,shoulder:.22,elbow:.25,wrist:.28,hip:.40,knee:.44,ankle:.48}},
 springtrap:{linearDamping:.18,dragHz:5.8,dragDamping:.95,passiveCap:.058,balance:.56,freeHit:.84,freeExplosion:1.24,settle:.46,recoveryStyle:'side',airPassive:.64,asymSide:'L',dryFriction:.18,groups:{neck:.62,spine:.84,shoulder:.66,elbow:.72,wrist:.72,hip:.82,knee:.86,ankle:.88}},
 nightmare_freddy:{linearDamping:.13,dragHz:5.5,dragDamping:.94,passiveCap:.108,balance:.82,freeHit:.70,freeExplosion:1.12,settle:.36,recoveryStyle:'rigid',airPassive:.88,groups:{neck:1.00,spine:1.20,shoulder:1.12,elbow:1.08,wrist:1.02,hip:1.20,knee:1.16,ankle:1.12}},
 nightmare_bonnie:{linearDamping:.09,dragHz:6.2,dragDamping:.88,passiveCap:.150,balance:.74,freeHit:.64,freeExplosion:1.08,settle:.28,recoveryStyle:'spring',airPassive:1.06,groups:{neck:.88,spine:1.18,shoulder:1.38,elbow:1.48,wrist:1.24,hip:1.28,knee:1.48,ankle:1.42}},
 nightmare_chica:{linearDamping:.16,dragHz:5.4,dragDamping:.96,passiveCap:.12,balance:.78,freeHit:.82,freeExplosion:1.28,settle:.44,recoveryStyle:'heavySide',airPassive:.82,groups:{neck:.88,spine:1.18,shoulder:.58,elbow:.68,wrist:.75,hip:1.12,knee:1.04,ankle:1.02}},
 nightmare_foxy:{linearDamping:.07,dragHz:6.7,dragDamping:.85,passiveCap:.050,balance:.53,freeHit:.86,freeExplosion:1.25,settle:.32,recoveryStyle:'side',airPassive:.62,groups:{neck:.54,spine:.68,shoulder:.52,elbow:.56,wrist:.52,hip:.72,knee:.80,ankle:.84}},
 nightmare_golden_freddy:{linearDamping:.16,dragHz:5.0,dragDamping:.96,passiveCap:.120,balance:.85,freeHit:.78,freeExplosion:1.20,settle:.43,recoveryStyle:'rigid',airPassive:.90,groups:{neck:1.02,spine:1.24,shoulder:1.08,elbow:1.06,wrist:1.02,hip:1.26,knee:1.20,ankle:1.18}},
 phantom_freddy:{linearDamping:.12,dragHz:7.0,dragDamping:.88,passiveCap:.040,balance:.40,freeHit:.94,freeExplosion:1.32,settle:.50,recoveryStyle:'smooth',airPassive:.52,groups:{neck:.58,spine:.68,shoulder:.58,elbow:.62,wrist:.64,hip:.66,knee:.70,ankle:.72}},
 phantom_chica:{linearDamping:.14,dragHz:6.6,dragDamping:.90,passiveCap:.050,balance:.44,freeHit:.96,freeExplosion:1.34,settle:.52,recoveryStyle:'heavySide',airPassive:.54,groups:{neck:.62,spine:.78,shoulder:.52,elbow:.58,wrist:.62,hip:.72,knee:.74,ankle:.76}},
 phantom_puppet:{linearDamping:.11,dragHz:7.2,dragDamping:.86,passiveCap:.032,balance:.34,freeHit:.95,freeExplosion:1.38,settle:.48,recoveryStyle:'fold',airPassive:.40,groups:{neck:.45,spine:.42,shoulder:.38,elbow:.42,wrist:.45,hip:.44,knee:.50,ankle:.52}},
 phantom_balloon_boy:{linearDamping:.10,dragHz:7.4,dragDamping:.84,passiveCap:.090,balance:.44,freeHit:.82,freeExplosion:1.26,settle:.38,recoveryStyle:'compact',airPassive:.78,groups:{neck:1.12,spine:.94,shoulder:.92,elbow:.98,wrist:.96,hip:1.02,knee:1.08,ankle:1.06}},
 phantom_bonnie:{linearDamping:.09,dragHz:7.3,dragDamping:.84,passiveCap:.118,balance:.56,freeHit:.74,freeExplosion:1.18,settle:.30,recoveryStyle:'spring',airPassive:.92,groups:{neck:.82,spine:1.00,shoulder:1.28,elbow:1.34,wrist:1.12,hip:1.12,knee:1.30,ankle:1.26}},
 circus_baby:{linearDamping:.14,dragHz:6.15,dragDamping:.93,passiveCap:.092,balance:.76,freeHit:.74,freeExplosion:1.14,settle:.34,recoveryStyle:'smooth',airPassive:.78,groups:{neck:.88,spine:1.05,shoulder:.92,elbow:.96,wrist:.96,hip:1.05,knee:1.04,ankle:1.02}},
 glamrock_freddy:{linearDamping:.20,dragHz:5.35,dragDamping:.97,passiveCap:.115,balance:.86,freeHit:.72,freeExplosion:1.12,settle:.40,recoveryStyle:'rigid',airPassive:.86,groups:{neck:1.02,spine:1.24,shoulder:1.12,elbow:1.08,wrist:1.02,hip:1.28,knee:1.24,ankle:1.20}},
 roxanne_wolf:{linearDamping:.075,dragHz:7.15,dragDamping:.85,passiveCap:.052,balance:.56,freeHit:.84,freeExplosion:1.28,settle:.27,recoveryStyle:'side',airPassive:.64,groups:{neck:.62,spine:.70,shoulder:.58,elbow:.62,wrist:.58,hip:.74,knee:.84,ankle:.88}}
}
function profileFor(id){
 const a=TABLE[id]||TABLE.freddy,t=TUNING[id]||{};
 return {id,M:a[0],distribution:a[1],f:a[2],z:a[3],angularDamping:a[4],restitution:a[5],friction:a[6],gravityScale:a[7],recoveryDuration:a[8],linearDamping:t.linearDamping??.12,dragHz:t.dragHz??6,dragDamping:t.dragDamping??.92,passiveCap:t.passiveCap??.07,balance:t.balance??.65,freeHit:t.freeHit??.75,freeExplosion:t.freeExplosion??1.15,settle:t.settle??.38,airPassive:t.airPassive??.75,heldPassive:t.heldPassive??.35,recoveryStyle:t.recoveryStyle||'neutral',dryFriction:t.dryFriction||0,groups:t.groups||{},asymSide:t.asymSide||null,targetMass:M0*a[0]};
}
function jointKind(d){
 if(!d)return'other';const a=String(d.a),b=String(d.b);
 if((a==='pelvis'&&b==='torso')||(a==='torso'&&b==='pelvis'))return'spine';if(a==='torso'&&b==='head')return'neck';if(a==='torso'&&b.startsWith('upperArm'))return'shoulder';if(a.startsWith('upperArm')&&b.startsWith('foreArm'))return'elbow';if(a.startsWith('foreArm')&&b.startsWith('hand'))return'wrist';if(a==='pelvis'&&b.startsWith('thigh'))return'hip';if(a.startsWith('thigh')&&b.startsWith('shin'))return'knee';if(a.startsWith('shin')&&b.startsWith('foot'))return'ankle';return'other';
}
function sideOf(id){return String(id).endsWith('L')?'L':String(id).endsWith('R')?'R':''}
function activeIds(game){const detached=window.__FNAF_LIMBS_V127?.detached||new Set;return Object.keys(game.bodies||{}).filter(id=>!detached.has(id));}
function totalMass(game){return activeIds(game).reduce((s,id)=>s+(game.bodies[id]?.getMass?.()||0),0)}
function bodyCom(game){let M=0,x=0,y=0;for(const id of activeIds(game)){const b=game.bodies[id];if(!b)continue;const m=b.getMass(),p=b.getWorldCenter();M+=m;x+=p.x*m;y+=p.y*m}return M?{x:x/M,y:y/M,mass:M}:{x:0,y:0,mass:0}}
function setFixtureMaterial(body,mu,e){for(let f=body?.getFixtureList?.();f;f=f.getNext()){try{f.setFriction(mu);f.setRestitution(e)}catch{}}}
function weightsFor(p){
 const d=DISTS[p.distribution]||DISTS.N,weights={torso:d.torso,pelvis:d.pelvis,head:d.head};
 const armSplit=p.distribution==='D'?[.40,.35,.25]:[.45,.35,.20],legSplit=p.distribution==='D'?[.40,.35,.25]:[.48,.32,.20];
 let lArm=.5,rArm=.5,lLeg=.5,rLeg=.5;
 if(p.distribution==='A'){const weak=p.asymSide||'R';if(weak==='R'){lArm=.575;rArm=.425;lLeg=.56;rLeg=.44}else{lArm=.425;rArm=.575;lLeg=.44;rLeg=.56}}
 for(const [side,share] of [['L',lArm],['R',rArm]]){weights['upperArm'+side]=d.arms*share*armSplit[0];weights['foreArm'+side]=d.arms*share*armSplit[1];weights['hand'+side]=d.arms*share*armSplit[2]}
 for(const [side,share] of [['L',lLeg],['R',rLeg]]){weights['thigh'+side]=d.legs*share*legSplit[0];weights['shin'+side]=d.legs*share*legSplit[1];weights['foot'+side]=d.legs*share*legSplit[2]}
 return weights;
}
class PhysicsCore171{
 constructor(game){this.game=game;this.enabled=ENABLED;this.externalUntil=0;this.lastImpact=0;this.impactSerial=0;this.orig={};this.install();}
 get id(){return this.game.animatronicId||window.__FNAF_ACTIVE_ANIM_ID||'freddy'}
 get profile(){return profileFor(this.id)}
 isEnabled(){return this.enabled.has(this.id)}
 install(){
  const g=this.game;
  this.orig.reset=g.reset.bind(g);g.reset=(...args)=>{const r=this.orig.reset(...args);this.applyProfile();return r};
  this.orig.controller=g.controller.bind(g);g.controller=(dt)=>this.isEnabled()?this.controller(dt):this.orig.controller(dt);
  this.orig.hit=g.hit.bind(g);g.hit=(id,damage,x,y,opts={})=>{
    if(!this.isEnabled())return this.orig.hit(id,damage,x,y,opts);
    const hadNative=!opts?.noImpulse&&!opts?.collision,patched=hadNative?{...opts,noImpulse:true}:opts;
    const r=this.orig.hit(id,damage,x,y,patched);
    if(hadNative&&this.game.bodies?.[id])this.applyImpact(id,{x,y,referenceDeltaV:2.7,kind:opts?.weapon||'tap'});
    else if((damage||0)>0&&!opts?.collision)this.notifyImpact(Math.min(1.4,.25+(opts?.speed||4)/10),opts?.weapon||'hit');
    return r;
  };
  this.applyProfile();
 }
 applyProfile(){
  const g=this.game,p=this.profile;if(!this.isEnabled()||!g.bodies)return;
  g.profile.linearDamping=p.linearDamping;g.profile.angularDamping=p.angularDamping;g.profile.restitution=p.restitution;g.profile.friction=p.friction;g.profile.dragHz=p.dragHz;g.profile.dragDamping=p.dragDamping;
  const weights=weightsFor(p),target=p.targetMass;
  for(const [id,b] of Object.entries(g.bodies)){
    const w=weights[id];if(!(w>0)||!b)continue;
    try{const md={mass:0,center:{x:0,y:0},I:0};b.getMassData(md);const tm=target*w,sc=tm/Math.max(.0001,md.mass);b.setMassData({mass:tm,center:md.center,I:Math.max(.0001,md.I*sc)});b.setLinearDamping(p.linearDamping);b.setAngularDamping(p.angularDamping);b.setGravityScale(p.gravityScale);const mu=id.startsWith('foot')?clamp(p.friction+.15,.45,.95):p.friction;setFixtureMaterial(b,mu,p.restitution)}catch(e){console.warn('[PHYS171] body profile failed',id,e)}
  }
  for(const e of g.motors||[]){try{e.joint.setMotorSpeed(0);e.joint.setMaxMotorTorque(0)}catch{}}
  g.__phys170={state:'BALANCED',stateSince:g.time||0,freeUntil:g.time||0,quiet:0,recoveryStart:0,recoveryBranch:1,recoveryAttempts:0,lastProgress:0,lastComY:0};
  g.mode='standing';g.recovery=1;g.quiet=0;g.looseUntil=g.time||0;this.externalUntil=0;
  this.setFootFriction('BALANCED');
 }
 setFootFriction(state){const p=this.profile,g=this.game,paint=window.__FNAF_PAINT?.slick;for(const id of ['footL','footR']){const b=g.bodies?.[id];if(!b)continue;
  // PaintGun owns friction while its temporary slick effect is active. Do not erase it on a physics-state transition.
  if(paint?.has?.(b))continue;
  const base=clamp(p.friction+.15,.45,.95),mu=state==='RECOVERING'?clamp(base*.72,.34,.72):base;setFixtureMaterial(b,mu,p.restitution)}for(let c=g.world?.getContactList?.();c;c=c.getNext?.())try{c.resetFriction?.()}catch{}}
 setState(state){const g=this.game,s=g.__phys170;if(!s||s.state===state)return;s.state=state;s.stateSince=g.time||0;s.quiet=0;if(state==='RECOVERING'){s.recoveryStart=g.time||0;s.recoveryBranch=this.recoveryBranch();g.recovery=0}else if(state==='BALANCED')g.recovery=1;else g.recovery=0;g.mode=state==='BALANCED'?'standing':state==='RECOVERING'?'recovering':state==='HELD'?'held':state==='DEAD'?'dead':'loose';this.setFootFriction(state)}
 recoveryBranch(){const g=this.game;try{const t=g.bodies.torso,p=g.bodies.pelvis;if(t&&p){const dx=t.getWorldCenter().x-p.getWorldCenter().x;if(Math.abs(dx)>.08)return dx>0?1:-1;return t.getAngle()>=0?1:-1}}catch{}return 1}
 notifyImpact(strength=1,kind='impact',freeOverride=0){if(!this.isEnabled()||this.game.dead)return;const g=this.game,p=this.profile,s=g.__phys170;if(!s)return;this.lastImpact=g.time||0;this.impactSerial++;const strong=/explosion|grenade|burst|airstrike/i.test(kind)||strength>=.9,free=freeOverride||(strong?p.freeExplosion:p.freeHit);s.freeUntil=Math.max(s.freeUntil||0,(g.time||0)+free);this.setState('YIELDING');s.yieldUntil=(g.time||0)+clamp(.045+strength*.035,.045,.10);}
 notifyExternal(duration=.14){if(!this.isEnabled())return;this.externalUntil=Math.max(this.externalUntil,(this.game.time||0)+duration);const s=this.game.__phys170;if(s){s.freeUntil=Math.max(s.freeUntil||0,this.externalUntil+.12);this.setState('AIRBORNE')}}
 supportInfo(){const g=this.game,ids=new Set(activeIds(g));let count=0,sumX=0,sumY=0;try{for(let c=g.world.getContactList();c;c=c.getNext()){if(c.isTouching&& !c.isTouching())continue;let fa=c.getFixtureA(),fb=c.getFixtureB(),a=fa.getBody(),b=fb.getBody(),dyn=null;if(a===g.ground&&ids.has(b.getUserData?.()))dyn=b;else if(b===g.ground&&ids.has(a.getUserData?.()))dyn=a;else continue;const wm=c.getWorldManifold?.(null);const pt=wm?.points?.[0];if(!pt||pt.y*100<930)continue;count++;sumX+=pt.x;sumY+=pt.y}}catch{}return{grounded:count>0,count,x:count?sumX/count:null,y:count?sumY/count:null}}
 speedMetric(){const ids=activeIds(this.game);if(!ids.length)return 0;let sum=0;for(const id of ids){const b=this.game.bodies[id];if(!b)continue;const v=b.getLinearVelocity(),w=b.getAngularVelocity();sum+=v.x*v.x+v.y*v.y+.05*w*w}return Math.sqrt(sum/ids.length)}
 jointScale(entry){const p=this.profile,k=jointKind(entry.definition);let m=p.groups[k]??1;if(p.distribution==='A'&&p.asymSide&&sideOf(entry.definition.b)===p.asymSide)m*=.72;return m}
 passiveJoints(mult=1){const g=this.game,p=this.profile,det=window.__FNAF_LIMBS_V127?.detached||new Set;for(const e of g.motors||[]){const d=e.definition,j=e.joint;if(!d||!j||det.has(d.a)||det.has(d.b))continue;const A=g.bodies[d.a],B=g.bodies[d.b];if(!A||!B)continue;try{j.setMotorSpeed(0);j.setMaxMotorTorque(0);const IA=Math.max(.001,A.getInertia()),IB=Math.max(.001,B.getInertia()),Ieff=1/(1/IA+1/IB),sc=this.jointScale(e),freq=p.f*sc,wn=2*Math.PI*freq,error=-wrap(j.getJointAngle()),omega=B.getAngularVelocity()-A.getAngularVelocity(),cap=Math.max(.08,(d.torque||20)*p.passiveCap*sc*mult);let tau=Ieff*wn*wn*error-2*p.z*Ieff*wn*omega;if(p.dryFriction>0){const stick=clamp(-omega*Ieff*(7+14*p.dryFriction),-cap*.32,cap*.32);tau+=stick}const T=clamp(tau,-cap,cap);B.applyTorque(T,true);A.applyTorque(-T,true)}catch{}}}
 recoveryGroupScale(kind,phase=1){const st=this.profile.recoveryStyle;if(st==='spring')return(kind==='knee'||kind==='ankle'||kind==='elbow'||kind==='shoulder')?1.22:1;if(st==='heavyFold')return phase<.42?((kind==='hip'||kind==='knee'||kind==='spine')?1.10:(kind==='shoulder'||kind==='elbow'||kind==='wrist'||kind==='neck')?.38:.72):1;if(st==='fold'||st==='asymFold')return phase<.45?((kind==='spine'||kind==='hip')?1.08:(kind==='shoulder'||kind==='elbow'||kind==='wrist')?.34:.72):(phase<.72&&(kind==='shoulder'||kind==='elbow')?.68:1);if(st==='heavySide')return phase<.38?((kind==='hip'||kind==='knee'||kind==='spine')?1.14:(kind==='shoulder'||kind==='elbow')?.48:.78):1;if(st==='compact')return(kind==='hip'||kind==='knee'||kind==='ankle')?1.16:1;if(st==='rigid')return(kind==='spine'||kind==='hip'||kind==='shoulder')?1.12:1;if(st==='smooth')return .90;return 1} activeJoints(strength=1,phase=1){const g=this.game,det=window.__FNAF_LIMBS_V127?.detached||new Set;for(const e of g.motors||[]){const d=e.definition,j=e.joint;if(!d||!j||det.has(d.a)||det.has(d.b))continue;try{const kind=jointKind(d),sc=this.jointScale(e)*this.recoveryGroupScale(kind,phase),angle=wrap(j.getJointAngle()),speed=clamp(-angle*(5.5+3*strength),-5.5,5.5),cap=(d.torque||20)*strength*sc;j.setMotorSpeed(speed);j.setMaxMotorTorque(Math.max(0,cap))}catch{}}}
 balance(strength=1,recoveryPhase=1,branch=0){const g=this.game,p=this.profile,sup=this.supportInfo(),pel=g.bodies.pelvis,tor=g.bodies.torso;if(!pel||!tor||!sup.grounded)return;try{const pp=pel.getWorldCenter(),pv=pel.getLinearVelocity(),pelSpec=g.rig.specs.find(x=>x.id==='pelvis'),feet=g.rig.specs.filter(x=>x.id==='footL'||x.id==='footR'),feetY=feet.length?feet.reduce((s,x)=>s+x.y,0)/feet.length:960,restHeight=Math.max(.7,(feetY-(pelSpec?.y??674))/100),targetY=(sup.y??(pp.y+restHeight))-restHeight,targetX=sup.x??pp.x;let ax=(targetX-pp.x)*(10+8*strength)-pv.x*(4+3*strength),ay=(targetY-pp.y)*(13+8*strength)-pv.y*(5+3*strength);if(branch&&recoveryPhase<.45)ax+=branch*(1-recoveryPhase/.45)*2.2;const earlyRecovery=recoveryPhase<.28?.55:1;ax=clamp(ax,-14,14);ay=clamp(ay,-18,18)*earlyRecovery;pel.applyForceToCenter({x:ax*pel.getMass()*strength,y:ay*pel.getMass()*strength},true);const I=tor.getInertia(),targetA=branch&&recoveryPhase<.30?branch*.38*(1-recoveryPhase/.30):0,tau=clamp((targetA-wrap(tor.getAngle()))*I*(12+9*strength)-tor.getAngularVelocity()*I*(5+3*strength),-70*p.balance,70*p.balance);tor.applyTorque(tau,true)}catch{}}
 controller(dt){
  const g=this.game,p=this.profile,s=g.__phys170;if(!s)return this.orig.controller(dt);if(g.dead){this.setState('DEAD');this.passiveJoints(.25);return}if(g.drag){this.setState('HELD');this.passiveJoints(p.heldPassive);return}
  const missingLeg=!!window.__FNAF_LIMBS_V127?.missingLeg,now=g.time||0,speed=this.speedMetric(),support=this.supportInfo(),external=now<this.externalUntil||this.balloonLiftRatio()>=.90;
  if(missingLeg){s.freeUntil=Math.max(s.freeUntil,now+.4);this.setState('FREE')}
  if(external){this.setState('AIRBORNE');this.passiveJoints(p.airPassive);return}
  if(s.state==='YIELDING'){this.passiveJoints(.55);if(now>=(s.yieldUntil||0))this.setState(support.grounded?'FREE':'AIRBORNE');return}
  if(s.state==='BALANCED'){
    if(!support.grounded&&speed>1.0){s.freeUntil=Math.max(s.freeUntil,now+p.freeHit);this.setState('AIRBORNE');this.passiveJoints(p.airPassive);return}
    this.activeJoints(.66*p.balance);this.balance(p.balance,1,0);return;
  }
  if(s.state==='AIRBORNE'&&!support.grounded){this.passiveJoints(p.airPassive);return}
  if(s.state==='AIRBORNE'&&support.grounded)this.setState('FREE');
  if(s.state==='FREE'){
    this.passiveJoints(1);if(!support.grounded){this.setState('AIRBORNE');return}if(now<s.freeUntil){s.quiet=0;return}const threshold=this.id==='phantom_puppet'?1.15:1.35;s.quiet=speed<threshold?s.quiet+dt:0;if(s.quiet>=p.settle)this.setState('SETTLED');return;
  }
  if(s.state==='SETTLED'){this.passiveJoints(1.15);if(!support.grounded||speed>2.4){this.setState('FREE');s.freeUntil=now+.35;return}if(now-s.stateSince>6.75 && now-(window.__FNAF_V212_LAST_INTERACTION||0)>6.75 && window.__FNAF_IDLE_RISE_ENABLED!==false)this.setState('RECOVERING');return}
  if(s.state==='RECOVERING'){
    if(!support.grounded){this.setState('AIRBORNE');return}const prog=clamp((now-s.recoveryStart)/p.recoveryDuration,0,1);g.recovery=prog;this.passiveJoints(1.1+prog*.4);this.activeJoints((.18+.72*prog)*p.balance,prog);this.balance((.28+.72*prog)*p.balance,prog,s.recoveryBranch);const torso=g.bodies.torso,pel=g.bodies.pelvis;let upright=false;try{upright=Math.abs(wrap(torso.getAngle()))<.16&&Math.abs(wrap(pel.getAngle()))<.14}catch{}if(prog>=1&&upright&&speed<.75){this.setState('BALANCED');g.graceUntil=now+.45;return}if(prog>=1&&now-s.recoveryStart>p.recoveryDuration+.85){s.recoveryAttempts=(s.recoveryAttempts||0)+1;if(s.recoveryAttempts>=2)s.recoveryAttempts=0;this.setState('FREE');s.freeUntil=now+.55}return;
  }
  this.setState(support.grounded?'BALANCED':'AIRBORNE');
 }
 applyImpact(id,{x,y,referenceDeltaV=2.7,kind='impact',dir=null}={}){const g=this.game,b=g.bodies?.[id];if(!b)return;const M=totalMass(g)||M0,r=Math.max(.1,M/M0),dv=referenceDeltaV*Math.pow(r,-.8);let d=dir;if(!d){const p=b.getWorldCenter(),px=(x??p.x*100)/100,py=(y??p.y*100)/100;d={x:p.x-px,y:p.y-py-.18};let L=Math.hypot(d.x,d.y);if(L<.05)d={x:(String(id).endsWith('L')?-1:1)*.6,y:-.45};L=Math.hypot(d.x,d.y)||1;d.x/=L;d.y/=L}this.notifyImpact(Math.min(1.2,dv/4),kind);const J=b.getMass()*dv;try{b.applyLinearImpulse({x:d.x*J,y:d.y*J},b.getWorldCenter(),true)}catch{}}
 applyExplosion({x,y,radius=310,referenceDeltaV=6.1,kind='explosion'}={}){const g=this.game,ids=activeIds(g),com=bodyCom(g);if(!ids.length||!com.mass)return;let maxFall=0,near=[];for(const id of ids){const b=g.bodies[id],c=b.getWorldCenter(),dx=c.x*100-x,dy=c.y*100-y,d=Math.hypot(dx,dy),fall=clamp(1-d/radius,0,1);if(fall>0){near.push({id,b,c,dx,dy,d,fall});maxFall=Math.max(maxFall,fall)}}if(!near.length)return;this.notifyImpact(1.2,kind,this.profile.freeExplosion);const ratio=com.mass/M0,dv=referenceDeltaV*maxFall*Math.pow(Math.max(.12,ratio),-.8),budget=com.mass*dv,cdx=com.x*100-x,cdy=com.y*100-y;let L=Math.hypot(cdx,cdy);let ux,uy;if(L<1){ux=0;uy=-1}else{ux=cdx/L;uy=cdy/L}uy-=.16;L=Math.hypot(ux,uy)||1;ux/=L;uy/=L;const sumLocal=near.reduce((s,n)=>s+n.fall*n.b.getMass(),0)||1;for(const id of ids){const b=g.bodies[id];if(!b)continue;const m=b.getMass(),coherent=.74*budget*(m/com.mass);try{b.applyLinearImpulse({x:ux*coherent,y:uy*coherent},b.getWorldCenter(),true)}catch{}}for(const n of near){const m=n.b.getMass(),local=.26*budget*(n.fall*m/sumLocal);let rx=n.d<1?ux:n.dx/n.d,ry=n.d<1?uy:n.dy/n.d;ry-=.08;let rl=Math.hypot(rx,ry)||1;rx/=rl;ry/=rl;try{n.b.applyLinearImpulse({x:rx*local,y:ry*local},n.c,true)}catch{}}}
 balloonForce(){return .38*M0*WORLD_G}
 balloonLiftRatio(){const g=this.game,bal=window.__FNAF_BALLOON,list=bal?.balloons||[];if(!list.length)return 0;const live=new Set(activeIds(g).map(id=>g.bodies?.[id]).filter(Boolean));let F=0;for(const b of list){if(!b?.body||!live.has(b.body))continue;F+=this.balloonForce()*clamp(Number.isFinite(b.scale)?b.scale:1,0,1)}const weight=Math.max(.001,totalMass(g)*WORLD_G*this.profile.gravityScale);return F/weight}
 rocketForce(){return 1.25*M0*WORLD_G}
 continuousImpulse(body,point,dir,force,dt,kind='external-force'){if(!body||!dir||!Number.isFinite(dt))return;
  // A single weak balloon may tug/tilt the doll, but must not disable recovery until the combined lift is physically meaningful.
  if(kind==='balloon-lift'){if(this.balloonLiftRatio()>=.90)this.notifyExternal(Math.max(.12,dt*2))}else this.notifyExternal(Math.max(.12,dt*2));
  const L=Math.hypot(dir.x,dir.y)||1,J=Math.max(0,force)*Math.max(0,dt);try{body.applyLinearImpulse({x:dir.x/L*J,y:dir.y/L*J},point||body.getWorldCenter(),true)}catch{}}
 snapshot(){const g=this.game,p=this.profile,parts={};for(const [id,b]of Object.entries(g.bodies||{}))parts[id]={mass:+b.getMass().toFixed(4),ld:+b.getLinearDamping().toFixed(3),ad:+b.getAngularDamping().toFixed(3),gravity:+b.getGravityScale().toFixed(3)};return{id:this.id,enabled:this.isEnabled(),targetMass:p.targetMass,totalMass:+totalMass(g).toFixed(4),state:g.__phys170?.state,parts}}
}
function patchWeapons(core){
 const pack=window.__FNAF_WEAPON_PACK;if(pack&&!pack.__phys170Grenade){pack.__phys170Grenade=true;pack.__phys170Core=core;}
 const fw=window.__FNAF_FIREWORK;if(fw&&!fw.__phys170){fw.__phys170=true;fw.__phys170Core=core;}
 const bal=window.__FNAF_BALLOON;if(bal&&!bal.__phys170){bal.__phys170=true;bal.__phys170Core=core;}
}
function boot(){
 if(!window.__FNAF_GAME||!window.__FNAF_ANIM||!window.__FNAF_V127||!window.__FNAF_WEAPON_PACK||!window.__FNAF_FIREWORK||!window.__FNAF_BALLOON){setTimeout(boot,40);return}
 if(window.__FNAF_PHYSICS_V171)return;const core=new PhysicsCore171(window.__FNAF_GAME);patchWeapons(core);const api={version:'1.87.1-30',core,profiles:Object.fromEntries(Object.keys(TABLE).map(id=>[id,profileFor(id)])),enabled:[...ENABLED],M0,WORLD_G,snapshot:()=>core.snapshot()};window.__FNAF_PHYSICS_V171=api;window.__FNAF_PHYSICS_V170=api;document.documentElement.dataset.physicsV171='ready';console.info('[FNAF v1.87.1] Character Physics Core: 30 profiles ready',core.snapshot());
}
boot();
})();

;
