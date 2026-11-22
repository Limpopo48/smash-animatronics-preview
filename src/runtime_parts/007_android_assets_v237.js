// android_assets_v237.js
(()=>{
'use strict';
if(window.__FNAF_DISTRIBUTION!=='crazygames')return;
const manifest=window.__FNAF_ANDROID_MANIFEST;
const cache=new Map(), pending=[];
let running=0;const limit=4;
let counts={queued:0,loaded:0,failed:0};
const canon=s=>{try{const u=new URL(s,location.href);return u.pathname.replace(/^\//,'').replace(/^.*?\/assets\//,'assets/')}catch{return String(s).split('?')[0]}};
function runQueue(){while(running<limit&&pending.length){const {src,resolve,reject}=pending.shift();running++;
 const im=new Image();im.decoding='async';let settled=false;
 const fail=err=>{if(settled)return;settled=true;running--;counts.failed++;reject(err);runQueue()};
 const ok=async()=>{if(settled)return;try{if(im.decode)await im.decode();if(!im.naturalWidth)throw Error('Empty image: '+src);
 settled=true;running--;counts.loaded++;resolve(im);runQueue();}catch(e){fail(e)}};
 im.onload=ok;im.onerror=()=>fail(Error('Image unavailable: '+src));im.src=src;
 }}
function image(src){const key=canon(src);if(cache.has(key))return cache.get(key);
 counts.queued++;const promise=new Promise((resolve,reject)=>{pending.push({src,resolve,reject});runQueue()});
 // Failed loads can be retried explicitly on next request.
 cache.set(key,promise);promise.catch(()=>{if(cache.get(key)===promise)cache.delete(key)});return promise;
}
function cached(src){return cache.get(canon(src))||null}
const thumbs=manifest?.thumbs||{};const thumbImgs=new Map();
const requested = new Map();
function thumbFor(id) {
 const loaded = thumbImgs.get(id);
 if (loaded || !thumbs[id]) return loaded;
 if (!requested.has(id)) {
   requested.set(id, true);
   image(thumbs[id]).then(img => thumbImgs.set(id, img)).catch(() => {
     setTimeout(() => requested.delete(id), 5000);
   });
 }
 return null;
}
window.__FNAF_ANDROID_ASSETS={version:'2.37-cg2',image,cached,thumbs:thumbImgs,thumbFor,thumbPaths:thumbs,stats:()=>({...counts,cacheCount:cache.size,thumbReady:thumbImgs.size})};
})();

;
