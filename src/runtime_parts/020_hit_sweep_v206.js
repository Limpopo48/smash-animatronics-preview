// hit_sweep_v206.js
(()=>{'use strict';
// v2.06: collision is a property of the travelled segment, never of the mouse cursor.
// Use the closest physics fixture; fallback to precise game.pick at the segment start
// and intermediate points when the ray starts inside a fixture or a game uses a non-ray fixture.
function cast(game,x0,y0,x1,y1){
 if(!game||![x0,y0,x1,y1].every(Number.isFinite))return null;
 const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);if(len<.00001)return null;
 let best=null;
 try{game.world?.rayCast?.({x:x0/100,y:y0/100},{x:x1/100,y:y1/100},(f,point,normal,fraction)=>{
  const body=f?.getBody?.(),id=body?.getUserData?.();if(typeof id!=='string'||game.bodies?.[id]!==body)return -1;
  if(fraction>=0&&fraction<=1&&(!best||fraction<best.fraction))best={id,body,point,normal,fraction};
  return fraction;
 });}catch{}
 // Planck/Box2D deliberately ignores fixtures containing the ray origin.
 // Test start first even when a later ray intersection exists.
 const checkedStart=(()=>{try{return game.pick?.(x0,y0)}catch{return null}})();
 if(checkedStart){const body=game.bodies?.[checkedStart];if(body)return{id:checkedStart,body,point:{x:x0/100,y:y0/100},normal:{x:-dx/len,y:-dy/len},fraction:0};}
 if(best)return best;
 // No ray fixture found: small, bounded gameplay-pick fallback for legacy nonstandard shapes.
 // Samples are bounded to avoid unbounded CPU work under minigun fire.
 if(typeof game.pick!=='function')return null;
 const steps=Math.min(20,Math.max(1,Math.ceil(len/13)));
 for(let k=1;k<=steps;k++){const t=k/steps,x=x0+dx*t,y=y0+dy*t;
  let id;try{id=game.pick(x,y)}catch{continue}
  const body=id&&game.bodies?.[id];if(body)return{id,body,point:{x:x/100,y:y/100},normal:{x:-dx/len,y:-dy/len},fraction:t};
 }
 return null;
}
window.__FNAF_HIT_V206={version:'2.06',cast};
})();

;
