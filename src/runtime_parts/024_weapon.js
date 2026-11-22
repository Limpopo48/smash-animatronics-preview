// weapon.js
(()=>{
"use strict";
const HUB=window.__FNAF_WEAPON_HUB||(window.__FNAF_WEAPON_HUB={systems:{},register(name,sys){this.systems[name]=sys},select(name){const system=this.systems[name];
 if(system?.prepareOnSelect && !system.ready) system.load().catch(error=>console.warn('Weapon load',name,error));
 for(const [k,v] of Object.entries(this.systems))v.selected=(k===name);window.__FNAF_ACTIVE_WEAPON=name||null},toggle(name){this.select(window.__FNAF_ACTIVE_WEAPON===name?null:name)}});
const LOGICAL_W=1920, LOGICAL_H=1080;
const ASSET_BASE="assets/weapons/pistol/";
const FRAME_COUNT=8, FLASH_COUNT=10;
const SHOT_INTERVAL=0.375;
const BULLET_SPEED=2920;
const BODY_DAMAGE=13, HEAD_DAMAGE=23;
const BULLET_LIFE=.65;
const GUN_W=320, GUN_H=237;
const MAX_AMMO=12, RELOAD_TIME=1.18;
const CARD={x:24,yOffset:20,w:196,h:150};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);

class PistolSystem{
  constructor(game,ui,canvas){
    this.game=game; this.ui=ui; this.canvas=canvas;
    this.selected=false; this.aimX=960; this.aimY=520; this.pointerDown=false; this.pointerId=null;
    this.lastShot=-99; this.animStart=-99; this.flashStart=-99; this.recoil=0;
    this.heat=0; this.smokeClock=0;
    this.ammo=MAX_AMMO;this.reloading=false;this.reloadStart=-99;this.reloadOldDropped=false;
    this.bullets=[]; this.casings=[]; this.mags=[]; this.smoke=[];
    this.images={}; this.ready=false;
    this.audioPool=[]; this.audioIndex=0;this.reloadAudio=null;
    this.overlay=document.createElement("canvas");
    this.overlay.id="weapon-overlay";
    Object.assign(this.overlay.style,{position:"fixed",inset:"0",width:"100%",height:"100%",pointerEvents:"none",zIndex:"4"});
    document.body.appendChild(this.overlay);
    this.ctx=this.overlay.getContext("2d");
    this.resize();
    addEventListener("resize",()=>this.resize());
    HUB.register("pistol",this);
    this.prepareOnSelect=true;this.bind();
    this.prev=performance.now();
    requestAnimationFrame(t=>this.loop(t));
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
    for(let i=0;i<FRAME_COUNT;i++) jobs.push(this.loadImage(`frame_${i}`,`${ASSET_BASE}frame_${i}.webp`));
    for(let i=0;i<FLASH_COUNT;i++) jobs.push(this.loadImage(`muzzle_${i}`,`${ASSET_BASE}muzzle_${i}.webp`));
    jobs.push(this.loadImage("casing",`${ASSET_BASE}casing.webp`));
    jobs.push(this.loadImage("bullet",`${ASSET_BASE}bullet.webp`));
    jobs.push(this.loadImage("magazine",`${ASSET_BASE}magazine.webp`));
    await Promise.all(jobs);
    for(let i=0;i<5;i++){
      const a=GameSound.media("assets/audio/pistol_shot.mp3"); a.preload='auto'; a.volume=.72; this.audioPool.push(a);
    }
    this.reloadAudio=GameSound.media("assets/audio/rifle_reload.webm");this.reloadAudio.preload='auto';this.reloadAudio.volume=.72;
    this.ready=true;
  }
  loadImage(key,url){return new Promise((res,rej)=>{const im=new Image;im.onload=()=>{this.images[key]=im;res()};im.onerror=rej;im.src=url})}
  resize(){this.overlay.width=this.canvas.width||innerWidth;this.overlay.height=this.canvas.height||innerHeight}
  mapPointer(ev){
    const r=this.canvas.getBoundingClientRect(), n=Math.min(r.width/LOGICAL_W,r.height/LOGICAL_H);
    return {x:(ev.clientX-r.left-(r.width-LOGICAL_W*n)/2)/n,y:(ev.clientY-r.top-(r.height-LOGICAL_H*n)/2)/n};
  }
  cardRect(){return {x:CARD.x,y:this.ui.panelY+CARD.yOffset,w:CARD.w,h:CARD.h}}
  inCard(x,y){const r=this.cardRect();return this.ui.panel>.55&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h}
  bind(){
    const c=this.canvas;
    c.addEventListener("pointerdown",ev=>{
      if(ev.button>0||window.__FNAF_PLATFORM_PAUSED)return;
      const p=this.mapPointer(ev); this.aimX=p.x;this.aimY=p.y;
      if(this.inCard(p.x,p.y)){
        ev.preventDefault();ev.stopImmediatePropagation();
        HUB.toggle("pistol");this.ui.panelOpen=false;
        this.canvas.style.cursor=this.selected?"crosshair":"default";this.pointerDown=false;
        return;
      }
      if(this.ui.panel>.35)return;
      const uiHit=this.ui.hit(p.x,p.y);
      if(!this.selected||uiHit)return;
      ev.preventDefault();ev.stopImmediatePropagation();
      this.pointerDown=true;this.pointerId=ev.pointerId;
      try{c.setPointerCapture?.(ev.pointerId)}catch{};
      this.fire(window.__FNAF_TIME_V197?.seconds?.()??performance.now()/1000);
    },true);
    c.addEventListener("pointermove",ev=>{
      const p=this.mapPointer(ev);this.aimX=p.x;this.aimY=p.y;
      if(this.selected&&!this.ui.hit(p.x,p.y)){this.canvas.style.cursor="crosshair";ev.stopImmediatePropagation();if(this.pointerDown&&ev.pointerId===this.pointerId)ev.preventDefault()}
    },true);
    const release=ev=>{if(!this.pointerDown)return;if(this.pointerId!==null&&ev?.pointerId!==undefined&&ev.pointerId!==this.pointerId)return;ev?.preventDefault?.();ev?.stopImmediatePropagation?.();this.pointerDown=false;this.pointerId=null};
    c.addEventListener("pointerup",release,true);c.addEventListener("pointercancel",release,true);
    addEventListener("pointerup",release,true);addEventListener("pointercancel",release,true);
    c.addEventListener("lostpointercapture",ev=>{if(this.pointerDown&&ev.pointerId===this.pointerId)this.pointerId=null},true);
    addEventListener("blur",()=>{this.pointerDown=false;this.pointerId=null},true);document.addEventListener("visibilitychange",()=>{if(document.hidden){this.pointerDown=false;this.pointerId=null}});
    addEventListener("keydown",ev=>{if(ev.code==="Digit1"){HUB.toggle("pistol");this.ui.panelOpen=false}});
  }
  pose(){
    const facing=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??(this.aimX>=960?1:-1);
    const gx=clamp(this.aimX-facing*220,220,1700);
    // Neutral aim (around screen center) is horizontal. Vertical cursor movement only partly follows the gun,
    // so the barrel can naturally pitch up/down instead of sitting at a permanent 20-30 degree tilt.
    const gy=clamp(this.aimY+47,125,920);
    let angle=0;
    // Solve the draw angle from the ACTUAL muzzle position to the cursor so sprite, flash and bullet agree.
    for(let i=0;i<3;i++){
      const tmp={facing,gx,gy,angle},m=this.localToWorld(tmp,153,-47);
      const theta=Math.atan2(this.aimY-m.y,this.aimX-m.x);
      let a=facing===1?theta:theta-Math.PI;
      while(a>Math.PI)a-=Math.PI*2; while(a<-Math.PI)a+=Math.PI*2;
      angle=clamp(a,-.30,.30);
    }
    angle=window.__FNAF_AIM?.angle(this,angle,.30)??angle;
    const recoil=this.recoil;
    const kick=-.035*recoil*facing;
    return {facing,gx:gx-facing*11*recoil,gy:gy+3*recoil,angle:0};
  }
  localToWorld(p,lx,ly){
    const x=lx*p.facing,y=ly,ca=Math.cos(p.angle),sa=Math.sin(p.angle);
    return{x:p.gx+x*ca-y*sa,y:p.gy+x*sa+y*ca};
  }
  muzzle(p){return this.localToWorld(p,153,-47)}
  eject(p){return this.localToWorld(p,29,-52)}
  magPoint(p){return this.localToWorld(p,-91,79)}
  frameIndex(now){
    const t=now-this.animStart;
    if(t<0||t>.255)return 0;
    const stops=[.028,.055,.083,.112,.145,.18,.22,.255];
    for(let i=0;i<stops.length;i++)if(t<=stops[i])return i;
    return 0;
  }
  playReload(){try{if(this.reloadAudio){this.reloadAudio.pause();this.reloadAudio.currentTime=0;this.reloadAudio.play().catch(()=>{})}}catch{}}
  startReload(now){if(this.reloading||this.ammo>0)return;this.reloading=true;this.reloadStart=now;this.reloadOldDropped=false;this.pointerDown=false;this.pointerId=null;this.playReload()}
  updateReload(now){if(!this.reloading)return;const t=now-this.reloadStart,p=this.pose(),mp=this.magPoint(p);if(t>=.12&&!this.reloadOldDropped){this.reloadOldDropped=true;this.mags.push({x:mp.x,y:mp.y,vx:rand(-38,38)-p.facing*18,vy:rand(-55,-18),a:p.angle+.16*p.facing,va:rand(-4,4),life:2.4,bounces:0})}if(t>=RELOAD_TIME){this.reloading=false;this.ammo=MAX_AMMO;this.reloadStart=-99;this.reloadOldDropped=false}}
  fire(now){
    if(!this.ready||this.reloading||now-this.lastShot<SHOT_INTERVAL||this.ui.modal||this.game.dead||this.game.__deathSequence)return;
    if(this.ammo<=0){this.startReload(now);return}
    this.lastShot=now;this.animStart=now;this.flashStart=now;this.recoil=1;this.heat=clamp(this.heat+.22,0,1);this.ammo--;
    const p=this.pose(),m=this.muzzle(p),dx=this.aimX-m.x,dy=this.aimY-m.y,len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len;
    const spread=rand(-.0035,.0035),cs=Math.cos(spread),sn=Math.sin(spread),vx=(ux*cs-uy*sn)*BULLET_SPEED,vy=(ux*sn+uy*cs)*BULLET_SPEED;
    this.bullets.push({x:m.x,y:m.y,px:m.x,py:m.y,vx,vy,a:Math.atan2(vy,vx),life:BULLET_LIFE});
    const ej=this.eject(p),normal={x:-uy,y:ux};
    this.casings.push({x:ej.x,y:ej.y,vx:normal.x*rand(175,260)-ux*60,vy:normal.y*rand(175,260)-rand(250,380),a:p.angle+rand(-.4,.4),va:rand(-8,10),life:8.6,bounces:0});
    if(this.heat>.38)this.smoke.push({x:m.x+rand(-2,2),y:m.y+rand(-2,2),vx:ux*rand(15,38)+rand(-8,8),vy:uy*rand(12,28)-rand(35,58),r:rand(10,16),life:rand(.7,1.05),max:1.05,hot:true,seed:rand(0,1000)});
    else this.smoke.push({x:m.x,y:m.y,vx:ux*rand(10,24)+rand(-7,7),vy:-rand(30,48),r:rand(7,11),life:rand(.5,.75),max:.75,seed:rand(0,1000)});
    window.__FNAF_GAMEFEEL?.kick(this.game,1.25,.38);
    this.playSound();
    if(this.ammo<=0)this.startReload(now+.05);
  }
  playSound(){const a=this.audioPool[this.audioIndex++%this.audioPool.length];try{a.pause();a.currentTime=0;a.play().catch(()=>{})}catch{}}
  rayHit(b){
    const swept=window.__FNAF_HIT_V206?.cast(this.game,b.px,b.py,b.x,b.y);if(swept)return swept;
    let best=null;
    try{
      this.game.world.rayCast({x:b.px/100,y:b.py/100},{x:b.x/100,y:b.y/100},(fixture,point,normal,fraction)=>{
        const body=fixture.getBody(),id=body.getUserData?.();
        if(id&&this.game.bodies[id]===body){best={id,body,point,normal,fraction};return fraction}
        return -1;
      });
    }catch{}
    return best;
  }
  hitBullet(b,hit){
    const x=hit.point.x*100,y=hit.point.y*100,damage=(hit.id==="head"?HEAD_DAMAGE:BODY_DAMAGE)*(b.damageScale||1);
    const speed=Math.hypot(b.vx,b.vy),ux=b.vx/speed,uy=b.vy/speed;
    this.game.hit(hit.id,damage,x,y,{noImpulse:true,speed:hit.id==="head"?9.2:7.4,weapon:"pistol"});
    const mass=hit.body.getMass(),imp=hit.id==="head"?1.18:.88;
    hit.body.applyLinearImpulse({x:ux*mass*imp,y:uy*mass*imp},{x:hit.point.x,y:hit.point.y},true);
    this.game.bodies.torso?.applyLinearImpulse({x:ux*.7,y:uy*.7},this.game.bodies.torso.getWorldCenter(),true);
  }
  update(dt,now){
    this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*18));
    this.heat=Math.max(0,this.heat-dt*.14);
    this.updateReload(now);
    if(this.pointerDown&&!this.reloading&&now-this.lastShot>=SHOT_INTERVAL)this.fire(now);
    // Sustained-fire barrel smoke: nothing at first, then a light realistic grey plume that rises and dissipates.
    if(this.selected&&this.heat>.32&&!this.game.dead&&!this.game.__deathSequence){
      this.smokeClock-=dt;
      if(this.smokeClock<=0){
        const p=this.pose(),m=this.muzzle(p),strength=clamp((this.heat-.32)/.68,0,1);
        const count=strength>.65?2:1;
        for(let i=0;i<count;i++)this.smoke.push({x:m.x+rand(-3,3),y:m.y+rand(-3,3),vx:rand(-12,12),vy:-rand(42,76)-strength*28,r:rand(9,15)+strength*5,life:rand(.85,1.3),max:1.3,plume:true});
        this.smokeClock=.13-strength*.07;
      }
    }else this.smokeClock=Math.min(this.smokeClock,.08);
    const nb=[];
    for(const b of this.bullets){
      b.life-=dt;if(b.life<=0)continue;b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
      const hit=this.rayHit(b);if(hit){this.hitBullet(b,hit);if(window.__FNAF_V129_RICOCHET?.tryBullet(this,b,hit,"pistol")){nb.push(b)}continue}
      if(b.x<-80||b.x>2000||b.y<-80||b.y>1160)continue;nb.push(b)
    }
    this.bullets=nb;
    const nc=[];
    for(const s of this.casings){
      s.life-=dt;if(s.life<=0)continue;s.vy+=1040*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.a+=s.va*dt;
      if(s.y>1008){s.y=1008;s.vy=-Math.abs(s.vy)*(s.bounces?0.18:0.36);s.vx*=.68;s.va*=.72;s.bounces++}
      if(s.x<115){s.x=115;s.vx=Math.abs(s.vx)*.45}else if(s.x>1805){s.x=1805;s.vx=-Math.abs(s.vx)*.45}
      nc.push(s)
    }
    this.casings=nc;
    const nm=[];for(const m of this.mags){m.life-=dt;if(m.life<=0)continue;m.vy+=980*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.a+=m.va*dt;if(m.y>1008){m.y=1008;m.vy=-Math.abs(m.vy)*(m.bounces?.08:.26);m.vx*=.62;m.va*=.65;m.bounces++}nm.push(m)}this.mags=nm;
    const ns=[];for(const s of this.smoke){s.life-=dt;if(s.life<=0)continue;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=Math.exp(-dt*1.6);s.vy-=s.plume?8*dt:12*dt;s.r+=(s.plume?22:18)*dt;ns.push(s)}this.smoke=ns;
  }
  draw(now){
    const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);
    const n=Math.min(w/LOGICAL_W,h/LOGICAL_H),ox=(w-LOGICAL_W*n)/2,oy=(h-LOGICAL_H*n)/2;
    c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,LOGICAL_W,LOGICAL_H);c.clip();
    if(this.ready&&!this.ui.modal){
      window.__FNAF_GAMEFEEL?.camera.apply(c,this.game);
      this.drawProjectiles(c);
      if(this.selected&&this.ui.panel<.35){this.drawGun(c,now);if(this.ui.age<12){c.save();c.globalAlpha=Math.max(0,Math.min(1,12-this.ui.age));c.fillStyle="#d7b98f";c.textAlign="center";c.font="600 18px Montserrat";c.fillText(this.ui.lang==="tr"?"Ate\u015F etmek i\u00E7in dokun":this.ui.lang==="en"?"Tap / click to fire":"\u041A\u043B\u0438\u043A / \u0442\u0430\u043F \u2014 \u0432\u044B\u0441\u0442\u0440\u0435\u043B",960,835);c.restore()}}
      window.__FNAF_GAMEFEEL?.camera.restore(c);
      if(this.ui.panel>.035)this.drawCard(c);
    }
    c.restore();
  }
  drawGun(c,now){
    const p=this.pose(),idx=this.frameIndex(now),im=this.images[`frame_${this.reloading?0:idx}`];
    c.save();c.translate(p.gx,p.gy);c.rotate(p.angle);c.scale(p.facing,1);c.drawImage(im,-GUN_W/2,-GUN_H/2,GUN_W,GUN_H);c.restore();
    const ft=now-this.flashStart;
    if(!this.reloading&&ft>=0&&ft<.15){
      const fi=Math.min(FLASH_COUNT-1,Math.floor(ft/.15*FLASH_COUNT)),flash=this.images[`muzzle_${fi}`],m=this.muzzle(p);
      const scale=1.05+fi*.02;c.save();c.translate(m.x,m.y);c.rotate(Math.atan2(this.aimY-m.y,this.aimX-m.x));c.globalCompositeOperation="screen";c.globalAlpha=Math.max(0,1-ft/.15);c.drawImage(flash,-12,-92*scale,184*scale,184*scale);c.restore();
    }
    if(this.reloading){const t=now-this.reloadStart,mp=this.magPoint(p);if(t>.45&&t<1.08){const k=clamp((t-.45)/.47,0,1),y=mp.y+78*(1-k),x=mp.x-p.facing*8*(1-k),a=p.angle+(1-k)*.08*p.facing,mh=92,mw=mh*(this.images.magazine.width/this.images.magazine.height);c.save();c.translate(x,y);c.rotate(a);c.scale(p.facing,1);c.drawImage(this.images.magazine,-mw/2,-mh/2,mw,mh);c.restore()}}
  }
  drawProjectiles(c){
    const bullet=this.images.bullet,casing=this.images.casing;
    for(const b of this.bullets){const rs=b.ricocheted?.62:1;if(b.ricocheted)window.__FNAF_V129_RICOCHET?.drawTracer(c,b);c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));c.drawImage(bullet,-35*rs,-14*rs,70*rs,28*rs);c.restore()}
    for(const s of this.casings){c.save();c.globalAlpha=clamp(s.life/.9,0,1);c.translate(s.x,s.y);c.rotate(s.a);c.drawImage(casing,-31,-19,62,38);c.restore()}
    for(const m of this.mags){const mh=86,mw=mh*(this.images.magazine.width/this.images.magazine.height);c.save();c.globalAlpha=clamp(m.life/.3,0,1);c.translate(m.x,m.y);c.rotate(m.a);c.drawImage(this.images.magazine,-mw/2,-mh/2,mw,mh);c.restore()}
    for(const s of this.smoke){const base=s.plume?.31:.22,a=clamp(s.life/(s.max||1),0,1)*base;if(window.__FNAF_GAMEFEEL?.smoke)window.__FNAF_GAMEFEEL.smoke.draw(c,s,a,false);else{c.save();c.globalAlpha=a;c.fillStyle="#b8b6b0";c.beginPath();c.arc(s.x,s.y,s.r,0,Math.PI*2);c.fill();c.restore()}}
  }
  drawCard(c){
    const r=this.cardRect();c.save();c.fillStyle=this.selected?"rgba(121,81,40,.96)":"rgba(44,34,27,.94)";c.strokeStyle=this.selected?"#e0a55a":"#89623d";c.lineWidth=this.selected?4:2;c.beginPath();c.roundRect(r.x,r.y,r.w,r.h,18);c.fill();c.stroke();
    c.drawImage(this.images.frame_0,r.x+7,r.y+27,82,65);c.fillStyle="#f2d5ae";c.textAlign="left";c.textBaseline="middle";c.font="700 13px Montserrat";const name=this.ui.lang==="tr"?"TABANCA":this.ui.lang==="en"?"PISTOL":"ПИСТОЛЕТ";c.fillText(name,r.x+94,r.y+49);c.fillStyle="#ae8f70";c.font="600 11px Montserrat";const status=this.reloading?(this.ui.lang==="tr"?"YÜKLE":this.ui.lang==="en"?"RELOAD":"ПЕРЕЗАР."):`${this.ammo}/${MAX_AMMO}`;c.fillText(status,r.x+94,r.y+81);c.restore();
  }
  loop(ms){const now=ms/1000,dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;if(this.ready&&!window.__FNAF_PLATFORM_PAUSED)this.update(dt,now);const needs=(this.selected||this.ui.panel>.015||this.bullets.length>0||this.casings.length>0||this.mags.length>0||this.smoke.length>0);if(needs||!this.__v202IdleCleared){this.draw(now);this.__v202IdleCleared=!needs}requestAnimationFrame(t=>this.loop(t))}
}

function boot(){
  if(window.__FNAF_GAME&&window.__FNAF_UI&&document.getElementById("game")){
    window.__FNAF_PISTOL=new PistolSystem(window.__FNAF_GAME,window.__FNAF_UI,document.getElementById("game"));
    document.documentElement.dataset.pistol="ready";
  }else setTimeout(boot,30);
}
boot();
})();

;
