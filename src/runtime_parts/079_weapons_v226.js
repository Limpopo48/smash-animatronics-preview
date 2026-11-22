// weapons_v226.js
(()=>{'use strict';
/* v2.26 stage 1 — separate physical gameplay for Tornado, Bubble and Speed Car.
 * Historic weapon IDs remain intact to preserve unlock data and index positions.
 * All particle art/physics shares one update and one Canvas; no additional RAF per weapon. */
const W=1920,H=1080,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const activePaused=()=>Boolean(window.__FNAF_PLATFORM_PAUSED||window.__FNAF_RUNTIME_PAUSED||document.hidden||window.__FNAF_UI?.modal||window.__FNAF_UI?.panel>.35);
const sys={},imgs={}; let root,ctx,game,ui,hub,prev=0,oldControllers={},lastPainted=false;
const imageIds={car:'car_body',wheel:'car_wheel',bubble:'bubble_gun',tornado:'tornado_reference'};
function loadImages(){const list=Object.entries(imageIds).map(([k,n])=>new Promise(resolve=>{const i=new Image();imgs[k]=i;i.onload=()=>resolve(true);i.onerror=()=>{console.warn('[226] image missing',n);resolve(false)};i.src='assets/weapons/v226/'+n+'.webp'}));return Promise.all(list)}
function pos(b){try{const p=b.getWorldCenter();return{x:p.x*100,y:p.y*100}}catch{return null}}
function worlds(){const a=[{game,slot:0}];for(const e of window.__FNAF_MULTI?.extras||[])if(e.game&&e.game!==game)a.push({game:e.game,slot:e.id??(a.length)});return a}
function allBodies(){const a=[];for(const w of worlds())for(const [id,b] of Object.entries(w.game?.bodies||{})){if(!b?.getWorldCenter)continue;const p=pos(b);if(p)a.push({...w,id,body:b,x:p.x,y:p.y})}return a}
function near(x,y,r=250){let best=null,d=r;for(const q of allBodies()){const a=Math.hypot(x-q.x,y-q.y);if(a<d){best=q;d=a}}return best}
function impulse(q,ix,iy){try{const b=q.body,m=Math.max(.15,b.getMass());b.applyLinearImpulse({x:ix*m,y:iy*m},b.getWorldCenter(),true);b.setAwake?.(true)}catch{}}
function hit(q,dmg,x=q.x,y=q.y){try{q.game.hit?.(q.id,dmg,x,y,{noImpulse:true,speed:10,weapon:q.weapon||'impact'})}catch(e){console.warn('[226 hit]',e)}}
function map(ev){const canvas=document.getElementById('game'),r=canvas.getBoundingClientRect(),scale=Math.min(r.width/W,r.height/H)||1;return{x:(ev.clientX-r.left-(r.width-W*scale)/2)/scale,y:(ev.clientY-r.top-(r.height-H*scale)/2)/scale}}
function image(c,img,x,y,w,h,angle=0){if(!(img?.naturalWidth>0))return;c.save();c.translate(x,y);c.rotate(angle);c.drawImage(img,-w/2,-h/2,w,h);c.restore()}
const tint=(c,x,y,r,color,alpha=1)=>{c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.restore()};
class Weapon226{constructor(id){this.id=id;this.selected=false;this.ready=true;this.aimX=960;this.aimY=650;this.cooldown=0;this.held=false;this.pointerId=null;this.live=null;this.testFires=0}
 active(){return this.selected&&!activePaused()}
 onDown(x,y){this.aimX=x;this.aimY=y;this.held=true}
 onUp(){this.held=false}
 onReset(){this.live=null;this.held=false;this.pointerId=null;this.cooldown=0}
 update(dt){} draw(c){}
}
class Tornado extends Weapon226{
 constructor(){super('trap')}
 onDown(x,y){super.onDown(x,y);if(this.live||this.cooldown>0)return;
  this.live={time:0,life:6.2,passes:3,x:-200,y:clamp(y,590,900),radius:390,seed:Math.random()*TAU,nextPulse:new Map(),damage:0};
  this.testFires++;this.cooldown=7.0}
 update(dt){this.cooldown=Math.max(0,this.cooldown-dt);const o=this.live;if(!o||dt<=0)return;
  o.time+=dt;const f=clamp(o.time/o.life,0,1),u=Math.min(o.passes-.000001,f*o.passes),cycle=Math.floor(u),phase=u-cycle,turn=cycle%2?-1:1;
  o.x=turn<0?2120-2320*phase:-200+2320*phase;
  // One damage pulse per animatronic, not per limb; physical forces affect all limbs.
  // This keeps the storm impactful without 15 overlapping damage events per frame.
  const affected=new Map();
  for(const q of allBodies()){
   const dx=q.x-o.x,dy=q.y-(o.y-110),d=Math.hypot(dx,dy);
   if(d>o.radius||d<3)continue;
   const k=Math.pow(Math.max(0,1-d/o.radius),.5),m=Math.max(.15,q.body.getMass());
   try{
    const swirlX=-(dy/d)*40*turn,swirlY=(dx/d)*38*turn;
    // Pull horizontally into the eye, lift against gravity, and spin the joints.
    q.body.applyForceToCenter({x:m*(swirlX-dx*.17)*k,y:m*(swirlY-165)*k},true);
    q.body.applyAngularImpulse(turn*m*.055*dt*60*k,true);
    if(k>.27&&o.time<.75){q.body.applyLinearImpulse({x:-dx/d*m*.17,y:-m*.23},q.body.getWorldCenter(),true)}
    q.body.setAwake?.(true);
   }catch(e){if(!o.warned){o.warned=true;console.warn('[226 tornado physics]',e)}}
   if(k>.22){const slot=String(q.slot??0),prior=affected.get(slot);
    if(!prior||k>prior.strength)affected.set(slot,{q,strength:k})}
  }
  for(const [slot,{q,strength}] of affected){
   if(o.time<(o.nextPulse.get(slot)||0))continue;
   o.nextPulse.set(slot,o.time+.34);
   hit({...q,weapon:'trap'},8+Math.round(strength*9),q.x,q.y);
   o.damage++;
  }
  if(f>=1)this.live=null;
 }
 draw(c){const o=this.live;if(!o)return;const fade=Math.min(1,o.time/.35,(o.life-o.time)/.5);c.save();c.translate(o.x,o.y);c.globalAlpha=clamp(fade,0,1);
  // Widened storm cone matches its physical influence zone.
  for(let k=0;k<16;k++){const h=k/15,r=38+h*225,cy=-h*370,phase=o.time*10+o.seed+h*9;
   c.save();c.globalAlpha=(.14+.19*h)*fade;c.strokeStyle=k%3?'#c8d7df':'#9cb2c0';c.lineWidth=10+h*13;c.beginPath();c.ellipse(0,cy,r,r*.24,phase*.19,phase,phase+Math.PI*1.7);c.stroke();c.restore()}
  for(let n=0;n<13;n++){const yy=-((n/13)*360),phase=o.time*8+n*2.4,r=35+(n/13)*200,x=Math.cos(phase)*r;
   c.fillStyle=n%2?'rgba(173,192,207,.55)':'rgba(211,220,226,.50)';c.beginPath();c.arc(x,yy+Math.sin(phase)*17,3+(n%4),0,TAU);c.fill()}c.restore()}
}
class Bubble extends Weapon226{
 constructor(){super('railgun');this.charge=0;this.waiting=false;this.gunX=360;this.gunY=795}
 onDown(x,y){this.aimX=x;this.aimY=y;if(this.cooldown>0||this.live)return;this.held=true;this.charge=0;this.waiting=true;this.gunX=clamp(x-220,160,1500);this.gunY=clamp(y+70,430,890)}
 onUp(x=this.aimX,y=this.aimY){if(!this.waiting)return;this.held=false;this.waiting=false;const radius=clamp(115+this.charge*268,115,383);const anchor=near(x,y,500)||near(960,570,2200);
  const chosen=anchor?.slot??null;
  // The centre starts near the torso/pelvis rather than an arbitrary click on a foot.
  const torso=allBodies().find(q=>q.slot===chosen&&(q.id==='torso'||q.id==='pelvis'))||anchor;
  this.live={x:clamp(torso?.x??x,250,1670),y:clamp(torso?.y??y,260,810),r:radius,q:this.charge,t:0,life:4.5+this.charge*1.0,slot:chosen,shake:0};
  this.testFires++;this.cooldown=5.0}
 onReset(){super.onReset();this.waiting=false;this.charge=0}
 update(dt){this.cooldown=Math.max(0,this.cooldown-dt);if(this.waiting)this.charge=clamp(this.charge+dt*.47,0,1);const o=this.live;if(!o||dt<=0)return;
  o.t+=dt;
  // The bubble rises as a container, while physics joints continue to constrain the bones.
  o.y-=dt*(98+o.q*175);o.x+=Math.sin(o.t*2.2)*dt*13;
  for(const q of allBodies()){
   if(o.slot!==null&&q.slot!==o.slot)continue;
   const dx=o.x-q.x,dy=o.y-q.y,d=Math.hypot(dx,dy),mass=Math.max(.12,q.body.getMass());
   const influence=o.r+150;if(d>influence)continue;
   const k=clamp(1-d/influence,.25,1),full=o.q>.82;
   // Small bubbles tug one limb; a charged bubble supports the entire attached rig.
   const strength=full?1:.45+.55*o.q;
   // At full charge, fold hands and feet up around the inner circular boundary.
   const distal=/^(hand|foot|foreArm|shin)/.test(q.id),side=q.id.endsWith('L')?-1:1;
   const tx=o.x+(full&&distal?side*o.r*.37:0);
   const ty=o.y+(full&&distal?-o.r*.27:0);
   try{
    // Damped velocity servo: strong enough to lift a whole rig, but bounded so
    // it cannot explosively throw joints beyond the bubble on fast devices.
    const v=q.body.getLinearVelocity?.()||{x:0,y:0};
    const desiredVy=-(1.35+o.q*2.0),fy=clamp((desiredVy-v.y)*20+(ty-q.y)*.085,-65,42);
    const fx=clamp((tx-q.x)*.10-v.x*9,-38,38);
    q.body.applyForceToCenter({x:mass*fx*k*strength,y:mass*fy*k*strength},true);
    if(full&&distal)q.body.applyAngularImpulse?.(side*mass*.012,true);
    q.body.setAwake?.(true)
   }catch(e){if(!o.warned){o.warned=true;console.warn('[Bubble carry]',e)}}
  }
  if(o.t>=o.life||o.y<-(o.r*.4)){
   for(const q of allBodies())if(o.slot===null||q.slot===o.slot){const d=Math.hypot(q.x-o.x,q.y-o.y);if(d<o.r+170)impulse(q,Math.sin(o.t+q.x)*.7,2.4)}
   this.live=null
  }
 }
 draw(c){const o=this.live;if(!this.selected&&!o&&!this.waiting)return;
  if(this.selected){image(c,imgs.bubble,this.gunX,this.gunY,245,188);if(this.waiting){c.save();c.globalAlpha=.58;c.strokeStyle='#a5eaff';c.lineWidth=5;c.beginPath();c.arc(this.aimX,this.aimY,115+this.charge*268,0,TAU);c.stroke();c.restore()}}
  if(!o)return;c.save();const wobble=1+Math.sin(o.t*7)*.02;c.translate(o.x,o.y);c.scale(wobble,1/wobble);const grd=c.createRadialGradient(-o.r*.33,-o.r*.32,3,0,0,o.r);grd.addColorStop(0,'rgba(255,255,255,.13)');grd.addColorStop(.67,'rgba(122,230,245,.07)');grd.addColorStop(1,'rgba(202,88,244,.15)');c.fillStyle=grd;c.beginPath();c.arc(0,0,o.r,0,TAU);c.fill();const hues=['#8ef4ff','#ffa7dd','#faffac','#98b6ff'];for(let i=0;i<4;i++){c.globalAlpha=.44;c.strokeStyle=hues[i];c.lineWidth=5-i*.8;c.beginPath();c.arc(0,0,o.r-(i*2),-1.15+i*.52,1.5+i*.5);c.stroke()}c.globalAlpha=.7;c.fillStyle='#fff';c.beginPath();c.ellipse(-o.r*.34,-o.r*.45,o.r*.19,o.r*.06,-.6,0,TAU);c.fill();c.restore()}
}
class SpeedCar extends Weapon226{
 constructor(){super('cryo');this.trackY=881;this.motorAudio=null}
 onDown(x,y){super.onDown(x,y);if(this.live||this.cooldown>0)return;this.trackY=881;this.live={x:-470,px:-470,startX:-470,y:this.trackY,t:0,life:1.35,hit:new Set(),smoke:[]};this.motorAudio=window.__FNAF_AUDIO_STAGE11?.play('car')||null;this.cooldown=3.4;this.testFires++}
 update(dt){this.cooldown=Math.max(0,this.cooldown-dt);const o=this.live;if(!o||dt<=0)return;
  o.t+=dt;o.px=o.x;o.x=-470+2870*clamp(o.t/o.life,0,1);
  // Swept collision handles >2000 pixels/s without tunneling past small limb fixtures.
  const midY=o.y-50,minX=Math.min(o.px,o.x)-70,maxX=Math.max(o.px,o.x)+70;
  for(const q of allBodies()){if(q.x<minX||q.x>maxX||q.y<midY-180||q.y>midY+150)continue;const key=q.slot+':'+q.id;if(o.hit.has(key))continue;o.hit.add(key);impulse(q,21,-14);if(o.hit.size<=8){hit({...q,weapon:'cryo'},5.7,q.x,q.y);if(q.slot===0)game.shake=Math.max(game.shake||0,8)}}
  if(o.t>=o.life){window.__FNAF_AUDIO_STAGE11?.stop(this.motorAudio);this.motorAudio=null;this.live=null}
 }
 onReset(){window.__FNAF_AUDIO_STAGE11?.stop(this.motorAudio);this.motorAudio=null;super.onReset()}
 draw(c){const o=this.live;if(!o)return;const w=650,h=420;const wheel=122;c.save();c.globalAlpha=.20;c.fillStyle='#4b4040';c.beginPath();c.ellipse(o.x,989,340,27,0,0,TAU);c.fill();for(let i=0;i<4;i++){c.globalAlpha=.1*(1-i/4);c.fillStyle='#d4b8a7';c.fillRect(o.x-w/2-50-(i*60),o.y-10,160,9+i*5)}c.restore();
  const spin=(o.x-o.startX)/(wheel/2); /* centred alpha wheel + distance-driven rotation, correct hub */image(c,imgs.wheel,o.x-175,o.y+42,wheel,wheel,spin);image(c,imgs.wheel,o.x+180,o.y+43,wheel,wheel,spin);image(c,imgs.car,o.x,o.y-22,w,h);
 }
}
function pointerDown(ev){if(ev.button>0||ev.isPrimary===false)return;const sel=Object.values(sys).find(x=>x.selected);if(!sel||activePaused())return;const p=map(ev);if(p.x<0||p.x>W||p.y<0||p.y>H||ui?.hit?.(p.x,p.y))return;for(const other of Object.values(sys))if(other!==sel){other.pointerId=null;other.held=false;if(other.waiting){other.waiting=false;other.charge=0}}sel.onDown(p.x,p.y);sel.pointerId=ev.pointerId;ev.preventDefault();ev.stopImmediatePropagation();try{ev.target?.setPointerCapture?.(ev.pointerId)}catch{}}
function pointerMove(ev){const sel=Object.values(sys).find(x=>x.selected);if(!sel)return;const p=map(ev);sel.aimX=p.x;sel.aimY=p.y;if(sel.pointerId===ev.pointerId){ev.preventDefault();ev.stopImmediatePropagation()}}
function pointerUp(ev){const sel=Object.values(sys).find(x=>x.selected&&x.pointerId===ev.pointerId);if(!sel)return;const p=map(ev);sel.onUp(p.x,p.y);sel.pointerId=null;ev.preventDefault();ev.stopImmediatePropagation()}
function pointerCancel(ev){const sel=Object.values(sys).find(x=>x.pointerId===ev.pointerId);if(!sel)return;sel.pointerId=null;sel.held=false;if(sel.waiting){sel.waiting=false;sel.charge=0}ev.stopImmediatePropagation()}
function resetAll(){for(const s of Object.values(sys))s.onReset();prev=game?.time||0}
function frame(){if(!ctx)return;const base=document.getElementById('game');if(base&&(root.width!==base.width||root.height!==base.height)){root.width=base.width;root.height=base.height}const now=game?.time||0,dt=activePaused()?0:clamp(now-prev,0,.05);prev=now;
  /* A weapon change can occur without a pointerup on our canvas. Never keep a charge/gesture active for an unselected gun. */
  for(const s of Object.values(sys))if((!s.selected||activePaused())&&(s.held||s.waiting||s.pointerId!==null)){s.held=false;s.pointerId=null;if(s.waiting){s.waiting=false;s.charge=0}}
  if(dt>0)for(const s of Object.values(sys))s.update(dt);
  const drawing=!activePaused()&&Object.values(sys).some(s=>s.live||s.waiting||(s.selected&&s.id==='railgun'));
  if(drawing||lastPainted){const width=root.width,height=root.height;ctx.clearRect(0,0,width,height);if(drawing){const scale=Math.min(width/W,height/H)||1;ctx.save();ctx.translate((width-W*scale)/2,(height-H*scale)/2);ctx.scale(scale,scale);for(const s of Object.values(sys))s.draw(ctx);ctx.restore()}}lastPainted=drawing;
  requestAnimationFrame(frame)
}
function install(){if(window.__FNAF_WEAPONS_V226)return true;hub=window.__FNAF_WEAPON_HUB;game=window.__FNAF_GAME;ui=window.__FNAF_UI;const canvas=document.getElementById('game');if(!hub||!game||!ui||!canvas)return false;
  Object.assign(sys,{trap:new Tornado(),railgun:new Bubble(),cryo:new SpeedCar()});
  // Deterministic registration regardless of late legacy module startup.
  // Prior versions only changed thumbnails and relied on one-time register order.
  const originalRegister=hub.register.bind(hub);
  const legacyDisable=s=>{if(!s)return;s.selected=false;s.held=false;s.pointerDown=false;s.pointerId=null;s.waiting=false;try{s.end?.()}catch{}};
  for(const id of Object.keys(sys)){
   oldControllers[id]=hub.systems[id];legacyDisable(oldControllers[id]);
   /* Uses game.time (already slowed) in this module's RAF: prevent Time197 from multiplying dt a second time. */
   window.__FNAF_TIME_V197?.systems?.add(sys[id]);
   originalRegister(id,sys[id]);
   sys[id].selected=window.__FNAF_ACTIVE_WEAPON===id;
  }
  // A legacy asynchronous installer may call register('cryo') after us.
  // Never let it silently replace the car with the old Reboot Gun.
  hub.register=function(id,s){if(Object.prototype.hasOwnProperty.call(sys,id)&&s!==sys[id]){
    oldControllers[id]=s;legacyDisable(s);return;
   }return originalRegister(id,s)};
  // Keep the selected state exclusive if an existing save restored one of the new IDs.
  if(Object.keys(sys).includes(window.__FNAF_ACTIVE_WEAPON))hub.select(window.__FNAF_ACTIVE_WEAPON);
  root=document.createElement('canvas');root.id='v226-weapons';Object.assign(root.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'8'});document.body.appendChild(root);ctx=root.getContext('2d');const resize=()=>{root.width=canvas.width||innerWidth;root.height=canvas.height||innerHeight};resize();addEventListener('resize',resize);
  canvas.addEventListener('pointerdown',pointerDown,true);canvas.addEventListener('pointermove',pointerMove,true);canvas.addEventListener('pointerup',pointerUp,true);canvas.addEventListener('pointercancel',pointerCancel,true);canvas.addEventListener('lostpointercapture',pointerCancel,true);
  const previousReset=game.reset.bind(game);game.reset=function(...a){resetAll();return previousReset(...a)};
  window.__FNAF_WEAPONS_V226={version:'2.26-stage6',systems:sys,oldControllers,resetAll,worlds, get ready(){return !!(imgs.car?.naturalWidth&&imgs.bubble?.naturalWidth)},status(){return Object.fromEntries(Object.entries(sys).map(([id,s])=>[id,{controller:s.constructor.name,registered:hub.systems[id]===s,selected:s.selected,ready:s.ready,shots:s.testFires}]))}};
  loadImages().then(()=>{sys.trap.ready=true;sys.railgun.ready=!!imgs.bubble?.naturalWidth;sys.cryo.ready=!!imgs.car?.naturalWidth;console.info('[v226] stage6 controllers ready',window.__FNAF_WEAPONS_V226.status())});
  prev=game.time||0;requestAnimationFrame(frame);return true
}
function boot(){if(!install())setTimeout(boot,80)}boot();
})();

;
