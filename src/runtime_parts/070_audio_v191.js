// audio_v191.js
(()=>{
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ROOT='assets/audio/';
class Audio191{
  constructor(){
    this.defs={
      rpgShot:{src:'v186/rpg_shot.mp3',vol:.78,pool:3},rpgExplosion:{src:'v186/rpg_explosion.mp3',vol:.82,pool:3},
      bottleThrow:{src:'v186/bottle_throw.mp3',vol:.62,pool:4},glass1:{src:'v186/glass_break_1.mp3',vol:.72,pool:4},glass2:{src:'v186/glass_break_2.mp3',vol:.76,pool:4},glass3:{src:'v186/glass_break_3.mp3',vol:.72,pool:4},
      blowerLoop:{src:'v186/blower_loop.mp3',vol:.56,loop:true},airPlane1:{src:'v186/airstrike_plane_1.mp3',vol:.68,pool:2},airPlane2:{src:'v186/airstrike_plane_2.mp3',vol:.68,pool:2},
      airBlast1:{src:'v186/airstrike_blast_1.mp3',vol:.58,pool:4},airBlast2:{src:'v186/airstrike_blast_2.mp3',vol:.58,pool:4},nukePlane:{src:'v186/nuke_plane.mp3',vol:.74,pool:2},nukeExplosion:{src:'v186/nuke_explosion.mp3',vol:.92,pool:2},
      tennis1:{src:'v191/tennis_shot_1.webm',vol:.66,pool:4},tennis2:{src:'v191/tennis_shot_2.webm',vol:.68,pool:4},tennis3:{src:'v191/tennis_shot_3.webm',vol:.61,pool:3},
      pirateRoll:{src:'v191/pirate_cannon_roll.webm',vol:.72,pool:2},pirateShot:{src:'v191/pirate_cannon_shot.webm',vol:.88,pool:2},
      singOpen:{src:'v191/singularity_open.webm',vol:.80,pool:2},singSustain:{src:'v191/singularity_sustain.webm',vol:.58,pool:2},singCollapse:{src:'v191/singularity_collapse.webm',vol:.86,pool:2},
      laserShot:{src:'v191/laser_shot.webm',vol:.76,pool:5},
      discoMusic:{src:'v207/disco_music.mp3',vol:.96,loop:true},
      magnet1:{src:'v207/magnet_attach_1_sync_v227.mp3',vol:.53,pool:2},magnet2:{src:'v207/magnet_attach_2_sync_v227.mp3',vol:.53,pool:2},
      metalLand:{src:'v207/metal_impact.mp3',vol:.42,pool:2},
      tankShot:{src:'v207/tank_shot.mp3',vol:.66,pool:2},tankMG:{src:'v207/tank_mg.mp3',vol:.40,loop:true},tankReload:{src:'v207/tank_reload.mp3',vol:.40,pool:1}
    };
    this.pools={};this.loops={};this.last={};this.active=new Set;this.paused=false;this.timers=new Set;
    for(const [name,d] of Object.entries(this.defs)){if(d.loop)continue;this.pools[name]=[]}
  }
  has(name){return !!this.defs[name]}
  make(src,vol){const a=GameSound.media(ROOT+src);a.preload='auto';a.volume=vol;return a}
  play(name,opt={}){if(this.paused||window.__FNAF_PLATFORM_PAUSED)return null;const d=this.defs[name],pool=this.pools[name];if(!d||!pool)return null;const now=performance.now()/1000,key=opt.group||name,min=opt.rateLimit||0;if(min&&now-(this.last[key]??-99)<min)return null;this.last[key]=now;let a=pool.find(x=>x.paused||x.ended);
    if (!a && pool.length<(d.pool||3)) {a=this.make(d.src,d.vol);pool.push(a);}
    if (!a) a=pool.reduce((m,x)=>x.currentTime<m.currentTime?x:m);try{a.pause();a.currentTime=opt.offset||0;a.volume=clamp(d.vol*(opt.volume??1),0,1);a.__fnafSlowBaseRate=clamp((opt.rate??1),.28,1.22);a.playbackRate=a.__fnafSlowBaseRate;this.active.add(a);a.onended=()=>this.active.delete(a);GameSound.playEffect(a).catch(()=>this.active.delete(a));return a}catch{return null}}
  startLoop(name,opt={}){const d=this.defs[name];if(!d?.loop||this.paused||window.__FNAF_PLATFORM_PAUSED)return null;let a=this.loops[name];if(!a){a=this.make(d.src,d.vol);a.loop=true;this.loops[name]=a}try{a.volume=clamp(d.vol*(opt.volume??1),0,1);a.__fnafSlowBaseRate=clamp((opt.rate??1),.28,1.22);a.playbackRate=a.__fnafSlowBaseRate;if(a.paused)a.play().catch(()=>{});return a}catch{return null}}
  stopLoop(name){const a=this.loops[name];if(!a)return;try{a.pause();a.currentTime=0}catch{}}
  stopAudio(a){if(!a)return;try{a.pause();a.currentTime=0}catch{}this.active.delete(a)}
  stopName(name){for(const a of this.pools[name]||[])this.stopAudio(a)}
  later(fn,ms){const wait=window.__FNAF_TIME_V197?.delay?.(ms)??ms;const id=setTimeout(()=>{this.timers.delete(id);if(!this.paused&&!window.__FNAF_PLATFORM_PAUSED)fn()},wait);this.timers.add(id);return id}
  cancelTimer(id){if(id){clearTimeout(id);this.timers.delete(id)}}
  stopAll(){for(const id of this.timers)clearTimeout(id);this.timers.clear();for(const a of [...this.active])this.stopAudio(a);for(const k of Object.keys(this.loops))this.stopLoop(k)}
  setPaused(v){v=!!v;if(v===this.paused)return;this.paused=v;if(v)this.stopAll()}
}
const A=new Audio191();window.__FNAF_AUDIO_V191=A;
function suppressed(fn){const prev=!!window.__FNAF_SUPPRESS_WEAPON_SYNTH;window.__FNAF_SUPPRESS_WEAPON_SYNTH=true;try{return fn()}finally{window.__FNAF_SUPPRESS_WEAPON_SYNTH=prev}}
function patch116(s){if(!s||s.__audio191)return;s.__audio191=true;
  const fr=s.fireRpg.bind(s);s.fireRpg=function(now){const n=this.rockets.length,r=suppressed(()=>fr(now));if(this.rockets.length>n)A.play('rpgShot',{group:'rpgShot',rateLimit:.12});return r};
  const ex=s.explodeRpg.bind(s);s.explodeRpg=function(...args){const r=suppressed(()=>ex(...args));A.play('rpgExplosion',{group:'rpgExplosion',rateLimit:.08});return r};
}
function patchBottles(s){if(!s||s.__audio191)return;s.__audio191=true;
  const down=s.onDown.bind(s);s.onDown=function(now,p){const n=this.bottles.length,r=suppressed(()=>down(now,p));if(this.bottles.length>n)A.play('bottleThrow',{volume:.85,rate:.95+Math.random()*.08});return r};
  const br=s.breakBottle.bind(s);s.breakBottle=function(...args){const was=args[0]?.broken,r=suppressed(()=>br(...args));if(!was){const names=['glass1','glass2','glass3'];A.play(names[(Math.random()*names.length)|0],{group:'glassBreak',rateLimit:.045,rate:.94+Math.random()*.10})}return r};
}
function patch117(s){if(!s||s.__audio191)return;s.__audio191=true;s.startBlower=function(){A.startLoop('blowerLoop');this.blowerSound={v191:true};const p=this.pose(345,132),m=this.localToWorld(p,132,13);this.airBursts.push({x:m.x,y:m.y,a:p.angle,f:p.facing,age:0,life:.22})};s.stopBlower=function(){A.stopLoop('blowerLoop');if(this.blowerSound&&!this.blowerSound.v191)try{this.fadeStop('blowerSound')}catch{}this.blowerSound=null}}
function patchAirstrike(s){if(!s||s.__audio191)return;s.__audio191=true;
  const start=s.startStrike.bind(s);s.startStrike=function(now){const before=this.activeUntil,r=suppressed(()=>start(now));if(this.activeUntil!==before){this.__v191AirVariant=Math.random()<.5?1:2;A.play(this.__v191AirVariant===1?'airPlane1':'airPlane2',{group:'airPlane',rateLimit:.5})}return r};
  const ex=s.explode.bind(s);s.explode=function(...args){const r=suppressed(()=>ex(...args)),v=this.__v191AirVariant||1;A.play(v===1?'airBlast1':'airBlast2',{group:'airBlast',rateLimit:.18,volume:.92,rate:.96+Math.random()*.08});return r};
}
function patchNuke(s){if(!s||s.__audio191)return;s.__audio191=true;
  const down=s.onDown.bind(s);s.onDown=function(now,p){const had=!!this.bomb,r=suppressed(()=>down(now,p));if(!had&&this.bomb)A.play('nukePlane',{group:'nukePlane',rateLimit:1});return r};
  const ex=s.explode.bind(s);s.explode=function(...args){const r=suppressed(()=>ex(...args));A.stopName('nukePlane');A.play('nukeExplosion',{group:'nukeExplosion',rateLimit:1});return r};
}
function patchTennis(s){if(!s||s.__audio191)return;s.__audio191=true;const fire=s.fire.bind(s);s.fire=function(now){const n=this.balls.length,r=suppressed(()=>fire(now));if(this.balls.length>n){const pick=Math.random()<.42?'tennis1':Math.random()<.76?'tennis2':'tennis3';A.play(pick,{group:'tennisShot',rateLimit:.11,volume:.92,rate:.94+Math.random()*.12})}return r}}
function patchPirate(s){if(!s||s.__audio191)return;s.__audio191=true;
  const down=s.onDown.bind(s);s.onDown=function(now,p){const before=this.seq,r=down(now,p);if(!before&&this.seq)A.play('pirateRoll',{group:'pirateRoll',rateLimit:1.8});return r};
  const fire=s.fire.bind(s);s.fire=function(seq){const n=this.balls.length,r=suppressed(()=>fire(seq));if(this.balls.length>n)A.play('pirateShot',{group:'pirateShot',rateLimit:1.8});return r};
}
function patchSingularity(s){if(!s||s.__audio191)return;s.__audio191=true;
  const act=s.activate.bind(s);s.activate=function(g){const r=suppressed(()=>act(g));A.stopName('singOpen');A.stopName('singSustain');A.stopName('singCollapse');A.play('singOpen',{group:'singOpen',rateLimit:.4});A.cancelTimer(this.__v191SustainTimer);this.__v191SustainTimer=A.later(()=>{this.__v191Sustain=A.play('singSustain',{group:'singSustain',rateLimit:.4})},650);return r};
  const col=s.collapse.bind(s);s.collapse=function(f){if(f?.collapse)return col(f);A.cancelTimer(this.__v191SustainTimer);this.__v191SustainTimer=null;A.stopAudio(this.__v191Sustain);this.__v191Sustain=null;const r=suppressed(()=>col(f));A.play('singCollapse',{group:'singCollapse',rateLimit:.4});return r};
  const reset=s.onReset?.bind(s);if(reset)s.onReset=function(...args){A.cancelTimer(this.__v191SustainTimer);this.__v191SustainTimer=null;A.stopAudio(this.__v191Sustain);this.__v191Sustain=null;A.stopName('singOpen');A.stopName('singSustain');A.stopName('singCollapse');return reset(...args)};
}
function patchRailgun(s){if(!s||s.__audio191)return;s.__audio191=true;const fire=s.fire.bind(s);s.fire=function(now,q){const before=this.beams.length,r=suppressed(()=>fire(now,q));if(this.beams.length>before)A.play('laserShot',{group:'railLaser',rateLimit:.45,rate:.82,volume:.98});return r}}
function patchOrbital(s){if(!s||s.__audio191)return;s.__audio191=true;const fire=s.fire.bind(s);s.fire=function(job){const was=job?.fired,r=suppressed(()=>fire(job));if(!was&&job?.fired)A.play('laserShot',{group:'orbitalLaser',rateLimit:.7,rate:.72,volume:1.08});return r}}
function patchHub(h){if(!h||h.__audio191)return;h.__audio191=true;const sel=h.select.bind(h);h.select=function(name){const prev=window.__FNAF_ACTIVE_WEAPON;if(prev==='blower'&&name!=='blower')A.stopLoop('blowerLoop');if(prev==='singularity'&&name!=='singularity'){const s=window.__FNAF_SINGULARITY;A.cancelTimer(s?.__v191SustainTimer);A.stopAudio(s?.__v191Sustain)}return sel(name)}}
let laserWas=false;function watchLaser(){const s=window.__FNAF_LASER,on=!!(s?.id==='laser'&&s.selected&&s.pointerDown&&!window.__FNAF_PLATFORM_PAUSED);if(on&&!laserWas)A.play('laserShot',{group:'laserCutter',rateLimit:.25,rate:1,volume:.86});laserWas=on;requestAnimationFrame(watchLaser)}
function boot(){const a=window.__FNAF_WEAPONS_V116,b=window.__FNAF_BOTTLES,w=window.__FNAF_WEAPONS_V117,air=window.__FNAF_AIRSTRIKE,n=window.__FNAF_NUKE,t=window.__FNAF_TENNIS,p=window.__FNAF_PIRATE_CANNON,sg=window.__FNAF_SINGULARITY,rg=window.__FNAF_RAILGUN,o=window.__FNAF_ORBITAL,h=window.__FNAF_WEAPON_HUB;if(!a||!b||!w||!air||!n||!t||!p||!sg||!rg||!o||!h||!window.__FNAF_LASER){setTimeout(boot,50);return}patch116(a);patchBottles(b);patch117(w);patchAirstrike(air);patchNuke(n);patchTennis(t);patchPirate(p);patchSingularity(sg);patchRailgun(rg);patchOrbital(o);patchHub(h);document.documentElement.dataset.audioV191='ready';console.info('[FNAF v1.91] custom-audio takeover ready')}

/* v2.08: rare easter egg, never replace normal limb/contact audio. */
function patchMetalLand(){
 const g=window.__FNAF_GAME;if(!g||g.__audio208Metal)return;g.__audio208Metal=true;
 const origContact=g.contact.bind(g),origUpdate=g.update.bind(g);
 const fall={armed:false,peakSpeed:0,armedAt:0,nextEligible:0};
 g.update=function(dt){
  try{const torso=g.bodies?.pelvis||g.bodies?.torso;
   if(torso){const c=torso.getWorldCenter(),v=torso.getLinearVelocity(),now=performance.now()/1000;
    if(c.y*100<650){fall.armed=true;fall.armedAt=now;fall.peakSpeed=Math.max(fall.peakSpeed,Math.max(0,v.y))}
    if(fall.armed)fall.peakSpeed=Math.max(fall.peakSpeed,Math.max(0,v.y));
    if(fall.armed&&now-fall.armedAt>4.5){fall.armed=false;fall.peakSpeed=0}
   }}catch{}
  return origUpdate(dt)
 };
 g.contact=function(contact){
  try{
   const a=contact.getFixtureA()?.getBody?.(),b=contact.getFixtureB()?.getBody?.();
   const landed=a===g.ground?b:b===g.ground?a:null;
   const id=landed?.getUserData?.(),now=performance.now()/1000;
   if((id==='pelvis'||id==='torso')&&fall.armed&&now-fall.armedAt<4.5){
     const y=landed.getWorldCenter().y*100;
     if(y>780&&fall.peakSpeed>5.8){
       fall.armed=false;fall.peakSpeed=0;
       if(now>=fall.nextEligible){fall.nextEligible=now+25;
         if(Math.random()<.025)A.play('metalLand',{group:'wholeBodyEasterEgg',rateLimit:25,volume:.32});
       }
     }
   }
  }catch{}
  return origContact(contact)
 };
 const origReset=g.reset?.bind(g);if(origReset)g.reset=function(...args){fall.armed=false;fall.peakSpeed=0;return origReset(...args)};
}
function watchMetalBoot(){if(!window.__FNAF_GAME){setTimeout(watchMetalBoot,80);return}patchMetalLand()}
watchMetalBoot();

boot();requestAnimationFrame(watchLaser);
let was=false;function pauseWatch(){const p=!!window.__FNAF_PLATFORM_PAUSED||document.hidden;if(p!==was){was=p;A.setPaused(p)}requestAnimationFrame(pauseWatch)}requestAnimationFrame(pauseWatch);addEventListener('blur',()=>A.setPaused(true));addEventListener('focus',()=>{if(!document.hidden&&!window.__FNAF_PLATFORM_PAUSED)A.setPaused(false)});document.addEventListener('visibilitychange',()=>A.setPaused(document.hidden||!!window.__FNAF_PLATFORM_PAUSED));
})();

;
