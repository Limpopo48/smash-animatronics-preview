// no_reload_v182.js
(()=>{
'use strict';
const active=()=>!!window.__FNAF_INFINITE_AMMO;
const finite=n=>Number.isFinite(Number(n));
function ammoMax(sys){
 if(finite(sys.maxAmmo)&&Number(sys.maxAmmo)>0)return Number(sys.maxAmmo);
 if(finite(sys.__fnafNoReloadAmmoMax)&&Number(sys.__fnafNoReloadAmmoMax)>0)return Number(sys.__fnafNoReloadAmmoMax);
 if(finite(sys.ammo)&&Number(sys.ammo)>0){sys.__fnafNoReloadAmmoMax=Number(sys.ammo);return Number(sys.ammo)}
 return 0;
}
function normalize(sys){
 if(!sys||!active())return;
 const reloadCapable=('reloading' in sys)||('reloadStart' in sys)||('reloadUntil' in sys)||('rpgReloadUntil' in sys);
 const heatCapable=('overheated' in sys)||reloadCapable;
 if(reloadCapable&&finite(sys.ammo)){const m=ammoMax(sys);if(m>0)sys.ammo=m}
 if('reloading' in sys)sys.reloading=false;
 if('reloadStart' in sys)sys.reloadStart=-99;
 if('reloadOldDropped' in sys)sys.reloadOldDropped=false;
 if('magDropped' in sys)sys.magDropped=false;
 if('reloadUntil' in sys)sys.reloadUntil=-1;
 if('rpgReloadUntil' in sys)sys.rpgReloadUntil=-1;
 if('overheated' in sys)sys.overheated=false;
 if(heatCapable&&finite(sys.heat))sys.heat=0;
 if(heatCapable&&finite(sys.barrelHeat129))sys.barrelHeat129=0;
 try{if(sys.reloadAudio&&!sys.reloadAudio.paused){sys.reloadAudio.pause();sys.reloadAudio.currentTime=0}}catch{}
}
function wrap(sys,name){
 const fn=sys?.[name];if(typeof fn!=='function'||fn.__fnafNoReloadWrapped)return;
 function wrapped(...args){if(active())normalize(this);const r=fn.apply(this,args);if(active())normalize(this);return r}
 wrapped.__fnafNoReloadWrapped=true;wrapped.__fnafNoReloadOriginal=fn;sys[name]=wrapped;
}
function patch(name,sys){
 if(!sys||sys.__fnafNoReloadPatched)return;sys.__fnafNoReloadPatched=true;
 if(finite(sys.ammo)&&Number(sys.ammo)>0)sys.__fnafNoReloadAmmoMax=finite(sys.maxAmmo)&&Number(sys.maxAmmo)>0?Number(sys.maxAmmo):Number(sys.ammo);
 for(const m of ['startReload','fire','fireRpg','onDown','onTriggerDown','zap','update'])wrap(sys,m);
 normalize(sys);
}
function patchAll(){const systems=window.__FNAF_WEAPON_HUB?.systems;if(!systems)return 0;let n=0;for(const [name,sys] of Object.entries(systems)){patch(name,sys);if(sys?.__fnafNoReloadPatched)n++}return n}
let last=0;function tick(t){if(t-last>250){last=t;patchAll();if(active())for(const sys of Object.values(window.__FNAF_WEAPON_HUB?.systems||{}))normalize(sys)}requestAnimationFrame(tick)}
requestAnimationFrame(tick);
window.__FNAF_NO_RELOAD_V182={version:'1.82-final',active,normalize,patchAll};
document.documentElement.dataset.noReloadV182='ready';
})();

;
