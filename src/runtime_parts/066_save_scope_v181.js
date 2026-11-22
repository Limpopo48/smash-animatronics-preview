// save_scope_v181.js
(()=>{
function patchWeapon(){
 const h=window.__FNAF_WEAPON_HUB;if(!h||h.__v181SavePatched)return false;h.__v181SavePatched=true;
 const orig=h.select.bind(h);h.select=function(name){const r=orig(name);try{if(name && h.systems[name]?.selected)GameStore.setItem('fnaf-selected-weapon-v181',String(name));else if(!name)GameStore.removeItem('fnaf-selected-weapon-v181')}catch{}return r};return true;
}
function restoreWeapon(){let wanted;try{wanted=GameStore.getItem('fnaf-selected-weapon-v181');
  if(!GameStore.getItem('fnaf-v212-slot-migration')){
   if(wanted==='harpoon'){wanted='tank';GameStore.setItem('fnaf-selected-weapon-v181',wanted)}
   GameStore.setItem('fnaf-v212-slot-migration','1')
  }
 }catch{return}if(!wanted)return;let tries=0;const go=()=>{tries++;const h=window.__FNAF_WEAPON_HUB;if(h?.systems?.[wanted]){h.select(wanted);return}if(tries<100)setTimeout(go,50)};go()}
function install() {
 if (!window.__FNAF_ACCESS_V215 || !patchWeapon()) {setTimeout(install, 50);return;}
 restoreWeapon();
}
install();
})();
;
