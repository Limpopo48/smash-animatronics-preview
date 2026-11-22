// weapons_v143.js
(()=>{
'use strict';
const W=1920,H=1080,BASE='assets/weapons/v143/';
const HUB=window.__FNAF_WEAPON_HUB;if(!HUB)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;
const img=src=>new Promise((res,rej)=>{const im=new Image;im.onload=()=>res(im);im.onerror=()=>rej(new Error('Asset '+src));im.src=src});
function mapPointer(canvas,ev){const r=canvas.getBoundingClientRect(),n=Math.min(r.width/W,r.height/H)||1;return{x:(ev.clientX-r.left-(r.width-W*n)/2)/n,y:(ev.clientY-r.top-(r.height-H*n)/2)/n}}
function rayHit(game,x1,y1,x2,y2){const swept=window.__FNAF_HIT_V206?.cast(game,x1,y1,x2,y2);if(swept)return swept;let best=null;try{game.world.rayCast({x:x1/100,y:y1/100},{x:x2/100,y:y2/100},(fixture,point,normal,fraction)=>{const body=fixture.getBody(),id=body.getUserData?.();if(id&&game.bodies?.[id]===body){best={id,body,point,normal,fraction};return fraction}return-1})}catch{}return best}
function safeLocal(body,point){try{return body.getLocalPoint(point)}catch{return null}}
function bodyPoint(body,local){try{const p=body.getWorldPoint(local);return{x:p.x*100,y:p.y*100,raw:p}}catch{return null}}
function ac(){try{return window.__FNAF_V143_AC||(window.__FNAF_V143_AC=new (window.AudioContext||window.webkitAudioContext)())}catch{return null}}
function tone(freq=180,dur=.08,gain=.035,type='square',end=.6){if(window.__FNAF_SUPPRESS_WEAPON_SYNTH)return;const c=ac();if(!c)return;try{c.resume?.();const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(25,freq*end),t+dur);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(GameSound.output(c));o.start(t);o.stop(t+dur+.03)}catch{}}
function noise(dur=.12,gain=.04,freq=900,type='bandpass'){if(window.__FNAF_SUPPRESS_WEAPON_SYNTH)return;const c=ac();if(!c)return;try{c.resume?.();const len=Math.max(1,Math.floor(c.sampleRate*dur)),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf;f.type=type;f.frequency.value=freq;f.Q.value=.6;g.gain.setValueAtTime(gain,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+dur);s.connect(f).connect(g).connect(GameSound.output(c));s.start()}catch{}}
function explosionSound(){tone(78,.42,.11,'sine',.42);noise(.38,.095,330,'lowpass')}


// v2.04: explicit visual lifetimes. Unknown weapons conservatively keep their original draw path.
const V204_VISUAL_FIELDS={balloon:["shots", "balloons", "pops"],gas:["shells", "clouds", "particles"],airstrike:["bombs", "trails", "blasts"]};
function v204HasVisuals(weapon){const fields=V204_VISUAL_FIELDS[weapon.name];if(!fields)return true;return fields.some(key=>{const obj=weapon[key];return obj instanceof Map||obj instanceof Set?obj.size>0:Array.isArray(obj)?obj.length>0:obj!=null&&typeof obj==='object'});}

class OverlayWeapon{
 constructor(name,game,ui,canvas,z=10){this.name=name;this.game=game;this.ui=ui;this.canvas=canvas;this.selected=false;this.pointerDown=false;this.pointerId=null;this.aimX=960;this.aimY=520;this.images={};this.ready=false;this.prev=performance.now();this.overlay=document.createElement('canvas');this.overlay.id=`weapon-${name}-v143`;Object.assign(this.overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:String(z)});document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext('2d');this.resize();addEventListener('resize',()=>this.resize());HUB.register(name,this);this.bind();requestAnimationFrame(t=>this.loop(t))}
 resize(){this.overlay.width=this.canvas.width||innerWidth;this.overlay.height=this.canvas.height||innerHeight}
 pointer(ev){return mapPointer(this.canvas,ev)}
 overUI(p){return this.ui.panel>.35||!!this.ui.modal||!!this.ui.hit?.(p.x,p.y)}
 pose(distance=350,yBase=590,maxAngle=.42){const facing=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??(this.aimX>=960?1:-1),gx=clamp(this.aimX-facing*distance,240,1680),gy=clamp(yBase+(this.aimY-520)*.43,245,840);let angle=0;for(let i=0;i<3;i++){const m=this.local({facing,gx,gy,angle},245,0),th=Math.atan2(this.aimY-m.y,this.aimX-m.x);let a=facing===1?th:th-Math.PI;while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;angle=clamp(a,-maxAngle,maxAngle)}angle=window.__FNAF_AIM?.angle(this,angle,maxAngle)??angle;return{facing,gx,gy,angle:0}}
 local(p,lx,ly){const x=lx*p.facing,y=ly,ca=Math.cos(p.angle),sa=Math.sin(p.angle);return{x:p.gx+x*ca-y*sa,y:p.gy+x*sa+y*ca}}
 bind(){const c=this.canvas;c.addEventListener('pointerdown',ev=>{if(ev.button>0||window.__FNAF_PLATFORM_PAUSED||!this.selected)return;const p=this.pointer(ev);this.aimX=p.x;this.aimY=p.y;if(this.overUI(p))return;ev.preventDefault();ev.stopImmediatePropagation();this.pointerDown=true;this.pointerId=ev.pointerId;try{c.setPointerCapture?.(ev.pointerId)}catch{}this.onDown(performance.now()/1000,p)},true);c.addEventListener('pointermove',ev=>{const p=this.pointer(ev);this.aimX=p.x;this.aimY=p.y;if(!this.selected||this.overUI(p))return;if(this.pointerDown&&ev.pointerId===this.pointerId){ev.preventDefault();ev.stopImmediatePropagation();this.onMove?.(performance.now()/1000,p)}},true);const up=ev=>{if(!this.selected||!this.pointerDown||(this.pointerId!==null&&ev.pointerId!==this.pointerId))return;ev.preventDefault();ev.stopImmediatePropagation();this.pointerDown=false;this.pointerId=null;this.onUp(performance.now()/1000)};c.addEventListener('pointerup',up,true);c.addEventListener('pointercancel',up,true);c.addEventListener('lostpointercapture',()=>{if(this.pointerDown){this.pointerDown=false;this.pointerId=null;this.onUp(performance.now()/1000)}},true)}
 beginDraw(){const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);const n=Math.min(w/W,h/H),ox=(w-W*n)/2,oy=(h-H*n)/2;c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,W,H);c.clip();window.__FNAF_GAMEFEEL?.camera.apply(c,this.game);return c}
 endDraw(c){window.__FNAF_GAMEFEEL?.camera.restore(c);c.restore()}
 drawSprite(c,im,p,w,recoil=0,rot=0){if(!im)return;const h=w*(im.height/im.width);c.save();c.translate(p.gx-p.facing*recoil,p.gy);c.rotate(p.angle+rot);c.scale(p.facing,1);c.drawImage(im,-w/2,-h/2,w,h);c.restore()}
 onDown(){}onUp(){}onReset(){}
 loop(ms){const now=ms/1000,dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;
  // Keep the existing simulation running even while this overlay is visually idle.
  if(this.ready&&!window.__FNAF_PLATFORM_PAUSED)this.update(dt,now);
  const idle=!this.selected&&!this.pointerDown&&!v204HasVisuals(this);
  if(idle){
    // Clear the previous nonempty frame exactly once; do not leave ghost effects.
    if(!this._v204CanvasEmpty){this.ctx.clearRect(0,0,this.overlay.width,this.overlay.height);this._v204CanvasEmpty=true}
  }else{this._v204CanvasEmpty=false;this.draw(now)}
  requestAnimationFrame(t=>this.loop(t))}
}

