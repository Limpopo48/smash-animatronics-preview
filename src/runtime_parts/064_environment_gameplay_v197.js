// environment_gameplay_v197.js
(()=>{
'use strict';
/* FNAF v1.98 — Environment Gameplay Part 2
 * Slow Motion + Pinball + Pendulum + Garage x3 + Workshop presets.
 * Built as an additive layer over v1.96.1. */
const W=1920,H=1080,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SLOT_X=[960,690,1230];
const PRESET_KEY='fnaf-workshop-presets-v1';
const GARAGE_KEY='fnaf-garage-roster-v1';
const STANDARD_PARTS=['footL','footR','foreArmL','foreArmR','handL','handR','head_idle','jaw_idle','pelvis','r0_head','r0_jaw','r1_head','r1_jaw','r2_head','r2_jaw','shinL','shinR','thighL','thighR','torso','upperArmL','upperArmR','microphone'];
const GROUPS={
 head:['head_idle','jaw_idle','r0_head','r0_jaw','r1_head','r1_jaw','r2_head','r2_jaw'],
 torso:['torso','pelvis','microphone'],
 armL:['upperArmL','foreArmL','handL'],armR:['upperArmR','foreArmR','handR'],
 legL:['thighL','shinL','footL'],legR:['thighR','shinR','footR']
};
const GROUP_BODY={head:['head'],torso:['torso','pelvis'],armL:['upperArmL','foreArmL','handL'],armR:['upperArmR','foreArmR','handR'],legL:['thighL','shinL','footL'],legR:['thighR','shinR','footR']};
const SLOW=[1,.5,.25];
function lang(){const l=window.__FNAF_UI?.lang;return l==='tr'?'tr':l==='en'?'en':'ru'}
const TXT={
 ru:{garage:'ГАРАЖ',workshop:'МАСТЕРСКАЯ',slot:'СЛОТ',apply:'ГОТОВО',close:'ЗАКРЫТЬ',empty:'ПУСТО',save:'СОХРАНИТЬ',preset:'МОЙ',head:'ГОЛОВА',torso:'ТЕЛО',armL:'ЛЕВАЯ РУКА',armR:'ПРАВАЯ РУКА',legL:'ЛЕВАЯ НОГА',legR:'ПРАВАЯ НОГА',saved:'Сохранено'},
 en:{garage:'GARAGE',workshop:'WORKSHOP',slot:'SLOT',apply:'APPLY',close:'CLOSE',empty:'EMPTY',save:'SAVE',preset:'MY',head:'HEAD',torso:'BODY',armL:'LEFT ARM',armR:'RIGHT ARM',legL:'LEFT LEG',legR:'RIGHT LEG',saved:'Saved'},
 tr:{garage:'GARAJ',workshop:'ATÖLYE',slot:'YUVA',apply:'UYGULA',close:'KAPAT',empty:'BOŞ',save:'KAYDET',preset:'BENİM',head:'KAFA',torso:'GÖVDE',armL:'SOL KOL',armR:'SAĞ KOL',legL:'SOL BACAK',legR:'SAĞ BACAK',saved:'Kaydedildi'}
};
const T=k=>TXT[lang()][k]||k;
const FACE197=id=>`assets/ui/anim_portraits/${id}.webp`;
const LABEL197=id=>window.__FNAF_ANIM?.meta?.[id]?.label||String(id||'');
const ESC197=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));

