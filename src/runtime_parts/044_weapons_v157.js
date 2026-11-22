// weapons_v157.js
(()=>{
'use strict';
const W=1920,H=1080,GROUND=925,TAU=Math.PI*2,BASE='assets/weapons/v157/';
const HUB=window.__FNAF_WEAPON_HUB;if(!HUB)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a);
const img=src=>new Promise((res,rej)=>{const im=new Image;im.onload=()=>res(im);im.onerror=()=>rej(new Error('Asset '+src));im.src=src});
function mapPointer(canvas,ev){const r=canvas.getBoundingClientRect(),n=Math.min(r.width/W,r.height/H)||1;return{x:(ev.clientX-r.left-(r.width-W*n)/2)/n,y:(ev.clientY-r.top-(r.height-H*n)/2)/n}}
function ac(){try{return window.__FNAF_V157_AC||(window.__FNAF_V157_AC=new (window.AudioContext||window.webkitAudioContext)())}catch{return null}}
function tone(freq=180,dur=.08,gain=.025,type='square',end=.65,delay=0){const c=ac();if(!c)return;try{c.resume?.();const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(24,freq*end),t+dur);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(GameSound.output(c));o.start(t);o.stop(t+dur+.03)}catch{}}
function noise(dur=.12,gain=.035,freq=700,type='bandpass',delay=0){const c=ac();if(!c)return;try{c.resume?.();const len=Math.max(1,Math.floor(c.sampleRate*dur)),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime+delay;s.buffer=buf;f.type=type;f.frequency.value=freq;f.Q.value=.75;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(GameSound.output(c));s.start(t)}catch{}}

// v2.04: explicit visual lifetimes. Unknown weapons conservatively keep their original draw path.
const V204_VISUAL_FIELDS={sonic:["waves", "fx"],trap:["traps", "fx"],press:["jobs", "fx"],morphizer:["effects", "beams"]};
function v204HasVisuals(weapon){const fields=V204_VISUAL_FIELDS[weapon.name];if(!fields)return true;return fields.some(key=>{const obj=weapon[key];return obj instanceof Map||obj instanceof Set?obj.size>0:Array.isArray(obj)?obj.length>0:obj!=null&&typeof obj==='object'});}

class OverlayWeapon{
 constructor(name,game,ui,canvas,z=9){this.name=name;this.game=game;this.ui=ui;this.canvas=canvas;this.selected=false;this.pointerDown=false;this.pointerId=null;this.aimX=960;this.aimY=520;this.ready=false;this.images={};this.prev=performance.now();this.overlay=document.createElement('canvas');this.overlay.id=`weapon-${name}-v157`;Object.assign(this.overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:String(z)});document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext('2d');this.resize();addEventListener('resize',()=>this.resize());HUB.register(name,this);this.bind();requestAnimationFrame(t=>this.loop(t))}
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

