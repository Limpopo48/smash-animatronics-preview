// weapons_v188.js
(()=>{'use strict';
const W=1920,H=1080,GROUND=925,TAU=Math.PI*2,BASE='assets/weapons/v188/';
const HUB=window.__FNAF_WEAPON_HUB;if(!HUB)return;const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
const img=u=>new Promise((res,rej)=>{const i=new Image;i.onload=()=>res(i);i.onerror=()=>rej(new Error('Asset '+u));i.src=u});
function hitSeg(game,x0,y0,x1,y1,step=10){const d=Math.max(1,Math.hypot(x1-x0,y1-y0)),n=Math.ceil(d/step);for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,id=game.pick?.(x,y);if(id)return{id,x,y}}return null}
function core(){return window.__FNAF_PHYSICS_V171?.core||window.__FNAF_PHYSICS_V170?.core}
function tone(freq=180,dur=.08,gain=.02,type='triangle'){if(window.__FNAF_SUPPRESS_WEAPON_SYNTH)return;try{const C=window.__FNAF_V188_AC||(window.__FNAF_V188_AC=new (AudioContext||webkitAudioContext)()),o=C.createOscillator(),g=C.createGain(),t=C.currentTime;C.resume?.();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(45,freq*.55),t+dur);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(GameSound.output(C));o.start(t);o.stop(t+dur+.02)}catch{}}
class O{constructor(name,g,u,canvas,z=10){this.name=name;this.game=g;this.ui=u;this.canvas=canvas;this.selected=false;this.pointerDown=false;this.pointerId=null;this.aimX=960;this.aimY=520;this.ready=false;this.images={};this.prev=performance.now();this.overlay=document.createElement('canvas');this.overlay.id=`weapon-${name}-v188`;Object.assign(this.overlay.style,{position:'fixed',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:String(z)});document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext('2d');this.resize();addEventListener('resize',()=>this.resize());HUB.register(name,this);requestAnimationFrame(t=>this.loop(t))}resize(){this.overlay.width=this.canvas.width||innerWidth;this.overlay.height=this.canvas.height||innerHeight}begin(){const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);const n=Math.min(w/W,h/H),ox=(w-W*n)/2,oy=(h-H*n)/2;c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,W,H);c.clip();window.__FNAF_GAMEFEEL?.camera.apply(c,this.game);return c}end(c){window.__FNAF_GAMEFEEL?.camera.restore(c);c.restore()}loop(ms){const now=ms/1000,dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;if(this.ready){if(!window.__FNAF_PLATFORM_PAUSED)this.update?.(dt,now);if (this.hasVisuals()) {this.draw(now);this.hadVisuals=true;}
 else if (this.hadVisuals) {this.ctx.clearRect(0,0,this.overlay.width,this.overlay.height);this.hadVisuals=false;}
 }requestAnimationFrame(t=>this.loop(t))}onReset(){this.pointerDown=false;this.pointerId=null}}
class Slap extends O{
 hasVisuals(){return this.fx.length;}
constructor(g,u,c){super('slap',g,u,c,10);this.fx=[];this.cool=0;this.load()}async load(){this.images.hand=await img(BASE+'slap.webp');this.ready=true}onDown(now,p){if(!this.ready||now<this.cool)return;this.cool=now+.32;const id=this.game.pick?.(p.x,p.y),fromLeft=p.x>=W*.5,dir=fromLeft?1:-1;this.fx.push({x:p.x,y:p.y,t:0,dir,id});if(id){try{this.game.hit?.(id,2.15,p.x,p.y,{noImpulse:true,speed:8,weapon:'slap'});core()?.applyImpact?.(id,{x:p.x-dir*70,y:p.y,referenceDeltaV:4.4,kind:'slap',dir:{x:dir,y:-.08}})}catch{}}this.game.shake=Math.max(this.game.shake||0,3.6);window.__FNAF_AUDIO_STAGE11?.play('slap')}update(dt){for(const f of this.fx)f.t+=dt;this.fx=this.fx.filter(f=>f.t<.38)}draw(){const c=this.begin();for(const f of this.fx){const t=f.t/.38,q=t<.52?t/.52:1-(t-.52)/.48,e=1-Math.pow(1-clamp(q,0,1),3),x=f.x-f.dir*(250-215*e),a=f.dir>0?.18:-.18;c.save();c.translate(x,f.y+15);c.scale(f.dir,1);c.rotate(a);const h=230,w=h*this.images.hand.width/this.images.hand.height;c.drawImage(this.images.hand,-w*.62,-h*.50,w,h);c.restore();if(t>.42&&t<.72){const k=1-Math.abs((t-.57)/.15);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.6*k;c.strokeStyle='#fff0a8';c.lineWidth=5;c.beginPath();c.arc(f.x,f.y,25+55*(1-k),0,TAU);c.stroke();c.restore()}}this.end(c)}onReset(){super.onReset();this.fx.length=0;this.cool=0}}
class Tennis extends O{
 hasVisuals(){return this.selected || this.balls.length || this.fx.length;}

