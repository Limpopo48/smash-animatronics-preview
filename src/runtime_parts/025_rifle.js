// rifle.js
(()=>{
"use strict";
const LOGICAL_W=1920, LOGICAL_H=1080;
const ASSET_BASE="assets/weapons/rifle/";
const FRAME_COUNT=6, FLASH_COUNT=8;
const SHOT_INTERVAL=0.092;
const BULLET_SPEED=3000;
const BODY_DAMAGE=14, HEAD_DAMAGE=20;
const BULLET_LIFE=.72;
const GUN_W=560, GUN_H=233;
const MAX_AMMO=30;
const RELOAD_TIME=1.18;
const CARD={x:232,yOffset:20,w:196,h:150};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const HUB=window.__FNAF_WEAPON_HUB||(window.__FNAF_WEAPON_HUB={systems:{},register(name,sys){this.systems[name]=sys},select(name){for(const [k,v] of Object.entries(this.systems))v.selected=(k===name);window.__FNAF_ACTIVE_WEAPON=name||null},toggle(name){this.select(window.__FNAF_ACTIVE_WEAPON===name?null:name)}});

class RifleSystem{
  constructor(game,ui,canvas){
    this.game=game;this.ui=ui;this.canvas=canvas;
    this.selected=false;this.aimX=960;this.aimY=520;this.pointerDown=false;this.pointerId=null;
    this.lastShot=-99;this.animStart=-99;this.flashStart=-99;this.recoil=0;this.heat=0;this.shotCount=0;
    this.ammo=MAX_AMMO;this.reloading=false;this.reloadStart=-99;this.reloadOldDropped=false;
    this.bullets=[];this.casings=[];this.mags=[];this.smoke=[];this.images={};this.ready=false;
    this.fireAudio=null;this.reloadAudio=null;this.emptyAudio=null;
    this.overlay=document.createElement("canvas");this.overlay.id="rifle-overlay";
    Object.assign(this.overlay.style,{position:"fixed",inset:"0",width:"100%",height:"100%",pointerEvents:"none",zIndex:"5"});
    document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext("2d");
    this.resize();addEventListener("resize",()=>this.resize());HUB.register("rifle",this);this.prepareOnSelect=true;this.bind();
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
    jobs.push(this.loadImage("empty",`${ASSET_BASE}empty.webp`));
    jobs.push(this.loadImage("magazine",`${ASSET_BASE}magazine.webp`));
    jobs.push(this.loadImage("casing",`${ASSET_BASE}casing.webp`));
    jobs.push(this.loadImage("bullet",`${ASSET_BASE}bullet.webp`));
    await Promise.all(jobs);
    this.fireAudio=GameSound.media("assets/audio/rifle_shot.mp3");this.fireAudio.preload='auto';this.fireAudio.volume=.62;this.fireAudio.loop=true;
    this.reloadAudio=GameSound.media("assets/audio/rifle_reload.webm");this.reloadAudio.preload='auto';this.reloadAudio.volume=.72;this.emptyAudio=GameSound.media("assets/audio/empty_click.wav");this.emptyAudio.preload='auto';this.emptyAudio.volume=.8;
    this.ready=true;
  }
  loadImage(key,url){return new Promise((res,rej)=>{const im=new Image;im.onload=()=>{this.images[key]=im;res()};im.onerror=rej;im.src=url})}
  resize(){this.overlay.width=this.canvas.width||innerWidth;this.overlay.height=this.canvas.height||innerHeight}
  mapPointer(ev){const r=this.canvas.getBoundingClientRect(),n=Math.min(r.width/LOGICAL_W,r.height/LOGICAL_H);return{x:(ev.clientX-r.left-(r.width-LOGICAL_W*n)/2)/n,y:(ev.clientY-r.top-(r.height-LOGICAL_H*n)/2)/n}}
  cardRect(){return{x:CARD.x,y:this.ui.panelY+CARD.yOffset,w:CARD.w,h:CARD.h}}
  inCard(x,y){const r=this.cardRect();return this.ui.panel>.55&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h}
  bind(){
    const c=this.canvas;
    c.addEventListener("pointerdown",ev=>{
      if(ev.button>0||window.__FNAF_PLATFORM_PAUSED)return;const p=this.mapPointer(ev);this.aimX=p.x;this.aimY=p.y;
      if(this.inCard(p.x,p.y)){ev.preventDefault();ev.stopImmediatePropagation();HUB.toggle("rifle");this.ui.panelOpen=false;this.canvas.style.cursor=this.selected?"crosshair":"default";this.pointerDown=false;return}
      if(this.ui.panel>.35)return;
      const uiHit=this.ui.hit(p.x,p.y);if(!this.selected||uiHit)return;
      ev.preventDefault();ev.stopImmediatePropagation();this.pointerDown=true;this.pointerId=ev.pointerId;try{c.setPointerCapture?.(ev.pointerId)}catch{};this.fire(window.__FNAF_TIME_V197?.seconds?.()??performance.now()/1000);
    },true);
    c.addEventListener("pointermove",ev=>{const p=this.mapPointer(ev);this.aimX=p.x;this.aimY=p.y;if(this.selected&&!this.ui.hit(p.x,p.y)){this.canvas.style.cursor="crosshair";ev.stopImmediatePropagation();if(this.pointerDown&&ev.pointerId===this.pointerId)ev.preventDefault()}},true);
    const release=ev=>{if(!this.pointerDown)return;if(this.pointerId!==null&&ev?.pointerId!==undefined&&ev.pointerId!==this.pointerId)return;ev?.preventDefault?.();ev?.stopImmediatePropagation?.();this.pointerDown=false;this.pointerId=null;this.stopBurstSound()};
    c.addEventListener("pointerup",release,true);c.addEventListener("pointercancel",release,true);
    addEventListener("pointerup",release,true);addEventListener("pointercancel",release,true);
    c.addEventListener("lostpointercapture",ev=>{if(this.pointerDown&&ev.pointerId===this.pointerId)this.pointerId=null},true);
    addEventListener("blur",()=>{this.pointerDown=false;this.pointerId=null;this.stopBurstSound()},true);document.addEventListener("visibilitychange",()=>{if(document.hidden){this.pointerDown=false;this.pointerId=null;this.stopBurstSound()}});
    addEventListener("keydown",ev=>{if(ev.code==="Digit2"){HUB.toggle("rifle");this.ui.panelOpen=false}});
  }
  pose(){
    const facing=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??(this.aimX>=960?1:-1);
    const gx=clamp(this.aimX-facing*365,320,1600);
    const gy=clamp(this.aimY+8,125,920);
    let angle=0;
    for(let i=0;i<3;i++){
      const tmp={facing,gx,gy,angle},m=this.localToWorld(tmp,156,-12);
      const theta=Math.atan2(this.aimY-m.y,this.aimX-m.x);let a=facing===1?theta:theta-Math.PI;
      while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;angle=clamp(a,-.26,.26);
    }
    angle=window.__FNAF_AIM?.angle(this,angle,.26)??angle;
    return{facing,gx:gx-facing*9*this.recoil,gy:gy+2*this.recoil,angle:0};
  }
  localToWorld(p,lx,ly){const x=lx*p.facing,y=ly,ca=Math.cos(p.angle),sa=Math.sin(p.angle);return{x:p.gx+x*ca-y*sa,y:p.gy+x*sa+y*ca}}
  muzzle(p){return this.localToWorld(p,156,-12)}
  eject(p){return this.localToWorld(p,42,-38)}
  magPoint(p){return this.localToWorld(p,-4,70)}
  frameIndex(now){const t=now-this.animStart;if(t<0||t>.09)return 0;const stops=[.014,.028,.043,.058,.074,.09];for(let i=0;i<stops.length;i++)if(t<=stops[i])return i;return 0}
  startBurstSound(){try{if(!this.fireAudio||!this.fireAudio.paused)return;this.fireAudio.currentTime=0;this.fireAudio.play().catch(()=>{})}catch{}}
  stopBurstSound(){try{if(this.fireAudio){this.fireAudio.pause();this.fireAudio.currentTime=0}}catch{}}
  playReload(){try{this.reloadAudio.pause();this.reloadAudio.currentTime=0;this.reloadAudio.play().catch(()=>{})}catch{}}
  playEmpty(){try{this.emptyAudio&&this.emptyAudio.pause();if(this.emptyAudio){this.emptyAudio.currentTime=0;this.emptyAudio.play().catch(()=>{})}}catch{}}
  startReload(now){if(this.reloading||this.ammo>0)return;this.reloading=true;this.reloadStart=now;this.reloadOldDropped=false;this.pointerDown=false;this.stopBurstSound();this.playReload()}
  fire(now){
    if(!this.ready||this.reloading||this.ui.modal||this.game.dead||this.game.__deathSequence)return;
    if(this.ammo<=0){this.playEmpty();this.startReload(now);return}
    if(now-this.lastShot<SHOT_INTERVAL)return;
    this.startBurstSound();
    this.lastShot=now;this.animStart=now;this.flashStart=now;this.recoil=1;this.heat=clamp(this.heat+.055,0,1);this.shotCount++;this.ammo--;
    const p=this.pose(),m=this.muzzle(p),dx=this.aimX-m.x,dy=this.aimY-m.y,len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len;
    const spread=rand(-.0075,.0075)*(1+this.heat*.55),cs=Math.cos(spread),sn=Math.sin(spread),vx=(ux*cs-uy*sn)*BULLET_SPEED,vy=(ux*sn+uy*cs)*BULLET_SPEED;
    this.bullets.push({x:m.x,y:m.y,px:m.x,py:m.y,vx,vy,a:Math.atan2(vy,vx),life:BULLET_LIFE});
    const ej=this.eject(p),normal={x:-uy,y:ux};this.casings.push({x:ej.x+rand(-14,14),y:ej.y+rand(-10,10),vx:normal.x*rand(150,520)+ux*rand(-155,75)+rand(-55,55),vy:normal.y*rand(80,390)-rand(230,640),a:p.angle+rand(-1.15,1.15),va:rand(-20,20),life:8.6,bounces:0});
    this.smoke.push({x:m.x+rand(-2,2),y:m.y+rand(-2,2),vx:rand(-10,16)+ux*22,vy:-rand(38,66),r:rand(8,14)+(this.heat*4),life:rand(.68,1.02),max:1.02,seed:rand(0,1000)});
    if(this.heat>.58&&this.shotCount%3===0)this.smoke.push({x:m.x+rand(-5,5),y:m.y+rand(-4,4),vx:rand(-14,14),vy:-rand(45,78),r:rand(12,19),life:rand(.9,1.3),max:1.3,seed:rand(0,1000),plume:true});
    window.__FNAF_GAMEFEEL?.kick(this.game,1.65,.46);
    if(this.ammo<=0)this.startReload(now+.06);
  }
  rayHit(b){const swept=window.__FNAF_HIT_V206?.cast(this.game,b.px,b.py,b.x,b.y);if(swept)return swept;let best=null;try{this.game.world.rayCast({x:b.px/100,y:b.py/100},{x:b.x/100,y:b.y/100},(fixture,point,normal,fraction)=>{const body=fixture.getBody(),id=body.getUserData?.();if(id&&this.game.bodies[id]===body){best={id,body,point,normal,fraction};return fraction}return-1})}catch{}return best}
  hitBullet(b,hit){const x=hit.point.x*100,y=hit.point.y*100,damage=(hit.id==="head"?HEAD_DAMAGE:BODY_DAMAGE)*(b.damageScale||1);const speed=Math.hypot(b.vx,b.vy),ux=b.vx/speed,uy=b.vy/speed;this.game.hit(hit.id,damage,x,y,{noImpulse:true,speed:hit.id==="head"?10.0:8.2,weapon:"rifle"});const mass=hit.body.getMass(),imp=hit.id==="head"?1.32:1.02;hit.body.applyLinearImpulse({x:ux*mass*imp,y:uy*mass*imp},{x:hit.point.x,y:hit.point.y},true);this.game.bodies.torso?.applyLinearImpulse({x:ux*.9,y:uy*.9},this.game.bodies.torso.getWorldCenter(),true)}
  updateReload(now){
    if(!this.reloading)return;const t=now-this.reloadStart,p=this.pose(),mp=this.magPoint(p);
    if(t>=.1&&!this.reloadOldDropped){this.reloadOldDropped=true;this.mags.push({x:mp.x,y:mp.y,vx:rand(-55,55)-p.facing*35,vy:rand(-80,-25),a:p.angle+.35*p.facing,va:rand(-5,5),life:2.4,bounces:0,old:true})}
    if(t>=RELOAD_TIME){this.reloading=false;this.ammo=MAX_AMMO;this.reloadStart=-99;this.reloadOldDropped=false}
  }
  update(dt,now){
    this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*23));this.heat=Math.max(0,this.heat-dt*.18);this.updateReload(now);if(!this.selected&&this.pointerDown)this.pointerDown=false;if((!this.pointerDown||!this.selected||this.reloading||this.game.dead||this.game.__deathSequence)&&this.fireAudio&&!this.fireAudio.paused)this.stopBurstSound();
    if(this.pointerDown&&!this.reloading&&now-this.lastShot>=SHOT_INTERVAL)this.fire(now);
    const nb=[];for(const b of this.bullets){b.life-=dt;if(b.life<=0)continue;b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;const hit=this.rayHit(b);if(hit){this.hitBullet(b,hit);if(window.__FNAF_V129_RICOCHET?.tryBullet(this,b,hit,"rifle")){nb.push(b)}continue}if(b.x<-100||b.x>2020||b.y<-100||b.y>1180)continue;nb.push(b)}this.bullets=nb;
    const nc=[];for(const s of this.casings){s.life-=dt;if(s.life<=0)continue;s.vy+=1060*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.a+=s.va*dt;if(s.y>1008){s.y=1008;s.vy=-Math.abs(s.vy)*(s.bounces?.16:.34);s.vx*=.7;s.va*=.72;s.bounces++}nc.push(s)}this.casings=nc;
    const nm=[];for(const m of this.mags){m.life-=dt;if(m.life<=0)continue;m.vy+=980*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.a+=m.va*dt;if(m.y>1008){m.y=1008;m.vy=-Math.abs(m.vy)*(m.bounces?.08:.26);m.vx*=.62;m.va*=.65;m.bounces++}nm.push(m)}this.mags=nm;
    const ns=[];for(const s of this.smoke){s.life-=dt;if(s.life<=0)continue;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=Math.exp(-dt*1.8);s.vy-=8*dt;s.r+=18*dt;ns.push(s)}this.smoke=ns.slice(-140);
  }
  draw(now){
    const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);const n=Math.min(w/LOGICAL_W,h/LOGICAL_H),ox=(w-LOGICAL_W*n)/2,oy=(h-LOGICAL_H*n)/2;c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,LOGICAL_W,LOGICAL_H);c.clip();
    if(this.ready&&!this.ui.modal){window.__FNAF_GAMEFEEL?.camera.apply(c,this.game);this.drawProjectiles(c);if(this.selected&&this.ui.panel<.35)this.drawGun(c,now);window.__FNAF_GAMEFEEL?.camera.restore(c);if(this.ui.panel>.035)this.drawCard(c)}c.restore();
  }
  drawGun(c,now){
    const p=this.pose();let im,idx=this.frameIndex(now);
    if(this.reloading)im=this.images.empty;else im=this.images[`frame_${idx}`];
    c.save();c.translate(p.gx,p.gy);c.rotate(p.angle);c.scale(p.facing,1);c.drawImage(im,-GUN_W/2,-GUN_H/2,GUN_W,GUN_H);c.restore();window.__FNAF_V129_HEAT?.draw(c,p,"rifle",this.barrelHeat129||0);
    const ft=now-this.flashStart;if(!this.reloading&&ft>=0&&ft<.075){const fi=Math.min(FLASH_COUNT-1,Math.floor(ft/.075*FLASH_COUNT)),flash=this.images[`muzzle_${fi}`],m=this.muzzle(p);c.save();c.translate(m.x,m.y);c.rotate(Math.atan2(this.aimY-m.y,this.aimX-m.x));c.globalCompositeOperation="screen";c.globalAlpha=Math.max(0,1-ft/.075);{const anchor=[[0.383, 0.54], [0.321, 0.43], [0.346, 0.5], [0.346, 0.51], [0.338, 0.47], [0.342, 0.537], [0.317, 0.525], [0.383, 0.485]][fi],fw=182,fh=170;c.drawImage(flash,-anchor[0]*fw,-anchor[1]*fh,fw,fh)};c.restore()}
    if(this.reloading){const t=now-this.reloadStart,mp=this.magPoint(p);if(t>.42&&t<1.03){const k=clamp((t-.42)/.48,0,1),y=mp.y+90*(1-k),x=mp.x-p.facing*20*(1-k),a=p.angle+(1-k)*.22*p.facing;c.save();c.translate(x,y);c.rotate(a);c.scale(p.facing,1);const mh=65,mw=mh*(this.images.magazine.width/this.images.magazine.height);c.drawImage(this.images.magazine,-mw/2,-mh/2,mw,mh);c.restore()}}
  }
  drawProjectiles(c){
    for(const b of this.bullets){const rs=b.ricocheted?.62:1;if(b.ricocheted)window.__FNAF_V129_RICOCHET?.drawTracer(c,b);c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));c.drawImage(this.images.bullet,-43*rs,-10*rs,86*rs,20*rs);c.restore()}
    for(const s of this.casings){c.save();c.globalAlpha=clamp(s.life/.9,0,1);c.translate(s.x,s.y);c.rotate(s.a);c.drawImage(this.images.casing,-32,-15,64,30);c.restore()}
    for(const m of this.mags){c.save();c.globalAlpha=clamp(m.life/.3,0,1);c.translate(m.x,m.y);c.rotate(m.a);const mh=65,mw=mh*(this.images.magazine.width/this.images.magazine.height);c.drawImage(this.images.magazine,-mw/2,-mh/2,mw,mh);c.restore()}
    for(const s of this.smoke){const a=clamp(s.life/(s.max||1),0,1)*(s.plume?.29:.21);if(window.__FNAF_GAMEFEEL?.smoke)window.__FNAF_GAMEFEEL.smoke.draw(c,s,a,false);else{c.save();c.globalAlpha=a;c.fillStyle="#b6b4ae";c.beginPath();c.arc(s.x,s.y,s.r,0,Math.PI*2);c.fill();c.restore()}}
  }
  drawCard(c){
    const r=this.cardRect();c.save();c.fillStyle=this.selected?"rgba(121,81,40,.96)":"rgba(44,34,27,.94)";c.strokeStyle=this.selected?"#e0a55a":"#89623d";c.lineWidth=this.selected?4:2;c.beginPath();c.roundRect(r.x,r.y,r.w,r.h,18);c.fill();c.stroke();c.drawImage(this.images.frame_0,r.x+7,r.y+36,82,35);c.fillStyle="#f2d5ae";c.textAlign="left";c.textBaseline="middle";c.font="700 13px Montserrat";c.fillText("AK-47",r.x+94,r.y+49);c.fillStyle="#ae8f70";c.font="600 11px Montserrat";c.fillText(this.reloading?(this.ui.lang==="tr"?"YÜKLE":this.ui.lang==="en"?"RELOAD":"ПЕРЕЗАР."):`${this.ammo}/${MAX_AMMO}`,r.x+94,r.y+81);c.restore();
  }
  loop(ms){const now=ms/1000,dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;if(this.ready&&!window.__FNAF_PLATFORM_PAUSED)this.update(dt,now);const needs=(this.selected||this.ui.panel>.015||this.bullets.length>0||this.casings.length>0||this.mags.length>0||this.smoke.length>0);if(needs||!this.__v202IdleCleared){this.draw(now);this.__v202IdleCleared=!needs}requestAnimationFrame(t=>this.loop(t))}
}
function boot(){if(window.__FNAF_GAME&&window.__FNAF_UI&&document.getElementById("game")){window.__FNAF_RIFLE=new RifleSystem(window.__FNAF_GAME,window.__FNAF_UI,document.getElementById("game"));document.documentElement.dataset.rifle="ready"}else setTimeout(boot,30)}
boot();
})();

;
