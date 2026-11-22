// boot_loader_v154.js
(()=>{
'use strict';
const state={total:0,done:0,failed:0,sdk:false,complete:false,fatal:false};
const el=()=>document.getElementById('loader');const q=s=>el()?.querySelector(s);
function lang(){const x=String(document.documentElement.dataset.lang||navigator.language||'ru').toLowerCase();return x.startsWith('tr')?'tr':x.startsWith('en')?'en':'ru'}
const COPY={ru:{error:'Не удалось загрузить игру. Проверьте соединение и попробуйте ещё раз.',retry:'Повторить'},en:{error:'The game could not be loaded. Check your connection and try again.',retry:'Retry'},tr:{error:'Oyun yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.',retry:'Tekrar dene'}};
function update(){const root=el();if(!root)return;const asset=state.total?state.done/state.total:0;const raw=state.complete?1:Math.min(.97,asset*.88+(state.sdk?.08:0)+.02);const pct=Math.max(1,Math.round(raw*100));const bar=q('.boot-fill'),num=q('.boot-percent');if(bar)bar.style.width=pct+'%';if(num)num.textContent=pct+'%';root.dataset.progress=String(pct);root.dataset.failed=String(state.failed)}
function begin(total){state.total=Math.max(1,Number(total)||1);state.done=0;state.failed=0;state.fatal=false;update()}
function assetDone(){state.done=Math.min(state.total,state.done+1);update()}
function assetFail(){state.failed++;update()}
function complete(){state.complete=true;update()}
function fatal(error){state.fatal=true;const root=el();if(!root)return;const c=COPY[lang()],note=q('.boot-note'),num=q('.boot-percent');if(note){note.textContent=c.error;note.style.display='block'}if(num)num.textContent='!';let b=root.querySelector('.boot-retry');if(!b){b=document.createElement('button');b.className='boot-retry';root.querySelector('.boot-box')?.appendChild(b);b.addEventListener('click',()=>location.reload())}b.textContent=c.retry;root.dataset.error=String(error?.message||error||'load-error')}
window.__FNAF_BOOT={version:'1.81',state,begin,assetDone,assetFail,complete,fatal};
window.addEventListener('fnaf-sdk-ready',()=>{state.sdk=true;update()});
const poll=setInterval(()=>{if(window.FNAF_SDK?.state?.initialized){state.sdk=true;update();clearInterval(poll)}if(!el())clearInterval(poll)},80);update();
})();

;
