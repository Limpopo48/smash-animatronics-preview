// awp.js
(()=>{
"use strict";
const LOGICAL_W=1920, LOGICAL_H=1080;
const ASSET_BASE="assets/weapons/awp/";
const FRAME_COUNT=6, FLASH_COUNT=6;
const SHOT_INTERVAL=.82;
const BULLET_SPEED=3650;
const BODY_DAMAGE=28, HEAD_DAMAGE=60;
const BULLET_LIFE=.8;
const GUN_W=490, GUN_H=163;
const MAX_AMMO=5;
const RELOAD_TIME=1.55;
const CARD={x:440,yOffset:20,w:196,h:150};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const HUB=window.__FNAF_WEAPON_HUB||(window.__FNAF_WEAPON_HUB={systems:{},register(name,sys){this.systems[name]=sys},select(name){for(const [k,v] of Object.entries(this.systems))v.selected=(k===name);window.__FNAF_ACTIVE_WEAPON=name||null},toggle(name){this.select(window.__FNAF_ACTIVE_WEAPON===name?null:name)}});

class AWPSystem{
  constructor(game,ui,canvas){
    this.game=game;this.ui=ui;this.canvas=canvas;
    this.selected=false;this.aimX=960;this.aimY=520;this.pointerDown=false;this.pointerId=null;
    this.mode='single';this.zoom=8;this.ammoSingle=5;this.ammoSemi=15;this.scopeKick=0;this.scopeCanvas=document.createElement('canvas');this.scopeCanvas.width=960;this.scopeCanvas.height=540;this.scopeCtx=this.scopeCanvas.getContext('2d',{alpha:false});this.scopeAt=-99;this.lastShot=-99;this.animStart=-99;this.flashStart=-99;this.recoil=0;this.heat=0;
    this.ammo=MAX_AMMO;this.reloading=false;this.reloadStart=-99;this.reloadOldDropped=false;
    this.bullets=[];this.casings=[];this.mags=[];this.smoke=[];this.images={};this.ready=false;
    this.audioPool=[];this.semiPool=[];this.audioIndex=0;this.semiIndex=0;this.reloadAudio=null;
    this.overlay=document.createElement("canvas");this.overlay.id="awp-overlay";
    Object.assign(this.overlay.style,{position:"fixed",inset:"0",width:"100%",height:"100%",pointerEvents:"none",zIndex:"6"});
    document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext("2d");
    this.resize();addEventListener("resize",()=>this.resize());HUB.register("awp",this);this.prepareOnSelect=true;this.bind();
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
    for(let i=0;i<5;i++){const a=GameSound.media("assets/audio/awp_shot.mp3");a.preload='auto';a.volume=.72;this.audioPool.push(a)}
    for(let i=0;i<3;i++){const a=GameSound.media("assets/audio/v210/g3sg1.mp3");a.preload='auto';a.volume=.62;this.semiPool.push(a)}
    this.reloadAudio=GameSound.media("assets/audio/rifle_reload.webm");this.reloadAudio.preload='auto';this.reloadAudio.volume=.78;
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
      if(this.inCard(p.x,p.y)){ev.preventDefault();ev.stopImmediatePropagation();HUB.toggle("awp");this.ui.panelOpen=false;this.canvas.style.cursor=this.selected?"crosshair":"default";this.pointerDown=false;return}
      if(this.ui.panel>.35)return;
      if(this.selected&&this.scopeButtonAt(p.x,p.y)){ev.preventDefault();ev.stopImmediatePropagation();this.scopeButton(this.scopeButtonAt(p.x,p.y));return}
      const uiHit=this.ui.hit(p.x,p.y);if(!this.selected||uiHit)return;
      ev.preventDefault();ev.stopImmediatePropagation();this.pointerDown=true;this.pointerId=ev.pointerId;try{c.setPointerCapture?.(ev.pointerId)}catch{};this.fire(window.__FNAF_TIME_V197?.seconds?.()??performance.now()/1000);
    },true);
    c.addEventListener("pointermove",ev=>{const p=this.mapPointer(ev);this.aimX=p.x;this.aimY=p.y;if(this.selected&&!this.ui.hit(p.x,p.y)){this.canvas.style.cursor="crosshair";ev.stopImmediatePropagation();if(this.pointerDown&&ev.pointerId===this.pointerId)ev.preventDefault()}},true);
    const release=ev=>{if(!this.pointerDown)return;if(this.pointerId!==null&&ev?.pointerId!==undefined&&ev.pointerId!==this.pointerId)return;ev?.preventDefault?.();ev?.stopImmediatePropagation?.();this.pointerDown=false;this.pointerId=null};
    c.addEventListener("pointerup",release,true);c.addEventListener("pointercancel",release,true);
    addEventListener("pointerup",release,true);addEventListener("pointercancel",release,true);
    c.addEventListener("lostpointercapture",ev=>{if(this.pointerDown&&ev.pointerId===this.pointerId)this.pointerId=null},true);
    addEventListener("blur",()=>{this.pointerDown=false;this.pointerId=null},true);document.addEventListener("visibilitychange",()=>{if(document.hidden){this.pointerDown=false;this.pointerId=null}});
    addEventListener("keydown",ev=>{if(ev.code==="Digit3"){HUB.toggle("awp");this.ui.panelOpen=false}
      if(this.selected&&!ev.repeat&&ev.code==="KeyZ")this.scopeButton('zoom');
      if(this.selected&&!ev.repeat&&ev.code==="KeyX")this.scopeButton('mode');});
  }
  scopeButtonAt(x,y){
    for(const b of [{id:'zoom8',x:118},{id:'zoom15',x:262},{id:'single',x:1610},{id:'burst',x:1772}])
      if(Math.hypot(x-b.x,y-900)<57)return b.id;
    return null;
  }
  scopeButton(action){
    if(action==='zoom')action=this.zoom===8?'zoom15':'zoom8';
    if(action==='mode')action=this.mode==='single'?'burst':'single';
    if(action==='zoom8'||action==='zoom15'){
      this.zoom=action==='zoom8'?8:15;
      window.__FNAF_AUDIO_V209?.play?.('javelinZoom');
    }else if(action==='single'||action==='burst'){
      const mode=action==='burst'?'semi':'single';
      if(this.mode!==mode){
        this.mode=mode;this.pointerDown=false;this.ammo=mode==='single'?this.ammoSingle:this.ammoSemi;
        this.reloading=false;this.reloadStart=-99;this.__v215BurstRemaining=0;
        this.__v215BurstHeld=false;
      }
    }
  }
  drawScope(c,now){
    // v2.15: the optical frame is a crop of the real composed scene, never
    // a second low-resolution render which loses the outer character layers.
    const snapshot=window.__FNAF_SCOPE_V215?.capture(this.canvas,now);
    if(snapshot)this.scopeCanvas=snapshot;
    const x=clamp(this.aimX,315,LOGICAL_W-315),y=clamp(this.aimY,305,LOGICAL_H-315)-this.scopeKick*14;
    const radius=250,zoom=this.zoom===15?2.35:1.62,src=this.scopeCanvas,scale=src.width/LOGICAL_W;
    c.save();c.fillStyle='rgba(0,0,0,.79)';c.fillRect(0,0,LOGICAL_W,LOGICAL_H);c.restore();
    const w=(radius*2-38)/zoom*scale;
    const sx=clamp(this.aimX*scale-w/2,0,Math.max(0,src.width-w));
    const sy=clamp(this.aimY*scale-w/2,0,Math.max(0,src.height-w));
    c.save();c.beginPath();c.arc(x,y,radius-19,0,Math.PI*2);c.clip();
    c.fillStyle='#080c0a';c.fillRect(x-radius,y-radius,radius*2,radius*2);
    c.drawImage(src,sx,sy,w,w,x-radius+19,y-radius+19,radius*2-38,radius*2-38);c.restore();
    c.save();c.strokeStyle='#535b5d';c.lineWidth=16;c.beginPath();c.arc(x,y,radius-9,0,Math.PI*2);c.stroke();
    c.strokeStyle='#b48a45';c.lineWidth=2;c.beginPath();c.arc(x,y,radius-28,0,Math.PI*2);c.stroke();
    c.strokeStyle='#111';c.lineWidth=2;c.beginPath();c.moveTo(x-radius+38,y);c.lineTo(x-18,y);c.moveTo(x+18,y);c.lineTo(x+radius-38,y);c.moveTo(x,y-radius+38);c.lineTo(x,y-18);c.moveTo(x,y+18);c.lineTo(x,y+radius-38);c.stroke();
    c.fillStyle='#d94028';c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();c.font='800 18px Montserrat';c.fillStyle='#f5d184';c.fillText('x'+this.zoom,x-radius+43,y+radius-54);c.restore();
    // Optic HUD is drawn on the shared topmost v2.20 canvas; never duplicate it here.
  }
  pose(){
    const facing=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??(this.aimX>=960?1:-1);
    const gx=385; // fixed left mount, below optic buttons
    const gy=992;
    let angle=0;
    for(let i=0;i<3;i++){
      const tmp={facing,gx,gy,angle},m=this.localToWorld(tmp,210,-12);
      const theta=Math.atan2(this.aimY-m.y,this.aimX-m.x);let a=facing===1?theta:theta-Math.PI;
      while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;angle=clamp(a,-.10,.10);
    }
    angle=window.__FNAF_AIM?.angle(this,angle,.10)??angle;
    return{facing:1,gx:gx-4*this.recoil,gy:gy+2*this.recoil,angle:0};
  }
  localToWorld(p,lx,ly){const x=lx*p.facing,y=ly,ca=Math.cos(p.angle),sa=Math.sin(p.angle);return{x:p.gx+x*ca-y*sa,y:p.gy+x*sa+y*ca}}
  muzzle(p){return this.localToWorld(p,210,-12)}
  eject(p){return this.localToWorld(p,-71,-23)}
  magPoint(p){return this.localToWorld(p,-68,13)}
  frameIndex(now){const t=now-this.animStart;if(t<0||t>.34)return 0;const stops=[.035,.09,.17,.245,.3,.34];for(let i=0;i<stops.length;i++)if(t<=stops[i])return i;return 0}
  playShot(){const pool=this.mode==='semi'?this.semiPool:this.audioPool;const idx=this.mode==='semi'?this.semiIndex++:this.audioIndex++;const a=pool[idx%pool.length];try{a.pause();a.currentTime=0;a.play().catch(()=>{})}catch{}}
  playReload(){try{this.reloadAudio.pause();this.reloadAudio.currentTime=0;this.reloadAudio.play().catch(()=>{})}catch{}}
  startReload(now){if(this.reloading||this.ammo>0)return;this.reloading=true;this.reloadMode=this.mode;this.reloadStart=now;this.reloadOldDropped=false;this.pointerDown=false;this.playReload()}
  fire(now){
    if(!this.ready||this.reloading||this.ui.modal||this.game.dead||this.game.__deathSequence)return;
    if(this.ammo<=0){this.startReload(now);return}
    if(now-this.lastShot<(this.mode==='semi'?.45:SHOT_INTERVAL))return;
    this.lastShot=now;this.animStart=now;this.flashStart=now;this.recoil=this.mode==='semi'?.85:1;this.scopeKick=Math.min(1.8,this.scopeKick+(this.mode==='semi'?.62:.96));this.heat=clamp(this.heat+.2,0,1);this.ammo--;
    const p=this.pose(),m=this.muzzle(p),dx=this.aimX-m.x,dy=this.aimY-m.y,len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len;
    const spread=rand(-.0022,.0022)*(1+this.heat*.18),cs=Math.cos(spread),sn=Math.sin(spread),vx=(ux*cs-uy*sn)*BULLET_SPEED,vy=(ux*sn+uy*cs)*BULLET_SPEED;
    this.bullets.push({x:m.x,y:m.y,px:m.x,py:m.y,vx,vy,a:Math.atan2(vy,vx),life:BULLET_LIFE,damageScale:this.mode==='semi'?.66:1});
    const ej=this.eject(p),normal={x:-uy,y:ux};
    this.casings.push({x:ej.x,y:ej.y,vx:normal.x*rand(120,185)-ux*55,vy:normal.y*rand(95,165)-rand(210,315),a:p.angle+rand(-.65,.65),va:rand(-10,12),life:8.8,bounces:0});
    for(let i=0;i<3;i++)this.smoke.push({x:m.x+rand(-4,4),y:m.y+rand(-4,4),vx:rand(-16,18)+ux*rand(20,48),vy:-rand(42,78),r:rand(12,20),life:rand(.9,1.35),max:1.35,seed:rand(0,1000)});
    window.__FNAF_GAMEFEEL?.kick(this.game,5.1,1.35);
    this.playShot();if(this.mode==='single')this.ammoSingle=this.ammo;else this.ammoSemi=this.ammo;if(this.ammo<=0)this.startReload(now+.08);
  }
  rayHit(b){const swept=window.__FNAF_HIT_V206?.cast(this.game,b.px,b.py,b.x,b.y);if(swept)return swept;let best=null;try{this.game.world.rayCast({x:b.px/100,y:b.py/100},{x:b.x/100,y:b.y/100},(fixture,point,normal,fraction)=>{const body=fixture.getBody(),id=body.getUserData?.();if(id&&this.game.bodies[id]===body){best={id,body,point,normal,fraction};return fraction}return-1})}catch{}return best}
  hitBullet(b,hit){const x=hit.point.x*100,y=hit.point.y*100,isHead=/^head(?:#\d+)?$/.test(String(hit.id)),damage=(isHead?HEAD_DAMAGE:BODY_DAMAGE)*(b.damageScale||1);const speed=Math.hypot(b.vx,b.vy),ux=b.vx/speed,uy=b.vy/speed;this.game.hit(hit.id,damage,x,y,{noImpulse:true,speed:isHead?13.6:11.2,weapon:"awp"});const mass=hit.body.getMass(),imp=isHead?2.4:1.72;hit.body.applyLinearImpulse({x:ux*mass*imp,y:uy*mass*imp},{x:hit.point.x,y:hit.point.y},true);const slotSuffix=String(hit.id).match(/(#\d+)$/)?.[1]||'';const torso=this.game.bodies?.['torso'+slotSuffix];torso?.applyLinearImpulse({x:ux*1.25,y:uy*1.25},torso.getWorldCenter(),true)}
  updateReload(now){
    if(!this.reloading)return;const t=now-this.reloadStart,p=this.pose(),mp=this.magPoint(p);
    if(t>=.16&&!this.reloadOldDropped){this.reloadOldDropped=true;this.mags.push({x:mp.x,y:mp.y,vx:rand(-38,38)-p.facing*26,vy:rand(-70,-18),a:p.angle+.25*p.facing,va:rand(-4,4),life:2.4,bounces:0,old:true})}
    if(t>=RELOAD_TIME){this.reloading=false;this.ammo=this.reloadMode==='semi'?15:MAX_AMMO;if(this.reloadMode==='semi')this.ammoSemi=15;else this.ammoSingle=MAX_AMMO;this.reloadStart=-99;this.reloadOldDropped=false}
  }
  update(dt,now){
    this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*16));this.scopeKick*=Math.exp(-dt*7.5);this.heat=Math.max(0,this.heat-dt*.22);this.updateReload(now);
    if(this.pointerDown&&!this.reloading&&now-this.lastShot>=(this.mode==='semi'?.45:SHOT_INTERVAL))this.fire(now);
    const nb=[];for(const b of this.bullets){b.life-=dt;if(b.life<=0)continue;b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;const hit=this.rayHit(b);if(hit){this.hitBullet(b,hit);if(window.__FNAF_V129_RICOCHET?.tryBullet(this,b,hit,"awp")){nb.push(b)}continue}if(b.x<-100||b.x>2020||b.y<-100||b.y>1180)continue;nb.push(b)}this.bullets=nb;
    const nc=[];for(const s of this.casings){s.life-=dt;if(s.life<=0)continue;s.vy+=980*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.a+=s.va*dt;if(s.y>1008){s.y=1008;s.vy=-Math.abs(s.vy)*(s.bounces?.12:.3);s.vx*=.68;s.va*=.72;s.bounces++}nc.push(s)}this.casings=nc;
    const nm=[];for(const m of this.mags){m.life-=dt;if(m.life<=0)continue;m.vy+=920*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.a+=m.va*dt;if(m.y>1008){m.y=1008;m.vy=-Math.abs(m.vy)*(m.bounces?.06:.22);m.vx*=.6;m.va*=.64;m.bounces++}nm.push(m)}this.mags=nm;
    const ns=[];for(const s of this.smoke){s.life-=dt;if(s.life<=0)continue;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=Math.exp(-dt*1.8);s.vy-=9*dt;s.r+=20*dt;ns.push(s)}this.smoke=ns.slice(-90);
  }
  draw(now){
    const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);const n=Math.min(w/LOGICAL_W,h/LOGICAL_H),ox=(w-LOGICAL_W*n)/2,oy=(h-LOGICAL_H*n)/2;c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,LOGICAL_W,LOGICAL_H);c.clip();
    if(this.ready&&!this.ui.modal){window.__FNAF_GAMEFEEL?.camera.apply(c,this.game);this.drawProjectiles(c);window.__FNAF_GAMEFEEL?.camera.restore(c);if(this.selected&&this.ui.panel<.35){this.drawScope(c,now);this.drawGun(c,now)}if(this.ui.panel>.035)this.drawCard(c)}c.restore();
  }
  drawGun(c,now){
    const p=this.pose();let im,idx=this.frameIndex(now);
    if(this.reloading)im=this.images.empty; else im=this.images[`frame_${idx}`]||this.images.frame_0;
    c.save();c.translate(p.gx,p.gy);c.rotate(p.angle);c.scale(p.facing,1);c.drawImage(im,-GUN_W/2,-GUN_H/2,GUN_W,GUN_H);c.restore();
    const ft=now-this.flashStart;if(!this.reloading&&ft>=0&&ft<.095){const fi=Math.min(FLASH_COUNT-1,Math.floor(ft/.095*FLASH_COUNT)),flash=this.images[`muzzle_${fi}`],m=this.muzzle(p);c.save();c.translate(m.x,m.y);c.rotate(Math.atan2(this.aimY-m.y,this.aimX-m.x));c.globalCompositeOperation="screen";c.globalAlpha=Math.max(0,1-ft/.095);{const anchor=[[0.377, 0.481], [0.357, 0.486], [0.357, 0.49], [0.357, 0.49], [0.357, 0.495], [0.357, 0.493]][fi],fw=250,fh=175;c.drawImage(flash,-anchor[0]*fw,-anchor[1]*fh,fw,fh)};c.restore()}
    if(this.reloading){const t=now-this.reloadStart,mp=this.magPoint(p);if(t>.44&&t<1.18){const k=clamp((t-.44)/.48,0,1),y=mp.y+120*(1-k),x=mp.x-p.facing*24*(1-k),a=p.angle+(1-k)*.2*p.facing;c.save();c.translate(x,y);c.rotate(a);c.scale(p.facing,1);c.drawImage(this.images.magazine,-27,-52,54,104);c.restore()}}
  }
  drawProjectiles(c){
    for(const b of this.bullets){const rs=b.ricocheted?.62:1;if(b.ricocheted)window.__FNAF_V129_RICOCHET?.drawTracer(c,b);c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));c.drawImage(this.images.bullet,-62*rs,-14*rs,124*rs,28*rs);c.restore()}
    for(const s of this.casings){c.save();c.globalAlpha=clamp(s.life/.9,0,1);c.translate(s.x,s.y);c.rotate(s.a);c.drawImage(this.images.casing,-39,-18,78,36);c.restore()}
    for(const m of this.mags){c.save();c.globalAlpha=clamp(m.life/.3,0,1);c.translate(m.x,m.y);c.rotate(m.a);c.drawImage(this.images.magazine,-24,-46,48,92);c.restore()}
    for(const s of this.smoke){const a=clamp(s.life/(s.max||1),0,1)*.28;if(window.__FNAF_GAMEFEEL?.smoke)window.__FNAF_GAMEFEEL.smoke.draw(c,s,a,false);else{c.save();c.globalAlpha=a;c.fillStyle="#b8b6b0";c.beginPath();c.arc(s.x,s.y,s.r,0,Math.PI*2);c.fill();c.restore()}}
  }
  drawCard(c){
    const r=this.cardRect();c.save();c.fillStyle=this.selected?"rgba(121,81,40,.96)":"rgba(44,34,27,.94)";c.strokeStyle=this.selected?"#e0a55a":"#89623d";c.lineWidth=this.selected?4:2;c.beginPath();c.roundRect(r.x,r.y,r.w,r.h,18);c.fill();c.stroke();c.drawImage(this.images.frame_0,r.x+7,r.y+38,82,30);c.fillStyle="#f2d5ae";c.textAlign="left";c.textBaseline="middle";c.font="700 13px Montserrat";c.fillText("AWP",r.x+94,r.y+49);c.fillStyle="#ae8f70";c.font="600 11px Montserrat";const msg=this.reloading?(this.ui.lang==="tr"?"YÜKLE":this.ui.lang==="en"?"RELOAD":"ПЕРЕЗАР."):`${this.ammo}/${this.mode==='semi'?15:MAX_AMMO}`;c.fillText(msg,r.x+94,r.y+81);c.restore();
  }
  loop(ms){const now=ms/1000,dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;if(this.ready&&!window.__FNAF_PLATFORM_PAUSED)this.update(dt,now);const needs=(this.selected||this.ui.panel>.015||this.bullets.length>0||this.casings.length>0||this.mags.length>0||this.smoke.length>0);if(needs||!this.__v202IdleCleared){this.draw(now);this.__v202IdleCleared=!needs}requestAnimationFrame(t=>this.loop(t))}
}
function boot(){if(window.__FNAF_GAME&&window.__FNAF_UI&&document.getElementById("game")){window.__FNAF_AWP=new AWPSystem(window.__FNAF_GAME,window.__FNAF_UI,document.getElementById("game"));document.documentElement.dataset.awp="ready"}else setTimeout(boot,30)}
boot();
})();

;
