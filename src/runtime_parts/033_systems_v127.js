// systems_v127.js
(()=>{
"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const AUDIO_BASE='assets/audio/v127/';

class AudioDirector127{
  constructor(){
    this.defs={
      lmg:{src:'machine_gun_loop.webm',volume:.56,loop:true},
      casingSingle:{src:'casing_single.webm',volume:.19},
      casingGroup:{src:'casing_group.webm',volume:.16},
      bullet1:{src:'bullet_fx1.webm',volume:.20},
      bullet2:{src:'bullet_fx2.webm',volume:.19},
      ricochet:{src:'ricochet_metal.webm',volume:.22},
      limbDetach:{src:'limb_detach.webm',volume:.72},
      limbLand:{src:'limb_land.webm',volume:.55}
    };
    this.pools={};this.lmg=null;this.nextCasing=0;this.nextAccent=0;this.casingBurst=[];
    for(const [name,d] of Object.entries(this.defs)){
      if(d.loop)continue;
      this.pools[name]=[];
    }
    const ld=this.defs.lmg;this.lmg=GameSound.media(AUDIO_BASE+ld.src);this.lmg.preload='none';this.lmg.loop=true;this.lmg.volume=ld.volume;
  }
  play(name,{volume=1,rate=1}={}){
    const pool=this.pools[name],def=this.defs[name];if(!pool||!def)return;
    let a=pool.find(x=>x.paused||x.ended);
    if (!a && pool.length<(name.startsWith('casing')?4:3)) {
      a=GameSound.media(AUDIO_BASE+def.src);
      pool.push(a);
    }
    if (!a) a=pool[0];
    try{a.pause();a.currentTime=0;a.volume=clamp(def.volume*volume,0,1);a.playbackRate=clamp(rate,.82,1.18);GameSound.playEffect(a).catch(()=>{})}catch{}
  }
  startLMG(){if(!this.lmg)return;try{if(this.lmg.paused){this.lmg.currentTime=0;this.lmg.playbackRate=1;this.lmg.play().catch(()=>{})}}catch{}}
  stopLMG(){if(!this.lmg)return;try{this.lmg.pause();this.lmg.currentTime=0}catch{}}
  casingImpact(strength=1){
    const now=performance.now()/1000;if(now<this.nextCasing)return;
    this.casingBurst=this.casingBurst.filter(t=>now-t<.24);this.casingBurst.push(now);
    const clustered=this.casingBurst.length>=3;
    this.nextCasing=now+(clustered?.13:.075);
    this.play(clustered?'casingGroup':'casingSingle',{volume:clamp(.65+strength*.22,.55,1),rate:rand(.94,1.07)});
  }
  bulletAccent({hard=false,force=false}={}){
    const now=performance.now()/1000;if(now<this.nextAccent&&!force)return false;
    if(!force&&Math.random()>.42)return false;
    this.nextAccent=now+rand(1.05,2.15);
    const name=Math.random()<.52?'bullet1':'bullet2';
    this.play(name,{volume:rand(.82,1.02),rate:rand(.94,1.06)});return true;
  }
  limbDetach(){this.nextAccent=performance.now()/1000+.42;this.play('limbDetach',{volume:1,rate:rand(.97,1.03)})}
  limbLand(speed=5){this.play('limbLand',{volume:clamp(.62+(speed-2)*.07,.62,1),rate:rand(.94,1.04)})}
}

class LimbBreak127{
  constructor(game,sound){
    this.game=game;this.sound=sound;this.stress={};this.detached=new Set;this.groups=[];this.bodyGroup=new Map;this.sparkSites=[];this.orig={};
    this.ballistic=new Set(['pistol','rifle','awp','shotgun','lmg']);
    this.weights={pistol:1,rifle:1.08,awp:1.34,shotgun:.55,lmg:1.0,harpoon:.60,hammer:1.12,chainsaw:.78,sawlauncher:.95,rpg:.55,grenade:.45,spring:.75};
    this.thresholds={upperArmL:38,upperArmR:38,foreArmL:31,foreArmR:31,handL:24,handR:24,thighL:46,thighR:46,shinL:36,shinR:36,footL:27,footR:27};
    this.patch();this.resetState();
  }
  resetState(){this.stress={};this.detached.clear();this.groups=[];this.bodyGroup.clear();this.sparkSites=[];this.game.__v5Stumps=[];this.missingLeg=false}
  motorForPart(id){return this.game.motors?.find(e=>e?.definition?.b===id)||null}
  descendants(root){
    const out=new Set([root]),queue=[root];
    while(queue.length){const a=queue.shift();for(const e of this.game.motors||[]){const d=e?.definition;if(d?.a===a&&!out.has(d.b)){out.add(d.b);queue.push(d.b)}}}
    return out;
  }
  sever(part,entry){
    const g=this.game,d=entry?.definition,j=entry?.joint;if(!d||!j)return false;
    let anchor;try{anchor=j.getAnchorA()}catch{return false}
    const parent=g.bodies?.[d.a],child=g.bodies?.[d.b];if(!parent||!child)return false;
    let localParent;try{localParent=parent.getLocalPoint(anchor)}catch{return false}
    let localChild;try{localChild=child.getLocalPoint(anchor)}catch{}
    const ids=this.descendants(d.b);
    try{g.world.destroyJoint(j)}catch{return false}
    g.motors=g.motors.filter(e=>e!==entry);
    if(localChild){const sites=g.__v5Stumps||(g.__v5Stumps=[]);sites.push({body:parent,local:localParent,r:Math.max(8,Math.min(18,d.radius||12))},{body:child,local:localChild,r:Math.max(8,Math.min(18,d.radius||12))});}
    for(const id of ids)this.detached.add(id);
    const group={ids,landed:false,detachedAt:g.time||0};this.groups.push(group);for(const id of ids)this.bodyGroup.set(id,group);
    // v2.22: revert detached limb collision group to the base ragdoll's -1.
    // Limb pieces are allowed to pass through other pieces of this ragdoll,
    // while the default floor, tank and other world objects still collide.
    // Avoids limbs being trapped or pushed through large torso/head fixtures.
    const groupIndex=-1;
    for(const id of ids){const b=g.bodies?.[id];if(!b)continue;
      for(let f=b.getFixtureList?.();f;f=f.getNext?.()){
        try{f.setFilterGroupIndex?.(groupIndex)}catch(e){console.warn('[v210 fixture]',e)}
      }
      try{b.setAwake?.(true)}catch{}
    }
    if([...ids].some(id=>/^(thigh|shin|foot)/.test(id)))this.missingLeg=true;
    try{
      const m=Math.max(.2,child.getMass()),side=String(part).endsWith('L')?-1:1;
      child.applyLinearImpulse({x:side*m*rand(.35,.65),y:-m*rand(.25,.55)},child.getWorldCenter(),true);
      child.applyAngularImpulse(side*m*rand(.32,.72),true);
    }catch{}
    this.sparkSites.push({parent,local:localParent,life:.72,next:0});
    // v1.89: sever FX belongs to the stump on the still-attached parent, never to the flying limb.
    try{const stump=parent.getWorldPoint(localParent);g.spawnFx(stump.x*100,stump.y*100,15,true)}catch{}
    g.mode='loose';g.recovery=0;g.looseUntil=Math.max(g.looseUntil||0,(g.time||0)+1.8);g.quiet=0;
    this.sound.limbDetach();
    return true;
  }
  onHit(id,damage,opts,beforeStage,beforeDamage){
    if(!this.thresholds[id]||this.detached.has(id)||this.game.dead)return;
    const weapon=opts?.weapon||'';if(weapon==='tesla'||weapon==='blower'||opts?.collision)return;
    const afterStage=this.game.stage?.(id)??0;if(afterStage<2)return;
    const afterDamage=this.game.damage?.[id]??beforeDamage;
    const overflow=beforeStage<2?Math.max(0,afterDamage-(this.game.profile?.localThresholds?.[1]||96)):Math.max(1,damage||0);
    const w=this.weights[weapon]??.55;this.stress[id]=(this.stress[id]||0)+overflow*w;
    const entry=this.motorForPart(id);if(!entry)return;
    const threshold=this.thresholds[id]||36;
    if(this.stress[id]>=threshold)this.sever(id,entry);
  }
  onContact(contact){
    let a,b;try{a=contact.getFixtureA().getBody();b=contact.getFixtureB().getBody()}catch{return}
    const g=this.game;let body=null;if(a===g.ground)body=b;else if(b===g.ground)body=a;else return;
    const id=body?.getUserData?.();if(!id||!this.detached.has(id))return;
    const group=this.bodyGroup.get(id);if(!group||group.landed)return;
    let speed=0;try{speed=Math.abs(body.getLinearVelocity().y)}catch{}
    if(speed<2.1)return;group.landed=true;this.sound.limbLand(speed);
  }
  update(dt){
    for(const s of this.sparkSites){s.life-=dt;s.next-=dt;if(s.life>0&&s.next<=0){s.next=.22+Math.random()*.10;try{const p=s.parent.getWorldPoint(s.local);this.game.spawnFx(p.x*100,p.y*100,7.5,true)}catch{}}}
    this.sparkSites=this.sparkSites.filter(s=>s.life>0);
  }
  patch(){
    const g=this.game;
    this.orig.hit=g.hit.bind(g);g.hit=(id,damage,x,y,opts={})=>{
      // v1.89: once a limb group is severed it is physics-only: no HP, no wear stages, no coins/hits.
      if(this.detached.has(id)){
        const body=g.bodies?.[id];
        if(body&&!opts?.noImpulse){
          try{const p=body.getWorldCenter(),px=p.x*100,py=p.y*100,hx=x??px,hy=y??py,side=hx<px-8?1:hx>px+8?-1:(Math.random()<.5?-1:1),m=Math.max(.2,body.getMass());body.applyLinearImpulse({x:side*m*2.35,y:-m*1.48},{x:hx/100,y:hy/100},true)}catch{}
        }
        if(this.ballistic.has(opts?.weapon))this.sound.bulletAccent({hard:(opts?.speed||0)>8.8});
        return;
      }
      const bs=g.stage?.(id)??0,bd=g.damage?.[id]??0;
      // Base death promotes every body to stage 2; preserve the exact wear of already detached groups.
      const frozen={};for(const part of this.detached)frozen[part]=g.damage?.[part];
      const r=this.orig.hit(id,damage,x,y,opts);
      for(const [part,value] of Object.entries(frozen))if(value!==undefined&&g.damage)g.damage[part]=value;
      this.onHit(id,damage??g.profile.hitDamage,opts,bs,bd);if(this.ballistic.has(opts?.weapon))this.sound.bulletAccent({hard:(opts?.speed||0)>8.8});return r};
    this.orig.contact=g.contact.bind(g);g.contact=(c)=>{this.onContact(c);return this.orig.contact(c)};
    this.orig.update=g.update.bind(g);g.update=(dt)=>{const r=this.orig.update(dt);this.update(dt);return r};
    this.orig.controller=g.controller.bind(g);g.controller=(dt)=>{
      if(!this.detached.size)return this.orig.controller(dt);
      if(this.missingLeg&&!g.dead){g.mode='loose';g.recovery=0;g.quiet=0;g.looseUntil=Math.max(g.looseUntil||0,(g.time||0)+1)}
      const specs=g.rig?.specs;if(!Array.isArray(specs))return this.orig.controller(dt);
      g.rig.specs=specs.filter(s=>!this.detached.has(s.id));
      try{return this.orig.controller(dt)}finally{g.rig.specs=specs}
    };
    this.orig.reset=g.reset.bind(g);g.reset=(...args)=>{const r=this.orig.reset(...args);this.resetState();return r};
  }
}

window.__FNAF_LIMB_CLASS_V127=LimbBreak127;
function patchCasings(sound){
  const systems=[window.__FNAF_PISTOL,window.__FNAF_RIFLE,window.__FNAF_AWP,window.__FNAF_SHOTGUN,window.__FNAF_LMG].filter(Boolean);
  for(const sys of systems){
    if(sys.__v127CasingPatched||typeof sys.update!=='function')continue;sys.__v127CasingPatched=true;
    const orig=sys.update.bind(sys);sys.update=function(dt,now){const r=orig(dt,now);for(const c of this.casings||[]){const b=c.bounces??c.b??0;if(b>0&&!c.__v127GroundSound){c.__v127GroundSound=true;const sp=Math.hypot(c.vx||0,c.vy||0);sound.casingImpact(clamp(sp/160,.35,1))}}return r};
  }
}
function patchShotWhiz(sound){
  const list=[['pistol',window.__FNAF_PISTOL],['rifle',window.__FNAF_RIFLE],['awp',window.__FNAF_AWP],['shotgun',window.__FNAF_SHOTGUN]];
  for(const [name,sys] of list){if(!sys||sys.__v127ShotPatched||typeof sys.fire!=='function')continue;sys.__v127ShotPatched=true;const orig=sys.fire.bind(sys);sys.fire=function(...args){const before=this.lastShot;const r=orig(...args);if(this.lastShot!==before&&Math.random()<(name==='awp'?.36:.12))sound.bulletAccent({hard:name==='awp'});return r}}
}
function patchLMG(sound){
  const l=window.__FNAF_LMG;if(!l||l.__v127SoundPatched)return;l.__v127SoundPatched=true;
  l.playShot=()=>sound.startLMG();
  const fire=l.fire.bind(l);l.fire=function(now){const before=this.lastShot,r=fire(now);if(this.lastShot!==before&&Math.random()<.055)sound.bulletAccent({hard:false});return r};
  const u=l.update.bind(l);l.update=function(dt,now){const r=u(dt,now);if(!this.selected||!this.pointerDown||this.reloading||this.ammo<=0||window.__FNAF_PLATFORM_PAUSED)sound.stopLMG();return r};
  const sr=l.startReload.bind(l);l.startReload=function(now){sound.stopLMG();return sr(now)};
}
function patchHub(sound){
  const h=window.__FNAF_WEAPON_HUB;if(!h||h.__v127Patched)return;h.__v127Patched=true;const sel=h.select.bind(h);h.select=function(name){const prev=window.__FNAF_ACTIVE_WEAPON;const r=sel(name);if(prev==='lmg'&&name!=='lmg')sound.stopLMG();return r};
}
function boot(){
  if(!window.__FNAF_GAME||!window.__FNAF_UI||!window.__FNAF_WEAPON_HUB||!window.__FNAF_LMG||!window.__FNAF_TESLA||!window.__FNAF_WEAPONS_V117){setTimeout(boot,40);return}
  if(window.__FNAF_V127)return;
  const sound=new AudioDirector127(),limbs=new LimbBreak127(window.__FNAF_GAME,sound);
  window.__FNAF_SOUND_V127=sound;window.__FNAF_LIMBS_V127=limbs;window.__FNAF_V127={sound,limbs,version:'1.27'};
  patchCasings(sound);patchShotWhiz(sound);patchLMG(sound);patchHub(sound);
  const audioWatch=()=>{const l=window.__FNAF_LMG;if(window.__FNAF_PLATFORM_PAUSED||!l?.selected||!l?.pointerDown||l?.reloading||l?.ammo<=0)sound.stopLMG();requestAnimationFrame(audioWatch)};requestAnimationFrame(audioWatch);
  addEventListener('blur',()=>sound.stopLMG());document.addEventListener('visibilitychange',()=>{if(document.hidden)sound.stopLMG()});
  document.documentElement.dataset.v127='ready';
}
boot();
})();

;
