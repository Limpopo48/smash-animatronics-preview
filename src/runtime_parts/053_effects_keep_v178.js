// effects_keep_v178.js
(()=>{
'use strict';
/* FNAF v1.78 — selective retained effects after VFX rollback.
 * Keeps only the newer Singularity visual and the extra toxic-gas volume.
 * No gameplay/physics/damage/input changes. No new fullscreen canvas.
 */
const W=1920,H=1080,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const expDrag=(v,d,dt)=>v*Math.exp(-d*dt);
function hash(s){s=String(s);let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let x=(seed>>>0)||0x9e3779b9;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return((x>>>0)/4294967296)}}
function beginExtra(sys){
  const c=sys?.ctx,o=sys?.overlay;if(!c||!o)return null;
  const n=Math.min(o.width/W,o.height/H),ox=(o.width-W*n)/2,oy=(o.height-H*n)/2;
  c.save();c.translate(ox,oy);c.scale(n,n);c.beginPath();c.rect(0,0,W,H);c.clip();
  try{window.__FNAF_GAMEFEEL?.camera.apply(c,sys.game)}catch{}
  return c;
}
function endExtra(sys,c){if(!c)return;try{window.__FNAF_GAMEFEEL?.camera.restore(c)}catch{}c.restore()}
function makeGasTex(seed){
  const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d'),R=rng(seed),cx=64,cy=64;
  c.clearRect(0,0,128,128);
  for(let i=0;i<18;i++){
    const a=R()*TAU,rr=4+R()*26,x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr*.78,r=20+R()*25;
    const g=c.createRadialGradient(x-r*.16,y-r*.20,1,x,y,r);
    g.addColorStop(0,'rgba(151,190,91,.32)');
    g.addColorStop(.40,'rgba(93,125,61,.25)');
    g.addColorStop(.74,'rgba(58,77,49,.13)');
    g.addColorStop(1,'rgba(38,51,34,0)');
    c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  return cv;
}
function patchSingularity(s){
  if(!s||s.__v178Selective)return;s.__v178Selective=true;
  const oldUpdate=s.update.bind(s),oldDraw=s.draw.bind(s);
  s.update=function(dt){const r=oldUpdate(dt);if(this.fx?.length)this.fx.length=0;return r};
  s.draw=function(...args){const r=oldDraw(...args),c=beginExtra(this);if(c){drawSingularity(c,this);endExtra(this,c)}return r};
}
function drawSingularity(c,sys){
  if(!sys?.fields?.length)return;
  const mobile=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent||'');
  const n=mobile?12:22;
  for(const f of sys.fields){
    const warm=clamp(f.t/.72,0,1),fade=clamp(f.life/.72,0,1),power=warm*fade,collapse=f.life<.25?clamp(f.life/.25,0,1):1;
    const disk=(92+205*power)*collapse,core=(32+34*power)*(.72+.28*collapse),phase=f.t*1.35;
    c.save();
    const halo=c.createRadialGradient(f.x,f.y,core*.65,f.x,f.y,disk*1.25);
    halo.addColorStop(0,'rgba(6,2,12,.94)');halo.addColorStop(.25,'rgba(16,5,28,.70)');halo.addColorStop(.58,`rgba(105,35,170,${.12*power})`);halo.addColorStop(1,'rgba(105,35,170,0)');
    c.fillStyle=halo;c.beginPath();c.arc(f.x,f.y,disk*1.25,0,TAU);c.fill();
    c.save();c.translate(f.x,f.y);c.rotate(-.22);c.scale(1,.34);c.globalCompositeOperation='screen';
    for(let j=0;j<4;j++){const rr=disk*(.54+j*.10),start=phase*(j%2?-.72:.52)+j*.9,len=1.55+j*.18;c.globalAlpha=power*(.34-j*.045);c.strokeStyle=j%2?'#b46cff':'#ff8bd7';c.lineWidth=7-j*.9;c.beginPath();c.arc(0,0,rr,start,start+len);c.stroke()}
    c.restore();
    c.fillStyle='rgba(0,0,4,.98)';c.beginPath();c.arc(f.x,f.y,core,0,TAU);c.fill();
    c.strokeStyle=`rgba(224,170,255,${.35*power})`;c.lineWidth=2.3;c.beginPath();c.arc(f.x,f.y,core+5,0,TAU);c.stroke();
    c.globalCompositeOperation='screen';
    for(let i=0;i<n;i++){const R=rng(hash(`${Math.round(f.x)}|${Math.round(f.y)}|${i}`)),base=(i/n)*TAU+phase*(.65+R()*.55),rad=core+30+((i*47)%Math.max(40,disk-core-24)),rr=rad*(1-power*.12),x=f.x+Math.cos(base)*rr,y=f.y+Math.sin(base)*rr*.68;c.globalAlpha=.18+.45*power;c.fillStyle=i%3?'#b873ff':'#ffd0ff';c.beginPath();c.arc(x,y,1.1+(i%4)*.45,0,TAU);c.fill()}
    if(f.life<.25){const q=1-f.life/.25;c.globalAlpha=(1-q)*.65;c.strokeStyle='#d9a4ff';c.lineWidth=2.5;c.beginPath();c.arc(f.x,f.y,core+q*180,0,TAU);c.stroke()}
    c.restore();
  }
}
function patchGas(g){
  if(!g||g.__v178Selective)return;g.__v178Selective=true;
  g.__v178Clouds=[];g.__v178Tex=[makeGasTex(17801),makeGasTex(17807),makeGasTex(17813)];g.__v178Event=0;
  const oldDeploy=g.deployCloud.bind(g),oldUpdate=g.update.bind(g),oldDraw=g.draw.bind(g),oldReset=g.onReset.bind(g);
  g.deployCloud=function(s){const r=oldDeploy(s),R=rng(hash(`gas|${++this.__v178Event}|${Math.round(s?.x||0)}|${Math.round(s?.y||0)}`)),x=+s?.x||0,y=+s?.y||0;for(let i=0;i<4;i++)this.__v178Clouds.push({x:x+(R()-.5)*24,y:y+(R()-.5)*16,vx:(R()-.5)*24,vy:-10-R()*15,age:0,life:.8+R()*.7,size:48+R()*54,rot:R()*TAU,vr:(R()-.5)*.25,alpha:.20,tex:(R()*3)|0});return r};
  g.update=function(dt,now){const r=oldUpdate(dt,now);for(const q of this.__v178Clouds){q.age+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx=expDrag(q.vx,1.05,dt);q.vy=expDrag(q.vy,.72,dt)-4*dt;q.rot+=q.vr*dt}this.__v178Clouds=this.__v178Clouds.filter(q=>q.age<q.life);return r};
  g.draw=function(now){const r=oldDraw(now),c=beginExtra(this);if(c){for(const q of this.__v178Clouds){const t=clamp(q.age/q.life,0,1),fade=smooth(Math.min(1,t/.14))*(1-smooth(clamp((t-.55)/.45,0,1))),s=q.size*(.75+.75*t),tex=this.__v178Tex[q.tex%this.__v178Tex.length];c.save();c.globalAlpha=q.alpha*fade;c.translate(q.x,q.y);c.rotate(q.rot);c.drawImage(tex,-s/2,-s/2,s,s);c.restore()}endExtra(this,c)}return r};
  g.onReset=function(...args){this.__v178Clouds.length=0;return oldReset(...args)};
}
function boot(){
  const sg=window.__FNAF_SINGULARITY,gas=window.__FNAF_GAS;
  if(!window.__FNAF_V158_PATCH||!sg||!gas){setTimeout(boot,60);return}
  patchSingularity(sg);patchGas(gas);
  window.__FNAF_EFFECTS_KEEP_V178={version:'1.78',singularity:true,toxicGas:true};
  document.documentElement.dataset.effectsKeepV178='ready';
  console.info('[FNAF v1.78] VFX rollback active; retained: Singularity + Toxic Gas');
}
boot();
})();

;
