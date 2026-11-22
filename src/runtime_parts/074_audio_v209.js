// audio_v209.js
(()=>{'use strict';
const ROOT='assets/audio/v209/';
const defs={javelinZoom:['javelin_zoom.mp3',.38],weaponPickup:['weapon_pickup.mp3',.44],
 ric04:['ricochet_04.mp3',.32],ric05:['ricochet_05.mp3',.32],ric06:['ricochet_06.mp3',.32],
 inc1:['inc_detonate_1.mp3',.51],inc2:['inc_detonate_2.mp3',.51],inc3:['inc_detonate_3.mp3',.51],iron:['iron_strike.mp3',.29]};
const pools=new Map(),last=new Map(),active=new Set();let muted=false;
function play(name){const d=defs[name];if(!d||muted||window.__FNAF_PLATFORM_PAUSED||document.hidden)return null;
 const now=performance.now()/1000,throttle=name==='weaponPickup'?.20:name==='javelinZoom'?.13:name.startsWith('inc')?.16:.06;
 if(now-(last.get(name)??-999)<throttle)return null;last.set(name,now);
 let pool=pools.get(name);if(!pool){pool=[];pools.set(name,pool)}
 let audio=pool.find(a=>a.paused||a.ended);if(!audio&&pool.length<2){audio=GameSound.media(ROOT+d[0]);audio.preload='none';pool.push(audio)}
 if(!audio)return null;try{audio.pause();audio.currentTime=0;audio.volume=d[1];audio.playbackRate=1;
 active.add(audio);audio.onended=()=>active.delete(audio);audio.play().catch(()=>active.delete(audio));return audio}catch{return null}
}
function shuffle(names){for(let i=names.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[names[i],names[j]]=[names[j],names[i]]}return names}
function bag(ids){let queue=[],prev='';return()=>{if(!queue.length){queue=shuffle([...ids]);if(queue.length>1&&queue[0]===prev){const k=queue.findIndex(x=>x!==prev);[queue[0],queue[k]]=[queue[k],queue[0]]}}prev=queue.shift();return prev}}
const nextRic=bag(['legacy','ric04','ric05','ric06']),nextInc=bag(['inc1','inc2','inc3']);
let lastIron=-999;
function ricochet(opt={}){const now=performance.now()/1000;if(now-lastIron>12&&Math.random()<.07){lastIron=now;play('iron');return}
 const v=nextRic();if(v==='legacy')return legacy?.('ricochet',opt);return play(v)}
let legacy=null,installed=false;
function install(){if(installed)return;const sound=window.__FNAF_SOUND_V127,inc=window.__FNAF_INCENDIARY;
 if(!sound||!inc||!window.__FNAF_AUDIO_V191||!window.__FNAF_GAMEPLAY_V192?.patched)return;
 const origPlay=sound.play.bind(sound);legacy=origPlay;
 sound.play=function(name,opt){if(name==='ricochet')return ricochet(opt);return origPlay(name,opt)};
 const origExplode=inc.explode.bind(inc);
 inc.explode=function(...args){const result=origExplode(...args);play(nextInc());return result};
 // Keep new effects in lockstep with Audio191's in-game pause lifecycle.
 const a191=window.__FNAF_AUDIO_V191;
 if(typeof a191.setPaused==='function'){
  const origSetPaused=a191.setPaused.bind(a191);
  a191.setPaused=function(paused){if(paused)stopAll();return origSetPaused(paused)};
 }
 // Reset must not leave a long ignition/metal sample playing into the next scene.
 const g=window.__FNAF_GAME;
 if(typeof g?.reset==='function'){
  const origReset=g.reset.bind(g);
  g.reset=function(...args){stopAll();return origReset(...args)};
 }
 installed=true;
}
const boot=setInterval(()=>{install();if(installed)clearInterval(boot)},40);
function stopAll(){for(const a of active){try{a.pause();a.currentTime=0}catch{}}active.clear()}
addEventListener('blur',()=>{muted=true;stopAll()});addEventListener('focus',()=>{muted=false});document.addEventListener('visibilitychange',()=>{muted=document.hidden;if(muted)stopAll()});
window.__FNAF_AUDIO_V209={play,ricochet,install,stopAll,debug:()=>({installed,pools:pools.size})};
})();
;
