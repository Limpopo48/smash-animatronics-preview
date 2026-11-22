// weapon_catalog_guard_v2111.js
(()=>{'use strict';
/* FNAF v2.11.1: resilient shop thumbnails and controlled weapon asset retries. */
const PATHS={"tank":"assets/weapons/v194/tank.webp","slap":"assets/weapons/v188/slap.webp","bottles":"assets/weapons/v159/bottles_shop.webp","darts":"assets/weapons/v159/darts_shop.webp","pistol":"assets/weapons/pistol/frame_0.webp","rifle":"assets/weapons/rifle/frame_0.webp","awp":"assets/weapons/awp/frame_0.webp","shotgun":"assets/weapons/shotgun/frame_0.webp","hammer":"assets/weapons/v194/thunder_hammer.webp","bowling":"assets/weapons/v130/bowling_ball.webp","tennis":"assets/weapons/v188/tennis_gun.webp","piratecannon":"assets/weapons/v149/cluster_launcher.webp","grenade":"assets/weapons/grenade/grenade.webp","chainsaw":"assets/weapons/chainsaw/frame_0.webp","spring":"assets/weapons/spring_glove/frame_0.webp","sawlauncher":"assets/weapons/sawlauncher/frame_0.webp","flamethrower":"assets/weapons/flamethrower/weapon.webp","rpg":"assets/weapons/rpg/v145/loaded_v145.webp","nailgun":"assets/weapons/nailgun/idle.webp","boomerang":"assets/weapons/v117/boomerang.webp","blower":"assets/weapons/v117/blower.webp","fan":"assets/weapons/v130/fan_stage_0.webp","spinner":"assets/weapons/v117/spinner.webp","yoyo":"assets/weapons/v130/yoyo_icon.webp","lmg":"assets/weapons/v125/lmg_loaded.webp","tesla":"assets/weapons/v125/tesla_idle.webp","harpoon":"assets/weapons/v212/cable.webp","laser":"assets/weapons/v194/javelin.webp","cryo":"assets/weapons/v226/car_shop_icon_static.webp","minigun":"assets/weapons/v133/minigun_0.webp","fireaxe":"assets/weapons/v134/fireaxe.webp","jackhammer":"assets/weapons/v134/jackhammer.webp","firework":"assets/weapons/v142/firework_loaded.webp","glue":"assets/weapons/v142/glue_gun.webp","paint":"assets/weapons/v142/paint_gun.webp","balloon":"assets/weapons/v143/balloon_gun.webp","gas":"assets/weapons/v143/gas_launcher_3.webp","airstrike":"assets/weapons/v226/airstrike_icon.webp","seismic":"assets/weapons/v226/earthquake_icon.webp","cluster":"assets/weapons/v149/cluster_launcher.webp","incendiary":"assets/weapons/v149/incendiary_shell.webp","nuke":"assets/weapons/v149/nuke.webp","bouncebomb":"assets/weapons/v152/bouncing_bomb.webp","satchel":"assets/weapons/v152/satchel_charge.webp","shuriken":"assets/weapons/v159/shuriken_shop.webp","shredder":"assets/weapons/v154/shredder.webp","singularity":"assets/weapons/v154/singularity.webp","railgun":"assets/weapons/v226/bubble_gun.webp","sonic":"assets/weapons/v157/sonic_cannon.webp","trap":"assets/weapons/v226/tornado_reference.webp","press":"assets/weapons/v157/press_icon.webp","morphizer":"assets/weapons/v157/morphizer.webp","drones":"assets/weapons/v188/drone.webp","orbital":"assets/weapons/v188/orbital_icon.webp","lunar":"assets/weapons/v212/bolt.webp","morningstar":"assets/weapons/v226/mace_head.webp","ufo":"assets/weapons/v226/ufo_body.webp","laser_slicer":"assets/weapons/v226/laser_pen.webp"};
const icons=new Map(), retries=new Map();
const ids=Object.keys(PATHS);const atlasReady=false;
// v2.14: do not even request the obsolete 55-cell atlas (56 IDs).
function drawAtlas(){return false;} // v2.14: atlas indices are NOT ID-safe; per-ID images only.
function getIcon(id){
 if(window.__FNAF_DISTRIBUTION==='crazygames'){
  const assets=window.__FNAF_ANDROID_ASSETS;
  if(assets?.thumbPaths[id])return assets.thumbFor(id);
 }
 const path=PATHS[id];if(!path)return null;
 let state=icons.get(id);
 if(!state){state={img:null,status:'idle',attempts:0,next:0};icons.set(id,state)}
 if(state.status==='loaded')return state.img;
 if(state.status==='loading'||state.attempts>=4||Date.now()<state.next)return null;
 const image=new Image();state.img=image;state.status='loading';state.attempts++;
 const n=state.attempts;
 image.onload=()=>{if(state.img!==image)return; if(image.naturalWidth>0){state.status='loaded';}else{state.status='error';state.next=Date.now()+1200*n}};
 image.onerror=()=>{if(state.img!==image)return;state.status='error';state.next=Date.now()+1200*n};
 image.src=path+(n===1?'?v=214':'?v=214&r='+n);
 return null;
}
function repair(id,forced){
 const hub=window.__FNAF_WEAPON_HUB,sys=hub?.systems?.[id];
 if(!sys || sys.ready!==false ||typeof sys.load!=='function')return false;
 const now=Date.now();let r=retries.get(sys);
 if(!r){r={attempts:0,last:now-6500};retries.set(sys,r)}
 if(r.attempts>=3||now-r.last<(forced?1500:5500))return false;
 r.attempts++;r.last=now;
 try{const p=sys.load();if(p&&typeof p.catch==='function')p.catch(e=>console.warn('[FNAF asset retry]',id,String(e).slice(0,140)));return true}
 catch(e){console.warn('[FNAF asset retry]',id,String(e).slice(0,140));return false}
}
function ready(id){const sys=window.__FNAF_WEAPON_HUB?.systems?.[id];return !!sys&&sys.ready!==false}
function health(){const hub=window.__FNAF_WEAPON_HUB;if(!hub)return;for(const id of Object.keys(PATHS)){
 const s=hub.systems?.[id];if(s?.ready===false)repair(id,false);
}}
if(window.__FNAF_DISTRIBUTION!=='crazygames')setInterval(health,5500);
// Android-only local icon warmup; low memory gets smaller batches, never preloads full weapon animations.
if(window.__FNAF_DISTRIBUTION==='crazygames'&&!window.__FNAF_ANDROID_ASSETS){
 let cursor=0;const keys=Object.keys(PATHS);const small=Number(navigator.deviceMemory||0)>0&&Number(navigator.deviceMemory)<=4;
 const schedule=(fn)=>{if('requestIdleCallback' in window)requestIdleCallback(fn,{timeout:1800});else setTimeout(fn,250)};
 const tick=()=>{if(document.hidden){schedule(tick);return}const batch=small?2:4;for(let n=0;n<batch&&cursor<keys.length;n++)getIcon(keys[cursor++]);if(cursor<keys.length)schedule(tick)};
 window.addEventListener('load',()=>setTimeout(()=>schedule(tick),1200),{once:true});
}
window.__FNAF_WEAPON_GUARD_V2111={getIcon,drawAtlas,repair,ready, get atlasReady(){return atlasReady},
 status(){const hub=window.__FNAF_WEAPON_HUB;return Object.keys(PATHS).map(id=>({id,registered:!!hub?.systems?.[id],ready:ready(id),thumbnail:icons.get(id)?.status||'not requested'}))},
 count:Object.keys(PATHS).length};
})();
;
