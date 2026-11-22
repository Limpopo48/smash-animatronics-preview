// weapons_v152.js
(()=>{
'use strict';
const W=1920,H=1080,GROUND=925,BASE='assets/weapons/v152/';
const HUB=window.__FNAF_WEAPON_HUB;if(!HUB)return;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const img=src=>new Promise((res,rej)=>{const im=new Image;im.onload=()=>res(im);im.onerror=()=>rej(new Error('Asset '+src));im.src=src});
function mapPointer(canvas,ev){const r=canvas.getBoundingClientRect(),n=Math.min(r.width/W,r.height/H)||1;return{x:(ev.clientX-r.left-(r.width-W*n)/2)/n,y:(ev.clientY-r.top-(r.height-H*n)/2)/n}}
function ac(){try{return window.__FNAF_V152_AC||(window.__FNAF_V152_AC=new (window.AudioContext||window.webkitAudioContext)())}catch{return null}}
function tone(freq=170,dur=.08,gain=.03,type='square',end=.65,delay=0){const c=ac();if(!c)return;try{c.resume?.();const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(24,freq*end),t+dur);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(GameSound.output(c));o.start(t);o.stop(t+dur+.03)}catch{}}
function noise(dur=.12,gain=.04,freq=700,type='bandpass',delay=0){const c=ac();if(!c)return;try{c.resume?.();const len=Math.max(1,Math.floor(c.sampleRate*dur)),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime+delay;s.buffer=buf;f.type=type;f.frequency.value=freq;f.Q.value=.65;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(GameSound.output(c));s.start(t)}catch{}}
function radial(game,x,y,radius,force,damage,weapon,verticalBias=0){try{window.__FNAF_PHYSICS_V170?.core?.notifyExternal?.(.42);for(const [id,b] of Object.entries(game.bodies||{})){const p=b.getWorldCenter(),bx=p.x*100,by=p.y*100,dx=bx-x,dy=by-y,d=Math.hypot(dx,dy);if(d>radius||d<1)continue;const k=Math.pow(1-d/radius,.7),m=Math.max(.2,b.getMass()),ux=dx/d,uy=dy/d,imp=force*k*m;b.applyLinearImpulse({x:ux*imp,y:uy*imp-verticalBias*k*m},p,true);if(damage>0&&k>.04)game.hit?.(id,damage*k,bx,by,{noImpulse:true,speed:force*k,weapon})}}catch{}}
function localPos(game,id,x,y){try{const p=game.position(id),dx=x-p.x,dy=y-p.y,ca=Math.cos(-p.a),sa=Math.sin(-p.a);return{x:dx*ca-dy*sa,y:dx*sa+dy*ca}}catch{return{x:0,y:0}}}
function worldPos(game,id,lx,ly){try{const p=game.position(id),ca=Math.cos(p.a),sa=Math.sin(p.a);return{x:p.x+lx*ca-ly*sa,y:p.y+lx*sa+ly*ca}}catch{return{x:960,y:540}}}


// v2.04: explicit visual lifetimes. Unknown weapons conservatively keep their original draw path.
const V204_VISUAL_FIELDS={bouncebomb:["bombs", "fx", "bursts"],satchel:["charges", "fx", "bursts"]};
function v204HasVisuals(weapon){const fields=V204_VISUAL_FIELDS[weapon.name];if(!fields)return true;return fields.some(key=>{const obj=weapon[key];return obj instanceof Map||obj instanceof Set?obj.size>0:Array.isArray(obj)?obj.length>0:obj!=null&&typeof obj==='object'});}

class OverlayWeapon{
 constructor(name,game,ui,canvas,z=9){this.name=name;this.game=game;this.ui=ui;this.canvas=canvas;this.selected=false;this.pointerDown=false;this.pointerId=null;this.aimX=960;this.aimY=520;this.ready=false;this.images={};this.prev=performance.now();this.overlay=document.createElement('canvas');this.overlay.id=`weapon-${name}-v152`;Object.assign(this.overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:String(z)});document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext('2d');this.resize();addEventListener('resize',()=>this.resize());HUB.register(name,this);this.bind();requestAnimationFrame(t=>this.loop(t))}
 resize(){this.overlay.width=this.canvas.width||innerWidth;this.overlay.height=this.canvas.height||innerHeight}
 pointer(ev){return mapPointer(this.canvas,ev)}
 overUI(p){return this.ui.panel>.35||!!this.ui.modal||!!this.ui.hit?.(p.x,p.y)}
 pose(distance=350,yBase=600,maxAngle=.40){const fallback=this.aimX>=960?1:-1,facing=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??fallback,gx=clamp(this.aimX-facing*distance,230,1690),gy=clamp(yBase+(this.aimY-520)*.42,250,830);let angle=0;for(let i=0;i<3;i++){const m=this.local({facing,gx,gy,angle},210,0),th=Math.atan2(this.aimY-m.y,this.aimX-m.x);let a=facing===1?th:th-Math.PI;while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;angle=clamp(a,-maxAngle,maxAngle)}angle=window.__FNAF_AIM?.angle(this,angle,maxAngle)??angle;return{facing,gx,gy,angle:0}}
 local(p,lx,ly){const x=lx*p.facing,y=ly,ca=Math.cos(p.angle),sa=Math.sin(p.angle);return{x:p.gx+x*ca-y*sa,y:p.gy+x*sa+y*ca}}
 bind(){const c=this.canvas;c.addEventListener('pointerdown',ev=>{if(ev.button>0||window.__FNAF_PLATFORM_PAUSED||!this.selected)return;const p=this.pointer(ev);this.aimX=p.x;this.aimY=p.y;if(this.overUI(p))return;ev.preventDefault();ev.stopImmediatePropagation();this.pointerDown=true;this.pointerId=ev.pointerId;try{c.setPointerCapture?.(ev.pointerId)}catch{}this.onDown(performance.now()/1000,p)},true);c.addEventListener('pointermove',ev=>{const p=this.pointer(ev);this.aimX=p.x;this.aimY=p.y;if(!this.selected||this.overUI(p))return;if(this.pointerDown&&ev.pointerId===this.pointerId){ev.preventDefault();ev.stopImmediatePropagation();this.onMove?.(performance.now()/1000,p)}},true);const up=ev=>{if(!this.selected||!this.pointerDown||(this.pointerId!==null&&ev.pointerId!==this.pointerId))return;ev.preventDefault();ev.stopImmediatePropagation();this.pointerDown=false;this.pointerId=null;this.onUp?.(performance.now()/1000,this.pointer(ev))};c.addEventListener('pointerup',up,true);c.addEventListener('pointercancel',up,true);c.addEventListener('lostpointercapture',()=>{if(this.pointerDown){this.pointerDown=false;this.pointerId=null;this.onUp?.(performance.now()/1000,{x:this.aimX,y:this.aimY})}},true)}
 beginDraw(){const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);const n=Math.min(w/W,h/H),ox=(w-W*n)/2,oy=(h-H*n)/2;c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,W,H);c.clip();window.__FNAF_GAMEFEEL?.camera.apply(c,this.game);return c}
 endDraw(c){window.__FNAF_GAMEFEEL?.camera.restore(c);c.restore()}
 drawSprite(c,im,p,w,recoil=0,rot=0){if(!im)return;const h=w*(im.height/im.width);c.save();c.translate(p.gx-p.facing*recoil,p.gy);c.rotate(p.angle+rot);c.scale(p.facing,1);c.drawImage(im,-w/2,-h/2,w,h);c.restore()}
 update(){}draw(){}onDown(){}onReset(){}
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

