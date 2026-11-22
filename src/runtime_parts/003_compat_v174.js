// compat_v174.js
(()=>{
'use strict';
/* FNAF v1.74 — conservative Safari/mobile compatibility helpers.
 * API polyfills only; gameplay semantics are unchanged.
 */
if(!Object.hasOwn){Object.hasOwn=function(obj,key){return Object.prototype.hasOwnProperty.call(Object(obj),key)}}
if(!Object.fromEntries){Object.fromEntries=function(entries){const out={};for(const pair of entries){if(!pair)continue;out[pair[0]]=pair[1]}return out}}
if(!Array.prototype.at){Object.defineProperty(Array.prototype,'at',{configurable:true,writable:true,value:function(n){n=Math.trunc(n)||0;if(n<0)n+=this.length;return this[n]}})}
if(typeof CanvasRenderingContext2D!=='undefined'&&!CanvasRenderingContext2D.prototype.roundRect){CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){let rr=Array.isArray(r)?r[0]:r;rr=Math.max(0,Math.min(Number(rr)||0,Math.abs(w)/2,Math.abs(h)/2));this.moveTo(x+rr,y);this.arcTo(x+w,y,x+w,y+h,rr);this.arcTo(x+w,y+h,x,y+h,rr);this.arcTo(x,y+h,x,y,rr);this.arcTo(x,y,x+w,y,rr);return this}}
// Keep a minimal early error breadcrumb for draft/mobile diagnostics without touching UI on success.
window.__FNAF_BOOT_ERRORS=[];
addEventListener('error',e=>{try{window.__FNAF_BOOT_ERRORS.push({t:Date.now(),type:'error',message:String(e.message||'error'),file:String(e.filename||'')});if(window.__FNAF_BOOT_ERRORS.length>12)window.__FNAF_BOOT_ERRORS.shift()}catch{}},true);
addEventListener('unhandledrejection',e=>{try{const r=e.reason;window.__FNAF_BOOT_ERRORS.push({t:Date.now(),type:'promise',message:String(r?.message||r||'rejection')});if(window.__FNAF_BOOT_ERRORS.length>12)window.__FNAF_BOOT_ERRORS.shift()}catch{}},true);
document.documentElement.dataset.compatV174='ready';
})();

;