class GameTime197{
 constructor(env){this.env=env;this.factor=1;this.virtualNow=performance.now();this.lastReal=this.virtualNow;this.systems=new WeakSet();this.media=new Set();this.audioPatched=false;this.off=env.onChange?.(e=>{if(e.id==='slow')this.sync()});this.patchMedia();this.sync();this.patchHub();this.patchAudio()}
 sync(){this.tick(performance.now());const s=this.env.state?.slow;this.factor=s&&!s.locked?SLOW[clamp(s.value|0,0,2)]:1;document.documentElement.dataset.slowFactor=String(this.factor);this.applyLoopRates();this.applyMediaRates()}
 now(){return this.tick(performance.now())}
 seconds(){return this.now()/1000}
 // Only wall-clock timestamps from pointer handlers are converted; already-virtual
 // timestamps from weapon RAF loops must NOT be converted a second time.
 mapSeconds(v){if(!Number.isFinite(v))return v;const real=performance.now()/1000,virt=this.tick(real*1000)/1000;const dr=Math.abs(v-real),dv=Math.abs(v-virt);if(dr<.18&&(dr<=dv||dv<.18))return virt;return v}
 delay(ms){return ms/Math.max(.05,this.factor)}
 // Monotonic clock: multiple weapon RAF callbacks on one frame never double-scale.
 tick(realNow){if(!Number.isFinite(realNow))return this.virtualNow;const d=Math.max(0,Math.min(100,realNow-this.lastReal));if(realNow>this.lastReal)this.lastReal=realNow;this.virtualNow+=d*this.factor;return this.virtualNow}
 wrapSystem(sys){
  if(!sys||this.systems.has(sys)||typeof sys.update!=='function')return;
  this.systems.add(sys);
  const self=this, hasLoop=typeof sys.loop==='function', originalUpdate=sys.update;
  // Controllers created after slow motion has been active start with a REAL
  // performance.now() prev; rebase them to game time to avoid a frozen first shot.
  if(hasLoop&&Number.isFinite(sys.prev)){const real=performance.now(),virt=self.tick(real);if(Math.abs(sys.prev-real)<5000&&Math.abs(sys.prev-virt)>30)sys.prev=virt}
  // Nearly every weapon runs its own requestAnimationFrame loop. Feed THAT loop
  // virtual timestamps: update(), firing cooldown AND draw(now) see one timeline.
  // Do not scale dt again for those systems (the old patch double-counted dt).
  if(hasLoop){
    const originalLoop=sys.loop;let firstGameFrame=true;
    sys.loop=function(_realMs){
      const real=performance.now(),gameMs=self.tick(real);
      if(firstGameFrame){
        firstGameFrame=false;
        // Some constructors assign `prev = performance.now()` AFTER registering
        // with the weapon hub; rebasing here handles that ordering as well.
        if(Number.isFinite(this.prev)&&Math.abs(this.prev-real)<5000&&Math.abs(this.prev-gameMs)>30)this.prev=gameMs;
      }
      return originalLoop.call(this,gameMs);
    };
  }
  sys.update=function(...a){
    if(!hasLoop&&typeof a[0]==='number')a[0]*=self.factor;
    if(typeof a[1]==='number')a[1]=self.mapSeconds(a[1]);
    return originalUpdate.apply(this,a);
  };
  for(const key of ['onDown','onMove','onUp','fire','shoot','startStrike','startReload','detonateAll']){
    const fn=sys[key];if(typeof fn!=='function'||fn.__time197)continue;
    const wrapped=function(...a){if(typeof a[0]==='number')a[0]=self.mapSeconds(a[0]);return fn.apply(this,a)};
    wrapped.__time197=true;sys[key]=wrapped;
  }
 }
 patchHub(){const boot=()=>{const h=window.__FNAF_WEAPON_HUB;if(!h){setTimeout(boot,50);return}for(const s of Object.values(h.systems||{}))this.wrapSystem(s);if(!h.__time197Register){h.__time197Register=true;const reg=h.register.bind(h);h.register=(n,s)=>{const r=reg(n,s);this.wrapSystem(s);return r}}};boot()}
 audioRate(){return this.factor>=.999?1:this.factor>=.49?.5:.28}
 patchAudio(){const boot=()=>{const a=window.__FNAF_AUDIO_V191;if(!a){setTimeout(boot,80);return}if(a.__time197){this.audio=a;this.applyLoopRates();return}a.__time197=true;this.audio=a;this.applyLoopRates()};boot()}
 applyLoopRates(){if(!this.audio)return;const r=this.audioRate();for(const a of Object.values(this.audio.loops||{}))try{if(a){a.playbackRate=(a.__fnafSlowBaseRate||1)*r;if('preservesPitch'in a)a.preservesPitch=false}}catch{}}
 patchMedia(){try{const proto=window.HTMLMediaElement?.prototype;if(!proto||proto.__fnafSlow198)return;proto.__fnafSlow198=true;const oldPlay=proto.play;proto.play=function(...args){try{const t=window.__FNAF_TIME_V197;if(t){if(!Number.isFinite(this.__fnafSlowBaseRate))this.__fnafSlowBaseRate=Number(this.playbackRate)||1;if('preservesPitch'in this)this.preservesPitch=false;this.playbackRate=this.__fnafSlowBaseRate*t.audioRate();t.media.add(this)}}catch{}return oldPlay.apply(this,args)}}catch{}}
 applyMediaRates(){const r=this.audioRate();for(const a of [...this.media]){try{if(!a){this.media.delete(a);continue}if(!Number.isFinite(a.__fnafSlowBaseRate))a.__fnafSlowBaseRate=Number(a.playbackRate)||1;if('preservesPitch'in a)a.preservesPitch=false;a.playbackRate=a.__fnafSlowBaseRate*r}catch{this.media.delete(a)}}try{const h=window.__FNAF_WEAPON_HUB;for(const s of Object.values(h?.systems||{}))this.scanMedia(s,0,r)}catch{}}
 scanMedia(v,depth,r,seen=new WeakSet()){if(!v||depth>2)return;if(typeof HTMLMediaElement!=='undefined'&&v instanceof HTMLMediaElement){if(!Number.isFinite(v.__fnafSlowBaseRate))v.__fnafSlowBaseRate=Number(v.playbackRate)||1;if('preservesPitch'in v)v.preservesPitch=false;v.playbackRate=v.__fnafSlowBaseRate*r;this.media.add(v);return}if(typeof v!=='object'||seen.has(v))return;seen.add(v);if(Array.isArray(v)){for(const x of v.slice(0,24))this.scanMedia(x,depth+1,r,seen);return}for(const k of Object.keys(v).slice(0,48)){if(['game','ui','canvas','ctx','overlay','world','bodies','rig'].includes(k))continue;try{this.scanMedia(v[k],depth+1,r,seen)}catch{}}}
}