// Procedural low-cost rainbow sonic VFX: no extra texture or fullscreen canvas.
const SONIC_COLORS=['#ff546b','#ffaf47','#fff066','#58e6a7','#49caff','#747cff','#d16fff'];
const SONIC_NOTES=[
 ['00100','00100','00110','00101','00101','11101','01100'],
 ['00110','00101','00101','00101','01101','11100','01100'],
 ['00101','00111','00101','00101','11101','01101','00110']
];
function sonicPixelNote(c,x,y,sz,angle,variant,color,alpha){
 const pixels=SONIC_NOTES[variant%SONIC_NOTES.length];c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=alpha;c.fillStyle=color;
 for(let row=0;row<pixels.length;row++)for(let col=0;col<5;col++)if(pixels[row][col]==='1')c.fillRect((col-2)*sz,(row-3)*sz,sz,sz);
 c.restore();
}
class SonicCannon extends OverlayWeapon{
 constructor(game,ui,canvas){super('sonic',game,ui,canvas,9);this.charge=0;this.cooldown=0;this.waves=[];this.fx=[];this.recoil=0;this.memeIndex=0;this.load()}
 async load(){this.images.gun=await img(BASE+'sonic_cannon.webp');this.ready=true}
 onDown(now){if(now<this.cooldown){this.pointerDown=false;return}this.charge=.08;tone(110,.08,.012,'sine',1.5)}
 onUp(now){if(this.charge<=0||now<this.cooldown)return;this.fire(now,clamp(this.charge,.18,1));this.charge=0}
 fire(now,q){
  this.cooldown=now+.7+q*.45;
  const p=this.pose(365,600,.34),m=this.local(p,245,0),dx=this.aimX-m.x,dy=this.aimY-m.y;
  const d=Math.max(1,Math.hypot(dx,dy)),ux=dx/d,uy=dy/d,angle=Math.atan2(uy,ux),half=.43;
  // Hits are delivered by the *moving* wavefront, not at trigger release.
  if(this.waves.length>=3)this.waves.shift();this.waves.push({x:m.x,y:m.y,a:angle,ux,uy,half,life:1.72,max:1.72,front:0,q,hit:new Set()});
  this.recoil=1;this.game.shake=Math.max(this.game.shake||0,6+12*q);
  noise(.34,.055+q*.04,135,'lowpass');tone(52,.30,.05,'sine',.38);tone(480,.12,.018,'sine',.5,.015);
  // No user-supplied meme sounds yet: do not replace existing gun audio with guessed clips.
  for(let i=0;i<36;i++){const a=angle+rand(-half,half),sp=rand(140,560)*q;this.fx.push({kind:'spark',x:m.x,y:m.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:rand(.14,.5),max:.5,r:rand(1.5,4.5),color:SONIC_COLORS[i%7]})}
  for(let i=0;i<22;i++){const a=angle+rand(-.35,.35),sp=rand(170,430)*(.65+q*.35),life=rand(1.85,2.55);this.fx.push({kind:'note',x:m.x,y:m.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life,max:life,r:rand(2.6,4.4),rot:rand(-.5,.5),spin:rand(-.8,.8),glyph:i%3,color:SONIC_COLORS[i%7]})}
 }
 advanceWave(w,previous,current){
  const range=1180,limit=5;
  if(!w.pending)w.pending=[];
  // One physics snapshot; visual front can pass many limbs in one frame, but damaging
  // them all synchronously can allocate hundreds of sparks and lock up low-end browsers.
  const bodyEntries=Object.entries(this.game.bodies||{});
  for(const [id,b] of bodyEntries){
   if(w.hit.has(id))continue;
   let bp,mass;try{bp=b.getWorldCenter();mass=b.getMass()}catch{continue}
   const bx=bp.x*100,by=bp.y*100,rx=bx-w.x,ry=by-w.y,dist=Math.hypot(rx,ry);
   if(dist<15||dist>range||dist>current+26||dist<previous-30)continue;
   const proj=rx*w.ux+ry*w.uy;if(proj<=0)continue;
   const ang=Math.acos(clamp(proj/dist,-1,1));if(ang>w.half)continue;
   w.hit.add(id);
   const k=Math.pow(1-ang/w.half,.65)*Math.pow(1-proj/range,.52);
   w.pending.push({id,body:b,bx,by,k,mass:Math.max(.25,mass)});
  }
  // Deliver at most five hit callbacks per update while retaining their exact
  // contact locations. Every pending limb will be serviced on later frames.
  for(let i=0;i<limit&&w.pending.length;i++){
   const h=w.pending.shift();if(this.game.bodies?.[h.id]!==h.body)continue;
   try{const bp=h.body.getWorldCenter(),imp=(12+37*w.q)*h.k*h.mass;
    h.body.applyLinearImpulse({x:w.ux*imp,y:w.uy*imp-(2.0+6.0*w.q)*h.k*h.mass},bp,true);
    h.body.applyAngularImpulse?.(rand(-.18,.18)*w.q*h.k*h.mass,true);
    if(h.k>.08)this.game.hit?.(h.id,(2.8+9.5*w.q)*h.k,h.bx,h.by,{noImpulse:true,speed:700+1800*w.q,weapon:'sonic'});
   }catch(e){console.warn('[v2.18 sonic hit]',e)}
  }
 }

