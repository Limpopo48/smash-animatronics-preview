// audio_v216.js
(()=>{'use strict';
const base='assets/audio/v216/',spec={burn:['burn_fire.mp3',.40],saw:['shredder_loop.mp3',.30],drill:['bolt_drill.mp3',.45],detach:['limb_detach_alt.mp3',.65]};
const active={},last={},attempt={};let choice=0;
function make(k){const a=GameSound.media(base+spec[k][0]);a.preload='none';a.volume=spec[k][1];a.loop=k!=='detach';return a}
function allowed(){return !document.hidden&&!window.__FNAF_PLATFORM_PAUSED&&!window.__FNAF_RUNTIME_PAUSED}
function stop(k){const a=active[k];if(!a)return;try{a.pause();a.currentTime=0}catch{}delete active[k]}
function loop(k,on){if(!on||!allowed()){stop(k);return}if(active[k]&&!active[k].paused)return;const now=performance.now();if(now-(attempt[k]??-10000)<300)return;attempt[k]=now;const a=active[k]||make(k);active[k]=a;try{a.play().catch(()=>{})}catch{}}
function detach(){if(!allowed())return;const now=performance.now();if(now-(last.detach||0)<150)return;last.detach=now;const a=make('detach');a.loop=false;try{a.play().catch(()=>{})}catch{}}
function reset(){for(const k of Object.keys(active))stop(k)}
function install(){const s=window.__FNAF_SOUND_V127;if(!s){setTimeout(install,70);return}if(s.__v216)return;s.__v216=true;const old=s.limbDetach.bind(s);s.limbDetach=function(...args){choice++;if(choice%2)return old(...args);return detach()}}
addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
// Platform ads can pause simulation while the document remains focused/visible.
// Weapon update loops then stop calling loop(), so stop any active ambience here.
setInterval(()=>{if(!allowed()&&Object.keys(active).length)reset()},150);
function boot(){const g=window.__FNAF_GAME;if(!g){setTimeout(boot,80);return}if(g.__v216AudioReset)return;g.__v216AudioReset=true;const old=g.reset.bind(g);g.reset=function(...a){reset();return old(...a)}}
window.__FNAF_AUDIO_V216={loop,stop,detach,reset,active};install();boot();})();