class BalloonGun extends OverlayWeapon{
 constructor(game,ui,canvas){super('balloon',game,ui,canvas,10);this.shots=[];this.balloons=[];this.pops=[];this.recoil=0;this.lastFire=-99;this.load()}
 async load(){const [gun,balloon]=await Promise.all([img(BASE+'balloon_gun.webp'),img(BASE+'balloon.webp')]);Object.assign(this.images,{gun,balloon});this.ready=true}
 onDown(now){if(now-this.lastFire<.34)return;this.lastFire=now;this.recoil=1;const p=this.pose(315,600,.42),m=this.local(p,185,-6),dx=this.aimX-m.x,dy=this.aimY-m.y,L=Math.max(1,Math.hypot(dx,dy));this.shots.push({x:m.x,y:m.y,px:m.x,py:m.y,vx:dx/L*1250,vy:dy/L*1250,life:1.6,a:Math.atan2(dy,dx),hue:Math.floor(rand(0,360))});tone(240,.08,.035,'square',1.45);noise(.05,.028,1300);this.game.shake=Math.max(this.game.shake||0,.9)}
 attach(s,h){if(this.balloons.length>=12)this.popBalloon(this.balloons.shift());const local=safeLocal(h.body,h.point);if(!local)return;const hue=s.hue;this.balloons.push({body:h.body,id:h.id,local,hue,age:0,life:14,scale:.32,sway:rand(0,TAU),string:rand(100,145)});tone(420,.07,.024,'sine',1.3);try{this.game.hit(h.id,.65,h.point.x*100,h.point.y*100,{noImpulse:true,speed:1.2,weapon:'balloon'})}catch{}}
 popBalloon(b){if(!b)return;const wp=bodyPoint(b.body,b.local);const x=wp?.x??960,y=(wp?.y??500)-b.string*b.scale;for(let i=0;i<18;i++){const a=rand(0,TAU),sp=rand(55,260);this.pops.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:rand(.25,.55),max:.55,hue:b.hue,r:rand(1.5,3.2)})}tone(520,.055,.034,'square',.58)}
 update(dt){this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*22));const shots=[];for(const s of this.shots){s.life-=dt;if(s.life<=0)continue;s.px=s.x;s.py=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;s.a=Math.atan2(s.vy,s.vx);const h=rayHit(this.game,s.px,s.py,s.x,s.y);if(h){this.attach(s,h);continue}if(s.x<-60||s.x>1980||s.y<-80||s.y>1120)continue;shots.push(s)}this.shots=shots;const keep=[];for(const b of this.balloons){b.age+=dt;b.life-=dt;b.sway+=dt*(1.4+((b.hue%80)/150));b.scale+=(1-b.scale)*(1-Math.exp(-dt*4.2));const wp=bodyPoint(b.body,b.local);if(!wp||b.life<=0){this.popBalloon(b);continue}const core=window.__FNAF_PHYSICS_V170?.core;if(core?.isEnabled?.()){const force=core.balloonForce()*b.scale;core.continuousImpulse(b.body,wp.raw,{x:Math.sin(b.sway)*.055,y:-1},force,dt,'balloon-lift')}else{const lift=(11.5+7.5*b.scale)*Math.max(.2,b.body.getMass())*dt;try{b.body.applyLinearImpulse({x:Math.sin(b.sway)*lift*.075,y:-lift},wp.raw,true);b.body.applyAngularImpulse(Math.sin(b.sway*.8)*.013*Math.max(.2,b.body.getMass())*dt,true)}catch{}}keep.push(b)}this.balloons=keep;for(const p of this.pops){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*dt;p.vx*=Math.exp(-dt*2.2)}this.pops=this.pops.filter(p=>p.life>0).slice(-300)}
 draw(now){const c=this.beginDraw();if(this.ready){for(const s of this.shots){c.save();c.translate(s.x,s.y);c.rotate(s.a+Math.PI/2);c.filter=`hue-rotate(${s.hue}deg)`;c.drawImage(this.images.balloon,-36,-58,72,92);c.restore()}const balloonDraw=[];for(const b of this.balloons){const wp=bodyPoint(b.body,b.local);if(!wp)continue;const bx=wp.x+Math.sin(b.sway)*18*b.scale,by=wp.y-b.string*b.scale-38*b.scale;balloonDraw.push({b,wp,bx,by})}/* v1.86: every rope stays behind every balloon, so later ropes never cut across balloon faces. */for(const q of balloonDraw){const{b,wp,bx,by}=q;c.save();c.strokeStyle='rgba(245,232,205,.72)';c.lineWidth=2;c.beginPath();c.moveTo(wp.x,wp.y);c.quadraticCurveTo((wp.x+bx)/2+Math.sin(b.sway)*12,(wp.y+by)/2,bx,by+28*b.scale);c.stroke();c.restore()}balloonDraw.sort((a,b)=>a.by-b.by);for(const q of balloonDraw){const{b,bx,by}=q;c.save();c.translate(bx,by);c.filter=`hue-rotate(${b.hue}deg) saturate(1.1)`;const w=148*b.scale,h=w*(this.images.balloon.height/this.images.balloon.width);c.drawImage(this.images.balloon,-w/2,-h*.72,w,h);c.restore()}for(const p of this.pops){c.save();c.globalAlpha=clamp(p.life/p.max,0,1);c.fillStyle=`hsl(${p.hue} 90% 58%)`;c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill();c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const p=this.pose(315,600,.42);this.drawSprite(c,this.images.gun,p,365,this.recoil*13)}}this.endDraw(c)}
 onReset(){for(const b of this.balloons)this.popBalloon(b);this.shots.length=0;this.balloons.length=0;this.pops.length=0}
}