 update(dt){
  if(this.pointerDown&&this.charge>0)this.charge=clamp(this.charge+dt*.72,0,1);
  this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*15));
  for(const w of this.waves){const previous=w.front;w.life=Math.max(0,w.life-dt);w.front=1180*(1-w.life/w.max);this.advanceWave(w,previous,w.front)}
  this.waves=this.waves.filter(w=>w.life>0||(w.pending&&w.pending.length>0));
  for(const f of this.fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=Math.exp(-dt*(f.kind==='note'?.65:2));f.vy*=Math.exp(-dt*(f.kind==='note'?.65:2));if(f.kind==='note')f.rot+=f.spin*dt}
  this.fx=this.fx.filter(f=>f.life>0).slice(-170)
 }
 draw(){const c=this.beginDraw();
  for(const w of this.waves){const t=1-w.life/w.max,fade=clamp(w.life/.42,0,1),len=w.front;c.save();c.translate(w.x,w.y);c.rotate(w.a);c.globalCompositeOperation='screen';c.lineCap='round';
   for(let i=0;i<7;i++){const rr=len-i*24;if(rr<12)continue;c.globalAlpha=fade*(.64-i*.055);c.strokeStyle=SONIC_COLORS[i];c.lineWidth=12-i*.7;c.beginPath();c.arc(0,0,rr,-.43,.43);c.stroke()}
   c.globalAlpha=fade*.52;c.strokeStyle='#fff5bd';c.lineWidth=3;c.beginPath();c.arc(0,0,Math.max(1,len-4),-.40,.40);c.stroke();c.restore()}
  for(const f of this.fx){const k=clamp(f.life/f.max,0,1),alpha=f.kind==='note'?clamp(k*3.2,0,1)*.95:k;
   if(f.kind==='note')sonicPixelNote(c,f.x,f.y,f.r,f.rot,f.glyph,f.color,alpha);
   else{c.save();c.globalCompositeOperation='screen';c.globalAlpha=alpha*.8;c.fillStyle=f.color;c.beginPath();c.arc(f.x,f.y,f.r,0,TAU);c.fill();c.restore()}}
  if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const p=this.pose(365,600,.34);this.drawSprite(c,this.images.gun,p,390,this.recoil*16,-.01);
   if(this.pointerDown&&this.charge>0){const m=this.local(p,245,0),q=this.charge;c.save();c.globalCompositeOperation='screen';c.translate(m.x,m.y);c.rotate(p.angle+(p.facing===-1?Math.PI:0));c.lineCap='round';
    // Four rounded Wi-Fi elements reveal sequentially as charge increases.
    const steps=[{r:12,color:SONIC_COLORS[0],at:0},{r:40,color:SONIC_COLORS[2],at:.20},{r:70,color:SONIC_COLORS[4],at:.46},{r:100,color:SONIC_COLORS[6],at:.72}];
    for(const st of steps){const opacity=clamp((q-st.at)*5,0,1);if(!opacity)continue;c.globalAlpha=opacity;c.strokeStyle=st.color;c.lineWidth=12;c.beginPath();c.arc(0,0,st.r,-.55,.55);c.stroke()}
    c.restore()}}
  this.endDraw(c)
 }
 onReset(){this.charge=0;this.waves.length=0;this.fx.length=0;this.cooldown=0}
}