/* Stage 12: HydraulicRam removed from the game and weapon catalog. */

class BouncingBomb extends OverlayWeapon{
 constructor(game,ui,canvas){super('bouncebomb',game,ui,canvas,8);this.bombs=[];this.fx=[];this.bursts=[];this.cooldown=0;this.load()}
 async load(){this.images.bomb=await img(BASE+'bouncing_bomb.webp');this.ready=true}
 onDown(now,p){if(now<this.cooldown)return;this.cooldown=now+1.3;const facing=window.__FNAF_AIM?.facing(this,this.aimX,true)??(p.x>=960?1:-1),ox=facing===1?260:1660,oy=640,dx=p.x-ox,dy=p.y-oy,d=Math.max(1,Math.hypot(dx,dy)),sp=1120;this.bombs.push({x:ox,y:oy,vx:dx/d*sp,vy:dy/d*sp-100,a:0,va:rand(-7,7),life:5.2,bounces:0,lastHit:0,armed:.25,flash:0});tone(230,.07,.025,'square',.7)}
 explode(b){this.game.shake=Math.max(this.game.shake||0,10);this.bursts.push({x:b.x,y:b.y,age:0,life:.78,lobes:Array.from({length:8},(_,j)=>({a:j/8*TAU,r:rand(.62,1.02),s:rand(.78,1.18)}))});radial(this.game,b.x,b.y,475,20.2,9.2,'bouncebomb',6.5);tone(55,.42,.11,'sine',.28);noise(.38,.095,220,'lowpass');for(let i=0;i<92;i++){const a=rand(0,TAU),sp=rand(80,740),kind=i<42?'spark':i<54?'fire':'smoke';this.fx.push({x:b.x,y:b.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-rand(0,160),life:kind==='smoke'?rand(.7,1.8):rand(.25,.8),max:kind==='smoke'?1.8:.8,r:kind==='smoke'?rand(8,24):rand(2,7),kind})}}
 bounce(b,nx,ny,loss=.72){const dot=b.vx*nx+b.vy*ny;b.vx=(b.vx-2*dot*nx)*loss;b.vy=(b.vy-2*dot*ny)*loss;b.va+=rand(-3.2,3.2);b.bounces++;b.flash=.12;tone(115+Math.min(4,b.bounces)*28,.055,.022,'square',.8);for(let i=0;i<9;i++)this.fx.push({x:b.x,y:b.y,vx:rand(-220,220),vy:rand(-260,60),life:rand(.15,.36),max:.36,r:rand(1.4,3.6),kind:'spark'})}
 update(dt,now){for(const e of this.bursts)e.age+=dt;this.bursts=this.bursts.filter(e=>e.age<e.life);const keep=[];for(const b of this.bombs){b.life-=dt;b.armed-=dt;b.flash=Math.max(0,b.flash-dt);b.vy+=720*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt;if(b.x<65){b.x=65;this.bounce(b,1,0)}else if(b.x>1855){b.x=1855;this.bounce(b,-1,0)}if(b.y<70){b.y=70;this.bounce(b,0,1)}else if(b.y>GROUND-32){b.y=GROUND-32;this.bounce(b,0,-1,.66)}
     if(b.armed<=0&&now-b.lastHit>.12){const id=this.game.pick?.(b.x,b.y);if(id){b.lastHit=now;const body=this.game.bodies?.[id],p=body?.getWorldCenter?.();if(p){const bx=p.x*100,by=p.y*100,dx=b.x-bx,dy=b.y-by,d=Math.max(1,Math.hypot(dx,dy)),nx=dx/d,ny=dy/d,speed=Math.hypot(b.vx,b.vy),m=Math.max(.4,body.getMass()),imp=clamp(speed/120,3.5,10);body.applyLinearImpulse({x:-nx*imp*m*.45,y:-ny*imp*m*.45},p,true);this.game.hit?.(id,clamp(speed/450,.7,3.0),b.x,b.y,{noImpulse:true,speed,weapon:'bouncebomb'});this.bounce(b,nx,ny,.78);b.x+=nx*12;b.y+=ny*12}}}
     if(b.bounces>=5||b.life<=0){this.explode(b);continue}keep.push(b)}this.bombs=keep;for(const f of this.fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=(f.kind==='smoke'?-30:420)*dt;f.vx*=Math.exp(-dt*(f.kind==='smoke'?.5:1.15));if(f.kind==='smoke')f.r+=18*dt}this.fx=this.fx.filter(f=>f.life>0).slice(-500)}
 draw(now){const c=this.beginDraw();if(this.ready){for(const e of this.bursts){const k=clamp(e.age/e.life,0,1),grow=1-Math.pow(1-Math.min(1,k*1.65),3),fade=Math.max(0,1-k),r=74+175*grow;c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(e.x,e.y,0,e.x,e.y,r);g.addColorStop(0,`rgba(255,255,243,${.94*fade})`);g.addColorStop(.13,`rgba(255,230,129,${.90*fade})`);g.addColorStop(.42,`rgba(255,112,25,${.77*fade})`);g.addColorStop(.72,`rgba(185,39,8,${.38*fade})`);g.addColorStop(1,'rgba(60,12,4,0)');c.fillStyle=g;c.beginPath();c.arc(e.x,e.y,r,0,TAU);c.fill();for(const v of e.lobes){const d=(58+132*grow)*v.r,ox=Math.cos(v.a)*d*.42,oy=Math.sin(v.a)*d*.34,lr=d*.55*v.s,lg=c.createRadialGradient(e.x+ox,e.y+oy,0,e.x+ox,e.y+oy,lr);lg.addColorStop(0,`rgba(255,190,58,${.58*fade})`);lg.addColorStop(.55,`rgba(240,70,18,${.4*fade})`);lg.addColorStop(1,'rgba(80,15,8,0)');c.fillStyle=lg;c.beginPath();c.arc(e.x+ox,e.y+oy,lr,0,TAU);c.fill()}c.globalCompositeOperation='screen';c.strokeStyle=`rgba(255,236,205,${.66*Math.max(0,1-k*2.5)})`;c.lineWidth=5+9*grow;c.beginPath();c.arc(e.x,e.y,52+228*grow,0,TAU);c.stroke();c.restore()}for(const f of this.fx){const k=clamp(f.life/f.max,0,1);c.save();c.globalAlpha=k;if(f.kind==='spark'){c.globalCompositeOperation='lighter';c.fillStyle='#ffd36b'}else if(f.kind==='fire'){c.globalCompositeOperation='lighter';c.fillStyle='#ff731c'}else{c.globalAlpha=.23*k;c.fillStyle='#514b45'}c.translate(f.x,f.y);c.rotate(Math.atan2(f.vy||0,f.vx||1));
 if(f.kind==='smoke'){
  // Soft, uneven smoke plumes, not hard uniform discs.
  const r=f.r*2.4,g=c.createRadialGradient(-r*.16,-r*.12,r*.08,0,0,r);
  g.addColorStop(0,'rgba(105,88,78,.60)');g.addColorStop(.55,'rgba(74,65,60,.34)');g.addColorStop(1,'rgba(48,42,40,0)');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);
 }else{
  // Rounded embers and soft fire, never sharp polygon "petals".
  c.lineCap='round';c.strokeStyle=c.fillStyle;c.lineWidth=Math.max(2,f.r*(f.kind==='fire'?1.9:1.1));
  c.shadowColor=f.kind==='fire'?'#ff9c37':'#ffd78b';c.shadowBlur=f.r*1.3;
  c.beginPath();c.moveTo(-f.r*.7,0);c.lineTo(f.r*1.3,0);c.stroke();
 }c.restore()}for(const b of this.bombs){c.save();c.translate(b.x,b.y);c.rotate(b.a);const s=116;c.drawImage(this.images.bomb,-s/2,-s/2,s,s);if(b.bounces>=3||b.life<1.6){c.globalCompositeOperation='lighter';c.globalAlpha=.25+.35*(.5+.5*Math.sin(now*18));c.fillStyle='#ff3b26';c.beginPath();c.arc(0,0,30,0,TAU);c.fill()}c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){c.save();c.globalAlpha=.84;c.translate(this.aimX+70,this.aimY-72);c.rotate(-.18);c.drawImage(this.images.bomb,-48,-48,96,96);c.restore()}}this.endDraw(c)}
 onReset(){this.bombs.length=0;this.fx.length=0;this.bursts.length=0;this.cooldown=0}
}

