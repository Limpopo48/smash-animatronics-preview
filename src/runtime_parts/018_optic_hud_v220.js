// optic_hud_v220.js
(()=>{'use strict';
/* v2.20: zero-click-through optics HUD and unified Javelin/AWP controls.
 * Registered before both input control cores. HUD always drawn above smoke.
 */
const W=1920,H=1080,R=57,coords=[{id:'zoom8',x:118},{id:'zoom15',x:262},{id:'single',x:1610},{id:'salvo',x:1772}];
const pressed=new Set();
// v2.26: distinct AWP ammunition pictograms, shared neutral optical icons.
const opticIcons={};for(const name of ['awp_single','awp_burst','zoom_8x','zoom_15x']){const im=new Image();im.src='assets/weapons/v226/'+name+'.webp';opticIcons[name]=im}
const canvas=document.getElementById('game');
const hud=document.createElement('canvas');hud.id='optic-hud-v220';
Object.assign(hud.style,{position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:'52',pointerEvents:'none'});
document.body.appendChild(hud);
const ctx=hud.getContext('2d');
let lastW=0,lastH=0;
function fit(){const w=canvas.width||innerWidth,h=canvas.height||innerHeight;if(lastW!==w||lastH!==h){hud.width=lastW=w;hud.height=lastH=h}}
function point(ev){const r=canvas.getBoundingClientRect(),n=Math.min(r.width/W,r.height/H)||1;return{x:(ev.clientX-r.left-(r.width-W*n)/2)/n,y:(ev.clientY-r.top-(r.height-H*n)/2)/n}}
function active(){if(window.__FNAF_PLATFORM_PAUSED||window.__FNAF_RUNTIME_PAUSED)return null;const ui=window.__FNAF_UI;if(ui?.modal||ui?.panel>.35)return null;const id=window.__FNAF_ACTIVE_WEAPON;const s=id==='awp'?window.__FNAF_AWP:id==='laser'?window.__FNAF_JAVELIN:null;return s?.selected&&s?.ready?s:null}
function buttonAt(p){for(const b of coords)if(Math.hypot(p.x-b.x,p.y-900)<=R)return b.id;return null}
function apply(s,id){if(!s)return false;if(s===window.__FNAF_AWP){s.scopeButton(id==='salvo'?'burst':id);s.pointerDown=false;}else{s.onButton({x:coords.find(b=>b.id===id).x,y:900});s.pointerDown=false;}return true}
function swallow(ev){ev.preventDefault?.();ev.stopImmediatePropagation?.();ev.stopPropagation?.()}
function down(ev){if(ev.target!==canvas||ev.button>0)return;const s=active();if(!s)return;const id=buttonAt(point(ev));if(!id)return;pressed.add(ev.pointerId);apply(s,id);swallow(ev)}
function up(ev){if(!pressed.has(ev.pointerId))return;pressed.delete(ev.pointerId);swallow(ev)}
window.addEventListener('pointerdown',down,true);
for(const typ of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(typ,up,true);
window.addEventListener('blur',()=>pressed.clear(),true);
window.addEventListener('wheel',ev=>{const s=active();if(!s||ev.target!==canvas||!Number.isFinite(ev.deltaY)||ev.deltaY===0)return;const target=ev.deltaY<0?'zoom15':'zoom8';if((s.zoom===15?target==='zoom15':target==='zoom8')){swallow(ev);return;}apply(s,target);swallow(ev)},{capture:true,passive:false});
function paintCircle(c,s,b){const on=b.id==='zoom8'?s.zoom===8:b.id==='zoom15'?s.zoom===15:b.id==='single'?s.mode==='single':s.mode==='semi'||s.mode==='salvo';const isZoom=b.id.startsWith('zoom');
 c.save();c.beginPath();c.arc(b.x,900,53,0,Math.PI*2);c.fillStyle=on?'rgba(221,155,48,.98)':'rgba(15,18,20,.95)';c.fill();c.strokeStyle=on?'#ffe2a1':'#aab0b2';c.lineWidth=on?5:2.5;c.stroke();
 const im=isZoom?(opticIcons[b.id==='zoom8'?'zoom_8x':'zoom_15x']?.naturalWidth?opticIcons[b.id==='zoom8'?'zoom_8x':'zoom_15x']:window.__FNAF_JAVELIN?.images?.zoom):s===window.__FNAF_AWP?(opticIcons[b.id==='single'?'awp_single':'awp_burst']?.naturalWidth?opticIcons[b.id==='single'?'awp_single':'awp_burst']:null):b.id==='single'?window.__FNAF_JAVELIN?.images?.single:window.__FNAF_JAVELIN?.images?.salvo;
 if(im?.naturalWidth){const max=isZoom?64:84,k=Math.min(max/im.width,max/im.height),w=im.width*k,h=im.height*k;c.drawImage(im,b.x-w/2,900-h/2-7,w,h)}
 c.fillStyle='#fff7df';c.font='800 19px Montserrat,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(b.id==='zoom8'?'8×':b.id==='zoom15'?'15×':b.id==='single'?'1':'3',b.x,934);c.restore();}
function loop(){fit();const c=ctx;c.clearRect(0,0,hud.width,hud.height);const s=active();if(s){const scale=Math.min(hud.width/W,hud.height/H),ox=(hud.width-W*scale)/2,oy=(hud.height-H*scale)/2;c.save();c.translate(ox,oy);c.scale(scale,scale);for(const b of coords)paintCircle(c,s,b);c.restore()}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__FNAF_OPTIC_V220={active,buttonAt,apply,point,version:'2.20',controls:coords};
})();

;