function bodyProxy(body,id){if(!body)return body;return new Proxy(body,{get(t,p){if(p==='__raw')return t;if(p==='getUserData')return()=>id;const v=t[p];return typeof v==='function'?v.bind(t):v}})}
class MultiManager197{
 constructor(main,renderer,env,time){this.main=main;this.renderer=renderer;this.env=env;this.time=time;this.extras=[];this.roster=[window.__FNAF_ANIM?.getCurrent?.()||'freddy',null,null];this.presets=this.loadPresets();this.primaryCustom=null;this.primaryCustomImages=null;this.bodyProxy=new WeakMap;this.facade=this.makeFacade();this.origUpdate=main.update.bind(main);this.origReset=main.reset.bind(main);this.patchedSystems=false;this.modal=null;this.patchMain();this.patchInput();this.patchWeapons();this.patchPhysicsCore();this.bindEnv();this.loadRoster();window.__FNAF_MULTI=this;setTimeout(()=>this.applyRoster(this.roster).catch(e=>console.warn('[garage restore]',e)),0)}
 games(){return [this.main,...this.extras.map(s=>s.game)]}
 slots(){return [{game:this.main,images:this.renderer.images,id:0,label:window.__FNAF_ANIM?.getCurrent?.()||'freddy'},...this.extras]}
 loadPresets(){try{const a=JSON.parse(GameStore.getItem(PRESET_KEY)||'[]');return Array.isArray(a)?a.slice(0,5):[]}catch{return[]}}
 savePresets(){try{GameStore.setItem(PRESET_KEY,JSON.stringify(this.presets.slice(0,5)))}catch{}}
 loadRoster(){try{const a=JSON.parse(GameStore.getItem(GARAGE_KEY)||'null');if(Array.isArray(a)&&a.length){this.roster=[String(a[0]).startsWith('custom:')?a[0]:(GameStore.getItem('fnaf-selected-animatronic')||a[0]||this.roster[0]),a[1]||null,a[2]||null]}}catch{}}
 saveRoster(){try{GameStore.setItem(GARAGE_KEY,JSON.stringify(this.roster))}catch{}}
 prox(body,id){let m=this.bodyProxy.get(body);if(!m){m=new Map;this.bodyProxy.set(body,m)}if(!m.has(id))m.set(id,bodyProxy(body,id));return m.get(id)}
 decode(id){const m=String(id||'').match(/^(.*)#([12])$/);if(!m)return{game:this.main,local:String(id||''),slot:0};const slot=Number(m[2]),g=this.extras.find(x=>x.id===slot)?.game;return{game:g||this.main,local:m[1],slot:g?slot:0}}
 combinedBodies(){const out={...this.main.bodies};for(const s of this.extras){const slot=s.id,g=s.game;for(const [id,b] of Object.entries(g.bodies||{}))out[`${id}#${slot}`]=this.prox(b,`${id}#${slot}`)}return out}
 combinedRig(){const specs=[...(this.main.rig?.specs||[])],motors=[...(this.main.motors||[])];for(const s of this.extras){const n=s.id,g=s.game;for(const sp of g.rig?.specs||[])specs.push({...sp,id:`${sp.id}#${n}`,visual:sp.visual});for(const it of g.motors||[])motors.push({joint:it.joint,definition:{...it.definition,a:`${it.definition.a}#${n}`,b:`${it.definition.b}#${n}`}})}return{specs,motors}}
 makeWorldFacade(){const self=this;return{rayCast(p1,p2,cb){let best=null;for(const sl of self.slots()){const g=sl.game,slotNo=sl.id||0;try{g.world.rayCast(p1,p2,(fixture,point,normal,fraction)=>{const body=fixture?.getBody?.(),local=body?.getUserData?.();if(!local||g.bodies?.[local]!==body)return -1;if(!best||fraction<best.fraction)best={fixture,point,normal,fraction,slotNo};return fraction})}catch{}}if(!best)return;const b=best.fixture.getBody(),local=b.getUserData?.();if(!local)return;const id=best.slotNo?`${local}#${best.slotNo}`:local,proxy=self.prox(b,id),fp=new Proxy(best.fixture,{get(t,p){if(p==='getBody')return()=>proxy;const v=t[p];return typeof v==='function'?v.bind(t):v}});return cb(fp,best.point,best.normal,best.fraction)},getContactList(){return self.main.world.getContactList?.()},destroyJoint(j){for(const g of self.games())try{g.world.destroyJoint(j);return}catch{}}}}
 makeFacade(){const self=this,target={};return new Proxy(target,{get(_,p){if(p==='__multi')return true;if(p==='bodies')return self.combinedBodies();if(p==='rig')return self.combinedRig();if(p==='motors')return self.combinedRig().motors;if(p==='world')return self.makeWorldFacade();if(p==='stats')return self.main.stats;if(p==='profile')return self.main.profile;if(p==='shake')return self.main.shake;if(p==='dead')return self.games().every(g=>g.dead);if(p==='drag'){if(self.activeDrag?.drag){const d=self.activeDrag.drag,id=self.activeDragSlot?`${d.id}#${self.activeDragSlot}`:d.id;return{...d,id}}for(const sl of self.slots())if(sl.game.drag){const d=sl.game.drag,id=sl.id?`${d.id}#${sl.id}`:d.id;return{...d,id}}return null}if(p==='time')return self.main.time;if(p==='pick')return self.pick.bind(self);if(p==='hit')return self.hit.bind(self);if(p==='position')return self.position.bind(self);if(p==='stage')return self.stage.bind(self);if(p==='beginDrag')return self.beginDrag.bind(self);if(p==='moveDrag')return self.moveDrag.bind(self);if(p==='endDrag')return self.endDrag.bind(self);if(p==='reset')return self.resetAll.bind(self);if(p==='bodyIds')return()=>Object.keys(self.combinedBodies());if(p==='spawnFx')return self.main.spawnFx.bind(self.main);if(p==='consumeEvents')return self.main.consumeEvents.bind(self.main);const v=self.main[p];return typeof v==='function'?v.bind(self.main):v},set(_,p,v){if(p==='shake'){self.main.shake=v;return true}self.main[p]=v;return true}})}
 pick(x,y){const slots=this.slots();for(let i=slots.length-1;i>=0;i--){const sl=slots[i],id=sl.game.pick?.(x,y);if(id)return sl.id?`${id}#${sl.id}`:id}return null}
 hit(id,...a){const d=this.decode(id);return d.game?.hit?.(d.local,...a)}
 position(id){const d=this.decode(id);return d.game?.position?.(d.local)}
 stage(id){const d=this.decode(id);return d.game?.stage?.(d.local)??0}
 beginDrag(id,x,y){const d=this.decode(id);if(!d.game)return false;this.activeDrag=d.game;this.activeDragSlot=d.slot||0;return d.game.beginDrag?.(d.local,x,y)}
 moveDrag(x,y){return this.activeDrag?.moveDrag?.(x,y)}
 endDrag(...a){const g=this.activeDrag;this.activeDrag=null;this.activeDragSlot=0;return g?.endDrag?.(...a)}
 patchPhysicsCore(){const core=window.__FNAF_PHYSICS_V171?.core;if(!core||core.__multi197Explosion)return;core.__multi197Explosion=true;const old=core.applyExplosion?.bind(core),self=this;if(!old)return;core.applyExplosion=function(o={}){const r=old(o);if(!self.extras.length)return r;const x=Number(o.x)||960,y=Number(o.y)||540,R=Math.max(1,Number(o.radius)||310),dv=Number(o.referenceDeltaV)||6.1;for(const s of self.extras)for(const b of Object.values(s.game.bodies||{})){try{const p=b.getWorldCenter(),dx=p.x*100-x,dy=p.y*100-y,d=Math.hypot(dx,dy);if(d>=R)continue;const k=Math.pow(1-d/R,.72),m=Math.max(.1,b.getMass()),L=Math.max(1,d),ux=dx/L,uy=dy/L-.16;b.applyLinearImpulse({x:ux*m*dv*k*.92,y:uy*m*dv*k*.92},p,true)}catch{}}return r}}
 patchInput(){const boot=()=>{const input=window.__FNAF_INPUT;if(!input){setTimeout(boot,50);return}input.game=this.facade};boot()}
 patchWeapons(){const boot=()=>{const h=window.__FNAF_WEAPON_HUB;if(!h){setTimeout(boot,50);return}for(const s of Object.values(h.systems||{}))if(s&&'game'in s)s.game=this.facade;const reg=h.register.bind(h);if(!h.__multi197Register){h.__multi197Register=true;h.register=(n,s)=>{const r=reg(n,s);if(s&&'game'in s)s.game=this.facade;this.time.wrapSystem(s);return r}}this.patchedSystems=true};boot()}
 patchMain(){const self=this;this.main.update=function(dt){const f=self.time.factor,sd=Math.max(0,Math.min(.05,dt*f));const r=self.origUpdate(sd);for(const s of self.extras){try{s.game.update(sd)}catch(e){console.warn('[multi update]',e)}}self.softRepel(sd);self.syncShake();return r};this.main.reset=function(...a){const r=self.origReset(...a);self.restorePrimaryCustom();self.resetExtras();setTimeout(()=>window.__FNAF_ENV_GAMEPLAY_V196?.applyGravity?.(window.__FNAF_ENV_V195?.state?.gravity?.locked?0:window.__FNAF_ENV_V195?.state?.gravity?.value||0),0);return r}}
 syncShake(){for(const s of this.extras){if((s.game.shake||0)>this.main.shake)this.main.shake=s.game.shake;s.game.shake*=.72}}
 softRepel(dt){const slots=this.slots();for(let a=0;a<slots.length;a++)for(let b=a+1;b<slots.length;b++){const A=slots[a].game.bodies?.pelvis,B=slots[b].game.bodies?.pelvis;if(!A||!B)continue;try{const pa=A.getWorldCenter(),pb=B.getWorldCenter(),dx=(pb.x-pa.x)*100,dy=(pb.y-pa.y)*100,d=Math.hypot(dx,dy);if(d>180||d<1)continue;const k=(180-d)/180*1.5,ux=dx/d,uy=dy/d,ma=A.getMass(),mb=B.getMass();A.applyForceToCenter({x:-ux*k*ma,y:-uy*k*.25*ma},true);B.applyForceToCenter({x:ux*k*mb,y:uy*k*.25*mb},true)}catch{}}}
 async buildNormal(id,slotNo){const main=this.main,anim=window.__FNAF_ANIM;if(!anim?.configureGame||!anim?.assetsFor)return null;const g=new main.constructor({profile:{},stats:main.stats});anim.configureGame(g,id,{reset:true});g.stats=main.stats;this.shift(g,SLOT_X[slotNo]-960);const assets=await anim.assetsFor(id),images={...this.renderer.images,...assets};const Limb=window.__FNAF_LIMB_CLASS_V127,limbs=Limb?new Limb(g,window.__FNAF_SOUND_V127):null;return{game:g,images,id:slotNo,label:id,source:id,limbs}}
 async buildCustom(preset,slotNo){const base=preset.parts?.torso||'freddy',slot=await this.buildNormal(base,slotNo);if(!slot)return null;slot.custom=preset;slot.label=preset.name||`${T('preset')} ${preset.id}`;slot.source=`custom:${preset.id}`;const anim=window.__FNAF_ANIM,mixed={...slot.images};const cache={};for(const id of new Set(Object.values(preset.parts||{})))cache[id]=await anim.assetsFor(id);for(const [group,parts] of Object.entries(GROUPS)){const donor=preset.parts?.[group]||base,assets=cache[donor]||await anim.assetsFor(donor);for(let s=0;s<3;s++)for(const p of parts){const k=`s${s}_${p}`;if(assets[k])mixed[k]=assets[k]}}slot.images=mixed;this.applyPartPhysics(slot.game,preset);return slot}
 applyPartPhysics(g,preset){const meta=window.__FNAF_ANIM?.meta||{},base=meta[preset.parts?.torso||'freddy']?.physics||{},bm=base.massScale||1;for(const [group,ids] of Object.entries(GROUP_BODY)){const donor=meta[preset.parts?.[group]||preset.parts?.torso||'freddy']?.physics||{},ratio=clamp((donor.massScale||1)/bm,.68,1.45);for(const id of ids){const b=g.bodies?.[id];if(!b)continue;try{const md={mass:0,center:{x:0,y:0},I:0};b.getMassData(md);b.setMassData({mass:md.mass*ratio,center:md.center,I:md.I*ratio});if(Number.isFinite(donor.linearDamping))b.setLinearDamping(donor.linearDamping);if(Number.isFinite(donor.angularDamping))b.setAngularDamping(donor.angularDamping);if(group.startsWith('leg')&&Number.isFinite(donor.friction))for(let f=b.getFixtureList();f;f=f.getNext())f.setFriction(donor.friction)}catch{}}}}
 shift(g,dx){for(const b of Object.values(g.bodies||{}))try{const p=b.getPosition();b.setPosition({x:p.x+dx/100,y:p.y})}catch{}g.stanceX=960+dx}
 async mixedAssetsFor(preset){const anim=window.__FNAF_ANIM,base=preset.parts?.torso||'freddy',mixed={...(await anim.assetsFor(base))},cache={};for(const id of new Set(Object.values(preset.parts||{})))cache[id]=await anim.assetsFor(id);for(const [group,parts] of Object.entries(GROUPS)){const donor=preset.parts?.[group]||base,assets=cache[donor]||await anim.assetsFor(donor);for(let st=0;st<3;st++)for(const part of parts){const k=`s${st}_${part}`;if(assets[k])mixed[k]=assets[k]}}return mixed}
 restorePrimaryCustom(){if(!this.primaryCustom||!this.primaryCustomImages)return;for(const [k,v] of Object.entries(this.primaryCustomImages))if(/^s[0-2]_/.test(k))this.renderer.images[k]=v;this.applyPartPhysics(this.main,this.primaryCustom)}
 async applyPrimary(sel){if(String(sel||'').startsWith('custom:')){const preset=this.presets.find(p=>`custom:${p.id}`===sel);if(!preset)return;const base=preset.parts?.torso||'freddy';await window.__FNAF_ANIM.applyCharacter(base,{reset:true,close:false,fromGarage:true});this.primaryCustom=preset;this.primaryCustomImages=await this.mixedAssetsFor(preset);this.restorePrimaryCustom();return}const wasCustom=!!this.primaryCustom;this.primaryCustom=null;this.primaryCustomImages=null;const cur=window.__FNAF_ANIM?.getCurrent?.()||'freddy';if(sel&&(sel!==cur||wasCustom))await window.__FNAF_ANIM.applyCharacter(sel,{reset:true,close:false,fromGarage:true})}
 async applyRoster(roster){window.__FNAF_ENV_GAMEPLAY_V196?.cancelFlights?.();this.roster=[roster[0]||window.__FNAF_ANIM?.getCurrent?.()||'freddy',roster[1]||null,roster[2]||null];this.saveRoster();const anim=window.__FNAF_ANIM;const pinNormal=this.roster.filter(id=>id&&!String(id).startsWith('custom:'));anim?.setGarageAssetPins?.(pinNormal);try{await this.applyPrimary(this.roster[0]);this.extras=[];for(let slotNo=1;slotNo<3;slotNo++){const sel=this.roster[slotNo];if(!sel)continue;let slot;if(String(sel).startsWith('custom:')){const p=this.presets.find(q=>`custom:${q.id}`===sel);if(p)slot=await this.buildCustom(p,slotNo)}else slot=await this.buildNormal(sel,slotNo);if(slot)this.extras.push(slot)}this.patchWeapons();const env196=window.__FNAF_ENV_GAMEPLAY_V196;if(env196){env196.game=this.facade;env196.installFlightContacts?.();env196.releasePin?.();env196.applyGravity?.(window.__FNAF_ENV_V195?.state?.gravity?.locked?0:window.__FNAF_ENV_V195?.state?.gravity?.value||0)}document.documentElement.dataset.multiCount=String(1+this.extras.length);return true}finally{const active=[anim?.getCurrent?.(),...this.extras.filter(s=>!s.custom).map(s=>s.source)];anim?.setGarageAssetPins?.(active);anim?.compactCharacterCache?.()}}
 resetExtras(){const old=this.extras;for(const s of old){try{s.game.reset();this.shift(s.game,SLOT_X[s.id]-960);s.game.stats=this.main.stats;if(s.custom)this.applyPartPhysics(s.game,s.custom)}catch{}}}
 resetAll(){return this.main.reset()}
 drawExtras(ctx,renderer){const helpers=window.__FNAF_RENDER_HELPERS;if(!helpers)return;for(const s of this.extras){const g=s.game;try{ctx.save();const pel=g.position?.('pelvis');if(pel){ctx.save();ctx.translate(pel.x,1000);ctx.scale(1,.12);const sh=ctx.createRadialGradient(0,0,0,0,0,180);sh.addColorStop(0,'#0007');sh.addColorStop(1,'#0000');ctx.fillStyle=sh;ctx.fillRect(-180,-180,360,360);ctx.restore()}for(const j of helpers.joints(g))renderer.joint(ctx,j);window.__FNAF_ENDO?.draw?.(ctx,g);for(const l of helpers.sprites(g,s.images)){ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.a);ctx.drawImage(s.images[l.key],...l.rect,-l.w/2,-l.h/2,l.w,l.h);ctx.restore()}renderer.effects(ctx,g);ctx.restore()}catch(e){console.warn('[multi draw]',e)}}}
 bindEnv(){this.off=this.env.onChange?.(e=>{if(e.locked||e.reason!=='trigger')return;if(e.id==='garage')this.openGarage();if(e.id==='workshop')this.openWorkshop()})}
 modalShell(title,icon=''){this.closeModal();const wrap=document.createElement('div');wrap.className='env197-modal';wrap.innerHTML=`<div class="env197-box"><div class="env197-head"><div class="env197-title-wrap">${icon?`<span class="env197-title-icon">${icon}</span>`:''}<div class="env197-title">${title}</div></div><button class="env197-close" data-close aria-label="${T('close')}">×</button></div><div class="env197-body" data-body></div></div>`;wrap.addEventListener('pointerdown',e=>e.stopPropagation());wrap.addEventListener('click',e=>{e.stopPropagation();if(e.target===wrap||e.target.closest('[data-close]'))this.closeModal()});document.body.appendChild(wrap);this.modal=wrap;window.__FNAF_ENV_MODAL_OPEN=true;return wrap.querySelector('[data-body]')}
 closeModal(){this.modal?.remove();this.modal=null;window.__FNAF_ENV_MODAL_OPEN=false}
 options(selected,allowEmpty=false,includeCustom=true){const anim=window.__FNAF_ANIM,meta=anim?.meta||{};let h=allowEmpty?`<option value="">${T('empty')}</option>`:'';for(const id of anim?.list?.()||[])h+=`<option value="${id}" ${selected===id?'selected':''}>${meta[id]?.label||id}</option>`;if(includeCustom)for(const p of this.presets)h+=`<option value="custom:${p.id}" ${selected===`custom:${p.id}`?'selected':''}>★ ${p.name||T('preset')}</option>`;return h}
 garageEntries(slotIndex){const ids=window.__FNAF_ANIM?.list?.()||['freddy'];const arr=[];if(slotIndex>0)arr.push({id:'',label:T('empty'),thumb:null,empty:true});for(const id of ids)arr.push({id,label:LABEL197(id),thumb:FACE197(id)});for(const p of this.presets){const donor=p.parts?.head||p.parts?.torso||'freddy';arr.push({id:`custom:${p.id}`,label:`★ ${p.name||T('preset')}`,thumb:FACE197(donor),preset:true})}return arr}
 garageCard(entry,kind='current'){if(!entry||entry.empty)return `<div class="garage-face ${kind} empty"><span>${T('empty')}</span></div>`;return `<div class="garage-face ${kind} ${entry.preset?'preset':''}"><div class="garage-face-media"><img src="${entry.thumb}" alt="${ESC197(entry.label)}" draggable="false"></div><div class="garage-face-name">${ESC197(entry.label)}</div></div>`}
 workshopChoiceCard(id,label){return `<div class="workshop-choice-card"><div class="workshop-choice-media"><img src="${FACE197(id)}" alt="${ESC197(label)}" draggable="false"></div><div class="workshop-choice-name">${ESC197(label)}</div></div>`}
 openGarage(){const body=this.modalShell(T('garage'),'◉ ◉ ◉'),r=[...this.roster];const entries=[0,1,2].map(i=>this.garageEntries(i));
  const findIndex=(i,val)=>Math.max(0,entries[i].findIndex(x=>String(x.id||'')===String(val||'')));
  const state=[findIndex(0,r[0]),findIndex(1,r[1]),findIndex(2,r[2])];
  const slotHtml=i=>{const list=entries[i],idx=((state[i]%list.length)+list.length)%list.length;const cur=list[idx],prev=list[(idx-1+list.length)%list.length],next=list[(idx+1)%list.length];r[i]=cur.id||null;return `<section class="garage-slot" data-gslot="${i}"><div class="garage-slot-title">${T('slot')} ${i+1}</div><button class="garage-step up" data-gstep="${i}" data-dir="-1" aria-label="up">▲</button><div class="garage-wheel">${this.garageCard(prev,'side')}<div class="garage-wheel-current">${this.garageCard(cur,'current')}</div>${this.garageCard(next,'side')}</div><button class="garage-step down" data-gstep="${i}" data-dir="1" aria-label="down">▼</button></section>`};
  body.innerHTML=`<div class="env197-garage"><div class="env197-garage-grid">${[0,1,2].map(slotHtml).join('')}</div><div class="env197-actions"><button class="env197-apply" data-apply>${T('apply')}</button></div></div>`;
  const rerender=i=>{const host=body.querySelector(`[data-gslot="${i}"]`);if(host)host.outerHTML=slotHtml(i);bindSteps()};
  const bindSteps=()=>body.querySelectorAll('[data-gstep]').forEach(b=>b.onclick=()=>{const i=+b.dataset.gstep,dir=+b.dataset.dir,list=entries[i];state[i]=(state[i]+dir+list.length)%list.length;rerender(i)});
  bindSteps();
  body.querySelector('[data-apply]').onclick=async()=>{const b=body.querySelector('[data-apply]');b.disabled=true;await this.applyRoster(r);this.closeModal()}}
 openWorkshop(){
  const body=this.modalShell(T('workshop'),'⚙');
  const anim=window.__FNAF_ANIM,ids=anim?.list?.()||['freddy'];
  const labels=Object.fromEntries(ids.map(id=>[id,LABEL197(id)]));
  const base=anim?.getCurrent?.()||'freddy';
  const order=Object.keys(GROUPS);
  const parts={head:base,torso:base,armL:base,armR:base,legL:base,legR:base};
  let active='head',paintToken=0;
  // An independent, unstepped rig is used for preview; it never touches the active physics world.
  let previewGame=null;
  try{previewGame=new this.main.constructor({profile:{},stats:this.main.stats});anim?.configureGame?.(previewGame,base,{reset:true})}
  catch(error){console.warn('[workshop] preview rig unavailable',error)}
  const indexOf=id=>Math.max(0,ids.indexOf(id));
  const shiftPart=(part,dir)=>{let n=indexOf(parts[part]);n=(n+dir+ids.length)%ids.length;parts[part]=ids[n];render()};
  const previewNode=part=>`<button class="workshop-hotspot ${part} ${active===part?'active':''}" data-node="${part}" title="${T(part)}" aria-label="${T(part)}"><span>${T(part)}</span></button>`;
  const partRow=part=>`<div class="workshop-row ${active===part?'active':''}" data-row="${part}"><button class="workshop-arrow" data-part="${part}" data-dir="-1" aria-label="previous">‹</button><div class="workshop-choice">${this.workshopChoiceCard(parts[part],labels[parts[part]])}</div><button class="workshop-arrow" data-part="${part}" data-dir="1" aria-label="next">›</button></div>`;
  const paint=async()=>{
    const id=++paintToken,canvas=body.querySelector('.workshop-live-canvas');if(!canvas)return;
    const ctx=canvas.getContext('2d');
    const msg=body.querySelector('[data-preview-status]');if(msg)msg.textContent=({ru:'Собираем предпросмотр…',en:'Building preview…',tr:'Önizleme hazırlanıyor…'}[lang()]||'Loading…');
    let assets;
    try{assets=await this.mixedAssetsFor({parts:{...parts}})}
    catch(error){console.warn('[workshop] mixed preview assets',error);if(id===paintToken&&msg)msg.textContent='';return}
    if(id!==paintToken||!canvas.isConnected||!previewGame)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.translate(canvas.width/2,19);
    ctx.scale(.78,.78);
    ctx.translate(-960,-240);
    try{
      const sprites=window.__FNAF_RENDER_HELPERS?.sprites?.(previewGame,assets)||[];
      for(const sp of sprites){const img=assets[sp.key];if(!img||!(img.naturalWidth||img.width))continue;
       ctx.save();ctx.translate(sp.x,sp.y);ctx.rotate(sp.a);ctx.drawImage(img,...sp.rect,-sp.w/2,-sp.h/2,sp.w,sp.h);ctx.restore();}
    }catch(error){console.warn('[workshop] preview draw error',error)}
    ctx.restore();if(msg)msg.textContent='';
  };
  const render=()=>{
   body.innerHTML=`<div class="env197-workshop"><div class="workshop-preview"><div class="workshop-preview-title">${T('workshop')}</div><div class="workshop-silhouette live"><canvas class="workshop-live-canvas" width="550" height="640"></canvas>${order.map(previewNode).join('')}<div class="workshop-loading" data-preview-status></div></div><div class="workshop-preview-hint">${({ru:'Нажмите на часть тела, чтобы изменить её',en:'Tap a body part to change it',tr:'Değiştirmek için bir parçaya dokunun'}[lang()])}</div></div><div class="workshop-controls"><div class="workshop-controls-head">${order.map(part=>`<button class="workshop-tab ${active===part?'active':''}" data-set-active="${part}">${T(part)}</button>`).join('')}</div><div class="workshop-rows">${order.map(partRow).join('')}</div><div class="env197-actions"><button class="env197-apply" data-save>${T('save')}</button></div><div class="workshop-msg" data-msg></div></div></div>`;
   body.querySelectorAll('[data-set-active]').forEach(b=>b.onclick=()=>{active=b.dataset.setActive;render()});
   body.querySelectorAll('[data-node]').forEach(b=>b.onclick=()=>{active=b.dataset.node;render()});
   body.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>{active=b.dataset.row;render()});
   body.querySelectorAll('[data-part]').forEach(b=>b.onclick=e=>{e.stopPropagation();shiftPart(b.dataset.part,+b.dataset.dir)});
   body.querySelector('[data-save]').onclick=()=>{const id=Date.now().toString(36),p={id,name:`${T('preset')} ${this.presets.length+1}`,parts:{...parts},created:Date.now()};this.presets.push(p);this.presets=this.presets.slice(-5);this.savePresets();body.querySelector('[data-msg]').textContent=`✓ ${T('saved')}`;setTimeout(()=>this.closeModal(),520)};
   paint();
  };
  render();
 }
}

