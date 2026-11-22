// android_weapon_ready_v238.js
(()=>{
'use strict';
const weaponText=(ru,en,tr)=>({ru,en,tr}[window.FNAF_SDK.lang] || en);
if(window.__FNAF_DISTRIBUTION!=='crazygames')return;
let serial=0;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const GROUPS={
 hammer:'__FNAF_WEAPON_PACK',grenade:'__FNAF_WEAPON_PACK',chainsaw:'__FNAF_WEAPON_PACK',spring:'__FNAF_WEAPON_PACK',sawlauncher:'__FNAF_WEAPON_PACK',
 flamethrower:'__FNAF_WEAPONS_V116',rpg:'__FNAF_WEAPONS_V116',nailgun:'__FNAF_WEAPONS_V116',
 boomerang:'__FNAF_WEAPONS_V117',blower:'__FNAF_WEAPONS_V117',spinner:'__FNAF_WEAPONS_V117',
 yoyo:'__FNAF_WEAPONS_V130',bowling:'__FNAF_WEAPONS_V130',fan:'__FNAF_WEAPONS_V130'
};
const parentFor=id=>GROUPS[id]?window[GROUPS[id]]:null;
function loadedImage(im){return !im || typeof im !== 'object' || !('src' in im) || (!im.src) || (im.complete!==false && (im.naturalWidth||im.width||0)>0)}
function complete(sys,id){
 const groupKey=GROUPS[id];const parent=parentFor(id);
 if(groupKey && !parent)return false;
 if(parent?.ready===false)return false;
 if(!sys || sys.ready===false)return false;
 // Controllers sometimes report ready before all images have finished decoding.
 for(const im of Object.values(parent?.images||sys.images||{})){
  if(im && typeof im==='object' && 'src' in im && !loadedImage(im))return false;
 }
 return true;
}
async function request(id,onStatus,stillValid=()=>true){
 const current=++serial,hub=window.__FNAF_WEAPON_HUB;
 if(!hub?.systems?.[id]){onStatus?.(weaponText('Оружие недоступно','Weapon unavailable','Silah kullanılamıyor'));return false}
 const sys=hub.systems[id],start=performance.now();
 if(!complete(sys,id))onStatus?.(weaponText('Подготавливаем оружие…','Preparing weapon…','Silah hazırlanıyor…'));
 if (sys.prepareOnSelect && !sys.ready) sys.load().catch(()=>{});
 let repaired=false;
 while(!complete(sys,id)){
  if(current!==serial||!stillValid())return false;
  const elapsed=performance.now()-start;
  if(elapsed>12000){onStatus?.(weaponText('Не удалось загрузить оружие. Нажмите ещё раз.','Could not load. Tap to retry.','Yüklenemedi. Tekrar dokunun.'));return false}
  if(elapsed>2000&&!repaired&&(sys.ready===false||parentFor(id)?.ready===false)){
   repaired=true;
   if(!window.__FNAF_WEAPON_GUARD_V2111?.repair?.(id,true)) {const parent=parentFor(id);if(parent?.ready===false&&typeof parent.load==='function')try{Promise.resolve(parent.load()).catch(console.warn)}catch(e){console.warn(e)}}
  }
  await sleep(80);
 }
 if(current!==serial||!stillValid())return false;
 // Decode available controller images only: no 58-weapon full-resolution preload.
 const images=Object.values(parentFor(id)?.images||sys.images||{}).filter(im=>im&&typeof im.decode==='function'&&im.src);
 const decode=await Promise.allSettled(images.map(im=>im.decode()));
 if(current!==serial||!stillValid())return false;
 if(decode.some(r=>r.status==='rejected')&&!complete(sys,id)){
   onStatus?.(weaponText('Не удалось декодировать оружие. Попробуйте ещё раз.','Could not load. Tap to retry.','Yüklenemedi. Tekrar dokunun.'));return false;
 }
 if(!stillValid())return false;
 hub.select(id);
 const ok=!!hub.systems[id]?.selected;
 if(ok)window.__FNAF_PERF?.mark?.('weapon:ready:'+id);
 else onStatus?.(weaponText('Не удалось выбрать оружие','Could not equip weapon','Silah seçilemedi'));
 return ok;
}
function cancel(){serial++}
window.__FNAF_ANDROID_WEAPONS={version:'2.38',request,cancel,complete,groupIds:Object.keys(GROUPS)};
})();

;
