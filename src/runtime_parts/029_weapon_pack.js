// weapon_pack.js
(()=>{
"use strict";
const LOGICAL_W=1920,LOGICAL_H=1080;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a,b)=>a+Math.random()*(b-a);
const easeOut=t=>1-Math.pow(1-t,3);
const HUB=window.__FNAF_WEAPON_HUB||(window.__FNAF_WEAPON_HUB={systems:{},register(name,sys){this.systems[name]=sys},select(name){for(const[k,v]of Object.entries(this.systems))v.selected=(k===name);window.__FNAF_ACTIVE_WEAPON=name||null},toggle(name){this.select(window.__FNAF_ACTIVE_WEAPON===name?null:name)}});
const CARD_W=196,CARD_H=150;
const CARDS={
  hammer:{x:856,yOffset:20,w:CARD_W,h:CARD_H},
  grenade:{x:1064,yOffset:20,w:CARD_W,h:CARD_H},
  chainsaw:{x:1272,yOffset:20,w:CARD_W,h:CARD_H},
  spring:{x:1480,yOffset:20,w:CARD_W,h:CARD_H},
  sawlauncher:{x:1688,yOffset:20,w:CARD_W,h:CARD_H}
};

function grenadeSweep(game,x0,y0,x1,y1){
  const shared=window.__FNAF_HIT_V206?.cast(game,x0,y0,x1,y1);if(shared)return shared;
  let best=null;
  try{game.world.rayCast({x:x0/100,y:y0/100},{x:x1/100,y:y1/100},(fixture,point,normal,fraction)=>{
    const body=fixture.getBody(),id=body.getUserData?.();
    if(id&&game.bodies?.[id]===body&&(!best||fraction<best.fraction)){
      best={id,body,point:{x:point.x,y:point.y},normal:{x:normal?.x||0,y:normal?.y||0},fraction};
      return fraction;
    }
    return -1;
  })}catch{}
  return best;
}
function tryExplosiveSever(game,x,y,preferredId=null,range=92){
  const limbs=window.__FNAF_LIMBS_V127;if(!limbs)return false;
  const limbRx=/^(upperArm|foreArm|hand|thigh|shin|foot)(L|R)$/;
  let id=limbRx.test(preferredId||'')?preferredId:null,best=range;
  if(!id){for(const [pid,b] of Object.entries(game.bodies||{})){if(!limbRx.test(pid)||limbs.detached?.has?.(pid))continue;try{const c=b.getWorldCenter(),d=Math.hypot(c.x*100-x,c.y*100-y);if(d<best){best=d;id=pid}}catch{}}}
  if(!id||limbs.detached?.has?.(id))return false;
  const entry=limbs.motorForPart?.(id);if(!entry)return false;
  try{return !!limbs.sever(id,entry)}catch{return false}
}
class WeaponPack{
  constructor(game,ui,canvas){
    this.game=game;this.ui=ui;this.canvas=canvas;
    this.hammer={selected:false};this.grenade={selected:false};this.chainsaw={selected:false};this.spring={selected:false};this.sawlauncher={selected:false};
    HUB.register('hammer',this.hammer);HUB.register('grenade',this.grenade);HUB.register('chainsaw',this.chainsaw);HUB.register('spring',this.spring);HUB.register('sawlauncher',this.sawlauncher);
    this.aimX=960;this.aimY=520;this.prevAimX=960;this.prevAimY=520;this.pointerDown=false;this.pointerId=null;
    this.images={};this.ready=false;
    this.swing=null;this.punch=null;this.hammerFX=[];this.grenades=[];this.explosions=[];this.fragments=[];this.contactFX=[];this.smoke=[];this.airFX=[];this.sawDiscs=[];this.sawFX=[];
    this.lastGrenade=-9;this.lastSawHit=-9;this.lastSmoke=-9;this.lastLauncher=-9;this.launchAnimStart=-9;this.launchReloadUntil=-9;
    this.hammerAudio=null;this.grenadeAudio=null;this.sawAudio=null;this.punchAudio=null;this.launchAudio=null;
    this.overlay=document.createElement('canvas');this.overlay.id='weapon-pack-overlay';Object.assign(this.overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'7'});document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext('2d');
    this.resize();addEventListener('resize',()=>this.resize());this.bind();this.load();this.prev=performance.now();requestAnimationFrame(t=>this.loop(t));
  }
  resize(){this.overlay.width=this.canvas.width||innerWidth;this.overlay.height=this.canvas.height||innerHeight}
  loadImage(key,url){return new Promise((res,rej)=>{const im=new Image;im.onload=()=>{this.images[key]=im;res()};im.onerror=()=>rej(new Error('Asset '+url));im.src=url})}
  async load(){
    const jobs=[
      this.loadImage('hammer','assets/weapons/hammer/hammer.webp?v=186'),this.loadImage('hammer_card','assets/weapons/hammer/card.webp'),
      this.loadImage('grenade','assets/weapons/grenade/grenade.webp'),this.loadImage('grenade_card','assets/weapons/grenade/card.webp'),
      this.loadImage('chainsaw_card','assets/weapons/chainsaw/card.webp'),
      this.loadImage('spring_card','assets/weapons/spring_glove/card.webp'),this.loadImage('spring_base_v185','assets/weapons/spring_glove/spring_base_v185.webp'),this.loadImage('spring_glove_v185','assets/weapons/spring_glove/spring_glove_v185.webp'),this.loadImage('sawlauncher_card','assets/weapons/sawlauncher/card.webp'),this.loadImage('saw_disc','assets/weapons/sawlauncher/disc.webp'),this.loadImage('launcher_loaded_v185','assets/weapons/sawlauncher/launcher_loaded_v185.webp'),this.loadImage('launcher_empty_v185','assets/weapons/sawlauncher/launcher_empty_v185.webp')
    ];
    for(let i=0;i<4;i++)jobs.push(this.loadImage('hammer_impact_'+i,`assets/weapons/hammer/impact_${i}.webp`));
    for(let i=0;i<3;i++)jobs.push(this.loadImage('fragment_'+i,`assets/weapons/grenade/fragment_${i}.webp`));
    for(let i=0;i<10;i++)jobs.push(this.loadImage('chainsaw_'+i,`assets/weapons/chainsaw/frame_${i}.webp?v=191`));
    for(let i=0;i<6;i++)jobs.push(this.loadImage('contact_'+i,`assets/weapons/chainsaw/contact_${i}.webp`));
    for(let i=0;i<8;i++)jobs.push(this.loadImage('spring_'+i,`assets/weapons/v146/spring/frame_${i}.webp`));
    for(let i=0;i<6;i++)jobs.push(this.loadImage('air_'+i,`assets/weapons/spring_glove/air_${i}.webp`));
    for(let i=0;i<6;i++)jobs.push(this.loadImage('launcher_'+i,`assets/weapons/sawlauncher/frame_${i}.webp`));
    for(let i=0;i<4;i++)jobs.push(this.loadImage('saw_spark_'+i,`assets/weapons/sawlauncher/spark_${i}.webp`));
    await Promise.all(jobs);
    this.hammerAudio=GameSound.media('assets/audio/hammer_hit.webm');this.hammerAudio.volume=.72;
    this.grenadeAudio=GameSound.media('assets/audio/v145/grenade_explosion.webm');this.grenadeAudio.volume=.82;
    this.sawAudio=GameSound.media('assets/audio/chainsaw_loop.webm');this.sawAudio.volume=.55;this.sawAudio.loop=true;
    this.punchAudio=GameSound.media('assets/audio/spring_punch.webm');this.punchAudio.volume=.72;
    this.launchAudio=GameSound.media('assets/audio/sawlauncher_shot.webm');this.launchAudio.volume=.74;
    for(const a of [this.hammerAudio,this.grenadeAudio,this.sawAudio,this.punchAudio,this.launchAudio])a.preload='none';
    this.ready=true;
  }
  mapPointer(ev){const r=this.canvas.getBoundingClientRect(),n=Math.min(r.width/LOGICAL_W,r.height/LOGICAL_H);return{x:(ev.clientX-r.left-(r.width-LOGICAL_W*n)/2)/n,y:(ev.clientY-r.top-(r.height-LOGICAL_H*n)/2)/n}}
  cardRect(name){const c=CARDS[name];return{x:c.x,y:this.ui.panelY+c.yOffset,w:c.w,h:c.h}}
  cardAt(x,y){if(this.ui.panel<=.55)return null;for(const name of ['hammer','grenade','chainsaw','spring','sawlauncher']){const r=this.cardRect(name);if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)return name}return null}
  activeNew(){return this.hammer.selected||this.grenade.selected||this.chainsaw.selected||this.spring.selected||this.sawlauncher.selected}
  overUi(x,y){try{return !!this.ui.hit?.(x,y)}catch{return false}}
  bind(){
    const c=this.canvas;
    c.addEventListener('pointerdown',ev=>{
      if(ev.button>0||window.__FNAF_PLATFORM_PAUSED)return;
      const p=this.mapPointer(ev);this.updateAim(p);
      const card=this.cardAt(p.x,p.y);
      if(card){ev.preventDefault();ev.stopImmediatePropagation();HUB.toggle(card);this.ui.panelOpen=false;this.pointerDown=false;this.stopSaw();this.canvas.style.cursor=HUB.systems[card].selected?'crosshair':'default';return}
      // Critical rule: gameplay input must NEVER swallow UI controls.
      if(this.overUi(p.x,p.y))return;
      if(this.ui.panel>.35||this.ui.modal||!this.activeNew())return;
      ev.preventDefault();ev.stopImmediatePropagation();this.pointerDown=true;this.pointerId=ev.pointerId;try{c.setPointerCapture?.(ev.pointerId)}catch{};
      const now=performance.now()/1000;
      if(this.hammer.selected)this.startHammer(now,p.x,p.y);
      else if(this.grenade.selected)this.throwGrenade(now,p.x,p.y);
      else if(this.chainsaw.selected)this.startSaw();
      else if(this.spring.selected)this.startPunch(now,p.x,p.y);
      else if(this.sawlauncher.selected)this.fireSawLauncher(now,p.x,p.y);
    },true);
    c.addEventListener('pointermove',ev=>{const p=this.mapPointer(ev);this.updateAim(p);if(!this.activeNew()||this.ui.panel>=.35||this.overUi(p.x,p.y))return;this.canvas.style.cursor='crosshair';ev.stopImmediatePropagation();if(this.pointerDown)ev.preventDefault()},true);
    const up=ev=>{if(!this.activeNew()||!this.pointerDown||this.pointerId&&ev.pointerId!==this.pointerId)return;const p=this.mapPointer(ev);this.pointerDown=false;this.pointerId=null;this.stopSaw();if(this.overUi(p.x,p.y))return;ev.preventDefault();ev.stopImmediatePropagation()};
    c.addEventListener('pointerup',up,true);c.addEventListener('pointercancel',up,true);c.addEventListener('lostpointercapture',()=>{this.pointerDown=false;this.pointerId=null;this.stopSaw()},true);
    addEventListener('keydown',ev=>{const m={Digit5:'hammer',Digit6:'grenade',Digit7:'chainsaw',Digit8:'spring',Digit9:'sawlauncher'};if(!m[ev.code])return;HUB.toggle(m[ev.code]);this.ui.panelOpen=false;this.pointerDown=false;this.stopSaw()});
  }
  updateAim(p){this.prevAimX=this.aimX;this.prevAimY=this.aimY;this.aimX=p.x;this.aimY=p.y}
  play(a){try{a.pause();a.currentTime=0;a.play().catch(()=>{})}catch{}}
  startSaw(){try{if(this.sawAudio&&!this.sawAudio.paused)return;this.sawAudio.currentTime=0;this.sawAudio.play().catch(()=>{})}catch{}}
  stopSaw(){try{this.sawAudio?.pause()}catch{}}
  startHammer(now,x,y){if(this.swing)return;this.swing={start:now,x,y,hit:false,facing:1}}
  hammerImpact(x,y,facing){const part=this.game.pick(x,y);this.hammerFX.push({x,y,age:0,life:.3,a:rand(-.25,.25)});this.play(this.hammerAudio);this.game.shake=Math.max(this.game.shake||0,7);if(!part)return;const body=this.game.bodies?.[part];try{this.game.hit(part,24,x,y,{noImpulse:true,speed:12.5,weapon:'hammer'})}catch{}if(body){try{const mass=Math.max(.2,body.getMass());body.applyLinearImpulse({x:facing*mass*2.8,y:-mass*1.7},{x:x/100,y:y/100},true);body.applyAngularImpulse(facing*mass*1.05,true)}catch{}}}
  throwGrenade(now,tx,ty){if(now-this.lastGrenade<.38||this.grenades.length>=5)return;this.lastGrenade=now;const sx=260,sy=900,T=.72,g=980,vx=(tx-sx)/T,vy=(ty-sy-.5*g*T*T)/T;this.grenades.push({x:sx,y:sy,vx,vy,a:rand(-.5,.5),va:rand(-8,8),fuse:1.72,life:0,touch:0})}
  explode(g){const x=g.x,y=g.y,R=395;this.explosions.push({x,y,age:0,life:.88,seed:rand(0,999),power:1.18,lobes:Array.from({length:9},(_,i)=>({a:i/9*Math.PI*2+rand(-.18,.18),r:rand(.55,1),s:rand(.7,1.25)}))});this.play(this.grenadeAudio);this.game.shake=Math.max(this.game.shake||0,14.5);const near=[];for(const[id,body]of Object.entries(this.game.bodies||{})){let p;try{p=this.game.position(id)}catch{continue}if(!p)continue;const d=Math.hypot(p.x-x,p.y-y);if(d<=R)near.push({id,body,p,d})}try{const core=window.__FNAF_PHYSICS_V170?.core;if(core?.isEnabled?.())core.applyExplosion({x,y,radius:R,referenceDeltaV:8.35,kind:'grenade-explosion'});else for(const n of near){const dx=n.p.x-x,dy=n.p.y-y,d=Math.max(1,n.d),u={x:dx/d,y:dy/d},mass=Math.max(.2,n.body.getMass()),force=(1-n.d/R)*5.4+1.35;n.body.applyLinearImpulse({x:u.x*mass*force,y:(u.y-.22)*mass*force},{x:n.p.x/100,y:n.p.y/100},true);n.body.applyAngularImpulse((Math.random()*2-1)*1.75*mass,true)}}catch{}near.sort((a,b)=>a.d-b.d);near.slice(0,4).forEach((n,i)=>{try{this.game.hit(n.id,[14,11,8,6][i],n.p.x,n.p.y,{noImpulse:true,speed:10.8,weapon:'grenade'})}catch{}});const preferred=g.lastHitId&&Math.hypot((g.lastHitX??x)-x,(g.lastHitY??y)-y)<105?g.lastHitId:null;tryExplosiveSever(this.game,x,y,preferred,68);for(let i=0;i<38;i++){const ang=rand(0,Math.PI*2),sp=rand(950,1950);this.fragments.push({x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,a:rand(0,6.28),va:rand(-28,28),life:rand(.34,.78),type:i%3,b:0,hits:{},hitCount:0})}for(let i=0;i<20;i++){this.smoke.push({x:x+rand(-28,28),y:y+rand(-20,20),vx:rand(-90,90),vy:rand(-185,-50),r:rand(14,31),life:rand(.7,1.2),max:1.2})}}
  sawContact(now){if(!this.chainsaw.selected||!this.pointerDown||this.ui.modal||this.ui.panel>.35)return;if(now-this.lastSmoke>.12){this.lastSmoke=now;this.smoke.push({x:this.aimX-255,y:this.aimY+15,vx:rand(-35,-5),vy:rand(-70,-35),r:rand(7,11),life:.65,max:.65})}if(now-this.lastSawHit<.085)return;const part=this.game.pick(this.aimX,this.aimY);if(!part)return;this.lastSawHit=now;const body=this.game.bodies?.[part];try{this.game.hit(part,2.15,this.aimX,this.aimY,{noImpulse:true,speed:3.2,weapon:'chainsaw'})}catch{}if(body){try{const mass=Math.max(.2,body.getMass()),mx=clamp((this.aimX-this.prevAimX)*.06,-1.2,1.2);body.applyLinearImpulse({x:(.28+mx)*mass,y:rand(-.35,.15)*mass},{x:this.aimX/100,y:this.aimY/100},true);body.applyAngularImpulse(rand(-.18,.18)*mass,true)}catch{}}this.contactFX.push({x:this.aimX,y:this.aimY,age:0,life:.24,a:rand(-.8,.8)});this.game.shake=Math.max(this.game.shake||0,2.1)}
  startPunch(now,x,y){if(this.punch)return;const facing=window.__FNAF_AIM?.facing(this,x,false)??(x>=960?1:-1);this.punch={start:now,x,y,hit:false,facing};this.play(this.punchAudio)}
  punchImpact(p){this.airFX.push({x:p.x,y:p.y,age:0,life:.3,facing:p.facing});this.game.shake=Math.max(this.game.shake||0,6);const part=this.game.pick(p.x,p.y);if(!part)return;const body=this.game.bodies?.[part];try{this.game.hit(part,15,p.x,p.y,{noImpulse:true,speed:10.5,weapon:'spring'})}catch{}if(body){try{const mass=Math.max(.2,body.getMass());body.applyLinearImpulse({x:p.facing*mass*3.45,y:-mass*.62},{x:p.x/100,y:p.y/100},true);body.applyAngularImpulse(p.facing*mass*.72,true)}catch{}}try{const torso=this.game.bodies?.torso;if(torso&&torso!==body)torso.applyLinearImpulse({x:p.facing*.5,y:-.08},torso.getWorldCenter(),true)}catch{}}
  launcherPose(){const facing=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??1,gx=clamp(this.aimX-facing*315,300,1620),gy=clamp(570+(this.aimY-520)*.45,255,825);let angle=0;for(let i=0;i<2;i++){const m=this.localToWorld({facing,gx,gy,angle},122,-5),th=Math.atan2(this.aimY-m.y,this.aimX-m.x);let a=facing===1?th:th-Math.PI;while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;angle=clamp(a,-.42,.42)}angle=window.__FNAF_AIM?.angle(this,angle,.42)??angle;return{facing,gx,gy,angle}}
  localToWorld(p,lx,ly){const x=lx*p.facing,y=ly,ca=Math.cos(p.angle),sa=Math.sin(p.angle);return{x:p.gx+x*ca-y*sa,y:p.gy+x*sa+y*ca}}
  launcherMuzzle(p){return this.localToWorld(p,122,-5)}
  fireSawLauncher(now){if(now<this.launchReloadUntil||now-this.lastLauncher<.18)return;this.lastLauncher=now;this.launchReloadUntil=now+1.02;this.launchAnimStart=now;const pose=this.launcherPose(),m=this.launcherMuzzle(pose),dx=this.aimX-m.x,dy=this.aimY-m.y,len=Math.max(1,Math.hypot(dx,dy)),speed=1320;this.sawDiscs.push({x:m.x,y:m.y,vx:dx/len*speed,vy:dy/len*speed,a:pose.angle,va:rand(18,24)*(pose.facing>0?1:-1),life:5.0,bounces:0,maxBounces:Math.random()<.5?2:3,escaping:false,lastHits:{}});this.play(this.launchAudio);this.game.shake=Math.max(this.game.shake||0,4.2)}
  spawnSawSpark(x,y){this.sawFX.push({x,y,age:0,life:.22,a:rand(-1,1)})}
  updateSawDiscs(dt,now){const out=[];for(const d of this.sawDiscs){d.life-=dt;if(d.life<=0)continue;d.x+=d.vx*dt;d.y+=d.vy*dt;d.a+=d.va*dt;let hitWall=false;if(!d.escaping){if(d.x<48||d.x>1872){if(d.bounces<d.maxBounces){d.x=clamp(d.x,48,1872);d.vx*=-.88;hitWall=true}else d.escaping=true}if(d.y<76||d.y>982){if(d.bounces<d.maxBounces){d.y=clamp(d.y,76,982);d.vy*=-.88;hitWall=true}else d.escaping=true}if(hitWall){d.bounces++;d.va*=1.04;this.spawnSawSpark(d.x,d.y)}}
      const part=this.game.pick(d.x,d.y);if(part){const last=d.lastHits[part]||-99;if(now-last>.18){d.lastHits[part]=now;const body=this.game.bodies?.[part],sp=Math.max(1,Math.hypot(d.vx,d.vy)),ux=d.vx/sp,uy=d.vy/sp;try{this.game.hit(part,9,d.x,d.y,{noImpulse:true,speed:7.5,weapon:'sawlauncher'})}catch{}if(body){try{const mass=Math.max(.2,body.getMass());body.applyLinearImpulse({x:ux*mass*.9,y:uy*mass*.9},{x:d.x/100,y:d.y/100},true);body.applyAngularImpulse(rand(-.45,.45)*mass,true)}catch{}}this.spawnSawSpark(d.x,d.y);this.game.shake=Math.max(this.game.shake||0,2.4)}}
      if(d.x<-260||d.x>2180||d.y<-260||d.y>1320)continue;out.push(d)}this.sawDiscs=out}
  update(dt,now){
    if(this.swing){const t=now-this.swing.start;if(t>=.18&&!this.swing.hit){this.swing.hit=true;this.hammerImpact(this.swing.x,this.swing.y,this.swing.facing)}if(t>.38)this.swing=null}
    if(this.punch){const t=now-this.punch.start;if(t>=.17&&!this.punch.hit){this.punch.hit=true;this.punchImpact(this.punch)}if(t>.46)this.punch=null}
    const ng=[];for(const g of this.grenades){g.life+=dt;g.fuse-=dt;g.touch=Math.max(0,g.touch-dt);const ox=g.x,oy=g.y;g.vy+=980*dt;let nx=g.x+g.vx*dt,ny=g.y+g.vy*dt;g.a+=g.va*dt;const hit=g.touch<=0?grenadeSweep(this.game,ox,oy,nx,ny):null;if(hit){let hx=hit.point.x*100,hy=hit.point.y*100,nxv=hit.normal.x,nyv=hit.normal.y;if(Math.hypot(nxv,nyv)<.05){try{const c=hit.body.getWorldCenter();nxv=hx/100-c.x;nyv=hy/100-c.y;const nl=Math.hypot(nxv,nyv)||1;nxv/=nl;nyv/=nl}catch{nxv=0;nyv=-1}}const ivx=g.vx,ivy=g.vy,isp=Math.hypot(ivx,ivy);const vn=ivx*nxv+ivy*nyv;if(vn<0){const e=.34;g.vx-=(1+e)*vn*nxv;g.vy-=(1+e)*vn*nyv}g.vx*=.74;g.vy*=.74;g.va+=rand(-5.5,5.5);g.x=hx+nxv*20;g.y=hy+nyv*20;g.touch=.095;g.lastHitId=hit.id;g.lastHitX=hx;g.lastHitY=hy;try{const m=Math.max(.2,hit.body.getMass()),ux=isp?ivx/isp:0,uy=isp?ivy/isp:-1,impact=clamp(isp/1450,.18,.72);hit.body.applyLinearImpulse({x:ux*m*impact,y:uy*m*impact},hit.point,true);hit.body.applyAngularImpulse(rand(-.22,.22)*m*impact/.32,true);window.__FNAF_PHYSICS_V170?.core?.notifyExternal?.(.16)}catch{}}else{g.x=nx;g.y=ny}if(g.x<45){g.x=45;g.vx=Math.abs(g.vx)*.58}if(g.x>1875){g.x=1875;g.vx=-Math.abs(g.vx)*.58}if(g.y>978){g.y=978;g.vy=-Math.abs(g.vy)*.44;g.vx*=.82;g.va*=.86}if(g.fuse<=0){this.explode(g);continue}ng.push(g)}this.grenades=ng;
    for(const arr of [this.hammerFX,this.explosions,this.contactFX,this.smoke,this.airFX,this.sawFX])for(const fx of arr)fx.age=(fx.age||0)+dt;
    this.hammerFX=this.hammerFX.filter(f=>f.age<f.life);this.explosions=this.explosions.filter(f=>f.age<f.life);this.contactFX=this.contactFX.filter(f=>f.age<f.life);this.smoke=this.smoke.filter(f=>f.age<f.life);this.airFX=this.airFX.filter(f=>f.age<f.life);this.sawFX=this.sawFX.filter(f=>f.age<f.life);
    const nf=[];for(const f of this.fragments){f.life-=dt;if(f.life<=0)continue;const ox=f.x,oy=f.y;f.vy+=900*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.a+=f.va*dt;const travel=Math.hypot(f.x-ox,f.y-oy),steps=Math.max(1,Math.ceil(travel/12));for(let si=1;si<=steps&&f.hitCount<2;si++){const q=si/steps,hx=ox+(f.x-ox)*q,hy=oy+(f.y-oy)*q,id=this.game.pick?.(hx,hy);if(!id||f.hits[id])continue;f.hits[id]=1;f.hitCount++;const body=this.game.bodies?.[id];try{this.game.hit(id,2.35,hx,hy,{noImpulse:true,speed:14,weapon:'grenade_fragment'})}catch{}if(body){try{const p=body.getWorldCenter(),sp=Math.max(1,Math.hypot(f.vx,f.vy)),m=Math.max(.2,body.getMass());body.applyLinearImpulse({x:f.vx/sp*m*.48,y:f.vy/sp*m*.48},p,true)}catch{}}this.contactFX.push({x:hx,y:hy,age:0,life:.18,a:rand(-1,1)});f.vx*=.58;f.vy*=.58;f.life=Math.min(f.life,.24);break}if(f.y>994){f.y=994;f.vy=-Math.abs(f.vy)*(f.b?.08:.28);f.vx*=.66;f.va*=.7;f.b++}nf.push(f)}this.fragments=nf;
    this.sawContact(now);this.updateSawDiscs(dt,now);if(!this.chainsaw.selected||!this.pointerDown)this.stopSaw();
  }
  drawCard(c,name,img,title,sub){const r=this.cardRect(name),sel=this[name].selected;c.save();c.fillStyle=sel?'rgba(121,81,40,.96)':'rgba(44,34,27,.94)';c.strokeStyle=sel?'#e0a55a':'#89623d';c.lineWidth=sel?4:2;c.beginPath();c.roundRect(r.x,r.y,r.w,r.h,15);c.fill();c.stroke();if(img)c.drawImage(img,r.x+7,r.y+29,82,62);c.fillStyle='#f2d5ae';c.textAlign='left';c.textBaseline='middle';c.font='700 13px Montserrat';c.fillText(title,r.x+94,r.y+49);c.fillStyle='#ae8f70';c.font='600 11px Montserrat';c.fillText(sel?'✓':sub,r.x+94,r.y+81);c.restore()}
  drawHammer(c,now){if(!this.hammer.selected||this.ui.panel>=.35)return;let f=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??1,x=this.aimX,y=this.aimY+18,a=-.58*f;if(this.swing){const t=now-this.swing.start;f=this.swing.facing;x=this.swing.x;y=this.swing.y+18;if(t<.12)a=lerp(-1.25,-.82,easeOut(t/.12))*f;else if(t<.22)a=lerp(-.82,.42,easeOut((t-.12)/.10))*f;else a=lerp(.42,-.42,clamp((t-.22)/.16,0,1))*f}const im=this.images.hammer,w=500,h=w*(im.height/im.width);c.save();c.translate(x,y);c.rotate(a);c.scale(f,1);c.drawImage(im,-w*.84,-h*.52,w,h);c.restore()}
  drawGrenades(c){for(const g of this.grenades){c.save();c.translate(g.x,g.y);c.rotate(g.a);c.drawImage(this.images.grenade,-35,-42,70,84);c.restore()}}
  drawChainsaw(c,now){if(!this.chainsaw.selected||this.ui.panel>=.35)return;const active=this.pointerDown,cycle=[0,1,6,7,8,7,6,1],idx=active?cycle[Math.floor(now*22)%cycle.length]:0,im=this.images['chainsaw_'+idx],wob=active?Math.sin(now*92)*.8:0;c.save();c.translate(this.aimX-205,this.aimY+wob);c.rotate(active?Math.sin(now*71)*.0025:0);c.drawImage(im,-260,-109,520,218);c.restore()}
  drawSpring(c,now){if(!this.spring.selected||this.ui.panel>=.35)return;let x=this.aimX,y=this.aimY,f=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??1,q=0;if(this.punch){x=this.punch.x;y=this.punch.y;f=this.punch.facing;const t=clamp((now-this.punch.start)/.46,0,1);q=t<.55?easeOut(t/.55):easeOut((1-t)/.45)}const base=this.images.spring_base_v185,glove=this.images.spring_glove_v185;if(!base||!glove)return;const originX=x-f*190,originY=y+55;c.save();c.translate(originX,originY);c.rotate(-.045*f);c.scale(f,1);/* fixed launcher body */c.drawImage(base,-86,-95,171,189);/* procedural coil, so no sprite-sheet wrap/crop */const gx=92+q*98,coilStart=62,coilEnd=gx-42,loops=6;c.save();c.lineCap='round';for(let pass=0;pass<3;pass++){c.beginPath();const amp=pass===0?13:pass===1?9:5;for(let i=0;i<=48;i++){const t=i/48,xx=coilStart+(coilEnd-coilStart)*t,yy=Math.sin(t*Math.PI*2*loops)*amp;if(i)c.lineTo(xx,yy);else c.moveTo(xx,yy)}c.strokeStyle=pass===0?'#202629':pass===1?'#92999d':'#dce1e3';c.lineWidth=pass===0?13:pass===1?7:2.2;c.stroke()}c.restore();c.drawImage(glove,gx-47.5,-66,95,133);c.restore()}
  launcherFrame(now){const t=now-this.launchAnimStart;if(t<0||t>1.02)return 0;return t<.48?3:0}
  drawSawLauncher(c,now){if(!this.sawlauncher.selected||this.ui.panel>=.35)return;const p=this.launcherPose(),im=this.launcherFrame(now)===3?this.images.launcher_empty_v185:this.images.launcher_loaded_v185;if(!im)return;const t=now-this.launchAnimStart,k=t>=0&&t<.18?(1-t/.18):0,recoil=18*k;const w=285,h=w*(im.height/im.width);c.save();c.translate(p.gx-p.facing*recoil,p.gy);c.rotate(p.angle);c.scale(p.facing,1);c.drawImage(im,-w/2,-h/2,w,h);c.restore()}
  drawSawDiscs(c){for(const d of this.sawDiscs){c.save();c.translate(d.x,d.y);c.rotate(d.a);c.drawImage(this.images.saw_disc,-47,-47,94,94);c.restore()}}
  drawEffects(c){
    for(const f of this.hammerFX){const k=clamp(f.age/f.life,0,1),idx=Math.min(3,Math.floor(k*4)),im=this.images['hammer_impact_'+idx];c.save();c.globalAlpha=1-k*.75;c.globalCompositeOperation='screen';c.translate(f.x,f.y);c.rotate(f.a);c.drawImage(im,-110,-110,220,220);c.restore()}
    for(const e of this.explosions){const k=clamp(e.age/e.life,0,1),grow=easeOut(Math.min(1,k*1.55)),fade=Math.max(0,1-k);c.save();c.globalCompositeOperation='lighter';const power=e.power||1,flash=(95+180*grow)*power,g=c.createRadialGradient(e.x,e.y,0,e.x,e.y,flash);g.addColorStop(0,`rgba(255,255,245,${.98*fade})`);g.addColorStop(.16,`rgba(255,235,120,${.92*fade})`);g.addColorStop(.45,`rgba(255,125,30,${.68*fade})`);g.addColorStop(.76,`rgba(210,48,10,${.30*fade})`);g.addColorStop(1,'rgba(150,20,0,0)');c.fillStyle=g;c.beginPath();c.arc(e.x,e.y,flash,0,Math.PI*2);c.fill();for(const q of e.lobes||[]){const rr=(55+155*grow)*q.r*power,ox=Math.cos(q.a)*rr*.28,oy=Math.sin(q.a)*rr*.22,lg=c.createRadialGradient(e.x+ox,e.y+oy,0,e.x+ox,e.y+oy,rr*.7*q.s);lg.addColorStop(0,`rgba(255,214,88,${.52*fade})`);lg.addColorStop(.5,`rgba(255,83,18,${.32*fade})`);lg.addColorStop(1,'rgba(80,20,10,0)');c.fillStyle=lg;c.beginPath();c.arc(e.x+ox,e.y+oy,rr*.7*q.s,0,Math.PI*2);c.fill()}c.globalCompositeOperation='screen';c.strokeStyle=`rgba(255,230,180,${.55*Math.max(0,1-k*2.2)})`;c.lineWidth=5+9*grow;c.beginPath();c.arc(e.x,e.y,(55+260*grow)*power,0,Math.PI*2);c.stroke();c.restore()}
    for(const f of this.fragments){const im=this.images['fragment_'+f.type];c.save();c.globalAlpha=clamp(f.life/.2,0,1);c.translate(f.x,f.y);c.rotate(f.a);c.drawImage(im,-18,-18,36,36);c.restore()}
    for(const f of this.contactFX){const k=clamp(f.age/f.life,0,1),idx=Math.min(5,Math.floor(k*6)),im=this.images['contact_'+idx],s=145+35*k;c.save();c.globalAlpha=1-k*.55;c.globalCompositeOperation='screen';c.translate(f.x,f.y);c.rotate(f.a);c.drawImage(im,-s/2,-s/2,s,s);c.restore()}
    for(const s of this.smoke){const k=clamp(s.life/s.max,0,1);c.save();c.globalAlpha=k*.17;c.fillStyle='#aaa8a2';c.beginPath();c.arc(s.x,s.y,s.r+(1-k)*18,0,Math.PI*2);c.fill();c.restore()}
    for(const f of this.airFX){const k=clamp(f.age/f.life,0,1),idx=Math.min(5,Math.floor(k*6)),im=this.images['air_'+idx];c.save();c.globalAlpha=(1-k)*.75;c.globalCompositeOperation='screen';c.translate(f.x,f.y);c.scale(f.facing,1);c.drawImage(im,-125,-105,250,210);c.restore()}
    for(const f of this.sawFX){const k=clamp(f.age/f.life,0,1),fade=1-k;c.save();c.globalCompositeOperation='lighter';c.translate(f.x,f.y);c.rotate(f.a);for(let i=0;i<11;i++){const a=i/11*Math.PI*2+f.a*.37,len=(22+52*(1-k))*(.65+((i*37)%9)/12);c.strokeStyle=`rgba(255,${145+(i%3)*35},55,${.82*fade})`;c.lineWidth=i%4===0?2.4:1.35;c.beginPath();c.moveTo(Math.cos(a)*6,Math.sin(a)*6);c.lineTo(Math.cos(a)*len,Math.sin(a)*len);c.stroke()}c.restore()}
  }
  draw(now){const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);if(!this.ready)return;const n=Math.min(w/LOGICAL_W,h/LOGICAL_H),ox=(w-LOGICAL_W*n)/2,oy=(h-LOGICAL_H*n)/2;c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,LOGICAL_W,LOGICAL_H);c.clip();window.__FNAF_GAMEFEEL?.camera.apply(c,this.game);this.drawGrenades(c);this.drawSawDiscs(c);this.drawEffects(c);if(!this.ui.modal){this.drawHammer(c,now);this.drawChainsaw(c,now);this.drawSpring(c,now);this.drawSawLauncher(c,now)}window.__FNAF_GAMEFEEL?.camera.restore(c);if(!this.ui.modal&&this.ui.panel>.035){const ru=this.ui.lang==='ru',tr=this.ui.lang==='tr';this.drawCard(c,'hammer',this.images.hammer_card,tr?'BALYOZ':ru?'КУВАЛДА':'HAMMER',tr?'YAKIN':ru?'БЛИЖНИЙ':'MELEE');this.drawCard(c,'grenade',this.images.grenade_card,tr?'BOMBA':ru?'ГРАНАТА':'GRENADE',tr?'PATLAMA':ru?'ВЗРЫВ':'BOOM');this.drawCard(c,'chainsaw',this.images.chainsaw_card,tr?'TESTERE':ru?'БЕНЗОПИЛА':'CHAINSAW',tr?'BASILI TUT':ru?'УДЕРЖИВАЙ':'HOLD');this.drawCard(c,'spring',this.images.spring_card,tr?'YUMRUK':ru?'ПЕРЧАТКА':'PUNCH',tr?'YAY':ru?'ПРУЖИНА':'SPRING');this.drawCard(c,'sawlauncher',this.images.sawlauncher_card,tr?'DİSK':ru?'ДИСКОМЁТ':'SAW GUN',tr?'SEKME':ru?'РИКОШЕТ':'RICOCHET')}c.restore()}
  loop(ms){const now=ms/1000,dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;if(this.ready&&!window.__FNAF_PLATFORM_PAUSED)this.update(dt,now);this.draw(now);requestAnimationFrame(t=>this.loop(t))}
}
function boot(){if(window.__FNAF_GAME&&window.__FNAF_UI&&document.getElementById('game')){window.__FNAF_WEAPON_PACK=new WeaponPack(window.__FNAF_GAME,window.__FNAF_UI,document.getElementById('game'));document.documentElement.dataset.weaponPack='ready-v115'}else setTimeout(boot,30)}
boot();
})();

;
