// weapon_menu_v149.js
(()=>{
"use strict";
const weaponText=(ru,en,tr)=>({ru,en,tr}[window.FNAF_SDK.lang] || en);
const W=1920,H=1080;
const SLOT_W=176,GAP=18,VIEW_X=22,VIEW_W=1876,TOP_PAD=20,VIEW_H=165;
const ITEMS=['slap','bottles','darts','grenade','pistol','hammer','spring','blower','flamethrower','rifle','chainsaw','tesla','bowling','shotgun','boomerang','awp','sawlauncher','rpg','tennis','piratecannon','nailgun','fan','spinner','yoyo','lmg','harpoon','tank','laser','cryo','minigun','fireaxe','jackhammer','firework','glue','paint','balloon','gas','airstrike','seismic','incendiary','nuke','bouncebomb','satchel','shuriken','shredder','singularity','railgun','sonic','trap','press','morphizer','drones','orbital','lunar','morningstar','ufo','laser_slicer'];
if(new Set(ITEMS).size!==ITEMS.length)throw Error('[v2.14] Duplicate weapon ID in menu');
window.__FNAF_MENU_IDS_V214=[...ITEMS];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PRICES=window.__FNAF_WEAPON_PRICES||(window.__FNAF_WEAPON_PRICES={
  slap:0,bottles:100,darts:150,grenade:200,pistol:300,hammer:450,spring:650,
  blower:900,flamethrower:1200,rifle:1600,chainsaw:2200,tesla:3000,bowling:3500,shotgun:4000,
  boomerang:4700,awp:5500,sawlauncher:6500,rpg:7600,tennis:8800,piratecannon:10000,nailgun:11500,
  fan:13500,spinner:15500,yoyo:18000,lmg:21000,harpoon:24500,tank:28000,laser:32000,
  cryo:37000,minigun:42000,fireaxe:48000,jackhammer:54000,firework:61000,glue:69000,paint:78000,
  balloon:88000,gas:98000,airstrike:110000,seismic:122000,incendiary:135000,nuke:148000,bouncebomb:172000,satchel:184000,shuriken:196000,shredder:208000,singularity:220000,railgun:232000,sonic:244000,
  trap:256000,press:268000,morphizer:280000,drones:292000,orbital:305000,lunar:320000,cluster:90000,morningstar:335000,ufo:350000,laser_slicer:365000
});
const formatPrice=v=>{v=Math.max(0,Number(v)||0);if(v>=1000000){const n=v/1000000;return (Number.isInteger(n)?n:n.toFixed(1).replace(/\.0$/,''))+'M'}if(v>=1000){const n=v/1000;return (Number.isInteger(n)?n:n.toFixed(n<10?2:1).replace(/0+$/,'').replace(/\.$/,''))+'K'}return String(Math.round(v))};
const META={
  bottles:{a:-.08,mw:126,mh:112,oy:0}, darts:{a:-.05,mw:132,mh:110,oy:0}, shuriken:{a:0,mw:108,mh:108,oy:0},
  pistol:{a:-.10,mw:132,mh:108,oy:-3}, rifle:{a:-.11,mw:152,mh:100,oy:-2}, awp:{a:-.10,mw:158,mh:92,oy:0}, shotgun:{a:-.10,mw:158,mh:92,oy:1},
  hammer:{a:-.10,mw:142,mh:112,oy:0}, grenade:{a:0,mw:88,mh:102,oy:0}, chainsaw:{a:-.09,mw:154,mh:99,oy:1}, spring:{a:-.24,mw:142,mh:118,oy:0},
  sawlauncher:{a:-.15,mw:148,mh:118,oy:0}, flamethrower:{a:-.18,mw:154,mh:104,oy:0}, rpg:{a:-.12,mw:160,mh:98,oy:0}, nailgun:{a:-.13,mw:144,mh:106,oy:0},
  boomerang:{a:0,mw:100,mh:100,oy:0}, blower:{a:-.16,mw:152,mh:105,oy:0}, fan:{a:0,mw:104,mh:104,oy:0}, spinner:{a:0,mw:104,mh:104,oy:0}, yoyo:{a:0,mw:104,mh:104,oy:0}, bowling:{a:0,mw:104,mh:104,oy:0},
  lmg:{a:-.07,mw:158,mh:92,oy:0}, tesla:{a:-.07,mw:150,mh:96,oy:0}, harpoon:{a:0,mw:166,mh:103,oy:0},tank:{a:0,mw:166,mh:100,oy:0},
  laser:{a:-.08,mw:160,mh:96,oy:0}, cryo:{a:-.07,mw:166,mh:98,oy:0}, minigun:{a:-.045,mw:162,mh:94,oy:0},
  fireaxe:{a:-.10,mw:126,mh:112,oy:-1}, jackhammer:{a:0,mw:110,mh:112,oy:-1},
  firework:{a:-.07,mw:150,mh:102,oy:0}, glue:{a:-.06,mw:142,mh:104,oy:0}, paint:{a:-.06,mw:154,mh:98,oy:0},
  balloon:{a:-.06,mw:150,mh:102,oy:0}, gas:{a:-.06,mw:154,mh:100,oy:0}, airstrike:{a:-.02,mw:118,mh:112,oy:0},
  seismic:{a:-.03,mw:110,mh:112,oy:0}, cluster:{a:-.06,mw:150,mh:100,oy:0}, incendiary:{a:0,mw:88,mh:112,oy:0}, nuke:{a:0,mw:96,mh:116,oy:0},
  bouncebomb:{a:0,mw:106,mh:106,oy:0}, satchel:{a:-.03,mw:146,mh:104,oy:0},
  shredder:{a:0,mw:108,mh:108,oy:0},singularity:{a:0,mw:102,mh:108,oy:0},railgun:{a:-.04,mw:160,mh:96,oy:0},sonic:{a:-.03,mw:158,mh:96,oy:0},trap:{a:0,mw:112,mh:106,oy:2},press:{a:0,mw:96,mh:112,oy:0},morphizer:{a:-.03,mw:158,mh:96,oy:0},
  morningstar:{a:0,mw:115,mh:111,oy:0},ufo:{a:0,mw:160,mh:107,oy:0},laser_slicer:{a:-.05,mw:153,mh:105,oy:0},
  slap:{a:0,mw:92,mh:112,oy:0},tennis:{a:-.04,mw:150,mh:100,oy:0},piratecannon:{a:0,mw:154,mh:100,oy:0},drones:{a:0,mw:150,mh:90,oy:0},orbital:{a:0,mw:100,mh:108,oy:0},lunar:{a:0,mw:164,mh:96,oy:0}
};
/* v2.01: crop invisible sprite canvas when fitting shop thumbnails.
 * Alpha bounds are calculated off the animation tick, cached by image identity.
 */
const spriteBounds=new WeakMap();
function visibleBounds(im,immediate=false){
 if(!im||im.complete===false||!(im.naturalWidth||im.width))return null;
 if(window.__FNAF_DISTRIBUTION==='crazygames'&&im?.src){
   const key=im.src.replace(/[#?].*$/,'').replace(/^.*?\/assets\//,'assets/');
   const rect=window.__FNAF_ANDROID_MANIFEST?.bounds?.[key];if(rect)return rect;
 }
 const saved=spriteBounds.get(im);if(saved&&(!immediate||saved.box))return saved.box;
 const item=saved||{box:null,done:false};if(!saved)spriteBounds.set(im,item);
 const measure=()=>{
  if(item.done)return;
  try{
   const cv=document.createElement('canvas');cv.width=im.naturalWidth||im.width;cv.height=im.naturalHeight||im.height;
   const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);
   const data=cx.getImageData(0,0,cv.width,cv.height).data;
   let left=cv.width,top=cv.height,right=-1,bottom=-1;
   for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){
    if(data[(y*cv.width+x)*4+3]>14){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
   }
   if(right>=left){const pad=3;left=Math.max(0,left-pad);top=Math.max(0,top-pad);right=Math.min(cv.width-1,right+pad);bottom=Math.min(cv.height-1,bottom+pad);item.box={x:left,y:top,w:right-left+1,h:bottom-top+1}}
   item.done=true;
  }catch{};
 };
 if(immediate)measure();else if(!saved){if(window.requestIdleCallback)window.requestIdleCallback(measure,{timeout:700});else setTimeout(measure,5)}
 return item.box;
}
const HUB=window.__FNAF_WEAPON_HUB;
class WeaponMenu118{
  constructor(ui,canvas){
    this.ui=ui;this.canvas=canvas;this.scroll=0;this.target=0;this.committedScroll=0;this.coastVelocity=0;this.wasOpen=false;this.gesture=null;this.prev=performance.now();this.coin=new Image;this.coin.src='assets/ui/coin.webp';this.lockSprite=new Image;this.lockSprite.src='assets/ui/v2402_weapon_lock.png';
    this.overlay=document.createElement('canvas');this.overlay.id='weapon-menu-v157';Object.assign(this.overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'60'});document.body.appendChild(this.overlay);
    this.ctx=this.overlay.getContext('2d');this.panelImage=null;if(window.__FNAF_ACTIVE_WEAPON==='ram')HUB.select('slap');this.resize();addEventListener('resize',()=>this.resize());this.alignCloseHandle();this.patchLegacy();this.bind();
    try{document.fonts?.load?.('800 28px "Montserrat ExtraBold"')}catch{}
    requestAnimationFrame(t=>this.loop(t));window.__FNAF_WEAPON_MENU=this;document.documentElement.dataset.weaponMenu='ready-v157';
  }
  resize(){this.overlay.width=this.canvas.width||innerWidth;this.overlay.height=this.canvas.height||innerHeight}
  map(ev){const r=this.canvas.getBoundingClientRect(),n=Math.min(r.width/W,r.height/H);return{x:(ev.clientX-r.left-(r.width-W*n)/2)/n,y:(ev.clientY-r.top-(r.height-H*n)/2)/n}}
  alignCloseHandle(){
    // Authored close-tab PNG has 14px of transparent bottom margin. Visually join
    // its opaque rim to the first opaque row of weapon_panel.webp (+9px).
    const ui=this.ui;if(ui.__v221CloseAlignment)return;ui.__v221CloseAlignment=true;
    const original=ui.entries.bind(ui);
    ui.entries=()=>original().map(e=>{
      if(e.id!=='panel'||!(ui.panelOpen||ui.panel>.035))return e;
      const sc=ui.buttons?.panel??1;
      return {...e,y:ui.panelY+17-24.5*sc};
    });
  }
  panelY(){return this.ui.panelY}
  inViewport(x,y){const py=this.panelY();return this.ui.panel>.18&&x>=VIEW_X&&x<=VIEW_X+VIEW_W&&y>=py+TOP_PAD&&y<=py+TOP_PAD+VIEW_H}
  maxScroll(){return Math.max(0,ITEMS.length*(SLOT_W+GAP)-GAP-VIEW_W)}
  patchLegacy(){
    const go=()=>{let done=0;for(const key of ['__FNAF_PISTOL','__FNAF_RIFLE','__FNAF_AWP','__FNAF_SHOTGUN']){const s=window[key];if(s){s.drawCard=()=>{};s.inCard=()=>false;done++}}
      const p=window.__FNAF_WEAPON_PACK;if(p){p.drawCard=()=>{};p.cardAt=()=>null;done++}if(done<5)setTimeout(go,40)};go();
  }
  bind(){const c=this.canvas;
    c.addEventListener('pointerdown',ev=>{if(ev.button>0)return;const p=this.map(ev);if(!this.inViewport(p.x,p.y))return;this.coastVelocity=0;this.target=this.scroll;this.gesture={id:ev.pointerId,startX:p.x,lastX:p.x,startScroll:this.scroll,drag:false,lastAt:performance.now(),speed:0};c.setPointerCapture?.(ev.pointerId);ev.preventDefault();ev.stopImmediatePropagation()},true);
    c.addEventListener('pointermove',ev=>{const g=this.gesture;if(!g||g.id!==ev.pointerId)return;const p=this.map(ev),dx=p.x-g.startX;if(!g.drag&&Math.abs(dx)>9)g.drag=true;if(g.drag){const time=performance.now(),delta=Math.max(8,time-g.lastAt),v=-(p.x-g.lastX)/delta*1000;g.speed=clamp(g.speed*.35+v*.65,-3400,3400);g.lastAt=time;this.scroll=clamp(g.startScroll-dx,0,this.maxScroll());this.target=this.scroll;this.committedScroll=this.scroll}g.lastX=p.x;ev.preventDefault();ev.stopImmediatePropagation()},true);
    const up=ev=>{const g=this.gesture;if(!g||g.id!==ev.pointerId)return;const p=this.map(ev);this.gesture=null;if(g.drag){this.coastVelocity=Math.abs(g.speed)>65?g.speed:0;this.committedScroll=this.scroll}if(!g.drag&&this.inViewport(p.x,p.y)){const cx=p.x-VIEW_X+this.scroll,slot=SLOT_W+GAP,idx=Math.floor(cx/slot),inside=cx-idx*slot;if(idx>=0&&idx<ITEMS.length&&inside<=SLOT_W){const id=ITEMS[idx],guard=window.__FNAF_WEAPON_GUARD_V2111;
      const access=window.__FNAF_ACCESS_V215;
      if(access&&!access.owns(id)){
        const price=PRICES[id]||0,now=performance.now();
        const second=this.pendingPurchase===id&&now<this.pendingPurchaseUntil;
        if(second&&access.balance()>=price&&access.buy(id,price)){
          this.pendingPurchase=null;this.pendingMessage=weaponText('Куплено!','Purchased!','Satın alındı!');this.pendingUntil=now+1100;
          this.activateWeapon(id);
        }else{
          access.deny();if(access.balance()<price){this.deniedItem=id;this.deniedAt=now;this.pendingPurchase=null;this.pendingMessage='';this.pendingUntil=0;}else{this.pendingPurchase=id;this.pendingPurchaseUntil=now+3300;
          this.pendingMessage=formatPrice(price)+' · '+weaponText('Нажмите ещё раз для покупки','Tap again to buy','Satın almak için tekrar dokun');
          this.pendingUntil=now+3000;}
        }
      }
      else if(window.__FNAF_DISTRIBUTION==='crazygames' && HUB?.systems?.[id]){void this.activateWeapon(id)}
      else if(!HUB?.systems?.[id]||HUB.systems[id].ready===false){guard?.repair?.(id,true);this.pendingMessage=weaponText('Оружие загружается…','Loading weapon…','Silah yükleniyor…');this.pendingUntil=performance.now()+2200;}
      else{HUB.select(id);if(HUB.systems[id]?.selected){this.pendingMessage='';window.__FNAF_AUDIO_V209?.play?.('weaponPickup');this.ui.panelOpen=false;this.canvas.style.cursor='crosshair'}else{this.pendingMessage=weaponText('Не удалось выбрать оружие','Could not equip weapon','Silah seçilemedi');this.pendingUntil=performance.now()+2200;}}}}ev.preventDefault();ev.stopImmediatePropagation()};
    c.addEventListener('pointerup',up,true);c.addEventListener('pointercancel',up,true);c.addEventListener('lostpointercapture',()=>{if(this.gesture){this.committedScroll=this.scroll;this.gesture=null}},true);
    c.addEventListener('wheel',ev=>{const p=this.map(ev);if(!this.inViewport(p.x,p.y))return;const d=Math.abs(ev.deltaX)>Math.abs(ev.deltaY)?ev.deltaX:ev.deltaY;this.coastVelocity=0;this.target=clamp(this.target+d*1.15,0,this.maxScroll());ev.preventDefault();ev.stopImmediatePropagation()},{capture:true,passive:false});
  }
  async activateWeapon(id){
    if(window.__FNAF_DISTRIBUTION!=='crazygames'){
      HUB.select(id);if(HUB.systems[id]?.selected){this.pendingMessage='';window.__FNAF_AUDIO_V209?.play?.('weaponPickup');this.ui.panelOpen=false;this.canvas.style.cursor='crosshair'}return;
    }
    const token=this._weaponRequestToken=(this._weaponRequestToken||0)+1;
    const report=message=>{if(token!==this._weaponRequestToken)return;this.pendingMessage=message;this.pendingUntil=performance.now()+14000};
    const ok=await window.__FNAF_ANDROID_WEAPONS.request(id,report,()=>token===this._weaponRequestToken&&this.ui.panelOpen);
    if(token!==this._weaponRequestToken)return;
    if(ok){this.pendingMessage='';window.__FNAF_AUDIO_V209?.play?.('weaponPickup');this.ui.panelOpen=false;this.canvas.style.cursor='crosshair'}
    else if(!this.pendingMessage)report(weaponText('Не удалось выбрать оружие. Попробуйте ещё раз.','Could not equip. Try again.','Tekrar deneyin.'));
  }
  imageFor(name){switch(name){
    case'slap':return window.__FNAF_SLAP?.images?.hand;case'tennis':return window.__FNAF_TENNIS?.images?.gun;case'piratecannon':return window.__FNAF_CLUSTER?.images?.launcher||window.__FNAF_PIRATE_CANNON?.images?.cannon;case'drones':return window.__FNAF_DRONES?.images?.drone;case'orbital':return window.__FNAF_ORBITAL?.images?.icon;case'lunar':return window.__FNAF_BOLT_V212?.images?.weapon;
    case'bottles':return window.__FNAF_BOTTLES?.images?.icon;case'darts':return window.__FNAF_DARTS?.images?.icon;case'shuriken':return window.__FNAF_SHURIKEN?.images?.icon;
    case'pistol':return window.__FNAF_PISTOL?.images?.frame_0;case'rifle':return window.__FNAF_RIFLE?.images?.frame_0;case'awp':return window.__FNAF_AWP?.images?.frame_0;case'shotgun':return window.__FNAF_SHOTGUN?.images?.frame_0;
    case'hammer':return window.__FNAF_WEAPON_PACK?.images?.hammer||window.__FNAF_V194?.hammerImage;case'grenade':return window.__FNAF_WEAPON_PACK?.images?.grenade;case'chainsaw':return window.__FNAF_WEAPON_PACK?.images?.chainsaw_0;case'spring':return window.__FNAF_WEAPON_PACK?.images?.spring_0;case'sawlauncher':return window.__FNAF_WEAPON_PACK?.images?.launcher_0;
    case'flamethrower':return window.__FNAF_WEAPONS_V116?.images?.flamethrower;case'rpg':return window.__FNAF_WEAPONS_V116?.images?.rpg_loaded;case'nailgun':return window.__FNAF_WEAPONS_V116?.images?.nail_idle;
    case'boomerang':return window.__FNAF_WEAPONS_V117?.images?.boomerang;case'blower':return window.__FNAF_WEAPONS_V117?.images?.blower;case'spinner':return window.__FNAF_WEAPONS_V117?.images?.spinner;
    case'fan':return window.__FNAF_WEAPONS_V130?.images?.fan_0;case'bowling':return window.__FNAF_WEAPONS_V130?.images?.bowling;case'yoyo':return window.__FNAF_WEAPONS_V130?.images?.yoyo_icon;
    case'lmg':return window.__FNAF_LMG?.images?.loaded;case'tesla':return window.__FNAF_TESLA?.images?.idle;case'harpoon':return window.__FNAF_CABLE_V212?.images?.weapon;case'tank':return window.__FNAF_TANK?.images?.tank;
    case'laser':return window.__FNAF_JAVELIN?.images?.weapon||window.__FNAF_LASER?.images?.weapon;case'cryo':return window.__FNAF_WEAPON_GUARD_V2111?.getIcon('cryo');case'minigun':return window.__FNAF_MINIGUN?.images?.frame_0;
    case'fireaxe':return window.__FNAF_FIREAXE?.images?.axe;case'jackhammer':return window.__FNAF_JACKHAMMER?.images?.full;
    case'firework':return window.__FNAF_FIREWORK?.images?.loaded;case'glue':return window.__FNAF_GLUE?.images?.gun;case'paint':return window.__FNAF_PAINT?.images?.gun;
    case'balloon':return window.__FNAF_BALLOON?.images?.gun;case'gas':return window.__FNAF_GAS?.images?.g3;case'airstrike':return window.__FNAF_AIRSTRIKE?.images?.trigger;
    case'seismic':return window.__FNAF_SEISMIC?.images?.remote;case'cluster':return window.__FNAF_CLUSTER?.images?.launcher;case'incendiary':return window.__FNAF_INCENDIARY?.images?.shell;case'nuke':return window.__FNAF_NUKE?.images?.bomb;
    case'ram':return window.__FNAF_RAM?.images?.idle;case'bouncebomb':return window.__FNAF_BOUNCEBOMB?.images?.bomb;case'satchel':return window.__FNAF_SATCHEL?.images?.charge;case'shredder':return window.__FNAF_SHREDDER?.images?.disc;case'singularity':return window.__FNAF_SINGULARITY?.images?.grenade;case'railgun':return window.__FNAF_RAILGUN?.images?.gun;case'sonic':return window.__FNAF_SONIC?.images?.gun;case'trap':return window.__FNAF_TRAP?.images?.open;case'press':return window.__FNAF_PRESS?.images?.icon;case'morphizer':return window.__FNAF_MORPHIZER?.images?.gun;
  }}
  drawWeapon(c,name,cx,cy){
    // Never use an ordinal atlas: the thumbnail must be obtained by exact weapon ID.
    const thumb=window.__FNAF_DISTRIBUTION==='crazygames'?window.__FNAF_ANDROID_ASSETS?.thumbFor(name):null;
    const primary=thumb||window.__FNAF_WEAPON_GUARD_V2111?.getIcon(name);const alternate=thumb?null:this.imageFor(name);const im=(primary?.naturalWidth||primary?.width)?primary:alternate;
    if(!(im?.naturalWidth||im?.width)){
      c.save();c.fillStyle='#72624F';c.strokeStyle='#C6B59E';c.lineWidth=2;
      c.beginPath();c.roundRect(cx-53,cy-46,106,83,9);c.stroke();
      c.fillStyle='#80652E';c.font='600 16px Montserrat,Arial,sans-serif';c.textAlign='center';
      c.fillText(weaponText('Загрузка…','Loading…','Yükleniyor…'),cx,cy+1);c.restore();return;
    }
    const m=META[name]||{a:0,mw:140,mh:104,oy:0},a=m.a||0;
    const box=thumb?{x:0,y:0,w:im.naturalWidth||im.width,h:im.naturalHeight||im.height}:(visibleBounds(im,name==='rifle')||{x:0,y:0,w:im.naturalWidth||im.width,h:im.naturalHeight||im.height});
    const rw=Math.abs(Math.cos(a))*box.w+Math.abs(Math.sin(a))*box.h;
    const rh=Math.abs(Math.sin(a))*box.w+Math.abs(Math.cos(a))*box.h;
    const hero=new Set(['rifle','chainsaw','spring','sawlauncher','flamethrower','rpg','minigun','lmg']);
    const scale=Math.min(Math.min(172,Math.max(m.mw*1.28,hero.has(name)?172:0))/Math.max(1,rw),Math.min(128,Math.max(m.mh*1.28,hero.has(name)?122:0))/Math.max(1,rh));
    const dw=box.w*scale,dh=box.h*scale;
    c.save();c.translate(cx,cy+(m.oy||0));c.rotate(a);
    c.drawImage(im,box.x,box.y,box.w,box.h,-dw/2,-dh/2,dw,dh);c.restore();
  }
  drawPrice(c,name,cx,y,selected){const price=formatPrice(PRICES[name]??0),font='800 27px "Montserrat ExtraBold", Montserrat, Arial, sans-serif';c.font=font;c.textBaseline='middle';const tw=c.measureText(price).width,coin=25,gap=9,total=tw+gap+coin,x=cx-total/2;c.fillStyle=selected?'#6b3e19':'#392f29';c.textAlign='left';c.fillText(price,x,y);if(this.coin.complete&&this.coin.naturalWidth)c.drawImage(this.coin,x+tw+gap-1,y-coin/2,coin,coin)}
  drawItem(c,name,x,y){
    const selected=!!HUB?.systems?.[name]?.selected,cx=x+SLOT_W/2;
    const locked=window.__FNAF_ACCESS_V215&&!window.__FNAF_ACCESS_V215.owns(name);
    const t=(performance.now()-(this.deniedAt||0))/420;
    c.save();if(this.deniedItem===name&&t>=0&&t<1)c.translate(Math.sin(t*Math.PI*8)*7*(1-t),0);
    if(selected){c.fillStyle='rgba(241,219,182,.38)';c.beginPath();c.roundRect(x+8,y+3,SLOT_W-16,122,15);c.fill()}
    c.save();c.translate(cx,y+63);c.scale(.75,.75);this.drawWeapon(c,name,0,0);c.restore();
    if(locked){c.fillStyle='rgba(15,14,16,.55)';c.beginPath();c.roundRect(x+5,y+3,SLOT_W-10,120,14);c.fill();
      c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(cx,y+54,10,Math.PI,0);c.stroke();c.fillStyle='#fff';c.beginPath();c.roundRect(cx-15,y+54,30,25,5);c.fill();c.fillStyle='#555';c.beginPath();c.arc(cx,y+64,3,0,Math.PI*2);c.fill();c.fillRect(cx-1.5,y+64,3,7);
    }
    this.drawPrice(c,name,cx,y+143,selected);c.restore();
  }
  drawBodyOnPanel(c,py){
    // Stage19: never duplicate sprites inside the WHITE rail. The old clip
    // py+7 .. py+119 repainted ears, feet and the microphone through it.
    // Only draw the foreground tip ABOVE the raised close-tab physical top.
    if(this.ui.panel<.18)return;
    const g=window.__FNAF_GAME,renderer=window.__FNAF_RENDERER,helper=window.__FNAF_RENDER_HELPERS;
    if(!g||!renderer?.images||!helper?.sprites)return;
    const top=py-43; // Physical handle top: (py-16) - 27 = py-43.
    c.save();
    try{
      c.beginPath();c.rect(755,Math.max(0,top-140),410,140);c.clip();
      window.__FNAF_GAMEFEEL?.camera.apply(c,g);
      for(const s of helper.sprites(g,renderer.images)){
        if(!s||s.y-s.h/2>top||s.x+s.w/2<755||s.x-s.w/2>1165)continue;
        const im=renderer.images[s.key];if(!im?.width)continue;
        const q=window.__FNAF_PRESS?.visualPart?.(s)||s;
        c.save();c.translate(q.x,q.y);c.rotate(q.a);
        c.drawImage(im,...s.rect,-q.w/2,-q.h/2,q.w,q.h);c.restore();
      }
      window.__FNAF_GAMEFEEL?.camera.restore(c);
    }catch(e){if(!this.__stage19ClipWarned){this.__stage19ClipWarned=true;console.warn('[Stage19 panel foreground]',e)}}
    finally{c.restore()}
  }
  draw(){const c=this.ctx,w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);if(this.ui.panel<=.015)return;const n=Math.min(w/W,h/H),ox=(w-W*n)/2,oy=(h-H*n)/2,py=this.panelY();c.save();c.translate(ox,oy);c.scale(n,n);
    // v2.21: compose the ORIGINAL authored panel and its icons into the same topmost
    // UI canvas. Older versions painted the panel on the world canvas, under smoke,
    // sparks and the traveling floor saw. Do not add a second panel rectangle.
    const panel=this.panelImage||window.__FNAF_RENDERER?.images?.ui_weapon_panel;
    if(panel?.complete!==false&&(panel?.naturalWidth||panel?.width))c.drawImage(panel,10,py,1900,190);
    // Render only the portion of the ragdoll actually lying ON the new surface.
    // The card rail is painted afterwards, keeping the weapon buttons readable.
    this.drawBodyOnPanel(c,py);
    // Clip only the item rail. Original rounded corners and external tabs remain intact.
    c.beginPath();c.roundRect(VIEW_X+9,py+TOP_PAD+1,VIEW_W-18,VIEW_H-3,10);c.clip();
    for(let i=0;i<ITEMS.length;i++){const x=VIEW_X+i*(SLOT_W+GAP)-this.scroll;if(x+SLOT_W<VIEW_X||x>VIEW_X+VIEW_W)continue;this.drawItem(c,ITEMS[i],x,py+TOP_PAD)}c.restore();
    if(this.pendingMessage&&performance.now()<this.pendingUntil){c.save();c.translate(ox,oy);c.scale(n,n);c.fillStyle='rgba(42,29,19,.94)';c.beginPath();c.roundRect(VIEW_X+260,py-48,390,44,9);c.fill();c.fillStyle='#fff0d5';c.font='600 22px Montserrat,Arial,sans-serif';c.textAlign='center';c.fillText(this.pendingMessage,VIEW_X+455,py-18);c.restore()}
    // No painted edge gradients: they caused opaque white bands over the designed panel.

  }
  loop(ms){const dt=Math.min(.05,Math.max(0,(ms-this.prev)/1000));this.prev=ms;const open=!!this.ui.panelOpen||this.ui.panel>.035;
    if(!open&&this.wasOpen){this.coastVelocity=0;this.committedScroll=clamp(this.scroll,0,this.maxScroll());this.target=this.scroll;this.gesture=null}
    if(open&&!this.wasOpen){this.scroll=clamp(this.committedScroll,0,this.maxScroll());this.target=this.scroll;this.coastVelocity=0}
    this.wasOpen=open;
    if(open&&!this.gesture){if(Math.abs(this.coastVelocity)>5){const next=clamp(this.scroll+this.coastVelocity*dt,0,this.maxScroll());if(next===0||next===this.maxScroll())this.coastVelocity=0;this.scroll=next;this.target=next;this.committedScroll=next;this.coastVelocity*=Math.exp(-dt*5.8)}else{this.coastVelocity=0;this.scroll+=(this.target-this.scroll)*(1-Math.exp(-dt*13));this.committedScroll=this.scroll}}
    this.scroll=clamp(this.scroll,0,this.maxScroll());
    const visible=this.ui.panel>.015;if(visible||!this.__v202IdleCleared){this.draw();this.__v202IdleCleared=!visible}requestAnimationFrame(t=>this.loop(t))}
}
function boot(){if(window.__FNAF_UI&&window.__FNAF_WEAPON_HUB&&document.getElementById('game'))new WeaponMenu118(window.__FNAF_UI,document.getElementById('game'));else setTimeout(boot,35)}boot();
})();

;
