// systems_v129.js
(()=>{
"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);

const Ricochet129={
  nextAt:0,
  probs:{pistol:.13,rifle:.17,awp:.20,shotgun:.032,lmg:.105},
  tryBullet(sys,b,hit,type){
    const g=sys?.game;if(!g||g.dead||b?.ricocheted||!hit?.normal||!hit?.point)return false;
    const now=performance.now()/1000;if(now<this.nextAt)return false;
    const sp=Math.hypot(b.vx||0,b.vy||0);if(sp<550)return false;
    const ux=b.vx/sp,uy=b.vy/sp,nx=hit.normal.x,ny=hit.normal.y;
    const dot=ux*nx+uy*ny,incidence=Math.abs(dot);
    const base=this.probs[type]??.08;
    // Glancing impacts are more likely to glance away; near-square hits can still ricochet rarely for game feel.
    const chance=base*clamp(1.28-incidence*.56,.54,1.18);
    if(Math.random()>chance)return false;
    let rx=ux-2*dot*nx,ry=uy-2*dot*ny;
    let rl=Math.hypot(rx,ry)||1;rx/=rl;ry/=rl;
    const jitter=rand(-.18,.18),cs=Math.cos(jitter),sn=Math.sin(jitter);
    const jx=rx*cs-ry*sn,jy=rx*sn+ry*cs;
    const speedFactor=type==='awp'?rand(.48,.58):type==='shotgun'?rand(.40,.49):rand(.43,.55);
    b.vx=jx*sp*speedFactor;b.vy=jy*sp*speedFactor;b.a=Math.atan2(b.vy,b.vx);
    const sx=hit.point.x*100,sy=hit.point.y*100,sl=Math.hypot(b.vx,b.vy)||1;
    b.x=sx+b.vx/sl*18;b.y=sy+b.vy/sl*18;b.px=b.x;b.py=b.y;
    b.life=Math.min(b.life??.3,type==='awp'?.34:.29);
    b.ricocheted=true;b.damageScale=type==='shotgun'?.34:.44;b.ricochetBorn=now;
    this.nextAt=now+rand(1.05,2.05);
    try{g.spawnFx(sx,sy,type==='awp'?12:9.5,true)}catch{}
    try{window.__FNAF_SOUND_V127?.play('ricochet',{volume:rand(.88,1),rate:rand(.94,1.06)})}catch{}
    return true;
  },
  drawTracer(c,b){
    const sp=Math.hypot(b.vx||0,b.vy||0)||1,ux=b.vx/sp,uy=b.vy/sp;
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=.34;
    const gr=c.createLinearGradient(b.x,b.y,b.x-ux*42,b.y-uy*42);
    gr.addColorStop(0,'rgba(255,245,205,.95)');gr.addColorStop(1,'rgba(255,150,70,0)');
    c.strokeStyle=gr;c.lineWidth=2.1;c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-ux*42,b.y-uy*42);c.stroke();c.restore();
  }
};
window.__FNAF_V129_RICOCHET=Ricochet129;

const Heat129={
  draw(c,p,kind,heat){
    heat=clamp(heat||0,0,1);if(heat<.18)return;
    const k=clamp((heat-.18)/.82,0,1);
    const cfg=kind==='lmg'?{x1:90,x2:208,y:-7,h:10}:{x1:125,x2:276,y:-9,h:10};
    c.save();c.translate(p.gx,p.gy);c.rotate(p.angle);c.scale(p.facing,1);
    c.globalCompositeOperation='screen';
    let gr=c.createLinearGradient(cfg.x1,0,cfg.x2,0);
    gr.addColorStop(0,'rgba(95,12,5,0)');
    gr.addColorStop(.38,`rgba(175,34,14,${.18*k})`);
    gr.addColorStop(.78,`rgba(235,58,20,${.36*k})`);
    gr.addColorStop(1,`rgba(255,100,38,${.48*k})`);
    c.lineCap='round';
    c.strokeStyle=gr;c.lineWidth=cfg.h*1.45;c.globalAlpha=.32+.20*k;c.beginPath();c.moveTo(cfg.x1,cfg.y);c.lineTo(cfg.x2,cfg.y);c.stroke();
    c.globalAlpha=1;c.strokeStyle=gr;c.lineWidth=cfg.h*.62;c.beginPath();c.moveTo(cfg.x1,cfg.y);c.lineTo(cfg.x2,cfg.y);c.stroke();
    c.fillStyle=`rgba(255,78,26,${.20*k})`;c.beginPath();c.ellipse(cfg.x2,cfg.y,13,6.5,0,0,Math.PI*2);c.fill();
    if(heat>.68){
      const hz=clamp((heat-.68)/.32,0,1);c.lineWidth=1.2;
      for(let i=0;i<3;i++){
        const x=cfg.x1+30+i*38,y=cfg.y-11-i*2;
        c.strokeStyle=`rgba(255,205,155,${(.035+.04*hz)})`;c.beginPath();c.moveTo(x,y);
        c.bezierCurveTo(x+12,y-6,x+22,y+5,x+34,y-8);c.stroke();
      }
    }
    c.restore();
  }
};
window.__FNAF_V129_HEAT=Heat129;

function patchHeat(sys,kind,perShot){
  if(!sys||sys.__v129HeatPatched)return;
  sys.__v129HeatPatched=true;sys.barrelHeat129=0;sys.__barrelLastShot129=-99;
  const fire=sys.fire.bind(sys);
  sys.fire=function(now,...args){
    const before=this.lastShot,ammo=this.ammo;
    const r=fire(now,...args);
    if(this.lastShot!==before && (this.ammo==null||this.ammo<ammo)){
      this.barrelHeat129=clamp((this.barrelHeat129||0)+perShot,0,1);
      this.__barrelLastShot129=now;
    }
    return r;
  };
  const update=sys.update.bind(sys);
  sys.update=function(dt,now,...args){
    const r=update(dt,now,...args);
    const since=now-(this.__barrelLastShot129??-99);
    const coolRate=this.reloading?.025:.24;
    if(this.reloading||since>.65)this.barrelHeat129=Math.max(0,(this.barrelHeat129||0)-dt*coolRate);
    return r;
  };
}

function boot(){
  const game=window.__FNAF_GAME,renderer=window.__FNAF_RENDERER,limbs=window.__FNAF_LIMBS_V127;
  if(!game||!renderer||!limbs||!window.__FNAF_RIFLE||!window.__FNAF_LMG||!window.__FNAF_TESLA){setTimeout(boot,40);return}
  if(window.__FNAF_V129)return;

  patchHeat(window.__FNAF_RIFLE,'rifle',.0055);
  patchHeat(window.__FNAF_LMG,'lmg',.0024);

  const state={sites:[],smoke:[],spawn:[],neckStress:0};
  const addSite=(parent,local,kind='limb')=>{
    if(!parent||!local)return;
    state.sites.push({parent,local,kind,smokeIn:0,sparkIn:rand(.08,.22),flame:0,flameIn:rand(.3,.8),seed:Math.random()*1000});
    if(state.sites.length>10)state.sites.shift();
  };
  const worldPoint=s=>{try{const p=s.parent.getWorldPoint(s.local);return{x:p.x*100,y:p.y*100}}catch{return null}};

  // Extend the already-good limb sever system with persistent mechanical socket damage.
  const sever=limbs.sever.bind(limbs);
  limbs.sever=function(part,entry){
    const before=this.sparkSites.length,r=sever(part,entry);
    if(r&&this.sparkSites.length>before){
      const sp=this.sparkSites[this.sparkSites.length-1];addSite(sp.parent,sp.local,'limb');
    }
    return r;
  };

  function spawnCloud(){
    state.spawn=[];let center={x:960,y:550};
    try{center=game.position('torso')}catch{}
    for(let i=0;i<15;i++){
      const a=rand(0,Math.PI*2),rr=rand(20,125),life=rand(.42,.72);
      state.spawn.push({x:center.x+Math.cos(a)*rr*.72,y:center.y+Math.sin(a)*rr+rand(-65,100),vx:Math.cos(a)*rand(25,85),vy:Math.sin(a)*rand(12,58)-rand(15,55),r:rand(18,34),life,max:life,seed:Math.random()*1000});
    }
    try{game.spawnFx(center.x,center.y,7.5,true)}catch{}
  }

  function neckMotor(){
    return game.motors?.find(e=>e?.definition?.a==='torso'&&e?.definition?.b==='head')||null;
  }
  function neckInfo(){
    const e=neckMotor();if(!e)return null;
    try{
      const anchor=e.joint.getAnchorA(),parent=game.bodies?.torso;
      if(!parent)return null;
      return{entry:e,anchor,parent,local:parent.getLocalPoint(anchor),x:anchor.x*100,y:anchor.y*100};
    }catch{return null}
  }
  const weaponWeight={pistol:1,rifle:1.0,awp:.76,shotgun:.48,lmg:.72};
  function shouldDecap(id,damage,x,y,opts){
    if(game.dead||game.__decap129||!(id==='head'||id==='torso'))return false;
    const weapon=opts?.weapon||'';if(!(weapon in weaponWeight))return false;
    const n=neckInfo();if(!n)return false;
    const char=game.animatronicId||window.__FNAF_ACTIVE_ANIM_ID||'freddy';
    const radius=char==='balloon_boy'?78:char==='puppet'?104:108;
    const d=Math.hypot((x??n.x)-n.x,(y??n.y)-n.y);if(d>radius)return false;
    const prox=1-d/radius,w=weaponWeight[weapon]||.6;
    state.neckStress+=(damage||0)*w*(.68+.68*prox)*rand(.9,1.12);
    const threshold=68;
    if(state.neckStress<threshold)return false;
    const chance=clamp(.085+(state.neckStress-threshold)*.0085+(weapon==='awp'?.045:0),.085,.48);
    return state.neckStress>126||Math.random()<chance;
  }
  function decap(damage,x,y,opts={}){
    const n=neckInfo(),head=game.bodies?.head;if(!n||!head)return false;
    if(game.drag){try{game.world.destroyJoint(game.drag.joint)}catch{}game.drag=null}
    try{game.world.destroyJoint(n.entry.joint)}catch{return false}
    game.motors=game.motors.filter(e=>e!==n.entry);
    // Register head as a detached physical group so its real floor landing can use the normal limb-drop sound.
    try{
      limbs.detached.add('head');
      const group={ids:new Set(['head']),landed:false,detachedAt:game.time||0};
      limbs.groups.push(group);limbs.bodyGroup.set('head',group);
    }catch{}
    try{
      const mass=Math.max(.2,head.getMass()),c=head.getWorldCenter();
      head.setLinearDamping(.07);head.setAngularDamping(.08);head.setAwake(true);
      head.applyLinearImpulse({x:rand(-1.15,1.15)*mass,y:-rand(4.9,5.8)*mass},c,true);
      head.applyAngularImpulse(rand(-2.0,2.0)*mass,true);
      head.setAngularVelocity(clamp((head.getAngularVelocity?.()||0)+rand(-7.5,7.5),-13,13));
    }catch{}
    addSite(n.parent,n.local,'neck');
    try{game.spawnFx(n.x,n.y,16,true)}catch{}
    try{limbs.sound?.limbDetach?.()}catch{}
    game.__decap129=true;game.dead=true;game.deathReady=false;game.hp=0;game.mode='dead';game.recovery=0;game.quiet=0;
    game.reaction=2;game.reactionUntil=Infinity;game.jawTarget=.42;
    game.stats.hits++;game.stats.bestImpact=Math.max(game.stats.bestImpact,opts?.speed||8);
    const hitCoins=Math.max(1,Math.round((damage||0)*.18)),reward=game.profile?.deathReward||0;
    game.stats.coins+=hitCoins+reward;game.stats.kills++;
    try{game.texts.push({x:n.x,y:n.y-30,text:'+'+(hitCoins+reward),life:1.55,big:true})}catch{}
    try{game.events.push({type:'hit',id:'head',speed:opts?.speed||8,kind:'decap'},{type:'death',decap:true})}catch{}
    if(game.__deathTimer){clearTimeout(game.__deathTimer);game.__deathTimer=null}
    game.__deathTimer=setTimeout(()=>{game.__deathTimer=null;game.__decap129=false;game.reset()},3000);
    return true;
  }

  // Outer hit guard: a successful neck break becomes a special death before the stock "explode all parts" path can run.
  const hit=game.hit.bind(game);
  game.hit=function(id,damage,x,y,opts={}){
    if(shouldDecap(id,damage??this.profile.hitDamage,x,y,opts)){
      decap(damage??this.profile.hitDamage,x,y,opts);return;
    }
    return hit(id,damage,x,y,opts);
  };

  const reset=game.reset.bind(game);
  game.reset=function(...args){
    const r=reset(...args);state.sites=[];state.smoke=[];state.neckStress=0;this.__decap129=false;spawnCloud();return r;
  };

  const update=game.update.bind(game);
  game.update=function(dt,...args){
    const r=update(dt,...args);
    for(const s of state.sites){
      s.smokeIn-=dt;s.sparkIn-=dt;s.flameIn-=dt;s.flame=Math.max(0,s.flame-dt);
      const p=worldPoint(s);if(!p)continue;
      if(s.smokeIn<=0){
        s.smokeIn=s.kind==='neck'?rand(.18,.30):rand(.28,.42);
        const life=rand(.7,1.25);state.smoke.push({x:p.x+rand(-4,4),y:p.y+rand(-4,4),vx:rand(-9,9),vy:-rand(22,52),r:rand(8,15),life,max:life,seed:Math.random()*1000});
      }
      if(s.sparkIn<=0){s.sparkIn=rand(.32,.76);try{game.spawnFx(p.x,p.y,rand(5.8,8.8),true)}catch{}}
      if(s.flameIn<=0){s.flameIn=rand(.55,1.25);if(Math.random()<(s.kind==='neck'?.72:.48))s.flame=rand(.08,.18)}
    }
    const sm=[];for(const p of state.smoke){p.life-=dt;if(p.life<=0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*1.7);p.vy-=8*dt;p.r+=14*dt;sm.push(p)}state.smoke=sm.slice(-120);
    const sp=[];for(const p of state.spawn){p.life-=dt;if(p.life<=0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*2.1);p.vy-=7*dt;p.r+=30*dt;sp.push(p)}state.spawn=sp;
    return r;
  };

  const effects=renderer.effects.bind(renderer);
  renderer.effects=function(ctx,g){
    effects(ctx,g);
    const smoke=window.__FNAF_GAMEFEEL?.smoke;
    if(smoke){
      for(const p of state.spawn){const k=clamp(p.life/p.max,0,1);smoke.draw(ctx,p,.34*k,false)}
      for(const p of state.smoke){const k=clamp(p.life/p.max,0,1);smoke.draw(ctx,p,.28*k,true)}
    }
    for(const s of state.sites){
      if(s.flame<=0)continue;const p=worldPoint(s);if(!p)continue;
      const k=clamp(s.flame/.18,0,1);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(rand(-.2,.2));ctx.globalCompositeOperation='screen';
      const gr=ctx.createRadialGradient(0,-5,1,0,-5,15);gr.addColorStop(0,`rgba(255,245,170,${.9*k})`);gr.addColorStop(.35,`rgba(255,135,35,${.7*k})`);gr.addColorStop(1,'rgba(120,25,5,0)');
      ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(0,-7,7,17,0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  };

  spawnCloud();
  window.__FNAF_V129={version:'1.29',state,ricochet:Ricochet129,heat:Heat129};
  document.documentElement.dataset.v129='ready';
  console.info('[FNAF v1.29] anthropometry, socket VFX, decapitation, spawn smoke, real ricochets, barrel heat and Tesla polish ready');
}
boot();
})();

;
