// environment_input_guard_v1951.js
(()=>{
'use strict';
/* v1.95.1: register before the weapon input cores. At event time, delegate to the
 * environment prototype if the pointer is over an environment control. This prevents
 * weapon fire/drag from seeing that pointer first. */
function route(type,ev){
  const env=window.__FNAF_ENV_V195;
  if(!env?.captureEvent)return false;
  if(type==='pointerdown'&&window.__FNAF_PLATFORM_PAUSED)return false;
  let used=false;
  try{used=!!env.captureEvent(type,ev)}catch(err){console.warn('[FNAF v1.95.1] env input guard',err);return false}
  if(used){ev.preventDefault?.();ev.stopImmediatePropagation?.();ev.stopPropagation?.()}
  return used;
}
for(const type of ['pointerdown','pointermove','pointerup','pointercancel']){
  window.addEventListener(type,ev=>route(type,ev),true);
}
window.__FNAF_ENV_INPUT_GUARD={version:'1.95.1',route};
document.documentElement.dataset.environmentInputGuard='v1951';
})();

;
