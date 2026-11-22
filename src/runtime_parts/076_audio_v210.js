// audio_v210.js
(()=>{'use strict';
/* Event-driven audio. The game does not preload these effects at boot. */
const root='assets/audio/v210/';
const defs={gasOpen:['gas_open.mp3',.40],he2:['he02.mp3',.46],he3:['he03.mp3',.46],c4Ready:['c4_ready.mp3',.42],
 key1:['key1.mp3',.38],key2:['key2.mp3',.38],key4:['key4.mp3',.38],key5:['key5.mp3',.38],key7:['key7.mp3',.38],
 thunder1:['thunder_short_sync_v227.mp3',.48],thunder2:['thunder_roll_sync_v227.mp3',.45],thunder3:['thunder_minecraft_sync_v227.mp3',.42]};
const pools=new Map(),active=new Set(),last=new Map();let paused=false;
function play(id){const entry=defs[id];if(!entry||paused||document.hidden||window.__FNAF_PLATFORM_PAUSED)return null;
 const now=performance.now();if(now-(last.get(id)||-10000)<90)return null;last.set(id,now);
 let pool=pools.get(id);if(!pool){pool=[];pools.set(id,pool)}
 let a=pool.find(x=>x.paused||x.ended);if(!a&&pool.length<(id==='gasOpen'?5:id.startsWith('he')?3:2)){a=GameSound.media(root+entry[0]);a.preload='auto';pool.push(a)}
 if(!a)return null;
 try{a.pause();a.currentTime=0;a.volume=entry[1];if(id.startsWith('he')){const busy=[...active].filter(x=>x.__fnafExplosion&&!x.paused).length;a.volume/=1+.28*busy;}a.__fnafExplosion=id.startsWith('he');a.playbackRate=1;active.add(a);a.onended=()=>active.delete(a);GameSound.playEffect(a).catch(()=>active.delete(a));return a}catch{return null}
}
function stop(){for(const a of active){try{a.pause();a.currentTime=0}catch{}}active.clear()}
function hook(){const director=window.__FNAF_AUDIO_V191;if(director&&!director.__v210){director.__v210=true;const original=director.setPaused?.bind(director);if(original)director.setPaused=function(x){paused=!!x;if(paused)stop();return original(x)}}
 const g=window.__FNAF_GAME;if(g&&!g.__v210SoundReset){g.__v210SoundReset=true;const reset=g.reset.bind(g);g.reset=function(...a){stop();return reset(...a)}}
 if(!(director&&g))setTimeout(hook,100)
}
addEventListener('blur',()=>{paused=true;stop()});addEventListener('focus',()=>{paused=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){paused=true;stop()}else paused=false});
const thunderBag=['thunder1','thunder2','thunder3'];let thunderIdx=0;
window.__FNAF_AUDIO_V210={play,stop,thunder(){const id=thunderBag[thunderIdx++%thunderBag.length];return play(id)},defs};hook();
})();

;
