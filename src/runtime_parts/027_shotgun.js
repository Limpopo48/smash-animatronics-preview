// shotgun.js
(()=>{
"use strict";
const LOGICAL_W=1920,LOGICAL_H=1080;
const ASSET_BASE="assets/weapons/shotgun/";
const FRAME_COUNT=5,FLASH_COUNT=6;
const SHOT_INTERVAL=.76;
const PELLET_COUNT=9;
const PELLET_SPEED=2050;
const BODY_DAMAGE=7,HEAD_DAMAGE=9;
const PELLET_LIFE=.78;
const GUN_W=690,GUN_H=230;
const CARD={x:648,yOffset:20,w:196,h:150};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const HUB=window.__FNAF_WEAPON_HUB||(window.__FNAF_WEAPON_HUB={systems:{},register(name,sys){this.systems[name]=sys},select(name){for(const [k,v] of Object.entries(this.systems))v.selected=(k===name);window.__FNAF_ACTIVE_WEAPON=name||null},toggle(name){this.select(window.__FNAF_ACTIVE_WEAPON===name?null:name)}});

class ShotgunSystem{
  constructor(game,ui,canvas){
    this.game=game;this.ui=ui;this.canvas=canvas;this.selected=false;
    this.aimX=960;this.aimY=520;this.pointerDown=false;this.pointerId=null;
    this.lastShot=-99;this.animStart=-99;this.flashStart=-99;this.recoil=0;this.ejectPending=false;this.ejectAt=-99;
    this.pellets=[];this.casings=[];this.smoke=[];this.images={};this.ready=false;
    this.audioPool=[];this.audioIndex=0;this.pumpAudio=null;
    this.overlay=document.createElement("canvas");this.overlay.id="shotgun-overlay";
    Object.assign(this.overlay.style,{position:"fixed",inset:"0",width:"100%",height:"100%",pointerEvents:"none",zIndex:"7"});
    document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext("2d");
    this.resize();addEventListener("resize",()=>this.resize());HUB.register("shotgun",this);this.prepareOnSelect=true;this.bind();
    this.prev=performance.now();requestAnimationFrame(t=>this.loop(t));
  }
  load() {
    if (this.ready) return Promise.resolve();
    if (!this.loadingAssets) {
      this.loadingAssets=this.loadAssets().finally(()=>{this.loadingAssets=null;});
    }
    return this.loadingAssets;
  }
  async loadAssets(){
    const jobs=[];
    for(let i=0;i<FRAME_COUNT;i++)jobs.push(this.loadImage(`frame_${i}`,`${ASSET_BASE}frame_${i}.webp`));
    for(let i=0;i<FLASH_COUNT;i++)jobs.push(this.loadImage(`muzzle_${i}`,`${ASSET_BASE}muzzle_${i}.webp`));
    jobs.push(this.loadImage("pellet",`${ASSET_BASE}pellet.webp`));
    jobs.push(this.loadImage("casing",`${ASSET_BASE}casing.webp`));
    jobs.push(this.loadImage("live_shell",`${ASSET_BASE}live_shell.webp`));
    await Promise.all(jobs);
    for(let i=0;i<4;i++){const a=GameSound.media("assets/audio/shotgun_shot.webm");a.preload='auto';a.volume=.8;this.audioPool.push(a)}
    this.pumpAudio=GameSound.media("assets/audio/shotgun_pump.mp3");this.pumpAudio.preload='auto';this.pumpAudio.volume=.72;this.ready=true;
  }
  loadImage(key,url){return new Promise((res,rej)=>{const im=new Image;im.onload=()=>{this.images[key]=im;res()};im.onerror=rej;im.src=url})}
  resize(){this.overlay.width=this.canvas.width||innerWidth;this.overlay.height=this.canvas.height||innerHeight}
  mapPointer(ev){const r=this.canvas.getBoundingClientRect(),n=Math.min(r.width/LOGICAL_W,r.height/LOGICAL_H);return{x:(ev.clientX-r.left-(r.width-LOGICAL_W*n)/2)/n,y:(ev.clientY-r.top-(r.height-LOGICAL_H*n)/2)/n}}
  cardRect(){return{x:CARD.x,y:this.ui.panelY+CARD.yOffset,w:CARD.w,h:CARD.h}}
  inCard(x,y){const r=this.cardRect();return this.ui.panel>.55&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h}
  bind(){
    const c=this.canvas;
    c.addEventListener("pointerdown",ev=>{
      if(ev.button>0||window.__FNAF_PLATFORM_PAUSED)return;
      const p=this.mapPointer(ev);this.aimX=p.x;this.aimY=p.y;
      if(this.inCard(p.x,p.y)){ev.preventDefault();ev.stopImmediatePropagation();HUB.toggle("shotgun");this.ui.panelOpen=false;this.canvas.style.cursor=this.selected?"crosshair":"default";this.pointerDown=false;return}
      if(this.ui.panel>.35)return;
      const uiHit=this.ui.hit(p.x,p.y);if(!this.selected||uiHit)return;
      ev.preventDefault();ev.stopImmediatePropagation();this.pointerDown=true;this.pointerId=ev.pointerId;try{c.setPointerCapture?.(ev.pointerId)}catch{};this.fire(window.__FNAF_TIME_V197?.seconds?.()??performance.now()/1000);
    },true);
    c.addEventListener("pointermove",ev=>{const p=this.mapPointer(ev);this.aimX=p.x;this.aimY=p.y;if(this.selected&&!this.ui.hit(p.x,p.y)){this.canvas.style.cursor="crosshair";ev.stopImmediatePropagation();if(this.pointerDown&&ev.pointerId===this.pointerId)ev.preventDefault()}},true);
    const release=ev=>{if(!this.pointerDown)return;if(this.pointerId!==null&&ev?.pointerId!==undefined&&ev.pointerId!==this.pointerId)return;ev?.preventDefault?.();ev?.stopImmediatePropagation?.();this.pointerDown=false;this.pointerId=null};
    c.addEventListener("pointerup",release,true);c.addEventListener("pointercancel",release,true);
    addEventListener("pointerup",release,true);addEventListener("pointercancel",release,true);
    c.addEventListener("lostpointercapture",ev=>{if(this.pointerDown&&ev.pointerId===this.pointerId)this.pointerId=null},true);
    addEventListener("blur",()=>{this.pointerDown=false;this.pointerId=null},true);document.addEventListener("visibilitychange",()=>{if(document.hidden){this.pointerDown=false;this.pointerId=null}});
    addEventListener("keydown",ev=>{if(ev.code==="Digit4"){HUB.toggle("shotgun");this.ui.panelOpen=false}});
  }
  pose(){
    const facing=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??(this.aimX>=960?1:-1);
    const gx=clamp(this.aimX-facing*350,300,1620);
    const gy=clamp(this.aimY+25,125,920);
    let angle=0;
    for(let i=0;i<3;i++){
      const tmp={facing,gx,gy,angle},m=this.localToWorld(tmp,309,-41);
      const theta=Math.atan2(this.aimY-m.y,this.aimX-m.x);let a=facing===1?theta:theta-Math.PI;
      while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;angle=clamp(a,-.28,.28);
    }
    angle=window.__FNAF_AIM?.angle(this,angle,.28)??angle;
    return{facing,gx:gx-facing*18*this.recoil,gy:gy+4*this.recoil,angle:0};
  }
  localToWorld(p,lx,ly){const x=lx*p.facing,y=ly,ca=Math.cos(p.angle),sa=Math.sin(p.angle);return{x:p.gx+x*ca-y*sa,y:p.gy+x*sa+y*ca}}
  muzzle(p){return this.localToWorld(p,309,-41)}
  eject(p){return this.localToWorld(p,-37,-42)}
  frameIndex(now){
    const t=now-this.animStart;if(t<0||t>.62)return 0;
    if(t<.055)return 1;
    if(t<.13)return 2;
    if(t<.23)return 3;
    if(t<.35)return 4;
    if(t<.45)return 3;
    if(t<.54)return 2;
    return 0;
  }
  playShot(){const a=this.audioPool[this.audioIndex++%this.audioPool.length];try{a.pause();a.currentTime=0;a.play().catch(()=>{})}catch{}; try{if(this.pumpTimer)clearTimeout(this.pumpTimer); this.pumpTimer=setTimeout(()=>{try{this.pumpAudio&&this.pumpAudio.pause(); if(this.pumpAudio){this.pumpAudio.currentTime=0; this.pumpAudio.play().catch(()=>{})}}catch{}},(window.__FNAF_TIME_V197?.delay?.(260)??260))}catch{}}
  fire(now){
    if(!this.ready||this.ui.modal||this.game.dead||this.game.__deathSequence||now-this.lastShot<SHOT_INTERVAL)return;
    this.lastShot=now;this.animStart=now;this.flashStart=now;this.recoil=1;this.ejectPending=true;this.ejectAt=now+.29;
    const p=this.pose(),m=this.muzzle(p),dx=this.aimX-m.x,dy=this.aimY-m.y,len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len;
    const base=Math.atan2(uy,ux);
    for(let k=-4;k<=4;k++){
      const a=base+k*.060+rand(-.0125,.0125),speed=PELLET_SPEED+rand(-90,90);
      this.pellets.push({x:m.x,y:m.y,px:m.x,py:m.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,a,life:PELLET_LIFE});
    }
    for(let i=0;i<6;i++)this.smoke.push({x:m.x+rand(-5,5),y:m.y+rand(-5,5),vx:ux*rand(30,100)+rand(-24,24),vy:uy*rand(18,60)-rand(30,68),r:rand(12,22),life:rand(.78,1.25),max:1.25,seed:rand(0,1000)});
    window.__FNAF_GAMEFEEL?.kick(this.game,3.8,1.1);
    this.playShot();
  }
  ejectShell(){
    const p=this.pose(),e=this.eject(p),m=this.muzzle(p),dx=this.aimX-m.x,dy=this.aimY-m.y,len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len,normal={x:-uy,y:ux};
    this.casings.push({x:e.x,y:e.y,vx:normal.x*rand(155,235)-ux*35,vy:normal.y*rand(100,170)-rand(245,350),a:p.angle+rand(-.7,.7),va:rand(-9,11),life:8.8,bounces:0});
  }
  rayHit(b){const swept=window.__FNAF_HIT_V206?.cast(this.game,b.px,b.py,b.x,b.y);if(swept)return swept;let best=null;try{this.game.world.rayCast({x:b.px/100,y:b.py/100},{x:b.x/100,y:b.y/100},(fixture,point,normal,fraction)=>{const body=fixture.getBody(),id=body.getUserData?.();if(id&&this.game.bodies[id]===body){best={id,body,point,normal,fraction};return fraction}return-1})}catch{}return best}
  hitPellet(b,hit){
    const x=hit.point.x*100,y=hit.point.y*100,damage=(hit.id==="head"?HEAD_DAMAGE:BODY_DAMAGE)*(b.damageScale||1);
    const speed=Math.hypot(b.vx,b.vy),ux=b.vx/speed,uy=b.vy/speed;
    this.game.hit(hit.id,damage,x,y,{noImpulse:true,speed:hit.id==="head"?10.8:9.1,weapon:"shotgun"});
    const mass=hit.body.getMass(),imp=hit.id==="head"?.42:.34;
    hit.body.applyLinearImpulse({x:ux*mass*imp,y:uy*mass*imp},{x:hit.point.x,y:hit.point.y},true);
    this.game.bodies.torso?.applyLinearImpulse({x:ux*.13,y:uy*.13},this.game.bodies.torso.getWorldCenter(),true);
  }
  update(dt,now){
    this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*13));
    if(this.pointerDown&&now-this.lastShot>=SHOT_INTERVAL)this.fire(now);
    if(this.ejectPending&&now>=this.ejectAt){this.ejectPending=false;this.ejectShell()}
    const np=[];for(const b of this.pellets){b.life-=dt;if(b.life<=0)continue;b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;const hit=this.rayHit(b);if(hit){this.hitPellet(b,hit);if(window.__FNAF_V129_RICOCHET?.tryBullet(this,b,hit,"shotgun")){np.push(b)}continue}if(b.x<-100||b.x>2020||b.y<-100||b.y>1180)continue;np.push(b)}this.pellets=np;
    const nc=[];for(const s of this.casings){s.life-=dt;if(s.life<=0)continue;s.vy+=1030*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.a+=s.va*dt;if(s.y>1008){s.y=1008;s.vy=-Math.abs(s.vy)*(s.bounces?.12:.3);s.vx*=.67;s.va*=.7;s.bounces++}if(s.x<110){s.x=110;s.vx=Math.abs(s.vx)*.4}else if(s.x>1810){s.x=1810;s.vx=-Math.abs(s.vx)*.4}nc.push(s)}this.casings=nc;
    const ns=[];for(const s of this.smoke){s.life-=dt;if(s.life<=0)continue;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=Math.exp(-dt*1.7);s.vy-=10*dt;s.r+=24*dt;ns.push(s)}this.smoke=ns;
  }
  draw(now){
    const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);const n=Math.min(w/LOGICAL_W,h/LOGICAL_H),ox=(w-LOGICAL_W*n)/2,oy=(h-LOGICAL_H*n)/2;c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,LOGICAL_W,LOGICAL_H);c.clip();
    if(this.ready&&!this.ui.modal){window.__FNAF_GAMEFEEL?.camera.apply(c,this.game);this.drawProjectiles(c);if(this.selected&&this.ui.panel<.35)this.drawGun(c,now);window.__FNAF_GAMEFEEL?.camera.restore(c);if(this.ui.panel>.035)this.drawCard(c)}c.restore();
  }
  drawGun(c,now){
    const p=this.pose(),idx=this.frameIndex(now),im=this.images[`frame_${idx}`]||this.images.frame_0;
    c.save();c.translate(p.gx,p.gy);c.rotate(p.angle);c.scale(p.facing,1);c.drawImage(im,-GUN_W/2,-GUN_H/2,GUN_W,GUN_H);c.restore();
    const ft=now-this.flashStart;if(ft>=0&&ft<.125){const fi=Math.min(FLASH_COUNT-1,Math.floor(ft/.125*FLASH_COUNT)),flash=this.images[`muzzle_${fi}`],m=this.muzzle(p);c.save();c.translate(m.x,m.y);c.rotate(Math.atan2(this.aimY-m.y,this.aimX-m.x));c.globalCompositeOperation="screen";c.globalAlpha=Math.max(0,1-ft/.125);{const anchor=[[0.39, 0.5], [0.35, 0.505], [0.35, 0.49], [0.357, 0.495], [0.35, 0.502], [0.35, 0.543]][fi],fw=290,fh=210;c.drawImage(flash,-anchor[0]*fw,-anchor[1]*fh,fw,fh)};c.restore()}
  }
  drawProjectiles(c){
    for(const b of this.pellets){const rs=b.ricocheted?.58:1;if(b.ricocheted)window.__FNAF_V129_RICOCHET?.drawTracer(c,b);c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));c.drawImage(this.images.pellet,-12*rs,-12*rs,24*rs,24*rs);c.restore()}
    for(const s of this.casings){c.save();c.globalAlpha=clamp(s.life/.9,0,1);c.translate(s.x,s.y);c.rotate(s.a);c.drawImage(this.images.casing,-43,-20,86,40);c.restore()}
    for(const s of this.smoke){const a=clamp(s.life/(s.max||1),0,1)*.27;if(window.__FNAF_GAMEFEEL?.smoke)window.__FNAF_GAMEFEEL.smoke.draw(c,s,a,false);else{c.save();c.globalAlpha=a;c.fillStyle="#b8b6b0";c.beginPath();c.arc(s.x,s.y,s.r,0,Math.PI*2);c.fill();c.restore()}}
  }
  drawCard(c){
    const r=this.cardRect();c.save();c.fillStyle=this.selected?"rgba(121,81,40,.96)":"rgba(44,34,27,.94)";c.strokeStyle=this.selected?"#e0a55a":"#89623d";c.lineWidth=this.selected?4:2;c.beginPath();c.roundRect(r.x,r.y,r.w,r.h,18);c.fill();c.stroke();c.drawImage(this.images.frame_0,r.x+7,r.y+38,82,30);c.fillStyle="#f2d5ae";c.textAlign="left";c.textBaseline="middle";c.font="700 12px Montserrat";const title=this.ui.lang==="tr"?"POMPALI":this.ui.lang==="en"?"SHOTGUN":"ДРОБОВИК";c.fillText(title,r.x+94,r.y+49);c.fillStyle="#ae8f70";c.font="600 11px Montserrat";const sub=this.ui.lang==="tr"?"9 SAÇMA":this.ui.lang==="en"?"9 PELLETS":"9 ДРОБИН";c.fillText(this.selected?"✓":sub,r.x+94,r.y+81);c.restore();
  }
  loop(ms){const now=ms/1000,dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;if(this.ready&&!window.__FNAF_PLATFORM_PAUSED)this.update(dt,now);const needs=(this.selected||this.ui.panel>.015||this.pellets.length>0||this.casings.length>0||this.smoke.length>0);if(needs||!this.__v202IdleCleared){this.draw(now);this.__v202IdleCleared=!needs}requestAnimationFrame(t=>this.loop(t))}
}
function boot(){if(window.__FNAF_GAME&&window.__FNAF_UI&&document.getElementById("game")){window.__FNAF_SHOTGUN=new ShotgunSystem(window.__FNAF_GAME,window.__FNAF_UI,document.getElementById("game"));document.documentElement.dataset.shotgun="ready"}else setTimeout(boot,30)}
boot();
})();

;