 constructor(g,u,c){super('tennis',g,u,c,9);this.balls=[];this.fx=[];this.next=0;this.recoil=0;this.load()}
 async load(){this.images.gun=await img(BASE+'tennis_gun.webp');this.images.ball=await img(BASE+'tennis_ball.webp');this.ready=true}
 fire(now){
  if(!this.ready||now<this.next)return;this.next=now+.145;
  const side=this.aimX<W*.5?-1:1,gx=this.aimX-side*135,gy=this.aimY+70,ang=Math.atan2(this.aimY-gy,this.aimX-gx);
  // v1.89: real muzzle is slightly above the sprite centreline and farther forward.
  const lx=142,ly=-16,ca=Math.cos(ang),sa=Math.sin(ang),mx=gx+ca*lx-sa*ly,my=gy+sa*lx+ca*ly,sp=1120;
  this.balls.push({x:mx,y:my,px:mx,py:my,vx:ca*sp,vy:sa*sp,a:0,va:rand(-12,12),life:7,b:0,sq:0,sqA:ang});
  this.recoil=1;this.fx.push({x:mx,y:my,t:.10});tone(240,.035,.013,'triangle')
 }
 onDown(now){this.fire(now)}
 squash(b,a){b.sq=1;b.sqA=a}
 update(dt,now){
  this.recoil*=Math.exp(-dt*15);if(this.pointerDown)this.fire(now);const out=[];
  for(const b of this.balls){
   b.life-=dt;b.px=b.x;b.py=b.y;b.sq*=Math.exp(-dt*18);
   const gs=window.__FNAF_GRAVITY_V188?.active?window.__FNAF_GRAVITY_V188.factor:1;b.vy+=460*gs*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt;
   const h=hitSeg(this.game,b.px,b.py,b.x,b.y,11);
   if(h){
    const inA=Math.atan2(b.vy,b.vx),speed=Math.max(1,Math.hypot(b.vx,b.vy));
    try{this.game.hit?.(h.id,.42,h.x,h.y,{noImpulse:true,speed:6,weapon:'tennis'});const body=this.game.bodies?.[h.id],m=Math.max(.2,body?.getMass?.()||1);body?.applyLinearImpulse?.({x:b.vx/speed*m*.27,y:b.vy/speed*m*.24},body.getWorldCenter(),true);core()?.notifyImpact?.(.18,'tennis')}catch{}
    const outA=inA+Math.PI+rand(-.62,.62),outS=speed*rand(.50,.69);b.vx=Math.cos(outA)*outS;b.vy=Math.sin(outA)*outS;b.va+=rand(-7,7);b.b++;b.x=b.px;b.y=b.py;this.squash(b,inA)
   }
   if(b.x<35||b.x>1885){const right=b.x<35;b.x=clamp(b.x,35,1885);b.vx=(right?1:-1)*Math.abs(b.vx)*rand(.74,.84);b.vy+=rand(-90,90);b.b++;this.squash(b,0)}
   if(b.y<35){b.y=35;b.vy=Math.abs(b.vy)*rand(.70,.82);b.vx+=rand(-55,55);b.b++;this.squash(b,Math.PI/2)}
   if(b.y>GROUND-24){b.y=GROUND-24;b.vy=-Math.abs(b.vy)*rand(.68,.82);b.vx=b.vx*rand(.86,.96)+rand(-75,75);b.va+=rand(-5,5);b.b++;this.squash(b,Math.PI/2)}
   if(b.life>0&&b.b<14&&Math.hypot(b.vx,b.vy)>65)out.push(b)
  }
  this.balls=out.slice(-30);for(const f of this.fx)f.t-=dt;this.fx=this.fx.filter(f=>f.t>0)
 }
 draw(){
  const c=this.begin();
  for(const b of this.balls){const sq=clamp(b.sq,0,1),size=54;c.save();c.translate(b.x,b.y);c.rotate(b.sqA||0);c.scale(1+.24*sq,1-.19*sq);c.rotate(b.a-(b.sqA||0));c.drawImage(this.images.ball,-size/2,-size/2,size,size);c.restore()}
  for(const f of this.fx){c.save();c.globalAlpha=f.t/.1;c.fillStyle='#eaff9a';c.beginPath();c.arc(f.x,f.y,9+20*(1-f.t/.1),0,TAU);c.fill();c.restore()}
  if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const side=this.aimX<W*.5?-1:1,x=this.aimX-side*(135+this.recoil*8),y=this.aimY+70,ang=Math.atan2(this.aimY-y,this.aimX-x);c.save();c.translate(x,y);c.rotate(ang);c.scale(side<0?-1:1,1);const w=245,h=w*this.images.gun.height/this.images.gun.width;c.drawImage(this.images.gun,-w*.46,-h*.5,w,h);c.restore()}
  this.end(c)
 }
 onReset(){super.onReset();this.balls.length=0;this.fx.length=0;this.next=0}
}
class Pirate extends O{
 hasVisuals(){return this.seq || this.balls.length || this.smoke.length || this.impactFx.length;}

