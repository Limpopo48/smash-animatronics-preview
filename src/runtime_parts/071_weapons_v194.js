// weapons_v194.js
(()=>{
'use strict';
const W=1920,H=1080,GROUND=925,TAU=Math.PI*2,BASE='assets/weapons/v194/';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a,b)=>a+Math.random()*(b-a);
const loadImage=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Asset '+src));im.src=src});
function oneShot(src,vol=.75,rate=1){try{const a=GameSound.media(src);a.volume=vol;a.playbackRate=rate;a.play().catch(()=>{});return a}catch{return null}}
function hitBody(game,x,y,damage,weapon,impulseX=0,impulseY=0){const id=game.pick?.(x,y);if(!id)return null;const b=game.bodies?.[id];try{game.hit?.(id,damage,x,y,{noImpulse:true,speed:12,weapon})}catch{}if(b&&(impulseX||impulseY)){try{const m=Math.max(.2,b.getMass()),p=b.getWorldCenter();b.applyLinearImpulse({x:impulseX*m,y:impulseY*m},p,true)}catch{}}return id}
function explosion(game,x,y,r,damage,power,weapon){let hits=0;for(const [id,b] of Object.entries(game.bodies||{})){let p;try{p=b.getWorldCenter()}catch{continue}const bx=p.x*100,by=p.y*100,dx=bx-x,dy=by-y,d=Math.hypot(dx,dy);if(d>r)continue;const k=Math.pow(1-d/r,.55),m=Math.max(.2,b.getMass());try{game.hit?.(id,damage*k,bx,by,{noImpulse:true,speed:20,weapon});const L=Math.max(1,d),ux=dx/L,uy=dy/L;b.applyLinearImpulse({x:ux*m*power*k,y:(uy-.34)*m*power*k},p,true);b.applyAngularImpulse?.(rand(-.55,.55)*m*k,true);hits++}catch{}}game.shake=Math.max(game.shake||0,Math.min(19,power*2.6));return hits}
/* v2.01: first real body along a travelled segment, in scene/physics pixels. */
function segmentCollision(game,x0,y0,x1,y1){
 const sweep=window.__FNAF_HIT_V206?.cast(game,x0,y0,x1,y1);if(sweep)return {...sweep,x:sweep.point.x*100,y:sweep.point.y*100};
 if(!game?.world?.rayCast||Math.hypot(x1-x0,y1-y0)<.001)return null;
 let best=null;
 try{game.world.rayCast({x:x0/100,y:y0/100},{x:x1/100,y:y1/100},(fixture,point,normal,fraction)=>{
   const body=fixture?.getBody?.(),id=body?.getUserData?.();
   if(!id||game.bodies?.[id]!==body)return -1;
   if(!best||fraction<best.fraction)best={id,body,x:point.x*100,y:point.y*100,point,normal,fraction};
   return fraction;
 })}catch(e){console.warn('[v2.01 segment]',e)}
 return best;
}
function bodyPoint(game,id,fallback){
 const b=id&&game.bodies?.[id];if(!b)return fallback;
 try{const p=b.getWorldCenter();return {x:p.x*100,y:p.y*100}}catch{return fallback}
}
function hitSegment(game,h,damage,weapon,vx,vy,power=1){
 if(!h)return false;
 game.hit?.(h.id,damage,h.x,h.y,{noImpulse:true,speed:12,weapon});
 try{const speed=Math.max(1,Math.hypot(vx,vy)),m=Math.max(.2,h.body.getMass());
 h.body.applyLinearImpulse({x:vx/speed*power*m,y:vy/speed*power*m},h.point,true)}catch{}
 return true;
}
class Overlay{
 constructor(id,game,ui,canvas,z=9){this.id=id;this.game=game;this.ui=ui;this.canvas=canvas;this.selected=false;this.pointerDown=false;this.pointerId=null;this.aimSceneX=960;this.aimSceneY=520;this.aimWorldX=960;this.aimWorldY=520;this.overlay=document.createElement('canvas');this.overlay.id='v194-'+id;Object.assign(this.overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:String(z)});document.body.appendChild(this.overlay);this.ctx=this.overlay.getContext('2d');this.prev=performance.now();this.resize();addEventListener('resize',()=>this.resize())}
 resize(){this.overlay.width=this.canvas.width||innerWidth;this.overlay.height=this.canvas.height||innerHeight}
 setAimContext(c){this.aimSceneX=c.sceneX;this.aimSceneY=c.sceneY;this.aimWorldX=c.worldX;this.aimWorldY=c.worldY}
 begin(){const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);const n=Math.min(w/W,h/H),ox=(w-W*n)/2,oy=(h-H*n)/2;c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,W,H);c.clip();return c}
 end(c){c.restore()}
 active(){return this.selected&&!this.ui.modal&&this.ui.panel<.35&&!window.__FNAF_PLATFORM_PAUSED}
}
class Tank extends Overlay{
 constructor(game,ui,canvas){super('tank',game,ui,canvas,36);
   // A dedicated projectile layer sits above world VFX but BELOW the weapon rail (60)
   // and the HUD (65). It is not tied to how the tank hull itself is composited.
   this.shotsCanvas=document.createElement('canvas');this.shotsCanvas.id='v223-tank-shot-foreground';
   Object.assign(this.shotsCanvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'59'});
   document.body.appendChild(this.shotsCanvas);this.shotsCtx=this.shotsCanvas.getContext('2d');this.resize();this.images={};this.mode='cannon';this.presence=0;this.cannonCooldown=0;this.mgTick=0;this.fireT=-99;this.mgT=-99;this.shells=[];this.mgRounds=[];this.fx=[];this.mgAudio=null;this.reloadSoundTimer=null;this.ready=false;this.load();requestAnimationFrame(t=>this.loop(t))}
 resize(){super.resize();if(this.shotsCanvas){this.shotsCanvas.width=this.overlay.width;this.shotsCanvas.height=this.overlay.height}}
 async load(){const [tank,shell,mgIcon,cannonIcon]=await Promise.all([loadImage(BASE+'tank.webp'),loadImage(BASE+'tank_shell.webp'),loadImage(BASE+'tank_ui_mg.webp'),loadImage(BASE+'tank_ui_cannon.webp')]);this.images={tank,shell,mgIcon,cannonIcon,loaded:tank};this.ready=true}
 buttons(){return[{id:'mg',x:1645,y:900,r:55},{id:'cannon',x:1775,y:900,r:55}]}
 buttonAt(p){if(!p)return null;for(const b of this.buttons())if(Math.hypot(p.x-b.x,p.y-b.y)<=b.r)return b.id;return null}
 onButton(p){const id=this.buttonAt(p);if(!id)return false;this.mode=id;if(id!=='mg')this.stopMG();return true}
 muzzle(kind){
   // Tank asset is 1000x500; these are pixel positions on that image.
   // Follow slide-in position rather than emitting rounds at a fixed unrelated x/y.
   const im=this.images.tank,w=620,h=im?.height?w*im.height/im.width:310;
   const x=lerp(-430,285,this.presence),px=kind==='mg'?540:986,py=kind==='mg'?42:174;
   return{x:x+(px-(im?.width||1000)/2)*w/(im?.width||1000),y:899+(py-(im?.height||500)/2)*h/(im?.height||500)};
 }
 startMG(){window.__FNAF_AUDIO_V191?.startLoop?.('tankMG',{volume:.64})}
 stopMG(){window.__FNAF_AUDIO_V191?.stopLoop?.('tankMG')}
 release(){this.pointerDown=false;this.stopMG()}
 fire(now){if(!this.active()||this.presence<.90)return;if(this.mode==='mg')this.fireMG(now);else this.fireCannon(now)}
 fireMG(now){
  this.startMG();if(now-this.mgTick<.082)return;
  this.mgTick=now;this.mgT=now;
  const {x:sx,y:sy}=this.muzzle('mg'),dx=this.aimWorldX-sx,dy=this.aimWorldY-sy,L=Math.max(1,Math.hypot(dx,dy));
  this.mgRounds.push({x:sx,y:sy,px:sx,py:sy,vx:dx/L*3100,vy:dy/L*3100,life:.82});
  this.mgRounds=this.mgRounds.slice(-65);
  this.fx.push({kind:'mgmuzzle',x:sx,y:sy,life:.27,max:.27,a:Math.atan2(dy,dx)});this.fx.push({kind:'tracer',x:sx,y:sy,tx:sx+dx/L*165,ty:sy+dy/L*165,life:.13,max:.13,mg:true});
  this.game.shake=Math.max(this.game.shake||0,.8);
 }
 fireCannon(now){
  if(now<this.cannonCooldown)return;
  this.cannonCooldown=now+2.05;this.fireT=now;
  const tankAudio=window.__FNAF_AUDIO_V191;
  tankAudio?.cancelTimer?.(this.reloadSoundTimer);this.reloadSoundTimer=null;
  tankAudio?.stopName?.('tankReload');
  tankAudio?.play?.('tankShot',{rateLimit:1.7,volume:.9});
  this.reloadSoundTimer=tankAudio?.later?.(()=>{this.reloadSoundTimer=null;tankAudio.play('tankReload',{rateLimit:1.8,volume:.55})},260)??null;
  const {x:sx,y:sy}=this.muzzle('cannon'),dx=this.aimWorldX-sx,dy=this.aimWorldY-sy,L=Math.max(1,Math.hypot(dx,dy)),sp=1570;
  this.shells.push({x:sx,y:sy,px:sx,py:sy,vx:dx/L*sp,vy:dy/L*sp,life:2.1,age:0});
  this.fx.push({kind:'muzzle',x:sx,y:sy,life:.43,max:.43,a:Math.atan2(dy,dx),power:1});this.fx.push({kind:'tracer',x:sx,y:sy,tx:sx+dx/L*240,ty:sy+dy/L*240,life:.23,max:.23,mg:false});
  for(let i=0;i<9;i++)this.fx.push({kind:'smoke',x:sx+rand(-12,12),y:sy+rand(-12,12),vx:dx/L*rand(38,105)+rand(-32,32),vy:dy/L*rand(25,82)-rand(12,50),r:rand(12,27),life:rand(.6,1.5),max:1.5});
  for(let i=0;i<4;i++)this.fx.push({kind:'smoke',x:sx-110+rand(-10,10),y:sy+45+rand(-12,12),vx:rand(-35,35),vy:-rand(25,75),r:rand(11,21),life:rand(.8,1.6),max:1.6});
  this.game.shake=Math.max(this.game.shake||0,7);
 }
 impact(x,y){explosion(this.game,x,y,245,30,6.8,'tank');this.fx.push({kind:'boom',x,y,life:.7,max:.7})}
 update(dt,now){
  const target=this.selected?1:0;
  if(!this.selected||!this.pointerDown||this.mode!=='mg')this.stopMG();
  this.presence=clamp(this.presence+clamp(target-this.presence,-dt*3.8,dt*2.3),0,1);
  if(this.active()&&this.pointerDown)this.fire(now);
  const rounds=[];
  for(const b of this.mgRounds){
   b.life-=dt;b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
   const hit=segmentCollision(this.game,b.px,b.py,b.x,b.y);
   if(hit){hitSegment(this.game,hit,1.7,'tank',b.vx,b.vy,.48);this.fx.push({kind:'tracer',x:b.px,y:b.py,tx:hit.x,ty:hit.y,life:.23,max:.23,mg:true});this.fx.push({kind:'spark',x:hit.x,y:hit.y,life:.16,max:.16});continue}
   if(b.life>0&&b.x>-90&&b.x<2010&&b.y>-90&&b.y<1080)rounds.push(b);
  }this.mgRounds=rounds;
  const shells=[];
  for(const b of this.shells){
   b.life-=dt;b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
   const hit=segmentCollision(this.game,b.px,b.py,b.x,b.y);
   if(hit){this.fx.push({kind:'tracer',x:b.px,y:b.py,tx:hit.x,ty:hit.y,life:.28,max:.28,mg:false});this.fx.push({kind:'shellGhost',x:hit.x,y:hit.y,a:Math.atan2(b.vy,b.vx),life:.11,max:.11});this.impact(hit.x,hit.y);continue}
   if(b.y>=GROUND){this.fx.push({kind:'shellGhost',x:b.x,y:GROUND,a:Math.atan2(b.vy,b.vx),life:.11,max:.11});this.impact(b.x,GROUND);continue}
   if(b.life>0&&b.x>-80&&b.x<2000&&b.y>-80) shells.push(b);
  }this.shells=shells;
  for(const f of this.fx){f.life-=dt;if(f.kind==='smoke'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.r+=dt*22;f.vx*=Math.exp(-dt*1.9)}}
  this.fx=this.fx.filter(f=>f.life>0).slice(-90);
 }
 drawButton(c,b){const on=this.mode===b.id;c.save();c.beginPath();c.arc(b.x,b.y,b.r,0,TAU);c.fillStyle=on?'rgba(233,166,58,.98)':'rgba(18,21,23,.90)';c.fill();c.strokeStyle=on?'#ffe7ad':'#8f999d';c.lineWidth=on?5:2;c.stroke();const im=b.id==='mg'?this.images.mgIcon:this.images.cannonIcon;if(im){const max=b.id==='mg'?80:88,s=Math.min(max/im.width,max/im.height),w=im.width*s,h=im.height*s;c.globalAlpha=on?1:.82;c.drawImage(im,b.x-w/2,b.y-h/2,w,h)}c.restore()}
 drawTank(c,now,x,y,w){const im=this.images.tank,h=w*im.height/im.width,dt=now-this.fireT,mg=now-this.mgT;let recoil=0,hullKick=0,rock=0;const engine=Math.sin(now*19)*.52+Math.sin(now*31)*.22;if(dt>=0&&dt<.52){const q=dt/.52;recoil=-24*Math.sin(Math.PI*Math.min(1,q*1.2));hullKick=-9*Math.sin(Math.PI*q)+Math.sin(q*Math.PI*9)*(1-q)*2.5;rock=.012*Math.sin(Math.PI*q)}else if(mg>=0&&mg<.11)hullKick=Math.sin(mg/.11*Math.PI*4)*1.5;const split=.435,sy=Math.floor(im.height*split),topH=sy,botY=Math.max(0,sy-8),botH=im.height-botY;const dw=w,topDH=h*split,botDH=h*(botH/im.height);c.save();c.translate(x+hullKick,y+engine);c.rotate(rock);/* hull moves subtly under heavy recoil */c.drawImage(im,0,botY,im.width,botH,-dw/2,-h/2+h*(botY/im.height),dw,botDH);/* turret/barrel recoils horizontally */c.drawImage(im,0,0,im.width,topH,-dw/2+recoil,-h/2,dw,topDH);c.restore()}
 drawFX(c){for(const f of this.fx){const k=f.life/f.max;if(f.kind==='tracer'){c.save();c.globalCompositeOperation='screen';c.globalAlpha=Math.min(1,k*1.5);c.lineCap='round';c.strokeStyle=f.mg?'#ffe8a1':'#ffbc50';c.lineWidth=f.mg?5:12;c.shadowColor='#ff9a29';c.shadowBlur=f.mg?8:17;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.tx,f.ty);c.stroke();c.restore()}else if(f.kind==='spark'){c.save();c.globalCompositeOperation='screen';c.fillStyle=`rgba(255,195,72,${k})`;for(let i=0;i<5;i++)c.fillRect(f.x+rand(-18,18),f.y+rand(-18,18),rand(2,5),rand(2,5));c.restore()}else if(f.kind==='shellGhost'){const im=this.images.shell;if(im){c.save();c.globalAlpha=Math.min(.8,k*.8);c.translate(f.x,f.y);c.rotate(f.a||0);const h=78*im.height/im.width;c.drawImage(im,-39,-h/2,78,h);c.restore()}}else if(f.kind==='muzzle'||f.kind==='mgmuzzle'){c.save();c.translate(f.x,f.y);if(f.a)c.rotate(f.a);c.globalCompositeOperation='screen';if(f.kind==='mgmuzzle'){const len=58,w=11,g=c.createLinearGradient(0,0,len,0);g.addColorStop(0,`rgba(255,255,225,${k})`);g.addColorStop(.25,`rgba(255,180,45,${.95*k})`);g.addColorStop(1,'rgba(255,70,0,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,-w);c.lineTo(len,0);c.lineTo(0,w);c.closePath();c.fill()}else{const len=170,power=f.power||1,outer=38*power;const g=c.createLinearGradient(-10,0,len,0);g.addColorStop(0,`rgba(255,255,245,${.98*k})`);g.addColorStop(.12,`rgba(255,232,160,${.96*k})`);g.addColorStop(.46,`rgba(255,150,42,${.82*k})`);g.addColorStop(1,'rgba(255,70,0,0)');c.fillStyle=g;c.beginPath();c.moveTo(-12,-outer*.55);c.quadraticCurveTo(len*.18,-outer,len*.58,-outer*.30);c.lineTo(len,0);c.lineTo(len*.58,outer*.30);c.quadraticCurveTo(len*.18,outer,-12,outer*.55);c.closePath();c.fill();const core=c.createRadialGradient(8,0,1,8,0,outer*.92);core.addColorStop(0,`rgba(255,255,235,${.96*k})`);core.addColorStop(.34,`rgba(255,205,92,${.84*k})`);core.addColorStop(1,'rgba(255,90,0,0)');c.fillStyle=core;c.beginPath();c.arc(8,0,outer*.92,0,TAU);c.fill();}c.restore()}else if(f.kind==='smoke'){c.save();c.globalAlpha=.30*k;c.fillStyle='#777b7a';c.beginPath();c.ellipse(f.x,f.y,f.r*1.3,f.r,0,0,TAU);c.fill();c.restore()}else if(f.kind==='boom'){const q=1-k,r=70+170*q;c.save();c.globalCompositeOperation='screen';const g=c.createRadialGradient(f.x,f.y,0,f.x,f.y,r);g.addColorStop(0,`rgba(255,255,225,${k})`);g.addColorStop(.22,`rgba(255,206,72,${.9*k})`);g.addColorStop(.55,`rgba(255,85,18,${.55*k})`);g.addColorStop(1,'rgba(80,10,0,0)');c.fillStyle=g;c.beginPath();c.arc(f.x,f.y,r,0,TAU);c.fill();c.restore()}}}
 draw(now){
   const c=this.begin();if(this.ready){const camera=window.__FNAF_GAMEFEEL?.camera;
     camera?.apply(c,this.game);if(this.presence>.01){const x=lerp(-430,285,this.presence),y=899;this.drawTank(c,now,x,y,620)}camera?.restore(c)}this.end(c);
   const sc=this.shotsCtx,sw=this.shotsCanvas.width,sh=this.shotsCanvas.height;
   sc.clearRect(0,0,sw,sh);
   if(!this.ready)return;
   const n=Math.min(sw/W,sh/H);sc.save();sc.translate((sw-W*n)/2,(sh-H*n)/2);sc.scale(n,n);
   const camera=window.__FNAF_GAMEFEEL?.camera;camera?.apply(sc,this.game);
   for(const s of this.shells){sc.save();sc.translate(s.x,s.y);sc.rotate(Math.atan2(s.vy,s.vx));const im=this.images.shell,w=78,h=w*im.height/im.width;sc.drawImage(im,-w/2,-h/2,w,h);sc.restore()}
   for(const b of this.mgRounds){sc.save();sc.strokeStyle='rgba(255,225,140,.96)';sc.lineWidth=6;sc.shadowColor='#ffaf47';sc.shadowBlur=11;sc.beginPath();sc.moveTo(b.x-b.vx*.031,b.y-b.vy*.031);sc.lineTo(b.x,b.y);sc.stroke();sc.restore()}
   this.drawFX(sc);camera?.restore(sc);
   if(this.presence>.01&&this.active())for(const b of this.buttons())this.drawButton(sc,b);
   sc.restore();
 }
 loop(ms){const now=ms/1000,dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;if(this.ready&&!window.__FNAF_PLATFORM_PAUSED)this.update(dt,now);const needs=(this.selected||this.presence>.01||this.shells.length>0||this.mgRounds.length>0||this.fx.length>0);if(needs||!this.__v202IdleCleared){this.draw(now);this.__v202IdleCleared=!needs}requestAnimationFrame(t=>this.loop(t))}
 onReset(){this.shells=[];this.mgRounds=[];this.fx=[];this.pointerDown=false;this.cannonCooldown=0;this.mgTick=-99;this.fireT=-99;this.mgT=-99;this.stopMG();window.__FNAF_AUDIO_V191?.cancelTimer?.(this.reloadSoundTimer);this.reloadSoundTimer=null;window.__FNAF_AUDIO_V191?.stopName?.('tankReload')}
}
class Javelin extends Overlay{
 constructor(game,ui,canvas){super('javelin',game,ui,canvas,10);this.images={};this.zoom=8;this.mode='single';this.cooldown=0;this.recoil=0;this.fx=[];this.rockets=[];this.timers=[];this.blurCanvas=document.createElement('canvas');this.blurCanvas.width=480;this.blurCanvas.height=270;this.blurCtx=this.blurCanvas.getContext('2d',{alpha:false});this.blurCtx.imageSmoothingEnabled=true;this.worldCanvas=document.createElement('canvas');this.worldCanvas.width=960;this.worldCanvas.height=540;this.worldCtx=this.worldCanvas.getContext('2d',{alpha:false});this.worldFrameAt=-Infinity;this.ready=false;this.load();requestAnimationFrame(t=>this.loop(t))}
 async load(){const [weapon,zoom,single,salvo]=await Promise.all([loadImage(BASE+'javelin.webp'),loadImage(BASE+'javelin_ui_zoom.webp'),loadImage(BASE+'javelin_ui_single.webp'),loadImage(BASE+'javelin_ui_salvo.webp')]);this.images={weapon,zoom,single,salvo};this.ready=true}
 buttons(){return[{id:'zoom8',x:118,y:900,r:58},{id:'zoom15',x:262,y:900,r:58},{id:'single',x:1610,y:900,r:58},{id:'salvo',x:1772,y:900,r:58}]}
 buttonAt(p){if(!p)return null;for(const b of this.buttons())if(Math.hypot(p.x-b.x,p.y-b.y)<=b.r)return b.id;return null}
 onButton(p){const id=this.buttonAt(p);if(!id)return false;if(id==='zoom8'||id==='zoom15'){this.zoom=id==='zoom8'?8:15;this.recoil=Math.max(this.recoil,.14);window.__FNAF_AUDIO_V209?.play?.('javelinZoom')}else this.mode=id;return true}
 beginAim(now){if(!this.active())return;this.fireMode(now)}
 endAim(){this.pointerDown=false}
 fireMode(now){if(this.mode==='salvo')this.fireSalvo(now);else this.fireSingle(now)}
 launchRocket(offsetX=0,offsetY=0,power=1){
  const tx=this.aimWorldX+offsetX,ty=this.aimWorldY+offsetY;
  const targetId=this.game.pick?.(tx,ty)||null;
  const aim={x:tx,y:ty};
  const sx=410+offsetX*.16,sy=824+offsetY*.1;
  this.rockets.push({x:sx,y:sy,px:sx,py:sy,angle:-.91,speed:760,age:0,life:4.5,targetId,aim,power});
  this.fx.push({kind:'launch',x:sx,y:sy,life:.22,max:.22});
  this.rockets=this.rockets.slice(-10);
 }
 fireSingle(now){
  if(now<this.cooldown||this.game.dead)return;
  this.cooldown=now+1.35;this.recoil=1;
  oneShot('assets/audio/v186/rpg_shot.mp3',.78,1.02);
  this.launchRocket(0,0,1);
  this.game.shake=Math.max(this.game.shake||0,2.2);
 }
 fireSalvo(now){
  if(now<this.cooldown||this.game.dead)return;
  this.cooldown=now+3.2;this.recoil=1.18;
  oneShot('assets/audio/v186/rpg_shot.mp3',.72,1.08);
  const targetId=this.game.pick?.(this.aimWorldX,this.aimWorldY)||null;
  const aim={x:this.aimWorldX,y:this.aimWorldY};
  for(let i=0;i<3;i++)this.defer(()=>{
   this.launchRocket((i-1)*16,(i-1)*13,.64);
   const rocket=this.rockets[this.rockets.length-1];rocket.targetId=targetId;rocket.aim={...aim};
  },i*180);
  this.game.shake=Math.max(this.game.shake||0,3);
 }
 defer(fn,ms){const id=setTimeout(()=>{this.timers=this.timers.filter(v=>v!==id);fn()},(window.__FNAF_TIME_V197?.delay?.(ms)??ms));this.timers.push(id)}
 impact(x,y,power){
  oneShot('assets/audio/v186/rpg_explosion.mp3',Math.min(.9,.58+.25*power),.92+rand(-.04,.05));
  explosion(this.game,x,y,220*power+70,28*power,6.2*power,'laser');
  this.fx.push({kind:'boom',x,y,life:.72,max:.72,power});
 }
 update(dt){
  this.recoil+=(0-this.recoil)*(1-Math.exp(-dt*11));
  const flying=[];
  for(const r of this.rockets){
   r.age+=dt;r.life-=dt;r.px=r.x;r.py=r.y;
   const target=bodyPoint(this.game,r.targetId,r.aim);
   if(r.age>.26){
    const wanted=Math.atan2(target.y-r.y,target.x-r.x);
    let diff=Math.atan2(Math.sin(wanted-r.angle),Math.cos(wanted-r.angle));
    r.angle+=clamp(diff,-3.7*dt,3.7*dt);
   }
   r.speed=Math.min(1230,r.speed+410*dt);
   r.x+=Math.cos(r.angle)*r.speed*dt;r.y+=Math.sin(r.angle)*r.speed*dt;
   const hit=segmentCollision(this.game,r.px,r.py,r.x,r.y);
   if(hit){this.impact(hit.x,hit.y,r.power);continue}
   if(r.age>.38&&!this.game.bodies?.[r.targetId]&&Math.hypot(r.x-target.x,r.y-target.y)<24){this.impact(r.x,r.y,r.power);continue}
   if(r.y>=GROUND){this.impact(r.x,GROUND,r.power);continue}
   if(r.life>0&&r.x>-100&&r.x<2020&&r.y>-170&&r.y<1190)flying.push(r);
  }
  this.rockets=flying;
  for(const f of this.fx)f.life-=dt;this.fx=this.fx.filter(f=>f.life>0).slice(-50);
 }
 drawRockets(c){
  for(const r of this.rockets){
   c.save();c.translate(r.x,r.y);c.rotate(r.angle);
   c.globalCompositeOperation='screen';const flame=18+8*Math.sin(r.age*37);
   const g=c.createLinearGradient(-33,0,-33-flame,0);g.addColorStop(0,'#ffe8b7');g.addColorStop(1,'rgba(255,74,10,0)');
   c.fillStyle=g;c.beginPath();c.moveTo(-27,-7);c.lineTo(-32-flame,0);c.lineTo(-27,7);c.fill();
   c.globalCompositeOperation='source-over';
   c.fillStyle='#6c7877';c.strokeStyle='#e0d8be';c.lineWidth=2;
   c.beginPath();c.moveTo(28,0);c.lineTo(10,-8);c.lineTo(-25,-8);c.lineTo(-25,8);c.lineTo(10,8);c.closePath();c.fill();c.stroke();
   c.fillStyle='#99815c';c.fillRect(-14,-6,14,12);
   c.fillStyle='#83918b';c.beginPath();c.moveTo(-14,0);c.lineTo(-30,-16);c.lineTo(-22,0);c.lineTo(-30,16);c.closePath();c.fill();c.restore();
  }
 }
 drawButton(c,b){const active=b.id==='zoom'?false:this.mode===b.id;c.save();c.beginPath();c.arc(b.x,b.y,b.r,0,TAU);c.fillStyle=active?'rgba(221,155,48,.98)':'rgba(15,18,20,.93)';c.fill();c.strokeStyle=active?'#ffe2a1':'#aab0b2';c.lineWidth=active?5:2.5;c.stroke();const im=b.id==='zoom'?this.images.zoom:b.id==='single'?this.images.single:this.images.salvo;if(im){const max=b.id==='zoom'?88:91,s=Math.min(max/im.width,max/im.height),w=im.width*s,h=im.height*s;c.globalAlpha=active?1:.9;c.drawImage(im,b.x-w/2,b.y-h/2,w,h)}if(b.id==='zoom'){c.fillStyle='#fff7df';c.font='800 18px Montserrat';c.textAlign='center';c.textBaseline='middle';c.fillText('x'+this.zoom,b.x,b.y+35)}c.restore()}
 captureWorld(now){
  // v2.15: exactly the displayed character sprites, including custom skin layers.
  const source=window.__FNAF_SCOPE_V215?.capture(this.canvas,now);
  if(source)this.worldCanvas=source;
 }
 drawScope(c){
  const radius=275,rx=clamp(this.aimSceneX,325,W-325),ry=clamp(this.aimSceneY,315,H-330)-this.recoil*8;
  const magnification=this.zoom===15?2.35:1.62;
  this.captureWorld(performance.now()/1000);
  // Darken the *existing* full-size scene. Never rescale a copy of the game or its buttons.
  c.save();c.fillStyle='rgba(2,3,4,.82)';c.fillRect(0,0,W,H);c.restore();
  const src=this.worldCanvas,factor=src.width/W,clipR=radius-26;
  const sw=clipR*2/magnification*factor,sh=clipR*2/magnification*factor;
  const sx=clamp(this.aimSceneX*factor-sw/2,0,Math.max(0,src.width-sw));
  const sy=clamp(this.aimSceneY*factor-sh/2,0,Math.max(0,src.height-sh));
  c.save();c.beginPath();c.arc(rx,ry,clipR,0,TAU);c.clip();
  c.fillStyle='#090b0d';c.fillRect(rx-clipR,ry-clipR,clipR*2,clipR*2);
  c.imageSmoothingEnabled=true;
  c.drawImage(src,sx,sy,sw,sh,rx-clipR,ry-clipR,clipR*2,clipR*2);
  c.fillStyle='rgba(4,8,9,.09)';c.fillRect(rx-clipR,ry-clipR,clipR*2,clipR*2);
  c.restore();
  // 8x/15x optical housing. HUD buttons remain in their original position.
  c.save();const gr=c.createRadialGradient(rx,ry,radius-42,rx,ry,radius);
  gr.addColorStop(0,'rgba(12,15,16,0)');gr.addColorStop(.76,'rgba(15,17,18,.84)');gr.addColorStop(1,'rgba(2,3,4,.995)');
  c.fillStyle=gr;c.beginPath();c.arc(rx,ry,radius,0,TAU);c.fill();
  c.strokeStyle='#596065';c.lineWidth=20;c.beginPath();c.arc(rx,ry,radius-10,0,TAU);c.stroke();
  c.strokeStyle='rgba(220,155,42,.78)';c.lineWidth=3;c.beginPath();c.arc(rx,ry,radius-31,0,TAU);c.stroke();
  c.strokeStyle='rgba(12,12,12,.95)';c.lineWidth=3;c.beginPath();
  c.moveTo(rx-radius+44,ry);c.lineTo(rx-27,ry);c.moveTo(rx+27,ry);c.lineTo(rx+radius-44,ry);
  c.moveTo(rx,ry-radius+44);c.lineTo(rx,ry-27);c.moveTo(rx,ry+27);c.lineTo(rx,ry+radius-44);c.stroke();
  for(let i=-4;i<=4;i++){if(!i)continue;c.lineWidth=2;c.beginPath();c.moveTo(rx+i*36,ry-8);c.lineTo(rx+i*36,ry+8);c.stroke()}
  c.fillStyle='#e31b23';c.beginPath();c.arc(rx,ry,7,0,TAU);c.fill();
  c.fillStyle='#f6c35c';c.font='800 17px Montserrat';c.textAlign='left';c.fillText('x'+this.zoom,rx-radius+52,ry+radius-55);c.restore();
 }
 drawFX(c){for(const f of this.fx){const k=f.life/f.max;if(f.kind==='launch'){c.save();c.globalCompositeOperation='screen';c.strokeStyle=`rgba(255,220,150,${k})`;c.lineWidth=9;c.beginPath();c.moveTo(345,875);c.lineTo(420,820);c.stroke();c.restore()}else if(f.kind==='boom'){const q=1-k,r=(70+190*q)*(f.power||1);c.save();c.globalCompositeOperation='screen';const g=c.createRadialGradient(f.x,f.y,0,f.x,f.y,r);g.addColorStop(0,`rgba(255,255,230,${k})`);g.addColorStop(.2,`rgba(255,204,72,${.95*k})`);g.addColorStop(.52,`rgba(255,78,10,${.62*k})`);g.addColorStop(1,'rgba(50,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(f.x,f.y,r,0,TAU);c.fill();c.restore()}}}
 draw(){const c=this.begin();if(this.ready){if(this.active()){this.drawScope(c);const im=this.images.weapon,w=455,h=w*im.height/im.width;c.save();c.translate(350,875+this.recoil*7);c.rotate(-.15-this.recoil*.015);c.drawImage(im,-w*.5,-h*.5,w,h);c.restore();/* HUD drawn above smoke by v2.20 */}this.drawRockets(c);this.drawFX(c)}this.end(c)}
 loop(ms){const dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;if(this.ready&&!window.__FNAF_PLATFORM_PAUSED)this.update(dt);const needs=(this.selected||this.rockets.length>0||this.fx.length>0||this.recoil>.01);if(needs||!this.__v202IdleCleared){this.draw();this.__v202IdleCleared=!needs}requestAnimationFrame(t=>this.loop(t))}
 onReset(){for(const id of this.timers)clearTimeout(id);this.timers=[];this.fx=[];this.rockets=[];this.pointerDown=false;this.cooldown=0;this.recoil=0}
}
class ThunderFX extends Overlay{
 constructor(game,ui,canvas){super('thunder',game,ui,canvas,11);this.bolts=[];requestAnimationFrame(t=>this.loop(t))}
 strike(x,y){const parts=[];for(const [id,b] of Object.entries(this.game.bodies||{})){let p;try{p=b.getWorldCenter()}catch{continue}const bx=p.x*100,by=p.y*100,d=Math.hypot(bx-x,by-y);if(d<310&&d>28)parts.push({id,b,p,x:bx,y:by,d})}const left=parts.filter(q=>q.x<x-8).sort((a,b)=>a.d-b.d)[0],right=parts.filter(q=>q.x>x+8).sort((a,b)=>a.d-b.d)[0];const endpoints=[{x,y,kind:'main',startX:x}];if(left)endpoints.push({x:left.x,y:left.y,kind:'side',part:left,startX:left.x-170});else endpoints.push({x:x-135,y:y+rand(-20,70),kind:'side',startX:x-300});if(right)endpoints.push({x:right.x,y:right.y,kind:'side',part:right,startX:right.x+170});else endpoints.push({x:x+135,y:y+rand(-20,70),kind:'side',startX:x+300});for(const e of endpoints)this.bolts.push({...e,life:.24,max:.24,seed:Math.random()*999});for(const e of endpoints.slice(1)){if(!e.part)continue;const q=e.part,k=1-q.d/310;try{this.game.hit?.(q.id,5+8*k,q.x,q.y,{noImpulse:true,speed:11,weapon:'hammer'});q.b.applyLinearImpulse({x:(q.x<x?-1:1)*.75*q.b.getMass(),y:-1.35*k*q.b.getMass()},q.p,true)}catch{}}this.game.shake=Math.max(this.game.shake||0,10);window.__FNAF_AUDIO_V210?.thunder?.()}
 update(dt){for(const b of this.bolts)b.life-=dt;this.bolts=this.bolts.filter(b=>b.life>0).slice(-12)}
 drawBolt(c,b){const k=b.life/b.max;c.save();c.globalCompositeOperation='screen';for(let pass=0;pass<2;pass++){c.beginPath();let px=b.startX,py=15;c.moveTo(px,py);const seg=11;for(let i=1;i<=seg;i++){const t=i/seg,nx=lerp(b.startX,b.x,t)+rand(-28,28)*(1-t*.45),ny=lerp(15,b.y,t);c.lineTo(nx,ny)}c.strokeStyle=pass===0?`rgba(70,150,255,${.38*k})`:`rgba(235,248,255,${.98*k})`;c.lineWidth=pass===0?14:3.5;c.stroke()}const g=c.createRadialGradient(b.x,b.y,0,b.x,b.y,90);g.addColorStop(0,`rgba(255,255,255,${.9*k})`);g.addColorStop(.35,`rgba(85,165,255,${.5*k})`);g.addColorStop(1,'rgba(40,100,255,0)');c.fillStyle=g;c.beginPath();c.arc(b.x,b.y,90,0,TAU);c.fill();c.restore()}
 draw(){const c=this.begin();for(const b of this.bolts)this.drawBolt(c,b);this.end(c)}
 loop(ms){const dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;this.update(dt);const needs=(this.bolts.length>0);if(needs||!this.__v202IdleCleared){this.draw();this.__v202IdleCleared=!needs}requestAnimationFrame(t=>this.loop(t))}
}
function patchHammer(thunder,hammerImg){const p=window.__FNAF_WEAPON_PACK;if(!p||p.__v194Hammer)return false;p.__v194Hammer=true;p.images.hammer=hammerImg;const old=p.hammerImpact.bind(p);p.hammerImpact=function(x,y,f){const r=old(x,y,f);thunder.strike(x,y);return r};p.drawHammer=function(c,now){if(!this.hammer.selected||this.ui.panel>=.35)return;let f=1,x=this.aimX,y=this.aimY+20,a=-.62;if(this.swing){const t=now-this.swing.start;f=this.swing.facing;x=this.swing.x;y=this.swing.y+20;if(t<.12)a=lerp(-1.18,-.82,t/.12)*f;else if(t<.22)a=lerp(-.82,.48,(t-.12)/.10)*f;else a=lerp(.48,-.46,clamp((t-.22)/.16,0,1))*f}else f=window.__FNAF_AIM?.facing(this,this.aimX,this.pointerDown)??1;const im=this.images.hammer,w=335,h=w*im.height/im.width;c.save();c.translate(x,y);c.rotate(a);c.scale(f,1);c.drawImage(im,-w*.78,-h*.52,w,h);c.restore()};return true}
function patchTennis(s,ballImg){if(!s||s.__v194)return;s.__v194=true;s.images.ball=ballImg;s.fire=function(now){if(!this.ready||now<this.next)return;this.next=now+.145;const gx=this.aimX+(this.aimX<W*.5?135:-135),gy=this.aimY+70,ang=Math.atan2(this.aimY-gy,this.aimX-gx),ca=Math.cos(ang),sa=Math.sin(ang),lx=142,ly=-16,mx=gx+ca*lx-sa*ly,my=gy+sa*lx+ca*ly,sp=1120;this.balls.push({x:mx,y:my,px:mx,py:my,vx:ca*sp,vy:sa*sp,a:0,va:rand(-12,12),life:7,b:0,sq:0,sqA:ang});this.recoil=1;this.fx.push({x:mx,y:my,t:.10})};s.draw=function(){const c=this.begin();for(const b of this.balls){const speed=Math.max(1,Math.hypot(b.vx,b.vy)),ux=b.vx/speed,uy=b.vy/speed;c.save();c.globalAlpha=clamp(speed/900,.28,.8);c.strokeStyle='rgba(238,255,234,.80)';c.lineCap='round';for(let i=0;i<3;i++){const off=(i-1)*7,nx=-uy*off,ny=ux*off;c.lineWidth=3-i*.45;c.beginPath();c.moveTo(b.x-ux*(34+i*9)+nx,b.y-uy*(34+i*9)+ny);c.lineTo(b.x-ux*(76+i*10)+nx,b.y-uy*(76+i*10)+ny);c.stroke()}c.restore();const sq=clamp(b.sq,0,1),size=70;c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));c.scale(1+.24*sq,1-.19*sq);c.drawImage(this.images.ball,-size/2,-size/2,size,size);c.restore()}for(const f of this.fx){c.save();c.globalAlpha=f.t/.1;c.fillStyle='#eaff9a';c.beginPath();c.arc(f.x,f.y,9+20*(1-f.t/.1),0,TAU);c.fill();c.restore()}if(this.selected&&!this.ui.modal&&this.ui.panel<.35){const gx=this.aimX+(this.aimX<W*.5?135:-135),gy=this.aimY+70,ang=Math.atan2(this.aimY-gy,this.aimX-gx),x=gx-Math.cos(ang)*this.recoil*8,y=gy-Math.sin(ang)*this.recoil*8;c.save();c.translate(x,y);c.rotate(ang);const w=228,h=w*this.images.gun.height/this.images.gun.width;c.drawImage(this.images.gun,-w*.46,-h*.5,w,h);c.restore()}this.end(c)}}
// v2.10.2: Tank/Javelin/Thor must not depend on optional legacy weapons or
// asynchronous cosmetic assets to become selectable.  They share the legacy
// shop IDs harpoon/laser for save and price compatibility.
let v194Starting=false;
function boot(){
 if(window.__FNAF_V194||v194Starting)return;
 const game=window.__FNAF_GAME,ui=window.__FNAF_UI,hub=window.__FNAF_WEAPON_HUB,
       pack=window.__FNAF_WEAPON_PACK,canvas=document.getElementById('game');
 if(!game||!ui||!hub||!pack||!canvas){setTimeout(boot,50);return}
 v194Starting=true;
 try{
  // Trajectory collision is already provided by hit_sweep_v206.js;
  // the removed legacy exposeTrajectory() function must not be called.
  const thunder=new ThunderFX(game,ui,canvas),tank=new Tank(game,ui,canvas),javelin=new Javelin(game,ui,canvas);
  function bindReplacements(){
   if(hub.systems.tank!==tank){if(hub.systems.tank)hub.systems.tank.selected=false;hub.register('tank',tank);tank.selected=window.__FNAF_ACTIVE_WEAPON==='tank'}
   if(hub.systems.laser!==javelin){if(hub.systems.laser)hub.systems.laser.selected=false;hub.register('laser',javelin);javelin.selected=window.__FNAF_ACTIVE_WEAPON==='laser'}
   window.__FNAF_LASER=javelin; // Tank is tank only; Cable owns legacy 'harpoon' slot.
  }
  bindReplacements();
  window.__FNAF_TANK=tank;window.__FNAF_JAVELIN=javelin;
  window.__FNAF_THUNDER_FX=thunder;
  window.__FNAF_V194={version:'2.10.2',tank,javelin,thunder};
  document.documentElement.dataset.weaponsV194='ready';
  // Repair late legacy registrations without replacing the current selection.
  // This watchdog covers asynchronous boot races and stops after startup settles.
  let passes=0;
  const watchdog=setInterval(()=>{
   bindReplacements();
   if(hub.systems.tank===tank&&hub.systems.laser===javelin&&++passes>=45)clearInterval(watchdog);
  },500);
  // Optional graphics and legacy tennis arrive separately.  They MUST NOT
  // delay the availability of Tank/Javelin or the core hammer weapon.
  loadImage(BASE+'thunder_hammer.webp').then(im=>{
   window.__FNAF_V194.hammerImage=im;
   const attach=(attempt=0)=>{
    if(!pack.__v194Hammer)patchHammer(thunder,im);
    // The older WeaponPack loader may complete after this patch.
    if(pack.ready||attempt>=100)pack.images.hammer=im;
    else setTimeout(()=>attach(attempt+1),80);
   };attach();
  }).catch(err=>console.warn('[v2.10.2 hammer image]',err));
  loadImage(BASE+'tennis_ball_clean.webp').then(im=>{
   const attach=(n=0)=>{
    if(window.__FNAF_TENNIS)patchTennis(window.__FNAF_TENNIS,im);
    else if(n<80)setTimeout(()=>attach(n+1),75);
   };attach();
  }).catch(err=>console.warn('[v2.10.2 tennis image]',err));
  const oldReset=game.reset.bind(game);
  game.reset=function(...args){tank.onReset();javelin.onReset();return oldReset(...args)};
  console.info('[FNAF v2.10.2] Tank, Javelin and Thor registered independently of optional assets');
 }catch(err){v194Starting=false;console.error('[FNAF v2.10.2 startup]',err);setTimeout(boot,250)}
}
boot();
})();

;