class Part2Gameplay197{
 constructor(main,env,time,multi){this.main=main;this.env=env;this.time=time;this.multi=multi;this.pendulum=null;this.pendulumCooldown=0;this.pendDir=1;this.t=0;this.off=env.onChange?.(e=>this.onEnv(e));this.paintOff=env.addPainter?.((c,n)=>this.paint(c,n));this.patchEnvironment196()}
 st(id){return this.env.state?.[id]||{locked:true,value:0}}
 onEnv(e){if(e.id==='slow')this.time.sync();/* pendulum action moved to morningstar weapon */}
 patchEnvironment196(){const c=window.__FNAF_ENV_GAMEPLAY_V196;if(!c)return;c.game=this.multi.facade;const self=this;c.nativeGravity=function(){return 1};c.applyGravity=function(level){level=clamp(level|0,0,3);this.prevGravity=level;const f=[1,.55,.22,.065][level];for(const g of self.multi.games()){const base=Number(g.profile?.gravityScale)||1;for(const b of Object.values(g.bodies||{}))try{b.setGravityScale(base*f);b.setAwake(true)}catch{}}};c.updateGravity=function(){const s=this.st('gravity'),level=s.locked?0:clamp(s.value|0,0,3);if(level!==this.prevGravity)this.applyGravity(level)};const singleLaunch=c.fireTrampoline.bind(c);
 c.fireTrampoline=function(){
   const prior=this.game;let fired=false;
   // Different ragdolls have independent Planck worlds. Never aim their
   // launch through the combined facade, which does not expose fixture APIs.
   for(const g of self.multi.games()){
     this.game=g;
     try{fired=singleLaunch()||fired}catch(e){console.warn('[Spring Stage20]',e)}
   }
   this.game=prior;
   return fired;
 };}
 allBodies(){const a=[];for(const g of this.multi.games())for(const [id,b] of Object.entries(g.bodies||{}))a.push({g,id,b});return a}
 update(dt){this.t+=dt;this.pendulumCooldown=Math.max(0,this.pendulumCooldown-dt);this.updatePendulum(dt)}
 firePendulum(){if(this.pendulum||this.pendulumCooldown>0)return false;this.pendDir*=-1;this.pendulum={t:0,dur:1.22,dir:this.pendDir,hit:new WeakSet,prev:null};this.pendulumCooldown=3.2;this.env.scheduleRender?.();return true}
 pendPos(o){const u=clamp(o.t/o.dur,0,1),dir=o.dir,x=dir>0?(-130+2180*u):(2050-2180*u),arc=Math.sin(u*Math.PI),y=425+310*arc;return{x,y}}
 segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;if(l<1)return Math.hypot(px-ax,py-ay);const t=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1),x=ax+dx*t,y=ay+dy*t;return Math.hypot(px-x,py-y)}
 updatePendulum(dt){const o=this.pendulum;if(!o)return;o.t+=dt;const p=this.pendPos(o),prev=o.prev||p;o.prev=p;const pinned=window.__FNAF_ENV_GAMEPLAY_V196?.pin?.body?.__raw||window.__FNAF_ENV_GAMEPLAY_V196?.pin?.body;for(const e of this.allBodies()){if(e.b===pinned)continue;if(o.hit.has(e.b))continue;let q;try{const z=e.b.getWorldCenter();q={x:z.x*100,y:z.y*100}}catch{continue}if(this.segDist(q.x,q.y,prev.x,prev.y,p.x,p.y)>82)continue;o.hit.add(e.b);try{const m=Math.max(.1,e.b.getMass()),vx=(p.x-prev.x)/Math.max(.005,dt)/100,vy=(p.y-prev.y)/Math.max(.005,dt)/100,L=Math.max(.2,Math.hypot(vx,vy));e.b.applyLinearImpulse({x:vx/L*m*10.8,y:(vy/L-0.15)*m*8.8},e.b.getWorldCenter(),true);e.g.hit?.(e.id,8.5,q.x,q.y,{noImpulse:true,speed:15,weapon:'pendulum'})}catch{}this.main.shake=Math.max(this.main.shake||0,10)}if(o.t>=o.dur){this.pendulum=null;this.env.scheduleRender?.()}else this.env.scheduleRender?.()}
 paint(c){if(this.pendulum)this.paintPendulum(c)}
 paintPendulum(c){const o=this.pendulum,p=this.pendPos(o),top={x:o.dir>0?120:1800,y:45};c.save();// Linked steel chain: each oval is oriented along the actual moving cable.
    const ddx=p.x-top.x,ddy=p.y-top.y,length=Math.hypot(ddx,ddy),a=Math.atan2(ddy,ddx);
    c.save();c.translate(top.x,top.y);c.rotate(a);c.strokeStyle='#17191b';c.lineWidth=11;c.beginPath();c.moveTo(0,0);c.lineTo(length,0);c.stroke();
    const links=Math.max(1,Math.floor(length/23));for(let i=0;i<links;i++){const xx=(i+.5)*length/links;c.beginPath();c.ellipse(xx,0,14,7.1,0,0,TAU);c.strokeStyle=i%2?'#777979':'#94928a';c.lineWidth=4;c.stroke();c.beginPath();c.ellipse(xx,0,11,4,0,0,TAU);c.strokeStyle='#2c2e30';c.lineWidth=2;c.stroke()}c.restore();c.translate(p.x,p.y);c.rotate(o.t*8*o.dir);const steel=c.createRadialGradient(-23,-27,3,0,0,72);steel.addColorStop(0,'#85847a');steel.addColorStop(.32,'#484b4c');steel.addColorStop(.76,'#25292d');steel.addColorStop(1,'#121518');c.fillStyle=steel;c.strokeStyle='#9d9788';c.lineWidth=5;c.beginPath();c.arc(0,0,68,0,TAU);c.fill();c.stroke();for(let i=0;i<12;i++){c.rotate(TAU/12);c.fillStyle=i%2?'#a2a095':'#858780';c.beginPath();c.moveTo(58,-9);c.lineTo(99,0);c.lineTo(58,9);c.closePath();c.fill()}c.restore()}
}

