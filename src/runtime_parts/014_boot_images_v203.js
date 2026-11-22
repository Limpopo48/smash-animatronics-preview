// boot_images_v203.js
(()=>{
'use strict';
// v2.03: keep the first frame complete, share identical start-up images.
async function load(sprites, output){
  const entries=Object.entries(sprites).filter(([key]) => {
    const localized = /^ui_(?:animatronics|open|close)_(ru|en|tr)$/.exec(key);
    return !localized || localized[1] === window.FNAF_SDK.lang;
  });
  const android=window.__FNAF_DISTRIBUTION==='crazygames'&&window.__FNAF_ANDROID_ASSETS;
  window.__FNAF_BOOT?.begin?.(entries.length);
  async function startingRig() {
    const response = await fetch('assets/freddy/start.bin');
    if (!response.ok) throw Error('Could not load the starting character');
    const data = await response.arrayBuffer();
    const size = new DataView(data).getUint32(0, true);
    const index = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size)));
    const blob = new Blob([data]);
    const urls = new Map();
    for (const [name, [offset, length]] of Object.entries(index)) {
      const start = 4 + size + offset;
      urls.set(name, URL.createObjectURL(blob.slice(start, start + length, 'image/webp')));
    }
    return urls;
  }
  const rig = startingRig();
  const byPath=new Map();
  await Promise.all(entries.map(async([key,src])=>{
    if (src.startsWith('assets/freddy/') && !src.endsWith('/s0_head_idle.webp')) {
      src = (await rig).get(src);
      if (!src) throw Error('Missing starting frame: ' + key);
    }
    let task=byPath.get(src);
    if(!task){
      task=android?android.image(src):new Promise((resolve,reject)=>{
        const img=new Image();
        img.decoding='async';
        if('fetchPriority' in img) img.fetchPriority=key==='ui_background'||key.startsWith('s0_')?'high':'auto';
        img.onload=()=>resolve(img);
        img.onerror=()=>reject(new Error('Не удалось загрузить ресурс: '+src));
        img.src=src;
      });
      byPath.set(src,task);
    }
    try{output[key]=await task;window.__FNAF_BOOT?.assetDone?.(key)}
    catch(err){window.__FNAF_BOOT?.assetFail?.(key);throw err}
  }));
  return {entries:entries.length,unique:byPath.size};
}
window.__FNAF_BOOT_IMAGES_V203={load};
})();

;
