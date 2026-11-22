// gamefeel_v119.js
(()=>{
"use strict";
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const seeded=(n)=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
function makeSmokeTexture(dark=false,variant=0){
  const c=document.createElement('canvas');c.width=192;c.height=144;const x=c.getContext('2d');
  for(let i=0;i<11;i++){
    const rx=seeded(variant*31+i*7.1),ry=seeded(variant*47+i*9.7),rr=seeded(variant*59+i*5.3);
    const cx=44+rx*104,cy=34+ry*72,r=24+rr*34;
    const g=x.createRadialGradient(cx-r*.16,cy-r*.18,2,cx,cy,r);
    if(dark){g.addColorStop(0,'rgba(72,72,70,.72)');g.addColorStop(.34,'rgba(42,42,40,.48)');g.addColorStop(.72,'rgba(24,24,23,.24)');g.addColorStop(1,'rgba(12,12,12,0)')}
    else{g.addColorStop(0,'rgba(225,225,220,.58)');g.addColorStop(.34,'rgba(184,184,179,.42)');g.addColorStop(.72,'rgba(132,132,128,.20)');g.addColorStop(1,'rgba(100,100,96,0)')}
    x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();
  }
  return c;
}
const smokeLight=[0,1,2].map(i=>makeSmokeTexture(false,i)),smokeDark=[0,1,2].map(i=>makeSmokeTexture(true,i));
const camera={
  state(game){const sh=Math.max(0,game?.shake||0),ampX=Math.min(15.2,sh*1.02),ampY=Math.min(9.2,sh*.64),t=game?.time||performance.now()/1000;return{x:Math.sin(t*173.3)*ampX,y:Math.cos(t*149.7)*ampY,rot:Math.sin(t*109.1)*Math.min(.0054,sh*.00043),scale:1+Math.min(.0105,sh*.00078)}},
  apply(ctx,game){const q=this.state(game);this.last={...q};ctx.save();ctx.translate(960,540);ctx.translate(q.x,q.y);ctx.rotate(q.rot);ctx.scale(q.scale,q.scale);ctx.translate(-960,-540);return q},
  restore(ctx){ctx.restore()}
};
const smoke={draw(ctx,s,alpha=.22,dark=false){const texs=dark?smokeDark:smokeLight,seed=s.seed??((s.x||0)*.013+(s.y||0)*.021+(s.r||1)*.37),idx=Math.abs(Math.floor(seed*997))%texs.length,tex=texs[idx],r=Math.max(5,s.r||12),w=r*5.0,h=r*3.75;ctx.save();ctx.globalAlpha=clamp(alpha,0,1);ctx.translate(s.x,s.y);ctx.rotate((seeded(seed*11)-.5)*.7);ctx.drawImage(tex,-w*.5,-h*.5,w,h);ctx.restore()}};
window.__FNAF_GAMEFEEL={
  camera,smoke,
  kick(game,power,add=.55){if(!game)return;const cur=Math.max(0,game.shake||0),target=Math.max(power,cur+add);game.shake=Math.min(17.5,target)}
};
document.documentElement.dataset.gamefeel='v127';
})();

;
