// stage11_audio.js
(()=>{'use strict';
/* Stage 11: short, user-supplied local effects; no network services. */
const spec={car:['porsche_pass.mp3',.58],fireworkLaunch:['firework_launch.mp3',.54],fireworkBoom:['firework_explosion.mp3',.67],quake:['earthquake.mp3',.62],slap:['slap.mp3',.68]};
const ROOT='assets/audio/stage11/',playing=new Set(),last=new Map();
const firstHit=GameSound.media(ROOT+spec.slap[0]);
firstHit.preload='auto';
firstHit.volume=spec.slap[1];
firstHit.load();
let held=false;
function allowed(){return !held&&!document.hidden&&!window.__FNAF_PLATFORM_PAUSED&&!window.__FNAF_RUNTIME_PAUSED}
function stop(a){if(!a)return;try{a.pause();a.currentTime=0}catch{}playing.delete(a)}
function stopAll(){for(const a of [...playing])stop(a)}
function play(name){const d=spec[name];if(!d||!allowed())return null;const now=performance.now();if(now-(last.get(name)||-100000)<(name==='slap'?130:230))return null;last.set(name,now);
 try{const a=name==='slap'?firstHit:GameSound.media(ROOT+d[0]);
 if(name==='slap'){a.pause();a.currentTime=0;}
 a.preload='auto';a.volume=d[1];a.onended=()=>playing.delete(a);playing.add(a);GameSound.playEffect(a).catch(()=>{if(a.paused)playing.delete(a)});return a}catch{return null}}
function bindReset(){const g=window.__FNAF_GAME;if(!g){setTimeout(bindReset,100);return}if(g.__stage11AudioReset)return;g.__stage11AudioReset=true;const old=g.reset.bind(g);g.reset=function(...args){stopAll();return old(...args)}}
addEventListener('blur',()=>{held=true;stopAll()});addEventListener('focus',()=>held=false);
document.addEventListener('visibilitychange',()=>{held=!!document.hidden;if(held)stopAll()});addEventListener('pagehide',stopAll);addEventListener('fnaf-runtime-pause',stopAll);
window.__FNAF_AUDIO_STAGE11={play,stop,stopAll,spec};bindReset();
})();

;