class SatchelCharges extends OverlayWeapon{
 constructor(game,ui,canvas){super('satchel',game,ui,canvas,9);this.charges=[];this.fx=[];this.cooldown=0;this.detX=385;this.detY=685;this.detonating=false;this.pendingExplosions=[];this.bursts=[];this.load()}
 async load(){[this.images.charge,this.images.det]=await Promise.all([img(BASE+'satchel_charge.webp'),img(BASE+'satchel_detonator.webp')]);this.ready=true}
 inDet(p){return this.charges.length>0&&Math.abs(p.x-this.detX)<130&&Math.abs(p.y-this.detY)<94}
 onDown(now,p){if(now<this.cooldown||this.detonating)return;if(this.inDet(p)){this.detonateAll(now);return}if(this.charges.length>=5){tone(120,.09,.025,'square',.9);return}const part=this.game.pick?.(p.x,p.y);let ch;if(part){const l=localPos(this.game,part,p.x,p.y);ch={part,lx:l.x,ly:l.y,x:p.x,y:p.y,a:rand(-.18,.18),life:999,blink:rand(0,TAU)}}else{ch={part:null,x:clamp(p.x,42,1878),y:clamp(p.y,50,GROUND-16),a:rand(-.10,.10),life:999,blink:rand(0,TAU)}}this.charges.push(ch);window.__FNAF_AUDIO_V210?.play?.('key'+[1,2,4,5,7][this.charges.length-1]);if(this.charges.length===5)window.__FNAF_AUDIO_V210?.play?.('c4Ready')}
 pos(ch){
  if(!ch.part)return{x:ch.x,y:ch.y};
  // When an earlier explosion destroys the parent part, keep the satchel at
  // its last actual position instead of teleporting it to world centre.
  if(!this.game.bodies?.[ch.part])return ch.lastPos||{x:ch.x,y:ch.y};
  const p=worldPos(this.game,ch.part,ch.lx,ch.ly);
  if(Number.isFinite(p.x)&&Number.isFinite(p.y))ch.lastPos=p;
  return ch.lastPos||{x:ch.x,y:ch.y};
 }
 detonateAll(now){
  if(!this.charges.length||this.detonating)return;
  this.cooldown=now+3.5;this.detonating=true;
  const list=this.charges.slice(); // Keep each visible charge until its own explosion.
  // Scheduled in *game seconds*, not wall-clock setTimeout. Pauses and live
  // Slow-Mo changes now affect every remaining detonation correctly.
  this.pendingExplosions=list.map((charge,i)=>({charge,i,wait:i*.4}));
  this.processDetonations(0);
 }
 processDetonations(dt){
  if(!this.pendingExplosions.length)return;
  if(window.__FNAF_PLATFORM_PAUSED||this.ui?.modal||document.hidden)return;
  for(const task of this.pendingExplosions)task.wait-=dt;
  while(this.pendingExplosions.length&&this.pendingExplosions[0].wait<=1e-8){
   const task=this.pendingExplosions.shift(),p=this.pos(task.charge);
   const idx=this.charges.indexOf(task.charge);if(idx>=0)this.charges.splice(idx,1);
   this.explodeAt(p,task.i);
  }
  if(!this.pendingExplosions.length)this.detonating=false;
 }
 explodeAt(p,i){this.bursts.push({x:p.x,y:p.y,age:0,life:.82,lobes:Array.from({length:8},(_,j)=>({a:j/8*TAU,r:rand(.6,1),s:rand(.75,1.2)}))});window.__FNAF_AUDIO_V210?.play?.('he'+(i%2?3:2));this.game.shake=Math.max(this.game.shake||0,8.5);radial(this.game,p.x,p.y,410,18.2,8.0,'satchel',5.5);tone(62-i*2,.32,.085,'sine',.32);noise(.29,.08,240,'lowpass');for(let j=0;j<70;j++){const a=rand(0,TAU),sp=rand(80,680),kind=j<40?'spark':j<53?'fire':'smoke';this.fx.push({x:p.x,y:p.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-rand(0,130),life:kind==='smoke'?rand(.6,1.5):rand(.20,.70),max:kind==='smoke'?1.5:.70,r:kind==='smoke'?rand(8,22):rand(1.5,6),kind})}}
 update(dt,now){this.processDetonations(dt);for(const e of this.bursts)e.age+=dt;this.bursts=this.bursts.filter(e=>e.age<e.life);for(const ch of this.charges)ch.blink+=dt*6;for(const f of this.fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=(f.kind==='smoke'?-25:430)*dt;f.vx*=Math.exp(-dt*(f.kind==='smoke'?.45:1.15));if(f.kind==='smoke')f.r+=16*dt}this.fx=this.fx.filter(f=>f.life>0).slice(-520)}
 draw(now){const c=this.beginDraw();if(this.ready){
  // Compact version of the original RPG's multi-lobe fireball. Graphic only;
  // existing satchel impulse/damage values are intentionally unchanged.
  for(const e of this.bursts){const k=clamp(e.age/e.life,0,1),grow=1-Math.pow(1-Math.min(1,k*1.65),3),fade=Math.max(0,1-k),r=70+165*grow;
   c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(e.x,e.y,0,e.x,e.y,r);
   g.addColorStop(0,`rgba(255,255,243,${.94*fade})`);g.addColorStop(.13,`rgba(255,230,129,${.90*fade})`);g.addColorStop(.42,`rgba(255,112,25,${.77*fade})`);g.addColorStop(.72,`rgba(185,39,8,${.38*fade})`);g.addColorStop(1,'rgba(60,12,4,0)');c.fillStyle=g;c.beginPath();c.arc(e.x,e.y,r,0,TAU);c.fill();
   for(const v of e.lobes){const d=(55+130*grow)*v.r,ox=Math.cos(v.a)*d*.42,oy=Math.sin(v.a)*d*.34,lr=d*.55*v.s,lg=c.createRadialGradient(e.x+ox,e.y+oy,0,e.x+ox,e.y+oy,lr);lg.addColorStop(0,`rgba(255,190,58,${.58*fade})`);lg.addColorStop(.55,`rgba(240,70,18,${.4*fade})`);lg.addColorStop(1,'rgba(80,15,8,0)');c.fillStyle=lg;c.beginPath();c.arc(e.x+ox,e.y+oy,lr,0,TAU);c.fill()}
   c.globalCompositeOperation='screen';c.strokeStyle=`rgba(255,236,205,${.65*Math.max(0,1-k*2.5)})`;c.lineWidth=5+9*grow;c.beginPath();c.arc(e.x,e.y,50+222*grow,0,TAU);c.stroke();c.restore()}
  for(const f of this.fx){const k=clamp(f.life/f.max,0,1);c.save();c.globalAlpha=k;if(f.kind==='spark'){c.globalCompositeOperation='lighter';c.fillStyle='#ffd16a'}else if(f.kind==='fire'){c.globalCompositeOperation='lighter';c.fillStyle='#ff7020'}else{c.globalAlpha=.17*k;c.fillStyle='#55504b'}c.beginPath();c.arc(f.x,f.y,f.r,0,TAU);c.fill();c.restore()}for(const ch of this.charges){const p=this.pos(ch),w=118,h=w*(this.images.charge.height/this.images.charge.width);c.save();c.translate(p.x,p.y);c.rotate(ch.a);c.drawImage(this.images.charge,-w/2,-h/2,w,h);c.globalCompositeOperation='lighter';c.globalAlpha=.18+.42*(.5+.5*Math.sin(ch.blink));c.fillStyle='#ff3429';c.beginPath();c.arc(w*.31,-h*.22,7,0,TAU);c.fill();c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){if(this.charges.length<5){c.save();c.globalAlpha=.72;c.translate(this.aimX+62,this.aimY-60);c.rotate(-.08);const w=108,h=w*(this.images.charge.height/this.images.charge.width);c.drawImage(this.images.charge,-w/2,-h/2,w,h);c.restore()}if(this.charges.length){const w=255,h=w*(this.images.det.height/this.images.det.width);c.save();c.translate(this.detX,this.detY);const pulse=1+.018*Math.sin(now*5);c.scale(pulse,pulse);c.drawImage(this.images.det,-w/2,-h/2,w,h);c.fillStyle='#fff';c.font='800 16px Montserrat';c.textAlign='center';c.fillText(String(this.charges.length)+'/5',0,h*.56);c.restore()}}}this.endDraw(c)}
 onReset(){this.pendingExplosions.length=0;this.detonating=false;this.charges.length=0;this.fx.length=0;this.bursts.length=0;this.cooldown=0}
}

function boot(){if(!window.__FNAF_GAME||!window.__FNAF_UI||!document.getElementById('game')||!window.__FNAF_WEAPON_HUB){setTimeout(boot,40);return}if(window.__FNAF_WEAPONS_V152)return;const g=window.__FNAF_GAME,u=window.__FNAF_UI,c=document.getElementById('game'),bouncebomb=new BouncingBomb(g,u,c),satchel=new SatchelCharges(g,u,c);const oldReset=g.reset.bind(g);g.reset=function(...args){bouncebomb.onReset();satchel.onReset();return oldReset(...args)};window.__FNAF_RAM=null;window.__FNAF_BOUNCEBOMB=bouncebomb;window.__FNAF_SATCHEL=satchel;window.__FNAF_WEAPONS_V152={version:'1.52-stage12',bouncebomb,satchel};document.documentElement.dataset.weaponsV152='ready';console.info('[FNAF v1.52] Hydraulic Ram + Bouncing Bomb + Satchel Charges ready')}
boot();
})();

;