class BearTrap extends OverlayWeapon{
 constructor(game,ui,canvas){super('trap',game,ui,canvas,8);this.traps=[];this.fx=[];this.cooldown=0;this.load()}
 async load(){[this.images.open,this.images.closed]=await Promise.all([img(BASE+'trap_open.webp'),img(BASE+'trap_closed.webp')]);this.ready=true}
 onDown(now,p){if(now<this.cooldown)return;this.cooldown=now+.25;if(this.traps.length>=4)this.traps.shift();this.traps.push({x:clamp(p.x,150,1770),y:GROUND-28,state:'open',part:null,strain:0,life:30,snap:0});tone(170,.06,.018,'square',.7)}
 snap(t,id){t.state='closed';t.part=id;t.snap=.18;t.strain=0;this.game.shake=Math.max(this.game.shake||0,3.5);tone(105,.12,.05,'square',.36);noise(.08,.03,850,'bandpass');for(let i=0;i<22;i++)this.fx.push({x:t.x,y:t.y-25,vx:rand(-260,260),vy:rand(-310,-60),life:rand(.15,.45),max:.45,r:rand(1,3)})}
 update(dt){for(const t of this.traps){t.life-=dt;t.snap=Math.max(0,t.snap-dt);if(t.state==='open'){let best=null,bd=1e9;for(const [id,b] of Object.entries(this.game.bodies||{})){let p;try{p=b.getWorldCenter()}catch{continue}const x=p.x*100,y=p.y*100,dx=x-t.x,dy=y-(t.y-30),d=Math.hypot(dx,dy);const limb=/foot|shin|thigh|hand|foreArm/i.test(id);if(d<(limb?115:82)&&d<bd){best=id;bd=d}}if(best)this.snap(t,best)}else if(t.part){const b=this.game.bodies?.[t.part];if(!b){t.state='open';t.part=null;continue}let p,v;try{p=b.getWorldCenter();v=b.getLinearVelocity()}catch{continue}const ax=t.x/100,ay=(t.y-35)/100,dx=ax-p.x,dy=ay-p.y,dist=Math.hypot(dx,dy),m=Math.max(.2,b.getMass()),ix=(dx*42-(v?.x||0)*6.8)*m*dt,iy=(dy*48-(v?.y||0)*7.4)*m*dt;try{b.applyLinearImpulse({x:clamp(ix,-2.8,2.8),y:clamp(iy,-3.2,3.2)},p,true)}catch{}if(dist>1.65)t.strain+=dt;else t.strain=Math.max(0,t.strain-dt*.8);if(t.strain>.48){this.game.hit?.(t.part,3.5,t.x,t.y,{noImpulse:true,speed:900,weapon:'trap'});t.state='broken';t.part=null;t.life=Math.min(t.life,1.2);this.game.shake=Math.max(this.game.shake||0,4);noise(.16,.04,500,'bandpass')}}}
 this.traps=this.traps.filter(t=>t.life>0);for(const f of this.fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=520*dt}this.fx=this.fx.filter(f=>f.life>0)}
 draw(){const c=this.beginDraw();for(const t of this.traps){const im=t.state==='open'?this.images.open:this.images.closed,w=t.state==='open'?260:220,h=w*(im.height/im.width);c.save();c.translate(t.x,t.y);if(t.state==='broken')c.rotate(.22);const s=t.snap>0?1+.08*Math.sin(t.snap*70):1;c.scale(s,s);c.drawImage(im,-w/2,-h*.72,w,h);c.restore()}for(const f of this.fx){c.save();c.globalAlpha=clamp(f.life/f.max,0,1);c.fillStyle='#ffd071';c.beginPath();c.arc(f.x,f.y,f.r,0,TAU);c.fill();c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const w=180,h=w*(this.images.open.height/this.images.open.width);c.save();c.globalAlpha=.55;c.drawImage(this.images.open,this.aimX-w/2,GROUND-h*.72,w,h);c.restore()}this.endDraw(c)}
 onReset(){this.traps.length=0;this.fx.length=0;this.cooldown=0}
}