class ToxicGasLauncher extends OverlayWeapon{
 constructor(game,ui,canvas){super('gas',game,ui,canvas,10);this.shells=[];this.clouds=[];this.particles=[];this.recoil=0;this.ammo=3;this.reloading=false;this.reloadStart=-99;this.reloadTime=2.15;this.lastFire=-99;this._reloadEpoch=0;this._reloadTimer=null;this.load()}
 async load(){const [g3,g2,g1,g0,canister]=await Promise.all([img(BASE+'gas_launcher_3.webp'),img(BASE+'gas_launcher_2.webp'),img(BASE+'gas_launcher_1.webp'),img(BASE+'gas_launcher_0.webp'),img(BASE+'gas_canister.webp')]);Object.assign(this.images,{g3,g2,g1,g0,canister});this.gasTex=[this.makeGasTex('#c8ff52','#4c792d'),this.makeGasTex('#9ae83c','#365f24'),this.makeGasTex('#e2ff67','#5a742a')];this.ready=true}
 makeGasTex(inner,outer){const cv=document.createElement('canvas');cv.width=128;cv.height=96;const x=cv.getContext('2d');x.clearRect(0,0,128,96);for(let i=0;i<7;i++){const px=64+rand(-25,25),py=48+rand(-15,15),r=rand(26,52),g=x.createRadialGradient(px-r*.15,py-r*.12,2,px,py,r);g.addColorStop(0,inner+'dd');g.addColorStop(.52,outer+'9a');g.addColorStop(1,outer+'00');x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,TAU);x.fill()}return cv}
 currentGun(){return this.images['g'+clamp(this.ammo,0,3)]}
 onDown(now){if(this.reloading||now-this.lastFire<.38)return;if(this.ammo<=0){this.startReload(now);return}this.fire(now)}
 fire(now){this.lastFire=now;this.ammo--;this.recoil=1;const p=this.pose(372,600,.40),m=this.local(p,151,-6),dx=this.aimX-m.x,dy=this.aimY-m.y,L=Math.max(1,Math.hypot(dx,dy));const flight=clamp(L/900,.22,1.25),vx=dx/flight,vy=dy/flight-305*flight;this.shells.push({x:m.x,y:m.y,px:m.x,py:m.y,vx,vy,a:Math.atan2(vy,vx)-2.55,age:0,life:5});tone(125,.11,.052,'sawtooth',.52);noise(.1,.045,720);this.game.shake=Math.max(this.game.shake||0,1.4);if(this.ammo<=0)this.startReload(now+.25)}
 startReload(now){
  if(this.reloading)return;
  this.reloading=true;this.reloadStart=now;
  // A previous loading timer must never finish a replacement reload after Reset.
  const token=this._reloadEpoch=(this._reloadEpoch||0)+1;
  if(this._reloadTimer!=null)clearTimeout(this._reloadTimer);
  this._reloadTimer=setTimeout(()=>{
   if(token!==this._reloadEpoch)return;
   this._reloadTimer=null;
   if(this.reloading){this.ammo=3;this.reloading=false;this.reloadStart=-99;tone(430,.08,.025,'square',1.15)}
  },(window.__FNAF_TIME_V197?.delay?.(this.reloadTime*1000)??this.reloadTime*1000));
 }
 deployCloud(s){this.clouds.push({x:s.x,y:s.y,age:0,life:7.1,max:7.1,rX:62,rY:36,emit:0,nextDamage:0});noise(.65,.028,330,'lowpass');tone(68,.3,.018,'sine',.7)}
 updateShell(s,dt){
  s.age+=dt;s.life-=dt;s.px=s.x;s.py=s.y;s.vy+=610*dt;
  const nx=s.x+s.vx*dt,ny=s.y+s.vy*dt,dx=nx-s.x,dy=ny-s.y;
  // Swept cast prevents a fast shell from skipping thin ragdoll parts.
  const bodyHit=rayHit(this.game,s.x,s.y,nx,ny);
  let first=bodyHit?{t:clamp(Number(bodyHit.fraction??1),0,1),x:bodyHit.point?.x*100??nx,y:bodyHit.point?.y*100??ny,body:bodyHit.body}:null;
  // The legacy ragdoll sweep intentionally ignores scenery fixtures. Gas grenades,
  // however, must open on physical scenery too (notably the v2.15 tank hull).
  try{this.game.world?.rayCast?.({x:s.x/100,y:s.y/100},{x:nx/100,y:ny/100},(fixture,point,normal,fraction)=>{
   if(fixture?.isSensor?.())return -1;
   const b=fixture?.getBody?.();if(!b)return -1;
   const id=b.getUserData?.(),kind=b.getType?.();
   const solid=(id==='__v215_tank_solid'||kind==='static'||kind==='kinematic');
   if(!solid)return -1;
   if(Number.isFinite(fraction)&&fraction>=0&&fraction<=1&&(!first||fraction<first.t))
    first={t:fraction,x:point.x*100,y:point.y*100,body:null};
   return fraction;
  })}catch{}
  // Boundary intersections must move OUTWARD, not trigger when coming from outside.
  for(const [a,d,value,outward] of [[s.y,dy,925,1],[s.x,dx,35,-1],[s.x,dx,1885,1],[s.y,dy,35,-1]]){
   if(d*outward<=0)continue;
   const t=d!==0?(value-a)/d:Infinity;
   if(t<0||t>1||(first&&t>=first.t))continue;
   first={t,x:s.x+dx*t,y:s.y+dy*t,body:null};
  }
  if(first){s.x=first.x;s.y=first.y;
   if(first.body){try{const m=Math.max(.2,first.body.getMass());first.body.applyLinearImpulse({x:s.vx*.00045*m,y:s.vy*.00045*m},first.body.getWorldCenter(),true)}catch{}}
   this.deployCloud(s);window.__FNAF_AUDIO_V210?.play?.('gasOpen');return false;
  }
  s.x=nx;s.y=ny;s.a=Math.atan2(s.vy,s.vx)-2.55;
  if(s.life<=0){this.deployCloud(s);window.__FNAF_AUDIO_V210?.play?.('gasOpen');return false}return true;
 }
 updateCloud(cl,dt){cl.age+=dt;cl.life-=dt;cl.rX=Math.min(507,cl.rX+dt*110);cl.rY=Math.min(247,cl.rY+dt*55);const fade=clamp(cl.life/1.7,0,1);cl.emit+=dt*(72+32*fade);while(cl.emit>=1){cl.emit-=1;const max=rand(1.6,3.35),edge=Math.random()**.62,side=rand(-1,1);this.particles.push({x:cl.x+side*cl.rX*.55*edge+rand(-20,20),y:cl.y+rand(-cl.rY*.24,cl.rY*.24),vx:rand(-42,42)+side*rand(2,16),vy:rand(-30,5),life:max,max,r:rand(36,92),shade:Math.random(),phase:rand(0,TAU),density:rand(.82,1.22)})}if(cl.age>=cl.nextDamage&&cl.life>.55){cl.nextDamage=cl.age+.30;const targets=new Map();
   for(const [id,b] of Object.entries(this.game.bodies||{})){
     if(!/^(torso|pelvis|head|upperArmL|upperArmR|thighL|thighR)(#\d+)?$/.test(id))continue;
     let c;try{c=b.getWorldCenter()}catch{continue}
     const x=c.x*100,y=c.y*100,nx=(x-cl.x)/Math.max(1,cl.rX),ny=(y-cl.y)/Math.max(1,cl.rY*1.15);
     const r=nx*nx+ny*ny;if(r>=1)continue;
     const slot=(id.match(/#\d+$/)||['main'])[0];
     if(!targets.has(slot)||r<targets.get(slot).r)targets.set(slot,{id,x,y,r});
   }
   for(const target of targets.values())try{this.game.hit(target.id,.72,target.x,target.y,{noImpulse:true,speed:.8,weapon:'toxic-gas'})}catch{}}return cl.life>0}
 update(dt,now){this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*20));this.shells=this.shells.filter(s=>this.updateShell(s,dt));this.clouds=this.clouds.filter(cl=>this.updateCloud(cl,dt));for(const p of this.particles){p.life-=dt;p.phase+=dt*rand(.65,1.15);p.vx+=Math.sin(p.phase+p.y*.006)*10*dt;p.vy-=4*dt;p.vx*=Math.exp(-dt*.22);p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*5.5}this.particles=this.particles.filter(p=>p.life>0).slice(-840)}
 draw(now){const c=this.beginDraw();if(this.ready){for(const p of this.particles){const k=clamp(p.life/p.max,0,1),alpha=.39*Math.sin(Math.min(1,(1-k)*3.2)*Math.PI/2)*Math.min(1,k*3.8)*p.density,tex=this.gasTex?.[p.shade<.24?0:p.shade<.66?1:2];c.save();c.globalCompositeOperation='source-over';c.globalAlpha=alpha;c.translate(p.x,p.y);c.rotate(Math.sin(p.phase)*.16);if(tex)c.drawImage(tex,-p.r,-p.r*.74,p.r*2,p.r*1.48);else{c.fillStyle='#78a83a';c.beginPath();c.ellipse(0,0,p.r,p.r*.72,0,0,TAU);c.fill()}c.restore()}for(const s of this.shells){c.save();c.translate(s.x,s.y);c.rotate(s.a);c.drawImage(this.images.canister,-43,-43,86,86);c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const p=this.pose(372,600,.40);this.drawSprite(c,this.currentGun(),p,405,this.recoil*15);if(this.reloading){const elapsed=Math.max(0,now-this.reloadStart),left=Math.max(0,this.reloadTime-elapsed);c.save();c.fillStyle='rgba(226,255,186,.96)';c.font='800 20px Montserrat';c.textAlign='center';c.fillStyle='rgba(126,255,48,.75)';c.fillRect(p.gx-80,p.gy-126,160*(1-left/this.reloadTime),5);c.restore()}}}this.endDraw(c)}
 onReset(){this._reloadEpoch=(this._reloadEpoch||0)+1;if(this._reloadTimer!=null)clearTimeout(this._reloadTimer);this._reloadTimer=null;this.shells.length=0;this.clouds.length=0;this.particles.length=0;this.ammo=3;this.reloading=false;this.reloadStart=-99}
}

class Airstrike extends OverlayWeapon{
 constructor(game,ui,canvas){super('airstrike',game,ui,canvas,9);this.bombs=[];this.trails=[];this.blasts=[];this.activeUntil=0;this.cooldownUntil=0;this.waveTimers=[];this.flash=0;this.recoil=0;this.load()}
 async load(){const [trigger,bomb]=await Promise.all([img(BASE+'airstrike_trigger.webp'),img(BASE+'airstrike_bomb.webp')]);Object.assign(this.images,{trigger,bomb});this.ready=true}
 onDown(now){if(now<this.cooldownUntil||now<this.activeUntil)return;this.startStrike(now)}
 startStrike(now){this.activeUntil=now+10.4;this.cooldownUntil=now+13.5;this.recoil=1;this.game.shake=Math.max(this.game.shake||0,1.6);const center=clamp(this.aimX,320,1600),plan=[0,.34,.72,1.12,1.55,2.00,2.48,2.94,3.42,3.90,4.42,4.94,5.48,6.04,6.62,7.20,7.80,8.42,9.02,9.58];for(let i=0;i<plan.length;i++){const delay=plan[i]*1000;const id=setTimeout(()=>{const pass=Math.floor(i/4),spread=Math.min(760,470+pass*70),target=clamp(center+rand(-spread,spread),120,1800);this.spawnBomb(target,pass)},(window.__FNAF_TIME_V197?.delay?.(delay)??delay));this.waveTimers.push(id)}}
 spawnBomb(targetX,pass=0){const x=targetX+rand(220,380),y=-150-rand(0,170),vx=rand(-355,-245),vy=rand(820,970);this.bombs.push({x,y,px:x,py:y,vx,vy,a:0,life:3.2,pass,whistle:0});}
 explode(x,y){this.flash=.95;this.game.shake=Math.max(this.game.shake||0,10.0);window.__FNAF_PHYSICS_V170?.core?.notifyExternal?.(.42);/* Native airBlast MP3 replaces synthesized explosion */for(let i=0;i<72;i++){const a=rand(0,TAU),sp=rand(90,620),hot=i<30;this.blasts.push({x,y,px:x,py:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:rand(.35,.95),max:.95,r:rand(2,7),hot})}for(let i=0;i<22;i++)this.trails.push({x,y,vx:rand(-120,120),vy:rand(-190,-25),life:rand(.65,1.55),max:1.55,r:rand(18,42),smoke:true});try{for(const [id,b] of Object.entries(this.game.bodies||{})){const c=b.getWorldCenter(),bx=c.x*100,by=c.y*100,dx=bx-x,dy=by-y,d=Math.hypot(dx,dy);if(d>440||d<1)continue;const k=(1-d/440),m=Math.max(.2,b.getMass()),imp=21.0*k*m;b.applyLinearImpulse({x:dx/d*imp,y:dy/d*imp-6.8*k*m},c,true);if(k>.10)this.game.hit(id,7.2*k,bx,by,{noImpulse:true,speed:5.5*k,weapon:'airstrike'})}}catch{}}
 update(dt){this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*12));this.flash*=Math.exp(-dt*9);const keep=[];for(const b of this.bombs){b.life-=dt;b.px=b.x;b.py=b.y;b.vy+=220*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a=Math.atan2(b.vy,b.vx)-Math.PI/4;const sp=Math.hypot(b.vx,b.vy)||1,ux=b.vx/sp,uy=b.vy/sp,tx=b.x-ux*54,ty=b.y-uy*54;for(let i=0;i<3;i++)this.trails.push({x:tx+rand(-8,8),y:ty+rand(-8,8),vx:-ux*rand(18,55)+rand(-18,18),vy:-uy*rand(18,55)-rand(4,24),life:rand(.78,1.18),max:1.18,r:rand(12,22),smoke:true,bombSmoke:true});const h=rayHit(this.game,b.px,b.py,b.x,b.y);if(h||b.y>=925||b.life<=0){this.explode(clamp(b.x,60,1860),clamp(b.y,80,925));continue}keep.push(b)}this.bombs=keep;for(const t of this.trails){t.life-=dt;t.x+=t.vx*dt;t.y+=t.vy*dt;t.vx*=Math.exp(-dt*1.5);t.vy-=t.smoke?16*dt:0;t.r+=dt*(t.smoke?14:2)}this.trails=this.trails.filter(t=>t.life>0).slice(-450);for(const p of this.blasts){p.life-=dt;p.px=p.x;p.py=p.y;p.vy+=260*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*.9)}this.blasts=this.blasts.filter(p=>p.life>0).slice(-750)}
 draw(now){const c=this.beginDraw();if(this.ready){for(const t of this.trails){const k=clamp(t.life/t.max,0,1);c.save();const gr=c.createRadialGradient(t.x-t.r*.18,t.y-t.r*.18,1,t.x,t.y,t.r);if(t.smoke){gr.addColorStop(0,`rgba(115,110,102,${.20*k})`);gr.addColorStop(.55,`rgba(83,80,75,${.13*k})`);gr.addColorStop(1,'rgba(55,53,50,0)')}else{gr.addColorStop(0,`rgba(222,220,211,${.42*k})`);gr.addColorStop(.52,`rgba(158,157,151,${.25*k})`);gr.addColorStop(1,'rgba(105,103,98,0)')}c.fillStyle=gr;c.beginPath();c.arc(t.x,t.y,t.r,0,TAU);c.fill();c.restore()}for(const b of this.bombs){c.save();c.translate(b.x,b.y);c.rotate(b.a);const w=115,h=w*(this.images.bomb.height/this.images.bomb.width);c.drawImage(this.images.bomb,-w/2,-h/2,w,h);c.restore()}for(const p of this.blasts){const k=clamp(p.life/p.max,0,1);c.save();c.globalCompositeOperation=p.hot?'lighter':'source-over';c.globalAlpha=k;c.strokeStyle=p.hot?'#ffb12e':'#5a5650';c.lineWidth=p.r;c.beginPath();c.moveTo(p.px,p.py);c.lineTo(p.x,p.y);c.stroke();c.restore()}if(this.flash>.02){c.save();c.globalCompositeOperation='screen';c.globalAlpha=this.flash*.24;c.fillStyle='#ffcc75';c.fillRect(0,0,W,H);c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const p=this.pose(330,615,.34);this.drawSprite(c,this.images.trigger,p,360,this.recoil*8,-.03);const left=Math.max(0,this.cooldownUntil-now);if(left>0){const frac=clamp(1-left/13.5,0,1);c.save();c.fillStyle='rgba(40,23,11,.78)';c.beginPath();c.roundRect(p.gx-75,p.gy-132,150,8,4);c.fill();c.fillStyle='#db913f';c.beginPath();c.roundRect(p.gx-73,p.gy-130,Math.max(0,146*frac),4,2);c.fill();c.restore()}}}this.endDraw(c)}
 onReset(){for(const id of this.waveTimers)clearTimeout(id);this.waveTimers.length=0;this.bombs.length=0;this.trails.length=0;this.blasts.length=0;this.activeUntil=0;this.cooldownUntil=0;this.flash=0}
}

function boot(){if(!window.__FNAF_GAME||!window.__FNAF_UI||!document.getElementById('game')||!window.__FNAF_WEAPON_HUB){setTimeout(boot,40);return}if(window.__FNAF_WEAPONS_V143)return;const g=window.__FNAF_GAME,u=window.__FNAF_UI,c=document.getElementById('game'),balloon=new BalloonGun(g,u,c),gas=new ToxicGasLauncher(g,u,c),airstrike=new Airstrike(g,u,c);const oldReset=g.reset.bind(g);g.reset=function(...args){balloon.onReset();gas.onReset();airstrike.onReset();return oldReset(...args)};window.__FNAF_BALLOON=balloon;window.__FNAF_GAS=gas;window.__FNAF_AIRSTRIKE=airstrike;window.__FNAF_WEAPONS_V143={version:'1.43',balloon,gas,airstrike,images:{}};Object.defineProperty(window.__FNAF_WEAPONS_V143,'images',{get(){return{balloon:balloon.images.gun,gas:gas.images.g3,airstrike:airstrike.images.trigger}}});document.documentElement.dataset.weaponsV143='ready';console.info('[FNAF v1.43] Balloon + Toxic Gas + Airstrike weapons ready')}
boot();
})();

;