 constructor(g,u,c){super('piratecannon',g,u,c,8);this.seq=null;this.balls=[];this.smoke=[];this.impactFx=[];this.cool=0;this.load()}
 async load(){const [cannon,ball]=await Promise.all([img('assets/weapons/v149/cluster_launcher.webp'),img('assets/weapons/v194/pirate_cannonball.webp')]);this.images.cannon=cannon;this.images.ball=ball;this.ready=true}
 onDown(now,p){if(!this.ready||this.seq||now<this.cool)return;this.cool=now+2.65;const side=p.x<W*.5?-1:1;this.seq={t:0,targetX:p.x,targetY:p.y,side,fired:false}}
 fire(s){
  // v1.89: cannon sits lower and fires a clearly visible, slower/heavier iron ball.
  const cx=s.side>0?240:1680,cy=835,mx=cx+s.side*122,my=cy-80,dx=s.targetX-mx,dy=s.targetY-my,L=Math.max(1,Math.hypot(dx,dy)),sp=930;
  this.balls.push({x:mx,y:my,px:mx,py:my,vx:dx/L*sp,vy:dy/L*sp,a:0,va:rand(-4.5,4.5),life:7,b:0});
  for(let i=0;i<14;i++)this.smoke.push({x:mx,y:my,vx:s.side*rand(55,170)+rand(-35,35),vy:rand(-115,25),r:rand(7,18),life:rand(.32,.72),max:.72});
  this.game.shake=Math.max(this.game.shake||0,8);tone(66,.23,.11,'sine')
 }
 update(dt){
  if(this.seq){this.seq.t+=dt;if(!this.seq.fired&&this.seq.t>=.96){this.seq.fired=true;this.fire(this.seq)}if(this.seq.t>2.45)this.seq=null}
  const out=[];for(const b of this.balls){
   b.life-=dt;b.px=b.x;b.py=b.y;const gs=window.__FNAF_GRAVITY_V188?.active?window.__FNAF_GRAVITY_V188.factor:1;b.vy+=620*gs*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt;
   const h=hitSeg(this.game,b.px,b.py,b.x,b.y,14);if(h){try{this.game.hit?.(h.id,5.2,h.x,h.y,{noImpulse:true,speed:14,weapon:'piratecannon'});const body=this.game.bodies?.[h.id],m=Math.max(.2,body?.getMass?.()||1),L=Math.max(1,Math.hypot(b.vx,b.vy));body?.applyLinearImpulse?.({x:b.vx/L*m*8.2,y:b.vy/L*m*7.1},body.getWorldCenter(),true);core()?.notifyImpact?.(1.14,'cannonball',1.0)}catch{}this.impactFx.push({x:h.x,y:h.y,life:.34,max:.34});b.vx*=-rand(.22,.31);b.vy*=-rand(.22,.31);b.b++;b.x=b.px;b.y=b.py;this.game.shake=Math.max(this.game.shake||0,6)}
   if(b.x<48||b.x>1872){b.x=clamp(b.x,48,1872);b.vx*=-.42;b.b++}
   if(b.y>GROUND-46){b.y=GROUND-46;b.vy=-Math.abs(b.vy)*.28;b.vx*=.72;b.b++;this.impactFx.push({x:b.x,y:b.y+30,life:.28,max:.28})}
   if(b.life>0&&b.b<6&&Math.hypot(b.vx,b.vy)>55)out.push(b)
  }
  this.balls=out.slice(-4);
  for(const s of this.smoke){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=Math.exp(-dt*2.2);s.vy-=14*dt;s.r+=15*dt}this.smoke=this.smoke.filter(s=>s.life>0).slice(-80);
  for(const f of this.impactFx)f.life-=dt;this.impactFx=this.impactFx.filter(f=>f.life>0).slice(-24)
 }
 draw(){
  const c=this.begin();
  for(const s of this.smoke){const k=s.life/s.max;c.save();c.globalAlpha=.14*k;c.fillStyle='#77716b';c.beginPath();c.arc(s.x,s.y,s.r,0,TAU);c.fill();c.restore()}
  for(const f of this.impactFx){const k=f.life/f.max,q=1-k;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.82*k;c.strokeStyle='#ffd18b';c.lineWidth=5*k+1;c.beginPath();c.arc(f.x,f.y,20+48*q,0,TAU);c.stroke();c.restore()}
  for(const b of this.balls){c.save();c.translate(b.x,b.y);c.rotate(b.a);c.drawImage(this.images.ball,-47,-47,94,94);c.restore()}
  if(this.seq){const s=this.seq,t=s.t,side=s.side;let q=t<.72?t/.72:t>1.75?Math.max(0,1-(t-1.75)/.70):1,x=side>0?-310+q*550:W+310-q*550,y=835,recoil=s.fired&&t<1.28?(1-(t-.96)/.32)*34:0;x-=side*recoil;const ang=clamp(Math.atan2(s.targetY-(y-80),s.targetX-x),-.42,.12);c.save();c.translate(x,y);c.scale(side,1);c.rotate(side*ang*.55);const w=440,h=w*this.images.cannon.height/this.images.cannon.width;c.drawImage(this.images.cannon,-w*.52,-h*.63,w,h);c.restore()}
  this.end(c)
 }
 onReset(){super.onReset();this.seq=null;this.balls.length=0;this.smoke.length=0;this.impactFx.length=0;this.cool=0}
}
function boot(){if(!window.__FNAF_GAME||!window.__FNAF_UI||!document.getElementById('game')||!window.__FNAF_WEAPON_HUB){setTimeout(boot,40);return}if(window.__FNAF_WEAPONS_V188)return;const g=window.__FNAF_GAME,u=window.__FNAF_UI,c=document.getElementById('game'),slap=new Slap(g,u,c),tennis=new Tennis(g,u,c),piratecannon=new Pirate(g,u,c);const old=g.reset.bind(g);g.reset=function(...a){slap.onReset();tennis.onReset();piratecannon.onReset();return old(...a)};window.__FNAF_SLAP=slap;window.__FNAF_TENNIS=tennis;window.__FNAF_PIRATE_CANNON=piratecannon;window.__FNAF_WEAPONS_V188={version:'1.91',slap,tennis,piratecannon};window.__FNAF_WEAPON_TIERS=Object.assign(window.__FNAF_WEAPON_TIERS||{},{slap:'normal',tennis:'normal',piratecannon:'normal'});document.documentElement.dataset.weaponsV188='ready';console.info('[FNAF v1.91] Tennis/Pirate audio-sync ready')}
boot();
})();

;