class IndustrialPress extends OverlayWeapon{
 constructor(game,ui,canvas){super('press',game,ui,canvas,8);this.jobs=[];this.fx=[];this.cooldown=0;this.squashParts=new Map();this.load()}
 async load(){this.images.icon=await img(BASE+'press_icon.webp');this.ready=true}
 onDown(now,p){if(now<this.cooldown)return;this.cooldown=now+2.5;this.jobs.push({x:clamp(p.x,260,1660),t:0,state:'warn',y:-210,hit:false});tone(390,.08,.018,'square',.72)}
 impact(j){if(j.hit)return;j.hit=true;this.game.shake=Math.max(this.game.shake||0,18);this.captureSquash(j);noise(.42,.10,110,'lowpass');tone(42,.38,.09,'sine',.28);const half=235;for(const [id,b] of Object.entries(this.game.bodies||{})){let p;try{p=b.getWorldCenter()}catch{continue}const x=p.x*100,y=p.y*100,dx=Math.abs(x-j.x);if(dx>half||y<260||y>GROUND+40)continue;const k=Math.pow(1-dx/half,.5),m=Math.max(.25,b.getMass());try{b.applyLinearImpulse({x:(x<j.x?-1:1)*2.5*k*m,y:22*k*m},p,true);b.applyAngularImpulse?.(rand(-.18,.18)*k*m,true)}catch{}this.game.hit?.(id,11*k,x,y,{noImpulse:true,speed:2000,weapon:'press'})}for(let i=0;i<100;i++){const a=rand(Math.PI,TAU),sp=rand(80,620);this.fx.push({x:j.x+rand(-210,210),y:GROUND-15,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:rand(.2,.8),max:.8,r:rand(2,8),kind:i<55?'dust':'spark'})}}
 captureSquash(j){
  j.squash=[];
  for(const spec of this.game.rig?.specs||[]){
   const body=this.game.bodies?.[spec.id],v=spec.visual;
   if(!body||!v||!Number.isFinite(v.w)||!Number.isFinite(v.h))continue;
   let p;try{p=body.getWorldCenter()}catch{continue}
   if(Math.abs(p.x*100-j.x)>220||p.y*100<70||p.y*100>GROUND+45)continue;
   let item=this.squashParts.get(spec.id);
   if(!item||item.spec!==spec){item={spec,body,baseW:v.w,baseH:v.h,baseX:v.x||0,baseY:v.y||0};this.squashParts.set(spec.id,item)}
   j.squash.push(spec.id);
  }
 }
 // v2.23: silhouette compression is applied in the renderer to the complete impacted
 // group, not a tiny independent scale on each component. Physics bodies never teleport.
 squashFactor(j){if(j.state==='hold')return Math.min(1,.60+j.t*2.2);if(j.state==='rise'){const u=clamp(j.t/.62,0,1);return Math.pow(1-u,2.3)}return 0}
 squashing(){return this.jobs.some(j=>j.squash?.length&&this.squashFactor(j)>.02)}
 visualPart(part){
   const id=part.bodyId||part.id;let chosen=null,force=0;
   for(const j of this.jobs){if(!j.squash?.includes(id))continue;const k=this.squashFactor(j);if(k>force){force=k;chosen=j}}
   if(!chosen||force<=.002)return part;
   const floor=GROUND-31,ratio=1-.932*force;
   return {...part,x:chosen.x+(part.x-chosen.x)*(1+.28*force),
     y:floor+(part.y-floor)*ratio,w:part.w*(1+.52*force),
     h:Math.max(2,part.h*(1-.84*force)),a:part.a*(1-.86*force)};
 }
 visualJoint(pt){
   if(!this.squashing())return pt;
   for(const j of this.jobs){const k=this.squashFactor(j);
     if(k<.02||Math.abs(pt.x-j.x)>230||pt.y<70||pt.y>GROUND+45)continue;
     return {...pt,x:j.x+(pt.x-j.x)*(1+.28*k),y:GROUND-31+(pt.y-(GROUND-31))*(1-.932*k),r:Math.max(2,pt.r*(1-.68*k))};
   }return pt;
 }
 updateSquash(){
   // Refresh captured parts only; the original visual dimensions remain untouched.
   for(const [id,it] of this.squashParts)if(this.game.bodies?.[id]!==it.body||!this.game.rig?.specs?.includes(it.spec))this.squashParts.delete(id);
   for(const j of this.jobs)if(j.state==='rise'&&j.t>.61)j.squash=[];
 }
 restoreSquash(){for(const it of this.squashParts.values()){
  try{Object.assign(it.spec.visual,{w:it.baseW,h:it.baseH,x:it.baseX,y:it.baseY})}catch{}
 }this.squashParts.clear()}
 update(dt){for(const j of this.jobs){j.t+=dt;if(j.state==='warn'&&j.t>=.78){j.state='fall';j.t=0;tone(72,.25,.04,'sawtooth',.35)}else if(j.state==='fall'){const u=clamp(j.t/.26,0,1);j.y=lerp(-210,GROUND-105,u*u);if(u>=1){j.state='hold';j.t=0;this.impact(j)}}else if(j.state==='hold'&&j.t>=.42){j.state='rise';j.t=0}else if(j.state==='rise'){const u=clamp(j.t/.62,0,1);j.y=lerp(GROUND-105,-280,u);if(u>=1)j.state='done'}}this.jobs=this.jobs.filter(j=>j.state!=='done');this.updateSquash();for(const f of this.fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=(f.kind==='dust'?-20:460)*dt;f.vx*=Math.exp(-dt*(f.kind==='dust'?.8:1.2));if(f.kind==='dust')f.r+=16*dt}this.fx=this.fx.filter(f=>f.life>0).slice(-350)}
 draw(now){const c=this.beginDraw();for(const j of this.jobs){if(j.state==='warn'){const pulse=.32+.18*Math.sin(now*12);c.save();c.globalAlpha=.22+pulse;c.fillStyle='#ff4b32';c.fillRect(j.x-230,GROUND-32,460,26);c.strokeStyle='#ffc85c';c.lineWidth=5;c.strokeRect(j.x-230,GROUND-32,460,26);for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(j.x+i*75,GROUND-60);c.lineTo(j.x+i*75,GROUND-40);c.stroke()}c.restore();continue}const y=j.y;c.save();c.translate(j.x,y);c.fillStyle='#25282a';c.fillRect(-250,-900,500,820);c.fillStyle='#cf9c1f';c.fillRect(-235,-95,470,95);c.fillStyle='#191b1c';for(let x=-220;x<220;x+=52){c.save();c.translate(x,-88);c.rotate(-.55);c.fillRect(0,0,26,90);c.restore()}c.fillStyle='#73787c';c.fillRect(-215,-15,430,45);c.strokeStyle='#c5c9ca';c.lineWidth=5;c.strokeRect(-215,-15,430,45);c.restore()}for(const f of this.fx){const k=clamp(f.life/f.max,0,1);c.save();c.globalAlpha=f.kind==='dust'?.16*k:k;c.fillStyle=f.kind==='dust'?'#8a7967':'#ffd36d';c.beginPath();c.arc(f.x,f.y,f.r,0,TAU);c.fill();c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const w=155,h=w*(this.images.icon.height/this.images.icon.width);c.save();c.globalAlpha=.76;c.drawImage(this.images.icon,this.aimX+45,this.aimY-130,w,h);c.restore()}this.endDraw(c)}
 onReset(){this.restoreSquash();this.jobs.length=0;this.fx.length=0;this.cooldown=0}
}