function patchMainLoop(main,time,multi,part2){const old=main.update.bind(main);main.update=function(dt){time.tick(performance.now());const r=old(dt);part2.update(Math.max(0,Math.min(.05,dt*time.factor)));return r}}
async function boot(){const main=window.__FNAF_GAME,renderer=window.__FNAF_RENDERER,env=window.__FNAF_ENV_V195,anim=window.__FNAF_ANIM;if(!main||!renderer||!env||!anim?.configureGame||!window.__FNAF_RENDER_HELPERS||!window.__FNAF_LIMB_CLASS_V127||!window.__FNAF_ENV_GAMEPLAY_V196){setTimeout(boot,60);return}if(window.__FNAF_ENV_GAMEPLAY_V197)return;const time=new GameTime197(env);window.__FNAF_TIME_V197=time;const multi=new MultiManager197(main,renderer,env,time),part2=new Part2Gameplay197(main,env,time,multi);patchMainLoop(main,time,multi,part2);window.__FNAF_ENV_GAMEPLAY_V197={version:'1.99.0',time,multi,part2};document.documentElement.dataset.environmentGameplayPart2='v199';console.info('[FNAF v1.99] game-time weapon RAF clocks + environment features ready')}
boot().catch(e=>console.error('[FNAF v1.97.2]',e));
})();

;
