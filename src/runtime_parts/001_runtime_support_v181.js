// runtime_support_v181.js
(()=>{
"use strict";
const reasons=new Set();
const diag=window.__FNAF_DIAG=window.__FNAF_DIAG||{errors:[],marks:[],startedAt:performance.now()};
function mark(name){try{performance.mark(name);diag.marks.push({name,t:Math.round(performance.now())})}catch{}}
function audioContexts(){const out=[];for(const k of Object.keys(window)){if(!/^__FNAF_.*_AC$/.test(k))continue;const c=window[k];if(c&&typeof c.suspend==='function'&&typeof c.resume==='function')out.push(c)}return out}
function pauseAudio(){for(const c of audioContexts()){try{if(c.state==='running')c.suspend()}catch{}}try{for(const a of document.querySelectorAll('audio'))a.pause()}catch{};try{for(const s of [window.__FNAF_PISTOL,window.__FNAF_RIFLE,window.__FNAF_AWP,window.__FNAF_SHOTGUN]){for(const a of (s&&s.audioPool)||[])try{a.pause()}catch{};try{s&&s.reloadAudio&&s.reloadAudio.pause()}catch{}}}catch{};try{window.__FNAF_WEAPON_PACK&&window.__FNAF_WEAPON_PACK.stopSaw&&window.__FNAF_WEAPON_PACK.stopSaw()}catch{}}
function resumeAudio(){if(document.hidden)return;for(const c of audioContexts()){try{if(c.state==='suspended')Promise.resolve(c.resume()).catch(()=>{})}catch{}}}
function sync(){window.__FNAF_RUNTIME_PAUSED=reasons.size>0;document.documentElement.dataset.runtimePaused=window.__FNAF_RUNTIME_PAUSED?'1':'0'}
function pause(reason='runtime'){const before=reasons.size;reasons.add(String(reason));sync();try{window.__FNAF_INPUT&&window.__FNAF_INPUT.cancel&&window.__FNAF_INPUT.cancel()}catch{};pauseAudio();if(!before)window.dispatchEvent(new CustomEvent('fnaf-runtime-pause',{detail:{reason}}));}
function resume(reason='runtime'){reasons.delete(String(reason));sync();if(!reasons.size){resumeAudio();window.dispatchEvent(new CustomEvent('fnaf-runtime-resume',{detail:{reason}}));}}
function isPaused(){return reasons.size>0}
window.__FNAF_RUNTIME={version:'1.81',pause,resume,isPaused,pauseAudio,resumeAudio,mark,reasons:()=>Array.from(reasons)};
window.__FNAF_RUNTIME_PAUSED=false;
window.addEventListener('error',e=>{diag.errors.push({type:'error',message:String(e.message||'error'),source:e.filename||'',line:e.lineno||0});if(diag.errors.length>50)diag.errors.shift()});
window.addEventListener('unhandledrejection',e=>{diag.errors.push({type:'promise',message:String((e.reason&&e.reason.message)||e.reason||'rejection')});if(diag.errors.length>50)diag.errors.shift()});
mark('boot:entry');
})();

;
