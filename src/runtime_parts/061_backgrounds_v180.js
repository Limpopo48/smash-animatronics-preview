// backgrounds_v180.js
(()=>{
"use strict";
const REGISTRY=[
 {id:'office_fnaf2',name:{ru:'Комната',en:'Room',tr:'Oda'},full:'assets/environment/v195/office_v199.webp',thumb:'assets/environment/v195/office_v199_thumb.webp',price:0}
];
window.__FNAF_BG_REGISTRY=REGISTRY;
const byId=id=>REGISTRY.find(x=>x.id===id)||REGISTRY[0];
let current='office_fnaf2',generation=0,currentImage=null;
function lang(){const l=window.__FNAF_UI?.lang||document.documentElement.dataset.lang||'ru';return String(l).startsWith('en')?'en':String(l).startsWith('tr')?'tr':'ru'}
function label(item){item=item||byId(current);return item.name?.[lang()]||item.name?.ru||item.id}
function loadImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.decoding='async';im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Background load failed: '+src));im.src=src})}
async function apply(id,{persist=true}={}){
 const item=byId(id);const progress=window.__FNAF_META_PROGRESS;if(progress&&!progress.backgroundUnlocked(item.id))return{ok:false,reason:'locked'};
 const token=++generation;
 try{
   const im=await loadImage(item.full);if(token!==generation)return{ok:false,reason:'superseded'};
   const renderer=window.__FNAF_RENDERER;if(!renderer?.images)return{ok:false,reason:'renderer'};
   renderer.images.ui_background=im;currentImage=im;current=item.id;
   if(persist)progress?.selectBackground?.(item.id);
   document.documentElement.dataset.background=item.id;
   window.dispatchEvent(new CustomEvent('fnaf-background-changed',{detail:{id:item.id,item}}));
   return{ok:true,id:item.id};
 }catch(error){console.warn('[FNAF v1.80] background',error);return{ok:false,error}}
}
async function buyAndApply(id){const item=byId(id),progress=window.__FNAF_META_PROGRESS;if(!progress)return{ok:false,reason:'progress'};
 if(!progress.backgroundUnlocked(item.id)){const r=await progress.buyBackground(item.id,item.price);if(!r.ok)return r;}
 return apply(item.id,{persist:true});
}
function boot(){const renderer=window.__FNAF_RENDERER,progress=window.__FNAF_META_PROGRESS;if(!renderer||!progress){setTimeout(boot,50);return}if(window.__FNAF_BACKGROUNDS)return;
 // v1.87.1: sanitize legacy saves after Neon Arcade was removed. Never keep an invalid selected/unlocked background in local/cloud progress.
 const validIds=new Set(REGISTRY.map(x=>x.id)),st=progress.state;
 if(st){
  const before=Array.isArray(st.backgroundsUnlocked)?st.backgroundsUnlocked:[];
  const cleaned=[...new Set(before.filter(id=>validIds.has(String(id))))];
  if(!cleaned.includes('office_fnaf2'))cleaned.unshift('office_fnaf2');
  let dirty=cleaned.length!==before.length||cleaned.some((id,i)=>id!==before[i]);
  st.backgroundsUnlocked=cleaned;
  if(!validIds.has(String(st.selectedBackground||''))){st.selectedBackground='office_fnaf2';dirty=true}
  if(dirty)try{progress.save?.()}catch{}
 }
 window.__FNAF_BACKGROUNDS={version:'1.95',items:REGISTRY,get current(){return current},get currentItem(){return byId(current)},label,isUnlocked:id=>progress.backgroundUnlocked(id),apply,buyAndApply};
 const wanted=progress.state.selectedBackground||'office_fnaf2';
 apply(progress.backgroundUnlocked(wanted)?wanted:'office_fnaf2',{persist:false});
 console.info('[FNAF v1.95] single background registry ready',REGISTRY.length);
}
boot();
})();

;
