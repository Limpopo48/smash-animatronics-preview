// time_stop_v226.js
(()=>{'use strict';
/* Right-cabinet time stop: world physics freezes, player can queue up to 24
 * lightweight projectiles. These are FNAF event projectiles (not copied ammo).
 * Garage x3 supported via per-world hit delivery. */
const W=1920,H=1080,MAX=24,FREEZE_LIMIT=13,TAU=Math.PI*2;
const BUFFER_WEAPONS=new Set(['pistol','rifle','awp','shotgun','lmg','minigun','nailgun','darts']);
const AUTO_WEAPONS=new Set(['rifle','lmg','minigun']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));let time,env,game,hub,ui,canvas,overlay,ctx,freeze=false,freezeAge=0,queue=[],flying=[],last=0,lastWorld=0,isHeld=false,lastAuto=0,aim={x:960,y:540};
function inactive(){return !!(window.__FNAF_PLATFORM_PAUSED||window.__FNAF_RUNTIME_PAUSED||document.hidden||ui?.modal||ui?.panel>.35)}
function map(ev){const r=canvas.getBoundingClientRect(),k=Math.min(r.width/W,r.height/H)||1;return{x:(ev.clientX-r.left-(r.width-W*k)/2)/k,y:(ev.clientY-r.top-(r.height-H*k)/2)/k}}
function round(s){return s&&(s.selected===true)&&s.ready!==false}
function selected(){const a=Object.values(hub?.systems||{});return a.find(round)}
function muzzle(sys){try{const p=sys.pose?.(),q=sys.muzzle?.(p);if(q&&Number.isFinite(q.x)&&Number.isFinite(q.y))return q}catch{};return{x:430,y:580}}
function shotAt(x,y){if(queue.length>=MAX||inactive())return false;const s=selected();if(!s||!BUFFER_WEAPONS.has(s.id)||s.reloading||s.overheated)return false;if(Number.isFinite(s.ammo)&&s.ammo<=0)return false;
 const p=muzzle(s),dx=x-p.x,dy=y-p.y,mag=Math.max(1,Math.hypot(dx,dy));if(Number.isFinite(s.ammo))s.ammo=Math.max(0,s.ammo-1);queue.push({weapon:s.id,x:p.x,y:p.y,vx:dx/mag*2300,vy:dy/mag*2300,aimX:x,aimY:y,age:0,prevX:p.x,prevY:p.y,ttl:1.5});return true}
function handleDown(ev){if(!freeze||ev.button>0||ev.isPrimary===false)return;const p=map(ev);if(p.x<30||p.x>1650||p.y<60||p.y>970||(p.x>=1300&&p.x<=1600&&p.y>=330&&p.y<=465)||ui?.hit?.(p.x,p.y))return;const s=selected();if(!s)return;isHeld=BUFFER_WEAPONS.has(s.id);aim=p;lastAuto=performance.now();if(isHeld)shotAt(p.x,p.y);
 // Never allow an unsupported weapon to fire through the frozen overlay.
 ev.preventDefault();ev.stopImmediatePropagation()}
function handleMove(ev){if(!freeze||!isHeld)return;const p=map(ev);if(p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H)aim=p}
function handleUp(ev){if(!freeze)return;isHeld=false}
function allBodies(){const a=[];const slots=[{game,slot:0},...(window.__FNAF_MULTI?.extras||[])];for(const s of slots)if(s.game)for(const [id,b] of Object.entries(s.game.bodies||{})){try{const p=b.getWorldCenter();a.push({game:s.game,slot:s.slot,id,body:b,x:p.x*100,y:p.y*100})}catch{}}return a}
function segmentDistance(p,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?clamp(((p.x-ax)*dx+(p.y-ay)*dy)/l,0,1):0;return Math.hypot(p.x-ax-dx*t,p.y-ay-dy*t)}
function advance(dt){
 if(dt<=0)return;
 const bodies=allBodies();
 for(const b of flying){
  if(b.hit)continue;
  b.prevX=b.x;b.prevY=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.ttl-=dt;b.age+=dt;
  // Resolve the first physical contact along the entire swept segment.
  // Array iteration order is not the order a bullet reaches character parts.
  const dx=b.x-b.prevX,dy=b.y-b.prevY,length2=dx*dx+dy*dy;
  let first=null,firstT=Infinity;
  for(const t of bodies){
   const u=length2?clamp(((t.x-b.prevX)*dx+(t.y-b.prevY)*dy)/length2,0,1):0;
   const px=b.prevX+u*dx,py=b.prevY+u*dy;
   if(Math.hypot(t.x-px,t.y-py)>35)continue;
   if(u<firstT){first=t;firstT=u}
  }
  if(first){
   const hx=b.prevX+firstT*dx,hy=b.prevY+firstT*dy;
   try{first.game.hit(first.id,b.weapon==='minigun'?7:12,hx,hy,{weapon:b.weapon,noImpulse:false,speed:12})}
   catch(e){console.warn('[226 time stop hit]',e)}
   b.hit=true;
  }
  if(b.x<0||b.x>W||b.y<0||b.y>H||b.ttl<0)b.hit=true;
 }
 flying=flying.filter(x=>!x.hit)
}
function release(){if(!freeze)return;freeze=false;time.sync();
 flying.push(...queue.splice(0));freezeAge=0;isHeld=false;document.documentElement.dataset.timeStopped='false'}
function start(){if(freeze)return;const s=selected();freeze=true;freezeAge=0;isHeld=false;queue=[];lastAuto=performance.now();time.factor=0;document.documentElement.dataset.timeStopped='true'}
function reset(){release();queue=[];flying=[];isHeld=false;freezeAge=0;if(env?.state?.time_stop)env.state.time_stop.value=0;lastWorld=game?.time||0}
function paint(){if(canvas&&(overlay.width!==canvas.width||overlay.height!==canvas.height)){overlay.width=canvas.width;overlay.height=canvas.height}const now=performance.now(),real=clamp((now-last)/1000,0,.05);last=now;if(inactive())isHeld=false;if(freeze){if(!inactive())freezeAge+=real;if(freezeAge>=FREEZE_LIMIT){env.set('time_stop',0,{reason:'auto'});release()}if(isHeld&&!BUFFER_WEAPONS.has(selected()?.id))isHeld=false;if(isHeld&&AUTO_WEAPONS.has(selected()?.id)&&!inactive()&&now-lastAuto>=95){shotAt(aim.x,aim.y);lastAuto=now}}
 const wt=game?.time||0;if(!freeze&&!inactive())advance(clamp(wt-lastWorld,0,.06));lastWorld=wt;
 if(!ctx){requestAnimationFrame(paint);return}ctx.clearRect(0,0,overlay.width,overlay.height);if(freeze||queue.length||flying.length){const k=Math.min(overlay.width/W,overlay.height/H)||1;ctx.save();ctx.translate((overlay.width-W*k)/2,(overlay.height-H*k)/2);ctx.scale(k,k);
  if(freeze){ctx.fillStyle='rgba(31,51,81,.12)';ctx.fillRect(0,0,W,H);ctx.save();ctx.fillStyle='#d1f2ff';ctx.strokeStyle='#7ac4f3';ctx.lineWidth=2;ctx.font='bold 20px Montserrat';ctx.textAlign='center';ctx.fillText('⏸  '+queue.length+' / '+MAX,1515,278);ctx.strokeRect(1400,296,230,8);ctx.fillStyle='#65c2ff';ctx.fillRect(1400,296,230*(1-freezeAge/FREEZE_LIMIT),8);ctx.restore()}
  for(const b of [...queue,...flying]){ctx.save();ctx.fillStyle='#ffca65';ctx.shadowColor='#ffb263';ctx.shadowBlur=9;ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));ctx.fillRect(-13,-2.7,26,5.4);ctx.restore()}
  ctx.restore()}
 requestAnimationFrame(paint)}
