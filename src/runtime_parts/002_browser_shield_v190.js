// browser_shield_v190.js
(()=>{'use strict';
const root=document.documentElement;
root.dataset.browserShield='v190';
const block=e=>{try{e.preventDefault()}catch{};};
for(const type of ['contextmenu','dragstart','selectstart']) document.addEventListener(type,block,{capture:true,passive:false});
document.addEventListener('mousedown',e=>{if(e.button===1||e.button===2)block(e)},{capture:true,passive:false});
const harden=el=>{
  if(!el||el===document.getElementById('game'))return;
  try{el.draggable=false;el.setAttribute('draggable','false')}catch{}
};
const scan=node=>{
  if(node?.nodeType!==1)return;
  if(node.matches?.('img,picture,svg'))harden(node);
  node.querySelectorAll?.('img,picture,svg').forEach(harden);
};
scan(document.body);
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)scan(n)}).observe(document.documentElement,{subtree:true,childList:true});
})();

;
