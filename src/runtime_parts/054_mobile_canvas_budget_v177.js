// mobile_canvas_budget_v177.js
(()=>{
'use strict';
/* FNAF v1.78 — mobile canvas memory guard (rollback-compatible).
 * Visual-memory optimization only. It does not change logical 1920x1080 coordinates,
 * gameplay, physics, input or UI canvases. Desktop rendering is untouched.
 */
const ua=String(navigator.userAgent||'');
const ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.maxTouchPoints>1&&/Macintosh/i.test(ua));
const mobile=ios||/Android/i.test(ua);
if(!mobile)return;
const androidPack=window.__FNAF_DISTRIBUTION==='crazygames';
const memoryGB=Number(navigator.deviceMemory)||0;
const TARGET=androidPack?(memoryGB>0&&memoryGB<=4?{w:960,h:540}:{w:1280,h:720}):(ios?{w:768,h:432}:{w:960,h:540});
const exact=new Set(['pistol-overlay','weapon-overlay','rifle-overlay','awp-overlay','shotgun-overlay','weapon-pack-overlay','weapons-v116-overlay','weapons-v117-overlay','weapons-v130-overlay','fnaf-vfx-v174','weapon-vfx-v158','v194-tank','v194-javelin','v194-thunder']);
const perWeapon=/^weapon-(?!menu(?:-|$))[a-z0-9_-]+-v(?:125|133|134|142|143|149|152|154|157|159|188|189)$/i;
function eligible(c){const id=String(c?.id||'');return exact.has(id)||perWeapon.test(id)}
function budget(c){if(!eligible(c))return false;if(c.width!==TARGET.w)c.width=TARGET.w;if(c.height!==TARGET.h)c.height=TARGET.h;return true}
function applyAll(){let n=0;for(const c of document.querySelectorAll('canvas'))if(budget(c))n++;document.documentElement.dataset.mobileCanvasBudget=`${TARGET.w}x${TARGET.h}`;document.documentElement.dataset.mobileCanvasCount=String(n);return n}
applyAll();
addEventListener('resize',()=>requestAnimationFrame(applyAll),{passive:true});
try{new MutationObserver(list=>{for(const rec of list)for(const node of rec.addedNodes||[]){if(node?.tagName==='CANVAS')budget(node);if(node?.querySelectorAll)for(const c of node.querySelectorAll('canvas'))budget(c)}}).observe(document.body,{childList:true,subtree:true})}catch{}
let tries=0;const timer=setInterval(()=>{applyAll();if(++tries>=20)clearInterval(timer)},150);
window.__FNAF_MOBILE_CANVAS_BUDGET={version:'2.02',mobile,ios,width:TARGET.w,height:TARGET.h,apply:applyAll};
})();

;
