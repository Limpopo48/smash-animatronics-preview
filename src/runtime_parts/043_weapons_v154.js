// weapons_v154.js
(()=>{
'use strict';
const W=1920,H=1080,GROUND=925,BASE='assets/weapons/v154/',TAU=Math.PI*2;
const HUB=window.__FNAF_WEAPON_HUB;if(!HUB)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
const img=src=>new Promise((res,rej)=>{const im=new Image;im.onload=()=>res(im);im.onerror=()=>rej(new Error('Asset '+src));im.src=src});
function mapPointer(canvas,ev){const r=canvas.getBoundingClientRect(),n=Math.min(r.width/W,r.height/H)||1;return{x:(ev.clientX-r.left-(r.width-W*n)/2)/n,y:(ev.clientY-r.top-(r.height-H*n)/2)/n}}
function ac(){try{return window.__FNAF_V154_AC||(window.__FNAF_V154_AC=new (window.AudioContext||window.webkitAudioContext)())}catch{return null}}
function tone(freq=180,dur=.08,gain=.025,type='square',end=.65,delay=0){if(window.__FNAF_SUPPRESS_WEAPON_SYNTH)return;const c=ac();if(!c)return;try{c.resume?.();const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(24,freq*end),t+dur);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(GameSound.output(c));o.start(t);o.stop(t+dur+.03)}catch{}}
function noise(dur=.12,gain=.035,freq=700,type='bandpass',delay=0){if(window.__FNAF_SUPPRESS_WEAPON_SYNTH)return;const c=ac();if(!c)return;try{c.resume?.();const len=Math.max(1,Math.floor(c.sampleRate*dur)),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime+delay;s.buffer=buf;f.type=type;f.frequency.value=freq;f.Q.value=.75;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(GameSound.output(c));s.start(t)}catch{}}
function radial(game,x,y,radius,force,damage,weapon,verticalBias=0){try{window.__FNAF_PHYSICS_V170?.core?.notifyExternal?.(.42);for(const [id,b] of Object.entries(game.bodies||{})){const p=b.getWorldCenter(),bx=p.x*100,by=p.y*100,dx=bx-x,dy=by-y,d=Math.hypot(dx,dy);if(d>radius||d<1)continue;const k=Math.pow(1-d/radius,.7),m=Math.max(.2,b.getMass()),ux=dx/d,uy=dy/d,imp=force*k*m;b.applyLinearImpulse({x:ux*imp,y:uy*imp-verticalBias*k*m},p,true);if(damage>0&&k>.04)game.hit?.(id,damage*k,bx,by,{noImpulse:true,speed:force*k,weapon})}}catch{}}

// v2.04: explicit visual lifetimes. Unknown weapons conservatively keep their original draw path.
const V204_VISUAL_FIELDS={shredder:["discs", "fx"],singularity:["grenades", "fields", "fx"],railgun:["beams", "fx"]};
function v204HasVisuals(weapon){const fields=V204_VISUAL_FIELDS[weapon.name];if(!fields)return true;return fields.some(key=>{const obj=weapon[key];return obj instanceof Map||obj instanceof Set?obj.size>0:Array.isArray(obj)?obj.length>0:obj!=null&&typeof obj==='object'});}

class OverlayWeapon{
 constructor(name,game,ui,canvas,z=9){this.name=name;this.game=game;this.ui=ui;this.canvas=canvas;this.selected=false;this.pointerDown=false;this.pointerId=null;this.aimX=960;this.aimY=520;this.ready=false;this.images={};this.prev=performance.now();this.overlay=document.createElement('canvas');this.overlay.id=`weapon-${name}-v154`;Object.assign(this.overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:String(z)});document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext('2d');this.resize();addEventListener('resize',()=>this.resize());HUB.register(name,this);this.bind();requestAnimationFrame(t=>this.loop(t))}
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
class ShredderDisc extends OverlayWeapon{
 constructor(game,ui,canvas){super('shredder',game,ui,canvas,8);this.discs=[];this.fx=[];this.cooldown=0;this.load()}
 async load(){this.images.disc=await img(BASE+'shredder.webp');this.ready=true}
 onDown(now,p){if(now<this.cooldown)return;this.cooldown=now+.75;const pose=this.pose(300,610,.38),m=this.local(pose,175,0),dx=p.x-m.x,dy=p.y-m.y,d=Math.max(1,Math.hypot(dx,dy)),sp=1280;this.discs.push({x:m.x,y:m.y,vx:dx/d*sp,vy:dy/d*sp-40,a:0,va:pose.facing*15,life:9.5,lastHit:0,lastId:null,energy:1});tone(130,.09,.035,'sawtooth',1.7);noise(.08,.025,1400,'highpass')}
 hitBody(d,now){if(now-d.lastHit<.075)return;const samples=[[0,0],[52,0],[-52,0],[0,52],[0,-52],[36,36],[-36,36],[36,-36],[-36,-36]];let id=null;for(const [ox,oy] of samples){id=this.game.pick?.(d.x+ox,d.y+oy);if(id)break}if(!id)return;const b=this.game.bodies?.[id];if(!b)return;const c=b.getWorldCenter(),bx=c.x*100,by=c.y*100,dx=d.x-bx,dy=d.y-by,dist=Math.max(1,Math.hypot(dx,dy)),nx=dx/dist,ny=dy/dist,speed=Math.hypot(d.vx,d.vy),m=Math.max(.25,b.getMass()),imp=clamp(speed/95,4.5,15)*m;b.applyLinearImpulse({x:(d.vx/Math.max(1,speed))*imp,y:(d.vy/Math.max(1,speed))*imp},c,true);this.game.hit?.(id,clamp(speed/210,2.1,7.2),d.x,d.y,{noImpulse:true,speed,weapon:'shredder'});const dot=d.vx*nx+d.vy*ny;d.vx=(d.vx-2*dot*nx)*.77;d.vy=(d.vy-2*dot*ny)*.77;d.va+=rand(-4,4);d.x+=nx*18;d.y+=ny*18;d.lastHit=now;d.lastId=id;d.energy*=.94;this.game.shake=Math.max(this.game.shake||0,4.5);for(let i=0;i<18;i++){const a=rand(0,TAU),sp=rand(90,430);this.fx.push({x:d.x,y:d.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:rand(.12,.42),max:.42,r:rand(1.2,3.2),kind:'spark'})}tone(84,.055,.02,'square',.72)}
 update(dt,now){for(const d of this.discs){d.life-=dt;d.vy+=235*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.a+=d.va*dt;d.vx*=Math.exp(-dt*.035);d.va*=Math.exp(-dt*.025);if(d.x<68){d.x=68;d.vx=Math.abs(d.vx)*.82;d.va*=-.92;d.energy*=.96;noise(.04,.018,1600,'highpass')}if(d.x>1852){d.x=1852;d.vx=-Math.abs(d.vx)*.82;d.va*=-.92;d.energy*=.96;noise(.04,.018,1600,'highpass')}if(d.y<62){d.y=62;d.vy=Math.abs(d.vy)*.78;d.energy*=.96}if(d.y>GROUND-54){d.y=GROUND-54;d.vy=-Math.abs(d.vy)*.69;d.vx*=.90;d.va+=rand(-1.8,1.8);d.energy*=.95}this.hitBody(d,now);if(Math.hypot(d.vx,d.vy)<95&&d.y>GROUND-80)d.life=Math.min(d.life,.65)}this.discs=this.discs.filter(d=>d.life>0).slice(-3);window.__FNAF_AUDIO_V216?.loop('saw',this.discs.length>0);for(const f of this.fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=450*dt}this.fx=this.fx.filter(f=>f.life>0).slice(-260)}
 draw(){const c=this.beginDraw();if(this.ready){for(const d of this.discs){c.save();c.translate(d.x,d.y);c.rotate(d.a);const s=128;c.shadowColor='rgba(255,160,72,.34)';c.shadowBlur=12;c.drawImage(this.images.disc,-s/2,-s/2,s,s);c.restore();const sp=Math.hypot(d.vx,d.vy);if(sp>300){c.save();c.globalAlpha=clamp(sp/1800,.08,.32);c.strokeStyle='#edb066';c.lineWidth=7;c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.x-d.vx*.055,d.y-d.vy*.055);c.stroke();c.restore()}}for(const f of this.fx){const k=clamp(f.life/f.max,0,1);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=k;c.fillStyle='#ffd27b';c.beginPath();c.arc(f.x,f.y,f.r,0,TAU);c.fill();c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){c.save();c.translate(this.aimX+62,this.aimY-68);c.rotate(performance.now()*.008);c.drawImage(this.images.disc,-58,-58,116,116);c.restore()}}this.endDraw(c)}
 onReset(){this.discs.length=0;this.fx.length=0;this.cooldown=0;window.__FNAF_AUDIO_V216?.stop('saw')}
}
function attractLoose(cx,cy,dt,strength,radius){const props=['casings','shells','nails','rockets','bombs','bomblets','balls','grenades','discs'];for(const sys of Object.values(HUB.systems||{})){for(const key of props){const a=sys?.[key];if(!Array.isArray(a))continue;for(const o of a){if(!Number.isFinite(o?.x)||!Number.isFinite(o?.y)||!Number.isFinite(o?.vx)||!Number.isFinite(o?.vy))continue;const dx=cx-o.x,dy=cy-o.y,d=Math.hypot(dx,dy);if(d<18||d>radius)continue;const k=Math.pow(1-d/radius,1.25),acc=Math.min(2200,strength*k/(.28+d*.002));o.vx+=dx/d*acc*dt;o.vy+=dy/d*acc*dt}}}}
class SingularityGrenade extends OverlayWeapon{
 constructor(game,ui,canvas){super('singularity',game,ui,canvas,7);this.grenades=[];this.fields=[];this.fx=[];this.cooldown=0;this.load()}
 async load(){this.images.grenade=await img(BASE+'singularity.webp');this.ready=true}
 onDown(now,p){if(now<this.cooldown)return;this.cooldown=now+7.5;const pose=this.pose(310,620,.38),m=this.local(pose,150,0),dx=p.x-m.x,dy=p.y-m.y,d=Math.max(1,Math.hypot(dx,dy)),sp=830;this.grenades.push({x:m.x,y:m.y,vx:dx/d*sp,vy:dy/d*sp-170,a:0,va:rand(-7,7),fuse:.82,life:3});tone(310,.09,.022,'triangle',.55)}
 activate(g){this.fields.push({x:g.x,y:g.y,t:0,life:6.15,r:0,collapse:false,spin:0});tone(74,.5,.055,'sine',.38);for(let i=0;i<60;i++){const a=rand(0,TAU),rad=rand(80,470);this.fx.push({x:g.x+Math.cos(a)*rad,y:g.y+Math.sin(a)*rad,a,rad,spin:rand(1.1,2.8),life:rand(2.6,5.8),max:5.8,r:rand(1.5,4.5)})}}
 realms(){const multi=window.__FNAF_MULTI;if(multi?.main)return [{g:multi.main,limbs:window.__FNAF_LIMBS_V127},...(multi.extras||[]).filter(e=>e?.game).map(e=>({g:e.game,limbs:e.limbs}))];return [{g:this.game,limbs:window.__FNAF_LIMBS_V127}]}
 // Do not teleport an articulated body through solid scenery while spinning.
 // Check the proposed poses for ALL parts before moving ANY part; otherwise
 // partial transforms can stretch/destroy the rig on contact with a wall/tank.
 spinClear(g,poses,margin=.46){
  const world=g.world;if(!world?.getBodyList)return true;
  const areas=[];
  for(let b=world.getBodyList();b;b=b.getNext?.()){
   if(!b.isStatic?.())continue;
   for(let fi=b.getFixtureList?.();fi;fi=fi.getNext?.()){
    const a=fi.getAABB?.(0);if(a?.lowerBound&&a?.upperBound)areas.push(a);
   }
  }
  // Broad conservative envelope: rotate the entire rig only when EVERY part
  // has room. The physics solver alone handles close-contact spinning.
  for(const p of poses)for(const a of areas){
   if(p.x>a.lowerBound.x-margin&&p.x<a.upperBound.x+margin&&
      p.y>a.lowerBound.y-margin&&p.y<a.upperBound.y+margin)return false;
  }
  return true;
 }
 spinCaptive(f,dt,power){
  // Spin each physical world separately; never rotate Garage ×3 bodies about the primary rig.
  if(f.t<1.05||power<.3)return;
  for(const {g,limbs} of this.realms()){
   if(g.world?.isLocked?.())continue;const pelvis=g.bodies?.pelvis;if(!pelvis)continue;
   const center=pelvis.getWorldCenter();if(Math.hypot(center.x*100-f.x,center.y*100-f.y)>350)continue;
   const detached=limbs?.game===g?limbs.detached:new Set();
   const bodies=Object.entries(g.bodies||{}).filter(([id,b])=>b&&!detached?.has?.(id));if(bodies.length<5)continue;
   let cx=0,cy=0,mass=0;for(const [,b] of bodies){const m=Math.max(.01,b.getMass()),p=b.getWorldCenter();cx+=p.x*m;cy+=p.y*m;mass+=m}cx/=mass;cy/=mass;
   const ramp=clamp((f.t-1.05)/4.55,0,1),omega=(.7+11*ramp*ramp)*power,da=clamp(omega*dt,0,.24),ca=Math.cos(da),sa=Math.sin(da);
   const poses=bodies.map(([,b])=>{const p=b.getWorldCenter(),rx=p.x-cx,ry=p.y-cy;return{body:b,x:cx+rx*ca-ry*sa,y:cy+rx*sa+ry*ca,rx,ry}});
   // When geometry blocks forced rotation, natural force/torque continues in
   // update(), but no one-frame teleportation is attempted through the solid.
   if(!this.spinClear(g,poses))continue;
   for(const p of poses){try{
     const b=p.body;b.setTransform({x:p.x,y:p.y},b.getAngle()+da);
     const v=b.getLinearVelocity();b.setLinearVelocity({x:clamp(v.x*.80-p.ry*omega*.20,-15,15),y:clamp(v.y*.80+p.rx*omega*.20,-15,15)});
     b.setAngularVelocity(clamp(b.getAngularVelocity()*.6+omega*.4,-13,13));
   }catch(e){console.warn('[v216 spin]',e);break}}
  }
 }
 collapse(f){if(f.collapse)return;f.collapse=true;
  for(const {g,limbs} of this.realms()){
   const center=g.bodies?.pelvis||g.bodies?.torso;
   if(limbs?.game!==g||!center)continue;
   const c=center.getWorldCenter(),dist=Math.hypot(c.x*100-f.x,c.y*100-f.y);
   if(dist>=420)continue;
   const parts=['foreArmL','foreArmR','shinL','shinR','upperArmL','upperArmR','thighL','thighR'];
   const available=parts.map(part=>({part,entry:g.motors?.find(e=>e.definition?.b===part&&e.joint)})).filter(v=>v.entry);
   const count=Math.min(available.length,1+Math.floor(Math.random()*3));
   for(let i=0;i<count;i++){const at=Math.floor(Math.random()*available.length),item=available.splice(at,1)[0];if(!item)break;try{limbs.sever(item.part,item.entry)}catch(e){console.warn('[v216 portal sever]',e)}}
  }
  radial(this.game,f.x,f.y,620,16.5,1.1,'singularity',3.2);this.game.shake=Math.max(this.game.shake||0,12);tone(48,.42,.085,'sine',2.8);noise(.24,.045,260,'lowpass')
 }
 update(dt){for(const g of this.grenades){g.life-=dt;g.fuse-=dt;g.vy+=520*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;g.a+=g.va*dt;if(g.x<55){g.x=55;g.vx=Math.abs(g.vx)*.55}if(g.x>1865){g.x=1865;g.vx=-Math.abs(g.vx)*.55}if(g.y>GROUND-42){g.y=GROUND-42;g.vy=-Math.abs(g.vy)*.30;g.vx*=.72;g.fuse=Math.min(g.fuse,.22)}if(g.fuse<=0){this.activate(g);g.life=0}}this.grenades=this.grenades.filter(g=>g.life>0);for(const f of this.fields){f.t+=dt;f.life-=dt;const warm=clamp(f.t/.28,0,1),fade=clamp(f.life/.85,0,1),power=warm*fade;f.r=680*power;if(power>.05)try{window.__FNAF_PHYSICS_V170?.core?.notifyExternal?.(.24)}catch{}try{for(const b of Object.values(this.game.bodies||{})){const p=b.getWorldCenter(),bx=p.x*100,by=p.y*100,dx=f.x-bx,dy=f.y-by,d=Math.hypot(dx,dy);if(d<24||d>720)continue;const k=Math.pow(1-d/720,.92),m=Math.max(.22,b.getMass()),force=Math.min(68,14+64*k)*power*m;b.applyForceToCenter({x:dx/d*force,y:dy/d*force},true);const hub=this.game.bodies?.pelvis?.getWorldCenter?.();if(hub){const rx=p.x-hub.x,ry=p.y-hub.y,rr=Math.hypot(rx,ry);if(rr>.15&&rr<5){const twist=clamp((f.t-.5)/5.2,0,1),swing=(6+32*twist*twist)*k*power*m;b.applyForceToCenter({x:-ry/rr*swing,y:rx/rr*swing},true)}}const ramp=clamp((f.t-.75)/4.75,0,1),angularTarget=2.0+10*ramp*ramp;const cur=b.getAngularVelocity?.()||0;const spinTorque=clamp((angularTarget-cur)*m*34,-85*m,85*m);b.applyTorque?.(spinTorque*k*power,true);if(ramp>.15){const inertia=Math.max(.005,b.getInertia?.()||.01),push=clamp((angularTarget-cur)*inertia*dt*(5+7*ramp)*k*power,-1.6,1.6);b.applyAngularImpulse?.(push,true)}if(ramp>.15&&b.setAngularVelocity){b.setAngularVelocity(clamp(cur+(angularTarget-cur)*Math.min(.24,dt*13)*k*power,-14,14))}if(ramp>.85&&b.setAwake)b.setAwake(true)}}catch{}attractLoose(f.x,f.y,dt,3800*power,780);this.spinCaptive(f,dt,power);if(f.life<=.22)this.collapse(f)}this.fields=this.fields.filter(f=>f.life>0);for(const p of this.fx){p.life-=dt;const f=this.fields[0];if(f&&p.life>0){p.a+=p.spin*dt*(1+clamp((p.max-p.life)/p.max,0,1)*1.8);p.rad=Math.max(12,p.rad-(42+110*(1-p.life/p.max))*dt);p.x=f.x+Math.cos(p.a)*p.rad;p.y=f.y+Math.sin(p.a)*p.rad*.72}}this.fx=this.fx.filter(p=>p.life>0).slice(-420)}
 draw(){const c=this.beginDraw();if(this.ready){for(const f of this.fields){const warm=clamp(f.t/.28,0,1),fade=clamp(f.life/.8,0,1),k=warm*fade,r=Math.max(16,74+500*k);c.save();const g=c.createRadialGradient(f.x,f.y,4,f.x,f.y,r);g.addColorStop(0,`rgba(3,0,10,${.94*k})`);g.addColorStop(.20,`rgba(18,4,34,${.86*k})`);g.addColorStop(.55,`rgba(72,23,116,${.22*k})`);g.addColorStop(1,'rgba(90,38,140,0)');c.fillStyle=g;c.beginPath();c.arc(f.x,f.y,r,0,TAU);c.fill();c.globalCompositeOperation='screen';c.strokeStyle=`rgba(181,92,255,${.62*k})`;c.lineWidth=6+8*k;c.beginPath();c.ellipse(f.x,f.y,r*.58,r*.20,-performance.now()*.00032,0,TAU);c.stroke();c.beginPath();c.ellipse(f.x,f.y,r*.43,r*.12,performance.now()*.00055,0,TAU);c.stroke();c.restore()}for(const p of this.fx){const k=clamp(p.life/p.max,0,1);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.75*k;c.fillStyle='#c17bff';c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill();c.restore()}for(const g of this.grenades){c.save();c.translate(g.x,g.y);c.rotate(g.a);const s=92;c.drawImage(this.images.grenade,-s/2,-s/2,s,s);c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){c.save();c.translate(this.aimX+55,this.aimY-58);c.rotate(-.12);c.drawImage(this.images.grenade,-45,-46,90,92);c.restore()}}this.endDraw(c)}
 onReset(){this.grenades.length=0;this.fields.length=0;this.fx.length=0;this.cooldown=0}
}
class Railgun extends OverlayWeapon{
 constructor(game,ui,canvas){super('railgun',game,ui,canvas,9);this.charge=0;this.cooldown=0;this.recoil=0;this.beams=[];this.fx=[];this.load()}
 async load(){this.images.gun=await img(BASE+'railgun.webp');this.ready=true}
 onDown(now){if(now<this.cooldown)return;this.charge=Math.max(.02,this.charge);tone(120,.12,.016,'sawtooth',1.8)}
 onUp(now){if(now<this.cooldown||this.charge<=.02){this.charge=0;return}this.fire(now,this.charge);this.charge=0}
 fire(now,q){q=clamp(q,.12,1);this.cooldown=now+1.1+q*.9;const p=this.pose(390,605,.32),m=this.local(p,275,0),dx=this.aimX-m.x,dy=this.aimY-m.y,d=Math.max(1,Math.hypot(dx,dy)),ux=dx/d,uy=dy/d,end={x:m.x+ux*1900,y:m.y+uy*1900};const hits=[],seen=new Set();for(let s=0;s<=1900;s+=18){const x=m.x+ux*s,y=m.y+uy*s;if(x<0||x>W||y<0||y>H)break;const id=this.game.pick?.(x,y);if(id&&!seen.has(id)){seen.add(id);hits.push({id,x,y});if(hits.length>=5)break}}for(let i=0;i<hits.length;i++){const h=hits[i],b=this.game.bodies?.[h.id];if(!b)continue;const c=b.getWorldCenter(),mass=Math.max(.25,b.getMass()),atten=Math.pow(.78,i),imp=(8+18*q)*atten*mass;b.applyLinearImpulse({x:ux*imp,y:uy*imp-1.3*q*mass},c,true);this.game.hit?.(h.id,(5.5+13*q)*atten,h.x,h.y,{noImpulse:true,speed:2200+1800*q,weapon:'railgun'})}this.beams.push({x1:m.x,y1:m.y,x2:end.x,y2:end.y,life:.22,max:.22,q});this.recoil=1;this.game.shake=Math.max(this.game.shake||0,7+10*q);for(let i=0;i<75;i++){const a=Math.atan2(uy,ux)+rand(-.48,.48)+(Math.random()<.18?Math.PI:0),sp=rand(120,900)*(0.5+q);this.fx.push({x:m.x,y:m.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:rand(.10,.48),max:.48,r:rand(1.2,4.3),kind:i<54?'spark':'smoke'})}tone(72,.24,.085,'square',.25);tone(900,.08,.025,'sine',.55);noise(.28,.075,420,'bandpass')}
 update(dt,now){if(this.pointerDown&&now>=this.cooldown){this.charge=clamp(this.charge+dt*.78,0,1);if(Math.random()<dt*7*this.charge)tone(rand(650,1100),.025,.008*this.charge,'sine',.7)}else if(now>=this.cooldown)this.charge=Math.max(0,this.charge-dt*.55);this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*16));for(const b of this.beams)b.life-=dt;this.beams=this.beams.filter(b=>b.life>0);for(const f of this.fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=Math.exp(-dt*1.4);f.vy+=f.kind==='smoke'?-25*dt:310*dt;f.r+=f.kind==='smoke'?12*dt:0}this.fx=this.fx.filter(f=>f.life>0).slice(-360)}
 draw(now){const c=this.beginDraw();if(this.ready){for(const b of this.beams){const k=clamp(b.life/b.max,0,1);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=k;c.strokeStyle='#d8f8ff';c.lineWidth=3+15*b.q*k;c.shadowColor='#66d9ff';c.shadowBlur=22;c.beginPath();c.moveTo(b.x1,b.y1);c.lineTo(b.x2,b.y2);c.stroke();c.globalAlpha=.35*k;c.strokeStyle='#59a9ff';c.lineWidth=14+28*b.q;c.stroke();c.restore()}for(const f of this.fx){const k=clamp(f.life/f.max,0,1);c.save();c.globalAlpha=f.kind==='smoke'?.15*k:k;if(f.kind==='spark'){c.globalCompositeOperation='lighter';c.fillStyle='#9feaff'}else c.fillStyle='#626878';c.beginPath();c.arc(f.x,f.y,f.r,0,TAU);c.fill();c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const p=this.pose(390,605,.32),w=470;this.drawSprite(c,this.images.gun,p,w,this.recoil*22,-.015);const muzzle=this.local(p,270,0);if(this.charge>.02){c.save();c.globalCompositeOperation='lighter';const r=18+34*this.charge,g=c.createRadialGradient(muzzle.x,muzzle.y,1,muzzle.x,muzzle.y,r);g.addColorStop(0,`rgba(255,255,255,${.95*this.charge})`);g.addColorStop(.35,`rgba(80,215,255,${.7*this.charge})`);g.addColorStop(1,'rgba(69,101,255,0)');c.fillStyle=g;c.beginPath();c.arc(muzzle.x,muzzle.y,r,0,TAU);c.fill();for(let i=0;i<5;i++){const a=now*(2.2+i*.35)+i*1.2,rr=34+28*this.charge;c.fillStyle='#a8eaff';c.beginPath();c.arc(muzzle.x+Math.cos(a)*rr,muzzle.y+Math.sin(a)*rr*.45,2.2+2*this.charge,0,TAU);c.fill()}c.restore();const bx=p.gx-105,by=p.gy-142;c.save();c.fillStyle='rgba(10,14,20,.76)';c.fillRect(bx,by,210,10);c.fillStyle='#72d9ff';c.fillRect(bx,by,210*this.charge,10);c.restore()}if(now<this.cooldown){const v=clamp(1-(this.cooldown-now)/2.0,0,1);c.save();c.fillStyle='rgba(14,27,37,.82)';c.beginPath();c.roundRect(p.gx-78,p.gy-122,156,8,4);c.fill();c.fillStyle='#72d9ff';c.beginPath();c.roundRect(p.gx-76,p.gy-120,152*v,4,2);c.fill();c.restore()}}}this.endDraw(c)}
 onReset(){this.charge=0;this.cooldown=0;this.recoil=0;this.beams.length=0;this.fx.length=0}
}
function boot(){if(!window.__FNAF_GAME||!window.__FNAF_UI||!document.getElementById('game')||!window.__FNAF_WEAPON_HUB){setTimeout(boot,40);return}if(window.__FNAF_WEAPONS_V154)return;const g=window.__FNAF_GAME,u=window.__FNAF_UI,c=document.getElementById('game'),shredder=new ShredderDisc(g,u,c),singularity=new SingularityGrenade(g,u,c),railgun=new Railgun(g,u,c);const oldReset=g.reset.bind(g);g.reset=function(...args){shredder.onReset();singularity.onReset();railgun.onReset();return oldReset(...args)};window.__FNAF_SHREDDER=shredder;window.__FNAF_SINGULARITY=singularity;window.__FNAF_RAILGUN=railgun;window.__FNAF_WEAPONS_V154={version:'1.54',shredder,singularity,railgun};document.documentElement.dataset.weaponsV154='ready';console.info('[FNAF v1.54] Shredder Disc + Singularity + Railgun ready')}
boot();
})();

;
