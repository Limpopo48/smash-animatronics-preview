// patch_v15.js
(()=>{
"use strict";
const wait=()=>{
  const game=window.__FNAF_GAME,ui=window.__FNAF_UI;
  if(!game||!ui){setTimeout(wait,20);return}
  if(game.__v15Patched)return;
  game.__v15Patched=true;

  const lego=GameSound.media("assets/audio/lego_break.webm");
  lego.preload='none'; lego.volume=.8;

  const originalReset=game.reset.bind(game);
  game.reset=function(){
    if(this.__deathTimer){clearTimeout(this.__deathTimer);this.__deathTimer=null}
    this.__deathSequence=false;
    return originalReset();
  };

  const originalBeginDrag=game.beginDrag.bind(game);
  game.beginDrag=function(...args){
    if(this.dead||this.__deathSequence)return false;
    return originalBeginDrag(...args);
  };

  function playBreak(){
    try{lego.pause();lego.currentTime=0;lego.play().catch(()=>{})}catch{}
  }

  function explodeDeath(){
    if(game.__deathSequence)return;
    game.__deathSequence=true;
    game.mode="dead";
    game.recovery=0;
    game.reaction=2;
    game.reactionUntil=Infinity;
    game.jawTarget=.72;

    if(game.drag){
      try{game.world.destroyJoint(game.drag.joint)}catch{}
      game.drag=null;
    }

    playBreak();
    const torso=game.bodies.torso?.getWorldCenter?.()||{x:9.6,y:5.5};

    // v1.89: explode only the still-attached main ragdoll. A previously severed limb group
    // keeps its internal joints and continues as the independent physics object it already became.
    const detached=window.__FNAF_LIMBS_V127?.detached||new Set();
    const preserved=[];
    for(const m of [...game.motors]){
      const d=m?.definition,insideDetached=!!(d&&detached.has(d.a)&&detached.has(d.b));
      if(insideDetached){preserved.push(m);continue}
      try{game.world.destroyJoint(m.joint)}catch{}
    }
    game.motors=preserved;

    const rand=(a,b)=>a+Math.random()*(b-a);
    for(const [id,body] of Object.entries(game.bodies)){
      if(detached.has(id))continue;
      const p=body.getWorldCenter(),dx=p.x-torso.x,dy=p.y-torso.y;
      let len=Math.hypot(dx,dy); let nx,ny;
      if(len<.12){nx=rand(-1,1);ny=rand(-.35,.35);len=Math.hypot(nx,ny)||1;nx/=len;ny/=len}else{nx=dx/len;ny=dy/len}
      const mass=body.getMass();
      const outward=rand(1.25,2.25), lift=rand(1.65,2.75);
      const side=rand(-.42,.42);
      try{
        body.setLinearDamping(.08);body.setAngularDamping(.12);body.setAwake(true);
        body.applyLinearImpulse({x:(nx*outward+side)*mass,y:(ny*outward-lift)*mass},p,true);
        body.setAngularVelocity(rand(-8.5,8.5));
      }catch{}
    }

    // A little extra mechanical debris at the center without any text overlay.
    try{game.spawnFx(torso.x*100,torso.y*100,15,true)}catch{}

    game.__deathTimer=setTimeout(()=>{
      game.__deathTimer=null;
      game.__deathSequence=false;
      game.reset();
    },3000);
  }

  const originalImpact=game.impact.bind(game);
  game.impact=function(...args){
    const wasDead=this.dead;
    const result=originalImpact(...args);
    if(!wasDead&&this.dead)explodeDeath();
    return result;
  };

  // Test hook used by our local verification only; harmless in production.
  window.__FNAF_DEATH_DEBUG={explode:()=>{if(!game.dead){game.dead=true;game.hp=0;game.reaction=2}explodeDeath()},isActive:()=>!!game.__deathSequence};
  document.documentElement.dataset.deathFx="ready";
};
wait();
})();

;