function boot(){if(window.__FNAF_TIME_STOP_226)return;time=window.__FNAF_TIME_V197;env=window.__FNAF_ENV_V195;game=window.__FNAF_GAME;hub=window.__FNAF_WEAPON_HUB;ui=window.__FNAF_UI;canvas=document.getElementById('game');if(!time||!env||!game||!hub||!ui||!canvas||!env.state?.time_stop){setTimeout(boot,100);return}
 env.onChange(e=>{if(e.id==='time_stop'){if(e.reason==='reset'){reset();return}if(e.value&&!freeze)start();else if(!e.value&&freeze)release()}else if(e.id==='slow'&&freeze){time.factor=0}});
 const origSync=time.sync.bind(time);time.sync=function(...a){const ret=origSync(...a);if(freeze)this.factor=0;return ret};
 overlay=document.createElement('canvas');overlay.id='time-stop-v226';Object.assign(overlay.style,{position:'fixed',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:'35'});document.body.appendChild(overlay);ctx=overlay.getContext('2d');const resize=()=>{overlay.width=canvas.width||innerWidth;overlay.height=canvas.height||innerHeight};resize();addEventListener('resize',resize);
 window.addEventListener('pointerdown',handleDown,true);window.addEventListener('pointermove',handleMove,true);window.addEventListener('pointerup',handleUp,true);window.addEventListener('pointercancel',handleUp,true);window.addEventListener('blur',()=>{isHeld=false},true);
 const oldReset=game.reset.bind(game);game.reset=function(...a){reset();return oldReset(...a)};
 window.__FNAF_TIME_STOP_226={get active(){return freeze},get queued(){return queue.length},get flying(){return flying.length},start,release,reset,shotAt};last=performance.now();lastWorld=game.time||0;requestAnimationFrame(paint)}boot();
})();

;
