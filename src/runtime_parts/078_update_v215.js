// update_v215.js
(()=>{'use strict';
/* v2.15: physics tank / WYSIWYG optics / AWP burst / UI audio / spawn VFX.
   One late installer; the game's historic weapon IDs and asset paths stay unchanged. */
const W=1920,H=1080,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const diagnostics={tank:{installed:false,fixtures:0,lastError:''},optic:{captures:0,lastError:''},awp:{installed:false},spawn:{count:0},access:{ready:false}};
window.__FNAF_V215=diagnostics;

// Copy the real, already composed canvas (with character skins and their overlays).
// A separate invocation of renderer.draw() lost patched visual layers in v2.14.
const snap=document.createElement('canvas');snap.width=960;snap.height=540;
const snapCtx=snap.getContext('2d',{alpha:false});let lastSnapshot=-Infinity;
window.__FNAF_SCOPE_V215={capture(main,now){
  if(!main||!main.width||!main.height)return snap;
  if(now-lastSnapshot<.008)return snap; // share one current capture per frame, not 16fps
  try{
    const sw=main.width,sh=main.height,fit=Math.min(sw/W,sh/H);
    const rw=W*fit,rh=H*fit;
    snapCtx.drawImage(main,(sw-rw)/2,(sh-rh)/2,rw,rh,0,0,960,540);
    diagnostics.optic.captures++;lastSnapshot=now;
  }catch(e){diagnostics.optic.lastError=String(e)}
  return snap;
},canvas:snap};

const AUDIO_BASE='assets/audio/v215/';
const deny=GameSound.media(AUDIO_BASE+'wpn_denyselect.mp3');deny.preload='none';deny.volume=.65;
const spawnAudio=GameSound.media(AUDIO_BASE+'battery_pickup.mp3');spawnAudio.preload='none';spawnAudio.volume=.62;
let lastDeny=0,lastSpawnAudio=0;
function replay(audio){if(window.__FNAF_PLATFORM_PAUSED||document.hidden)return;
  try{audio.pause();audio.currentTime=0;audio.play()?.catch(()=>{})}catch{}}
function denied(){const now=performance.now();if(now-lastDeny<200)return;lastDeny=now;replay(deny)}

function patchTank(t){
  if(t.__v215)return;t.__v215=true;
  let body=null,world=null,lastX=null,fixtureError=false;
  const hull=[ // [local center x,y, box width,height] in 1920x1080 scene pixels
    [-46,91,370,113], // heavy tracks and lower hull
    [-52,14,298,104], // armored hull
    [-53,-66,185,72], // raised turret
    [176,-53,245,24] // long cannon barrel
  ];
  function remove(){if(body&&world&&!world.isLocked?.())try{world.destroyBody(body)}catch(e){diagnostics.tank.lastError=String(e)}body=null;world=null;lastX=null;diagnostics.tank.fixtures=0}
  function sync(dt){
    // Garage ×3 supplies a combined gameplay facade whose world only exposes
    // rayCast/getContactList. Static terrain must be created in the *real*
    // primary Planck world, otherwise world.createBody is undefined and the
    // tank remains visually present but completely non-solid.
    const realWorld=(t.game?.__multi&&window.__FNAF_MULTI?.main?.world)
      ||t.game?.world;
    if(world&&world!==realWorld){body=null;world=null;lastX=null}
    // Keep physics active for the entire *visible* slide-in/slide-out, not only fully parked.
    // Tank art is 620px wide and starts at x=-430; it first enters at presence ≈ 0.168.
    if(!t.ready||t.presence<=.165){remove();return}
    const x=-430+715*t.presence,y=899;
    if(!body){
      try{
        world=realWorld;
        // Reuse the exact Box shape class already supplied by bundled Planck.
        const boxClass=t.game.ground?.getFixtureList?.()?.getShape?.()?.constructor;
        if(!world||!boxClass)throw Error('Planck Box shape not available');
        body=world.createBody({position:{x:x/100,y:y/100},fixedRotation:true});
        body.setUserData?.('__v215_tank_solid');
        for(const [ox,oy,w,h]of hull){
          const shape=new boxClass(w/200,h/200,{x:ox/100,y:oy/100});
          body.createFixture(shape,{friction:.92,restitution:.055,density:1,filterGroupIndex:0});
        }
        diagnostics.tank.fixtures=hull.length;diagnostics.tank.lastError='';lastX=x;
      }catch(e){diagnostics.tank.lastError=String(e);if(!fixtureError){console.warn('[v2.15 tank fixtures]',e);fixtureError=true}remove();return}
    }
    try{
      // Tank is static while deployed: hits cannot accelerate or displace it.
      if(Math.abs(x-lastX)>.05){body.setTransform({x:x/100,y:y/100},0);lastX=x;}
    }catch(e){diagnostics.tank.lastError=String(e)}
  }
  const oldUpdate=t.update.bind(t);
  t.update=function(dt,now){const r=oldUpdate(dt,now);sync(dt);return r};
  const oldReset=t.onReset.bind(t);
  t.onReset=function(...args){remove();return oldReset(...args)};
  // Draw hull *inside* the renderer, after the background but below endo + full sprites.
  const endo=window.__FNAF_ENDO;
  if(endo?.draw){
    const oldEndo=endo.draw.bind(endo);
    endo.draw=function(ctx,...args){
      if(t.ready&&t.presence>.015){
        const now=performance.now()/1000;
        t.drawTank(ctx,now,-430+715*t.presence,899,620);
      }
      return oldEndo(ctx,...args);
    };
    // Overlay still draws munitions, sparks and mode selectors but not tank's body.
    const oldDraw=t.draw.bind(t);
    t.draw=function(now){
      const p=this.presence;this.presence=0;
      try{oldDraw(now)}finally{this.presence=p}
      if(this.ready&&this.active()&&p>.015){const c=this.begin();for(const b of this.buttons())this.drawButton(c,b);this.end(c)}
    };
    diagnostics.tank.installed=true;
  }else diagnostics.tank.lastError='ENDO renderer unavailable';
}
function patchAWP(s){
  if(s.__v215)return;s.__v215=true;
  const original=s.fire.bind(s),originalUpdate=s.update.bind(s);
  s.__v215BurstRemaining=0;s.__v215BurstHeld=false;s.__v215Next=0;
  // Semi magazine now fires one controlled three-shot series per press.
  s.fire=function(now){
    if(this.mode!=='semi')return original(now);
    if(this.__v215BurstHeld||this.__v215BurstRemaining>0||this.reloading||!this.ready)return;
    if(now-this.lastShot<.65)return;
    this.__v215BurstHeld=true;
    const count=Math.min(3,this.ammo);
    if(!count){original(now);return}
    const before=this.ammo;original(now);
    if(this.ammo===before)return;
    this.__v215BurstRemaining=count-1;
    this.__v215Next=now+.15;
  };
  s.update=function(dt,now){
    if(this.mode==='semi'&&this.__v215BurstRemaining>0&&now>=this.__v215Next){
      if(this.reloading||this.ui.modal||this.game.dead||window.__FNAF_PLATFORM_PAUSED){this.__v215BurstRemaining=0}
      else{
        // Allow sub-interval rounds of this *one* burst without relaxing the
        // between-burst interval or the SINGLE shot cooldown.
        this.lastShot=now-.46;
        const before=this.ammo;original(now);
        if(this.ammo<before)this.__v215BurstRemaining--;
        else this.__v215BurstRemaining=0;
        this.__v215Next=now+.15;
      }
    }
    return originalUpdate(dt,now);
  };
  const release=()=>{s.__v215BurstHeld=false};
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])s.canvas.addEventListener(evt,release,true);
  const oldSwitch=s.scopeButton.bind(s);
  s.scopeButton=function(action){
    const previous=this.mode;const result=oldSwitch(action);
    if(this.mode!==previous){this.__v215BurstRemaining=0;this.__v215BurstHeld=false}
    return result;
  };
  diagnostics.awp.installed=true;
}