class Morphizer extends OverlayWeapon{
 constructor(game,ui,canvas){super('morphizer',game,ui,canvas,10);this.mode=1;this.effects=new Map();this.beams=[];this.cooldown=0;this.recoil=0;this.load()}
 async load(){this.images.gun=await img(BASE+'morphizer.webp');this.ready=true}
 modeButtons(){return[{m:1,x:1495,y:820,label:'+'},{m:0,x:1570,y:820,label:'1:1'},{m:-1,x:1645,y:820,label:'−'}]}
 buttonAt(p){return this.modeButtons().find(b=>Math.abs(p.x-b.x)<=34&&Math.abs(p.y-b.y)<=30)}
 onDown(now,p){const btn=this.buttonAt(p);if(btn){this.mode=btn.m;this.pointerDown=false;tone(btn.m>0?720:btn.m<0?320:520,.06,.018,'square',1.05);return}if(now<this.cooldown)return;this.cooldown=now+.22;this.shoot(p)}
 shoot(p){const pose=this.pose(350,600,.34),m=this.local(pose,178,-12),id=this.game.pick?.(p.x,p.y),color=this.mode>0?'#FF8800':this.mode<0?'#ffb13b':'#ffe1a0';this.beams.push({x1:m.x,y1:m.y,x2:p.x,y2:p.y,life:.18,max:.18,color});this.recoil=1;tone(this.mode>0?620:this.mode<0?260:450,.12,.028,'sine',1.35);if(!id)return;const sp=(this.game.rig?.specs||[]).find(s=>s.id===id),body=this.game.bodies?.[id];if(!sp?.visual||!body)return;let e=this.effects.get(id);if(!e){e={id,spec:sp,base:{w:sp.visual.w,h:sp.visual.h,x:sp.visual.x||0,y:sp.visual.y||0},scale:1,target:1,body};this.effects.set(id,e)}const step=.38;e.target=this.mode===0?1:clamp(e.target+(this.mode>0?step:-step),.46,2.25);this.game.hit?.(id,.3,p.x,p.y,{noImpulse:true,speed:150,weapon:'morphizer'});this.game.shake=Math.max(this.game.shake||0,2.2)}
 update(dt){this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*18));for(const [id,e] of [...this.effects]){if(this.game.bodies?.[id]!==e.body||!this.game.rig?.specs?.includes(e.spec)){this.effects.delete(id);continue}e.scale+=(e.target-e.scale)*(1-Math.exp(-dt*9));const v=e.spec.visual,s=e.scale;v.w=e.base.w*s;v.h=e.base.h*s;v.x=e.base.x;v.y=e.base.y;v.__morphScale=s;if(id==='head')v.y=e.base.y-(e.base.h*(s-1))/2;else if(/upperArm|foreArm|hand|thigh|shin/i.test(id))v.y=e.base.y+(e.base.h*(s-1))/2;try{if(s>1.02){const p=e.body.getWorldCenter(),m=Math.max(.2,e.body.getMass()),extra=(s*s-1)*m*2.2;e.body.applyForceToCenter({x:0,y:extra},true);if(s>1.6)e.body.applyTorque?.(rand(-.12,.12)*m,true)}}catch{}}for(const b of this.beams)b.life-=dt;this.beams=this.beams.filter(b=>b.life>0)}
 draw(){const c=this.beginDraw();for(const b of this.beams){const k=clamp(b.life/b.max,0,1);c.save();c.globalCompositeOperation='screen';c.globalAlpha=k*.9;c.strokeStyle=b.color;c.lineWidth=12*k+3;c.shadowColor=b.color;c.shadowBlur=20;c.beginPath();c.moveTo(b.x1,b.y1);c.lineTo(b.x2,b.y2);c.stroke();c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const p=this.pose(350,600,.34);this.drawSprite(c,this.images.gun,p,380,this.recoil*11,-.01);for(const b of this.modeButtons()){const active=this.mode===b.m;c.save();c.fillStyle=active?'rgba(255,229,115,.96)':'rgba(25,22,21,.82)';c.strokeStyle=active?'#fff1a7':'#8e7d70';c.lineWidth=3;c.beginPath();c.roundRect(b.x-34,b.y-30,68,60,14);c.fill();c.stroke();c.fillStyle=active?'#3b2e1e':'#fff';c.font='800 28px Montserrat';c.textAlign='center';c.textBaseline='middle';c.fillText(b.label,b.x,b.y+1);c.restore()}const id=this.game.pick?.(this.aimX,this.aimY);if(id){c.save();c.strokeStyle=this.mode>0?'#FF8800':this.mode<0?'#ffb13b':'#ffe994';c.lineWidth=4;c.setLineDash([12,9]);c.beginPath();c.arc(this.aimX,this.aimY,34,0,TAU);c.stroke();c.restore()}}this.endDraw(c)}
 restoreAll(){for(const e of this.effects.values()){try{Object.assign(e.spec.visual,e.base);delete e.spec.visual.__morphScale}catch{}}this.effects.clear()}
 onReset(){this.restoreAll();this.beams.length=0;this.cooldown=0;this.recoil=0;this.mode=1}
}

function boot(){if(!window.__FNAF_GAME||!window.__FNAF_UI||!document.getElementById('game')||!window.__FNAF_WEAPON_HUB){setTimeout(boot,40);return}if(window.__FNAF_WEAPONS_V157)return;const g=window.__FNAF_GAME,u=window.__FNAF_UI,c=document.getElementById('game'),sonic=new SonicCannon(g,u,c),trap=new BearTrap(g,u,c),press=new IndustrialPress(g,u,c),morphizer=new Morphizer(g,u,c);const oldReset=g.reset.bind(g);g.reset=function(...args){sonic.onReset();trap.onReset();press.onReset();morphizer.onReset();return oldReset(...args)};window.__FNAF_SONIC=sonic;window.__FNAF_TRAP=trap;window.__FNAF_PRESS=press;window.__FNAF_MORPHIZER=morphizer;window.__FNAF_WEAPONS_V157={version:'1.57',sonic,trap,press,morphizer};document.documentElement.dataset.weaponsV157='ready';console.info('[FNAF v1.57] Sonic + Trap + Industrial Press + Morphizer ready')}
boot();
})();

;
