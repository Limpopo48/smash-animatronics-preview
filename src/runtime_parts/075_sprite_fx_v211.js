// sprite_fx_v211.js
(()=>{'use strict';
/* v2.24: four real 10-frame atlas animations. No duplicate old procedural
   sparks, no retained canvas trails, and stable random variant per impact. */
const CELL=192,COUNT=10,DURATION=.52;
const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'');
const MAX=mobile?6:10;
const atlas=new Image();let loaded=false,failed=false,patched=false;
const used=new Set();const metrics={frames:0,drawn:0,maxDrawn:0};
atlas.onload=()=>{loaded=atlas.naturalWidth===1920&&atlas.naturalHeight===768;failed=!loaded};
atlas.onerror=()=>{failed=true};
atlas.src='assets/effects/v211/sparks_atlas.webp';
const isDamage=s=>s&&(s.kind==='metal'||s.kind==='electric');
function install(){
 const renderer=window.__FNAF_RENDERER;
 if(!renderer||!renderer.__v185fx||typeof renderer.effects!=='function')return false;
 if(renderer.__v224SpriteFX)return true;
 const previous=renderer.effects.bind(renderer);
 renderer.__v224SpriteFX=true;renderer.__v211SpriteFX=true;
 renderer.effects=function(c,g){
  const sparks=Array.isArray(g?.sparks)?g.sparks:[];
  const debris=Array.isArray(g?.debris)?g.debris:[];
  if(!loaded){previous(c,g);return}
  const active=[];const retained=[];
  for(const s of sparks){if(isDamage(s))active.push(s);else retained.push(s)}
  // Remove duplicated procedural streaks, but keep metallic screws.
  const cleanedDebris=debris.filter(d=>d?.kind!=='spark');
  g.sparks=retained;g.debris=cleanedDebris;
  try{previous(c,g)}finally{g.sparks=sparks;g.debris=debris}
  const chosen=active.length>MAX?active.slice(-MAX):active;
  metrics.frames++;metrics.maxDrawn=Math.max(metrics.maxDrawn,chosen.length);
  for(const s of chosen){
   const age=Math.max(0,Number(s.age)||0);
   if(age>=DURATION)continue;
   const variant=Number.isInteger(s.variant224)?Math.max(0,Math.min(3,s.variant224)):(s.kind==='electric'?2:0);
   used.add(variant);
   const frame=Math.min(COUNT-1,Math.floor(age/DURATION*COUNT));
   const fade=Math.min(1,(DURATION-age)/.14);
   const scale=Math.max(.25,Math.min(.85,Number(s.scale)||.45));
   const size=Math.round(Math.max(62,Math.min(145,scale*175)));
   c.save();try{
    c.translate(s.x,s.y);c.rotate(variant===1?0:(s.a||0));c.globalCompositeOperation='source-over';
    c.globalAlpha=fade*.90;
    c.drawImage(atlas,frame*CELL,variant*CELL,CELL,CELL,-size/2,-size/2,size,size);
    metrics.drawn++;
   }finally{c.restore()}
  }
 };
 patched=true;return true;
}
if(!install()){
 const start=Date.now();const timer=setInterval(()=>{if(install()||Date.now()-start>30000)clearInterval(timer)},65)
}
window.__FNAF_SPRITE_FX_V211={version:'2.26',atlas,get ready(){return loaded},get failed(){return failed},get patched(){return patched},get variantsUsed(){return used.size},get renderedFrames(){return metrics.drawn},metrics};
})();

;