// Deny sound can be used from the weapon selection menu and other locked UI.
window.__FNAF_DENY_SELECT_V215={play:denied};

// Dedicated VFX sprites: emit smoke behind gun overlays but over the game world.
const fxCanvas=document.createElement('canvas');fxCanvas.id='spawn-v215';
Object.assign(fxCanvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'5'});
document.body.appendChild(fxCanvas);const fx=fxCanvas.getContext('2d');
let smoke=[],sparks=[],rings=[],lastFrame=performance.now();
function resize(){const g=document.getElementById('game');fxCanvas.width=g?.width||innerWidth;fxCanvas.height=g?.height||innerHeight}
resize();addEventListener('resize',resize);
const rand=(a,b)=>a+Math.random()*(b-a);
const puff=document.createElement('canvas');puff.width=puff.height=128;
const pc=puff.getContext('2d'),grad=pc.createRadialGradient(64,64,5,64,64,63);
grad.addColorStop(0,'rgba(204,207,202,.72)');grad.addColorStop(.35,'rgba(145,151,148,.55)');grad.addColorStop(.72,'rgba(94,104,110,.17)');grad.addColorStop(1,'rgba(83,88,95,0)');
pc.fillStyle=grad;pc.fillRect(0,0,128,128);
function spawnFx(){
  const game=window.__FNAF_GAME;if(!game)return;
  let p={x:960,y:555};
  try{const b=game.bodies?.torso||game.bodies?.pelvis;if(b){const q=b.getWorldCenter();p={x:q.x*100,y:q.y*100}}}catch{}
  smoke=[];sparks=[];rings=[];
  for(let i=0;i<38;i++){
    const a=rand(0,Math.PI*2),r=rand(15,90),vel=rand(36,175);
    smoke.push({x:p.x+Math.cos(a)*r*.35,y:p.y+Math.sin(a)*r*.25,vx:Math.cos(a)*vel,vy:-rand(40,155),size:rand(43,105),life:rand(.65,1.25),max:1.25,spin:rand(-.6,.6)});
  }
  for(let i=0;i<18;i++){
    const a=rand(0,Math.PI*2),vel=rand(75,320);
    sparks.push({x:p.x,y:p.y,vx:Math.cos(a)*vel,vy:Math.sin(a)*vel-40,life:rand(.2,.48),max:.48});
  }
  rings.push({x:p.x,y:p.y,age:0,max:.55});
  const now=performance.now();if(now-lastSpawnAudio>320){lastSpawnAudio=now;replay(spawnAudio)}
  diagnostics.spawn.count++;
}
function drawSpawn(ms){
  const dt=clamp((ms-lastFrame)/1000,0,.05);lastFrame=ms;
  const w=fxCanvas.width,h=fxCanvas.height;fx.clearRect(0,0,w,h);
  if(!window.__FNAF_PLATFORM_PAUSED&&!document.hidden){
    smoke=smoke.filter(p=>(p.life-=dt)>0);sparks=sparks.filter(p=>(p.life-=dt)>0);
    rings=rings.filter(r=>(r.age+=dt)<r.max);
    for(const p of smoke){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*1.8);p.size+=dt*27}
    for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt}
  }
  if(smoke.length||sparks.length||rings.length){
    const n=Math.min(w/W,h/H),ox=(w-W*n)/2,oy=(h-H*n)/2;
    fx.save();fx.translate(ox,oy);fx.scale(n,n);
    for(const p of smoke){fx.save();fx.globalAlpha=clamp(p.life/p.max,0,1)*.55;fx.drawImage(puff,p.x-p.size/2,p.y-p.size/2,p.size,p.size);fx.restore()}
    for(const r of rings){const k=1-r.age/r.max;fx.save();fx.globalCompositeOperation='screen';fx.strokeStyle=`rgba(160,218,238,${.47*k})`;fx.lineWidth=5*k;fx.beginPath();fx.ellipse(r.x,r.y,36+158*(1-k),18+135*(1-k),0,0,Math.PI*2);fx.stroke();fx.restore()}
    for(const p of sparks){const k=clamp(p.life/p.max,0,1);fx.save();fx.globalCompositeOperation='screen';fx.strokeStyle=`rgba(244,221,155,${k})`;fx.lineWidth=2.4;fx.beginPath();fx.moveTo(p.x,p.y);fx.lineTo(p.x-p.vx*.025,p.y-p.vy*.025);fx.stroke();fx.restore()}
    fx.restore();
  }
  requestAnimationFrame(drawSpawn);
}
requestAnimationFrame(drawSpawn);
function patchSpawn(g){
  if(g.__v215Spawn)return;g.__v215Spawn=true;
  const original=g.reset.bind(g);
  g.reset=function(...args){const result=original(...args);spawnFx();return result};
  // Boot starts before this patch; paint the initial spawn as well.
  spawnFx();
}
// v2.15 weapon ownership: existing saves remain grandfathered; a genuinely
// fresh profile starts with the free hand. Two deliberate taps purchase a new gun.
const WEAPON_OWN_KEY='fnaf-v215-owned-weapons';
const catalog=window.__FNAF_MENU_IDS_V214||[];
let owned=[];
try{
  const raw=GameStore.getItem(WEAPON_OWN_KEY);
  if(raw){const value=JSON.parse(raw);owned=Array.isArray(value)?value.filter(id=>catalog.includes(id)||id==='cluster'):[]; // keep historic ownership of the hidden slot
  }
  else{
    const isPreviousSave=['freddy-v11-stats','fnaf-selected-weapon-v181','fnaf-meta-v135'].some(k=>GameStore.getItem(k)!=null);
    owned=isPreviousSave?[...catalog]:['slap'];
    GameStore.setItem(WEAPON_OWN_KEY,JSON.stringify(owned));
  }
}catch{owned=['slap']}
const ownSet=new Set(['slap',...owned]);
function saveOwned(){try{GameStore.setItem(WEAPON_OWN_KEY,JSON.stringify([...ownSet]))}catch{}}
const access={
  owns(id){return ownSet.has(id)},
  count(){return catalog.filter(id=>ownSet.has(id)).length},
  balance(){return Math.max(0,Math.floor(Number(window.__FNAF_GAME?.stats?.coins)||0))},
  deny:denied,
  buy(id,cost){
    cost=Math.max(0,Math.floor(Number(cost)||0));
    if(!catalog.includes(id))return false;
    if(ownSet.has(id))return true;
    const game=window.__FNAF_GAME;
    if(!game?.stats||this.balance()<cost)return false;
    game.stats.coins=this.balance()-cost;
    try{GameStore.setItem('freddy-v11-stats',JSON.stringify(game.stats))}catch{}
    ownSet.add(id);saveOwned();return true;
  }
};
window.__FNAF_ACCESS_V215=access;diagnostics.access.ready=true;
function patchOwnership(hub){
  if(!hub||hub.__v215Ownership)return;
  hub.__v215Ownership=true;
  const original=hub.select.bind(hub);
  hub.select=function(id){if(id&&!access.owns(id)){denied();return false}return original(id)};
}
function install(){
  const tank=window.__FNAF_TANK,awp=window.__FNAF_AWP,game=window.__FNAF_GAME;
  patchOwnership(window.__FNAF_WEAPON_HUB);
  if(tank&&!tank.__v215)patchTank(tank);
  if(awp&&!awp.__v215)patchAWP(awp);
  if(game&&!game.__v215Spawn)patchSpawn(game);
  return !!(tank&&awp&&game&&tank.__v215&&awp.__v215&&game.__v215Spawn);
}
if(!install()){const start=performance.now(),timer=setInterval(()=>{if(install()||performance.now()-start>30000)clearInterval(timer)},60)}
})();

;
