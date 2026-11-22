// stump_smoke_v186.js
(()=>{
'use strict';
const W=1920,H=1080,rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function boot(){
  const game=window.__FNAF_GAME,limbs=window.__FNAF_LIMBS_V127,base=document.getElementById('game');
  if(!game||!limbs||!base){setTimeout(boot,60);return}
  if(window.__FNAF_STUMP_SMOKE_V186)return;
  const cv=document.createElement('canvas');cv.id='stump-smoke-v186';Object.assign(cv.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'8'});document.body.appendChild(cv);const ctx=cv.getContext('2d');
  const state={sites:[],particles:[],last:performance.now()};
  function resize(){cv.width=base.width||innerWidth;cv.height=base.height||innerHeight}resize();addEventListener('resize',resize);
  const oldSever=limbs.sever.bind(limbs);limbs.sever=function(part,entry){let sites=[];try{const d=entry?.definition,j=entry?.joint,parent=game.bodies?.[d?.a],anchor=j?.getAnchorA?.();if(anchor&&parent)sites.push({part,parent,local:parent.getLocalPoint(anchor),acc:0,phase:rand(0,6.283),rate:5.0})}catch{}const ok=oldSever(part,entry);if(ok&&sites.length){state.sites.push(...sites);state.sites=state.sites.slice(-18)}return ok};
  const oldReset=limbs.resetState.bind(limbs);limbs.resetState=function(...args){const r=oldReset(...args);state.sites.length=0;state.particles.length=0;return r};
  function spawn(site){let p;try{p=site.parent.getWorldPoint(site.local)}catch{return false}const x=p.x*100,y=p.y*100;for(let i=0;i<2;i++)state.particles.push({x:x+rand(-7,7),y:y+rand(-5,5),vx:rand(-18,18),vy:rand(-94,-58),age:0,life:rand(1.55,2.7),r:rand(10,18),grow:rand(14,24),drift:rand(-1,1),seed:rand(0,10)});return true}
  function update(dt){
    if(!game.dead){const keep=[];for(const s of state.sites){s.acc+=dt*((s.rate||4)+Math.sin(s.phase+=dt*1.7)*.75);while(s.acc>=1){s.acc-=1;if(!spawn(s))break}try{s.parent.getWorldCenter();keep.push(s)}catch{}}state.sites=keep}
    const out=[];for(const p of state.particles){p.age+=dt;if(p.age>=p.life)continue;p.vx+=Math.sin(p.age*2.4+p.seed)*8*dt+p.drift*3*dt;p.vx*=Math.exp(-dt*.7);p.vy-=8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.grow*dt;out.push(p)}state.particles=out.slice(-240);
  }
  function draw(){const w=cv.width,h=cv.height;ctx.clearRect(0,0,w,h);if(!state.particles.length)return;const n=Math.min(w/W,h/H),ox=(w-W*n)/2,oy=(h-H*n)/2;ctx.save();ctx.translate(ox,oy);ctx.scale(n,n);ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();window.__FNAF_GAMEFEEL?.camera.apply(ctx,game);for(const p of state.particles){const t=p.age/p.life,fade=Math.sin(Math.min(1,t)*Math.PI),a=.46*fade*(1-t*.35);ctx.save();ctx.translate(p.x,p.y);const g=ctx.createRadialGradient(-p.r*.20,-p.r*.20,1,0,0,p.r);g.addColorStop(0,`rgba(7,8,8,${clamp(a*.96,0,.55)})`);g.addColorStop(.42,`rgba(20,21,20,${clamp(a*.72,0,.42)})`);g.addColorStop(.78,`rgba(42,41,38,${clamp(a*.34,0,.25)})`);g.addColorStop(1,'rgba(55,54,50,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,p.r,p.r*.78,Math.sin(p.seed+t)*.18,0,Math.PI*2);ctx.fill();ctx.restore()}window.__FNAF_GAMEFEEL?.camera.restore(ctx);ctx.restore()}
  function loop(ms){const dt=Math.min(.05,Math.max(0,(ms-state.last)/1000));state.last=ms;if(!window.__FNAF_PLATFORM_PAUSED)update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
  window.__FNAF_STUMP_SMOKE_V186={version:'1.86',canvas:cv,state};document.documentElement.dataset.stumpSmokeV186='ready';
}
boot();
})();

;
