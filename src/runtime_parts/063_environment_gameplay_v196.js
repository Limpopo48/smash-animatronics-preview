// environment_gameplay_v196.js
(()=>{
'use strict';
/* FNAF v1.96.1 — first five environment gameplay modules, re-audited.
 * UI stays in environment_v195.js; this file owns only gameplay/physics + lightweight VFX. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TAU=Math.PI*2;
const MAGNET={x:962,y:306,r:530};
const VACUUM={x:962,y:207,r:940,hold:155};
const PAD={x:960,y:956,w:300,h:52};
const GRAVITY=[1,.55,.22,.065];
const ACTIVE_IDS=new Set(['magnet','gravity','trampoline','disco','vacuum']);
class EnvironmentGameplay196{
  constructor(game,env){
    this.game=game;this.env=env;this.pin=null;this.visualT=0;this.visualAcc=0;this.padKick=0;this.springElapsed=9;this.launchFlight=null;this.launchFlights=[];this.flightWorld=null;this.discoPhase=0;this.discoBeat=0;this.discoBeatIndex=0;this.discoPulse=0;this.rotor=0;this.prevGravity=0;this.discoAudio=null;this.discoAudioReady=false;this.discoPattern=[[1,-.62,-.75],[1,.62,-.75],[1,-.78,-.25],[1,.78,-.25],[1.35,0,-1]];
    this.unsubscribe=env.onChange?.(e=>this.onEnv(e));
    this.removePainter=env.addPainter?.((ctx,now)=>this.paint(ctx,now));
    this.patchReset();this.patchLunar();this.patchUpdate();this.installFlightContacts();
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stopTransientAudio()});
    window.addEventListener('pagehide',()=>this.stopTransientAudio());
  }
  st(id){return this.env.state?.[id]||{locked:true,value:0}}
  enabled(id){const s=this.st(id);return !s.locked&&!!s.value}
  onEnv(e){if(!ACTIVE_IDS.has(e.id))return;
    if(e.id==='magnet'&&(!e.value||e.locked))this.releasePin();
    if(e.id==='gravity'){try{window.__FNAF_GRAVITY_V188?.cancel?.()}catch{};this.applyGravity(e.locked?0:(e.value||0))}
    if(e.id==='trampoline'&&e.reason==='trigger'&&!e.locked)this.fireTrampoline();
    if(e.id==='disco'){if(!e.locked&&e.value){this.discoBeat=0;this.discoBeatIndex=0;this.discoPulse=0;this.discoLastBeat=-1;this.discoReconnectAt=0;this.discoMusic=window.__FNAF_AUDIO_V191?.startLoop?.('discoMusic',{volume:.94})}else{this.discoBeat=0;this.discoPulse=0;this.stopTransientAudio();window.__FNAF_AUDIO_V191?.stopLoop?.('discoMusic');this.discoMusic=null}}
    if(e.id==='vacuum'&&(!e.value||e.locked))this.rotor*=.5;
    this.env.scheduleRender?.();
  }
  patchReset(){
    if(this.game.__env196Reset)return;this.game.__env196Reset=true;
    const old=this.game.reset.bind(this.game);
    this.game.reset=(...a)=>{this.releasePin();this.cancelFlights();this.springElapsed=9;const r=old(...a);this.installFlightContacts();this.applyGravity(this.st('gravity').locked?0:this.st('gravity').value||0);return r};
  }
  patchLunar(){
    const g=window.__FNAF_GRAVITY_V188;if(!g||g.__env196Patched)return;
    g.__env196Patched=true;const old=g.activate.bind(g);
    g.activate=(...a)=>{const s=this.st('gravity');if(!s.locked&&s.value>0)return false;return old(...a)};
  }
  patchUpdate(){
    if(this.game.__env196Update)return;this.game.__env196Update=true;
    const old=this.game.update.bind(this.game);
    this.game.update=(dt)=>{this.update(Math.max(0,Math.min(.05,Number(dt)||0)));return old(dt)};
  }
  releasePin(){this.pin=null}
  bodyPos(body){try{const p=body.getWorldCenter();return{x:p.x*100,y:p.y*100}}catch{return null}}
  captureMagnet(){
    if(this.pin||this.game.drag)return;
    const bodies=this.game.bodies||{}, heads=Object.entries(bodies).filter(([id,b])=>b&&/^head(?:#\d+)?$/.test(id));
    let best=null,dist=MAGNET.r;
    // Hook by the head. Heavy rigs receive a constraint force proportional to the entire connected ragdoll mass.
    for(const [id,b] of heads){const p=this.bodyPos(b);if(!p)continue;const d=Math.hypot(p.x-MAGNET.x,p.y-MAGNET.y);if(d<dist){dist=d;best={id,body:b,slot:(id.match(/#\d+$/)||[''])[0]}}}
    if(!best)return;
    this.pin=best;try{best.body.setAwake(true)}catch{};window.__FNAF_AUDIO_V191?.play?.(Math.random()<.5?'magnet1':'magnet2',{group:'magnetCatch',rateLimit:.4,volume:.8});this.env.scheduleRender?.();
  }
  updateMagnet(dt){
    if(!this.enabled('magnet')){this.releasePin();return}
    if(this.pin&&this.game.drag){this.releasePin();return}
    this.captureMagnet();const p=this.pin;if(!p)return;
    if(this.game.bodies?.[p.id]!==p.body){this.releasePin();return}
    try{
      const c=p.body.getWorldCenter(),v=p.body.getLinearVelocity(),tx=MAGNET.x/100,ty=MAGNET.y/100;
      const dx=tx-c.x,dy=ty-c.y,headMass=Math.max(.08,p.body.getMass());
      // Separate slots have independent physics worlds. Include connected bodies from this slot only.
      const slot=p.slot||'',connected=Object.entries(this.game.bodies||{}).filter(([id])=>(id.match(/#\d+$/)||[''])[0]===slot);
      let totalMass=0;for(const [id,b] of connected){try{totalMass+=Math.max(0,b.getMass())}catch{}}
      totalMass=Math.max(headMass,Math.min(totalMass,headMass*22));
      const ax=clamp(dx*50-v.x*13,-20,20),ay=clamp(dy*50-v.y*13,-20,20);
      const massRatio=Math.min(22,totalMass/headMass);
      // Each limb's gravity pulls on the head. Scale the hook force by total rig mass, not just head mass.
      p.body.applyForceToCenter({x:ax*headMass*massRatio,y:(ay-11)*headMass*massRatio},true);
      p.body.setAwake(true);
      // Dampen pathological spin, allow natural dangling of the torso/limbs.
      p.body.setAngularVelocity(p.body.getAngularVelocity()*Math.exp(-dt*5));
      this.loosen();
    }catch{this.releasePin()}
  }
  nativeGravity(){const v=Number(window.__FNAF_PHYSICS_V171?.core?.profile?.gravityScale);return Number.isFinite(v)&&v>0?v:1}
  applyGravity(level){
    level=clamp(level|0,0,3);const f=GRAVITY[level],base=this.nativeGravity();this.prevGravity=level;
    for(const b of Object.values(this.game.bodies||{})){try{b.setGravityScale(base*f);b.setAwake(true)}catch{}}
    if(level>0)this.loosen();
    try{window.__FNAF_PHYSICS_V171?.core?.notifyExternal?.(.3)}catch{}
  }
  updateGravity(){
    const s=this.st('gravity'),level=s.locked?0:clamp(s.value|0,0,3),target=this.nativeGravity()*GRAVITY[level];
    if(level!==this.prevGravity)this.applyGravity(level);
    else {for(const b of Object.values(this.game.bodies||{})){try{if(Math.abs(b.getGravityScale()-target)>.001)b.setGravityScale(target)}catch{}}}
  }
  installFlightContacts(){
    // All versions of the physics facade expose body fixtures, but not all
    // expose world.on(). Use temporary fixture collision masks instead.
    this.flightWorld=window.__FNAF_MULTI?.main?.world||this.game.world;
  }
  restoreFlightFilters(flight){
    if(!flight)return;
    for(const item of flight.masks||[]){try{item.fixture.setFilterMaskBits(item.mask)}catch{}}
  }
  cancelFlights(){
    // Replace/rebuild of an animatronic's physics world must not retain live
    // bodies/fixtures from the previous world for the rest of the flight timer.
    for(const flight of this.launchFlights)this.restoreFlightFilters(flight);
    this.launchFlights=[];
    this.launchFlight=null;
    this.flightWorld=null;
  }
  fireTrampoline(){
    if(this.st('trampoline').locked)return false;
    if(this.launchFlights.some(f=>f.game===this.game&&f.elapsed<2.8))return false;
    const bodies=this.game.bodies||{},det=window.__FNAF_LIMBS_V127?.detached||new Set();
    const near=Object.entries(bodies).filter(([id,b])=>{const p=this.bodyPos(b);return p&&p.x>PAD.x-240&&p.x<PAD.x+240&&p.y>760&&p.y<1060});
    this.padKick=1;this.springElapsed=0;this.env.scheduleRender?.();
    if(!near.length)return false;
    // Select a single rig slot if there are several animatronics on screen.
    const slot=(near.find(([id])=>!det.has(id))||near[0])[0].match(/#\d+$/)?.[0]||'';
    const parts=new Set(Object.entries(bodies).filter(([id,b])=>(id.match(/#\d+$/)?.[0]||'')===slot&&b).map(([,b])=>b));
    if(!parts.size)return false;
    this.releasePin();
    for(const b of parts){try{
      const v=b.getLinearVelocity(),m=Math.max(.05,b.getMass());
      // All linked limbs receive the same takeoff velocity to protect joints.
      b.setLinearVelocity({x:v.x*.28,y:-26.5});b.setAwake(true);
      if(b===bodies['torso'+slot])b.applyAngularImpulse(m*.48,true);
    }catch{}}
    const masks=[];
    for(const b of parts)for(let f=b.getFixtureList?.();f;f=f.getNext?.()){
      try{const mask=f.getFilterMaskBits();masks.push({fixture:f,body:b,mask,restored:false});f.setFilterMaskBits(mask&~1)}catch{}
    }
    const flight={parts,game:this.game,world:this.game.world,elapsed:0,slot,masks};
    this.launchFlights.push(flight);this.launchFlight=flight;
    this.loosen();this.game.shake=Math.max(this.game.shake||0,10);
    try{window.__FNAF_PHYSICS_V171?.core?.notifyExternal?.(1.2)}catch{}
    this.env.scheduleRender?.();return true;
  }
  updateTrampoline(dt){
    this.springElapsed+=dt;
    this.launchFlights=this.launchFlights.filter(f=>this.updateFlight(f,dt));
    this.launchFlight=this.launchFlights[0]||null;
  }
  updateFlight(flight,dt){
    if(flight.world!==flight.game.world){this.restoreFlightFilters(flight);return false}
    flight.elapsed+=dt;
    for(const b of flight.parts){try{
      const p=b.getWorldCenter(),v=b.getLinearVelocity();
      if(flight.elapsed<.33&&p.y>-.5&&v.y>-25)b.setLinearVelocity({x:v.x*.95,y:-25});
      if(flight.elapsed>1.5&&p.y<2.0&&v.y<12)
        b.setLinearVelocity({x:v.x*.975,y:Math.min(13,v.y+36*dt)});
    }catch{}}
    for(const item of flight.masks||[])if(!item.restored){try{
      const p=item.body.getWorldCenter(),v=item.body.getLinearVelocity();
      if(flight.elapsed>.85&&p.y>2.7&&v.y>=0){item.fixture.setFilterMaskBits(item.mask);item.restored=true}
    }catch{item.restored=true}}
    if(flight.elapsed>4.2||(flight.elapsed>1.9&&[...flight.parts].every(b=>{try{return b.getWorldCenter().y>4.0}catch{return true}}))){
      this.restoreFlightFilters(flight);return false;
    }
    return true;
  }
  updateVacuum(dt){
    if(!this.enabled('vacuum'))return;this.rotor+=dt*10.5;
    const pinned=this.pin?.body;
    for(const b of Object.values(this.game.bodies||{})){
      if(!b||b===pinned)continue;try{
        const c=b.getWorldCenter(),px=c.x*100,py=c.y*100,dx=VACUUM.x-px,dy=VACUUM.y-py,d=Math.hypot(dx,dy);if(d>VACUUM.r||d<1)continue;
        const ux=dx/d,uy=dy/d,m=Math.max(.05,b.getMass()),v=b.getLinearVelocity(),fall=Math.pow(1-d/VACUUM.r,.72),acc=38+220*fall;
        let fx=ux*acc*m,fy=uy*acc*m;
        if(d<VACUUM.hold){const tx=VACUUM.x/100,ty=VACUUM.y/100;fx=((tx-c.x)*260-v.x*43)*m;fy=((ty-c.y)*260-v.y*43)*m}
        const fm=Math.hypot(fx,fy),cap=260*m;if(fm>cap){fx*=cap/fm;fy*=cap/fm}
        b.applyForceToCenter({x:fx,y:fy},true);b.setAwake(true);
      }catch{}
    }
    this.loosen();try{window.__FNAF_PHYSICS_V171?.core?.notifyExternal?.(.25)}catch{}
  }
  initAudio(){
    if(this.discoAudioReady)return this.discoAudio;this.discoAudioReady=true;
    try{const AC=window.AudioContext||window.webkitAudioContext;if(AC)this.discoAudio=new AC()}catch{}return this.discoAudio;
  }
  bass(strong=false){
    if(window.__FNAF_PLATFORM_PAUSED||document.hidden)return;const ac=this.initAudio();if(!ac)return;
    try{if(ac.state==='suspended')ac.resume();const now=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(strong?72:62,now);o.frequency.exponentialRampToValueAtTime(36,now+.16);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(strong?.075:.052,now+.012);g.gain.exponentialRampToValueAtTime(.0001,now+.19);o.connect(g).connect(GameSound.output(ac));o.start(now);o.stop(now+.21)}catch{}
  }
  stopTransientAudio(){try{if(this.discoAudio?.state==='running')this.discoAudio.suspend()}catch{}}
  discoImpulse(strength,ux,uy){
    const pinned=this.pin?.body;for(const b of Object.values(this.game.bodies||{})){if(!b||b===pinned)continue;try{const m=Math.max(.05,b.getMass()),j=strength*(.82+Math.min(.25,m*.02));b.applyLinearImpulse({x:ux*m*j,y:uy*m*j},b.getWorldCenter(),true);b.applyAngularImpulse(((Math.random()-.5)*.28)*m*strength,true)}catch{}}
    this.loosen();this.game.shake=Math.max(this.game.shake||0,3.4*strength);try{window.__FNAF_PHYSICS_V171?.core?.notifyExternal?.(.55)}catch{}
  }
  updateDisco(dt){
    if(!this.enabled('disco'))return;
    const audio=window.__FNAF_AUDIO_V191;
    if((!this.discoMusic||this.discoMusic.paused)&&performance.now()>=(this.discoReconnectAt||0)){this.discoMusic=audio?.startLoop?.('discoMusic',{volume:.94});this.discoReconnectAt=performance.now()+750}
    const track=this.discoMusic;
    this.discoPulse=Math.max(0,this.discoPulse-dt*2.8);
    // Match dance impulses to the supplied recording (~110 BPM, onset phase ~0.445 s).
    // Audio currentTime is authoritative, so slow motion or FPS drops cannot desync the beat.
    if(track&&!track.paused){
      const beat=Math.floor((track.currentTime-.445)/(60/110));
      if(beat>=0&&beat!==this.discoLastBeat){this.discoLastBeat=beat;const pat=this.discoPattern[Math.abs(beat)%this.discoPattern.length];this.discoPulse=1;this.discoImpulse(pat[0]*1.8,pat[1],pat[2]);this.env.scheduleRender?.()}
    }else{
      // Music unavailable (e.g. autoplay restriction): keep original procedural game feedback.
      const interval=60/128;this.discoBeat+=dt;
      while(this.discoBeat>=interval){this.discoBeat-=interval;const pat=this.discoPattern[this.discoBeatIndex++%this.discoPattern.length];this.discoPulse=1;this.discoImpulse(pat[0]*1.8,pat[1],pat[2]);this.env.scheduleRender?.()}
    }
  }
  loosen(){if(!this.game.dead){this.game.mode='loose';this.game.recovery=0;this.game.quiet=0;this.game.looseUntil=(this.game.time||0)+.5}}
  update(dt){
    this.visualT+=dt;this.updateTrampoline(dt);this.updateGravity();this.updateMagnet(dt);this.updateVacuum(dt);this.updateDisco(dt);this.padKick=Math.max(0,this.padKick-dt*5.3);this.discoPulse=Math.max(0,this.discoPulse-dt*1.4);
    this.visualAcc+=dt;if(this.visualAcc>=1/30&&(this.enabled('magnet')||this.enabled('vacuum')||this.enabled('disco')||this.springElapsed<.52)){this.visualAcc=0;this.env.scheduleRender?.()}
  }
  paint(ctx){
    this.paintTrampoline(ctx);if(this.enabled('vacuum'))this.paintVacuum(ctx);if(this.enabled('magnet'))this.paintMagnet(ctx);if(this.enabled('disco'))this.paintDisco(ctx);
  }
  paintMagnet(ctx){ctx.save();const pulse=.55+.45*Math.sin(this.visualT*5.2);const g=ctx.createRadialGradient(MAGNET.x,MAGNET.y,10,MAGNET.x,MAGNET.y,105);g.addColorStop(0,`rgba(255,184,75,${.15+.12*pulse})`);g.addColorStop(1,'rgba(255,120,20,0)');ctx.fillStyle=g;ctx.fillRect(MAGNET.x-110,MAGNET.y-90,220,180);if(this.pin){ctx.strokeStyle=`rgba(255,214,124,${.65+.25*pulse})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(MAGNET.x,MAGNET.y,18+4*pulse,0,TAU);ctx.stroke()}ctx.restore()}
  paintVacuum(ctx){ctx.save();ctx.translate(VACUUM.x,VACUUM.y);ctx.rotate(this.rotor);ctx.globalAlpha=.30;ctx.fillStyle='#24292b';for(let i=0;i<6;i++){ctx.rotate(TAU/6);ctx.beginPath();ctx.ellipse(0,-34,10,29,.35,0,TAU);ctx.fill()}ctx.globalAlpha=.24;ctx.strokeStyle='#b9c4c4';ctx.lineWidth=2;for(let r=58;r<=94;r+=18){ctx.beginPath();ctx.arc(0,0,r,-.25,1.25);ctx.stroke()}ctx.restore()}
  paintTrampoline(ctx){
    const t=this.springElapsed,locked=this.st('trampoline').locked;
    // Factory-style spring: compress, extend, and settle. No new UI artwork.
    const ease=x=>x*x*(3-2*x);
    let rise=0;
    if(t<.07)rise=-8*ease(t/.07);
    else if(t<.24)rise=-8+112*ease((t-.07)/.17);
    else if(t<.47)rise=104*(1-ease((t-.24)/.23));
    const top=PAD.y-rise;
    ctx.save();ctx.globalAlpha=locked?.54:1;
    {
      const bottom=PAD.y+55,left=PAD.x-36,right=PAD.x+36,coilTop=top+24;
      ctx.save();ctx.shadowColor='rgba(0,0,0,.65)';ctx.shadowBlur=9;
      ctx.strokeStyle='#101316';ctx.lineWidth=20;ctx.beginPath();ctx.moveTo(left,bottom);ctx.lineTo(right,coilTop);ctx.stroke();
      const turns=8;
      ctx.beginPath();
      for(let i=0;i<=turns*2;i++){
        const u=i/(turns*2),x=i%2?PAD.x+35:PAD.x-35,y=bottom+(coilTop-bottom)*u;
        i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      ctx.strokeStyle='#161a1e';ctx.lineWidth=17;ctx.lineJoin='round';ctx.stroke();
      ctx.strokeStyle='#b0b4b8';ctx.lineWidth=10;ctx.stroke();
      ctx.strokeStyle='#e1d5a9';ctx.lineWidth=2.5;ctx.stroke();ctx.restore();
      ctx.fillStyle='#25292d';ctx.strokeStyle='#080a0b';ctx.lineWidth=4;
      ctx.beginPath();ctx.roundRect(PAD.x-62,bottom-2,124,14,5);ctx.fill();ctx.stroke();
    }
    ctx.translate(PAD.x,top);
    ctx.shadowColor='rgba(0,0,0,.72)';ctx.shadowBlur=13;
    const g=ctx.createLinearGradient(0,-25,0,26);g.addColorStop(0,'#525559');g.addColorStop(.25,'#2b3034');g.addColorStop(.7,'#181c20');g.addColorStop(1,'#424950');
    ctx.fillStyle=g;ctx.strokeStyle='#080a0b';ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(-PAD.w/2,-26,PAD.w,52,10);ctx.fill();ctx.stroke();
    ctx.shadowBlur=0;ctx.save();ctx.beginPath();ctx.roundRect(-129,-17,258,34,3);ctx.clip();ctx.fillStyle='#b68424';
    for(let x=-127;x<=127;x+=39)ctx.fillRect(x,-17,19,34);
    ctx.restore();ctx.strokeStyle='rgba(219,205,161,.30)';ctx.lineWidth=1.5;ctx.strokeRect(-130,-18,260,36);
    ctx.fillStyle='#111418';for(const x of [-137,137])for(const y of [-17,17]){ctx.beginPath();ctx.arc(x,y,4,0,TAU);ctx.fill()}
    ctx.restore();
  }

  paintDisco(ctx){const p=this.discoPulse,t=this.visualT;ctx.save();ctx.globalCompositeOperation='screen';const colors=['rgba(244,78,190,.12)','rgba(61,154,255,.12)','rgba(255,197,65,.10)'];for(let i=0;i<3;i++){ctx.fillStyle=colors[i];ctx.beginPath();ctx.moveTo(960,125);const x=430+i*520+Math.sin(t*1.7+i)*110;ctx.lineTo(x,940);ctx.lineTo(x+120,940);ctx.closePath();ctx.fill()}ctx.restore();
    // speakers
    for(const x of [305,1420]){ctx.save();ctx.translate(x,760);const s=1+p*.08;ctx.scale(s,s);ctx.fillStyle='#17191b';ctx.strokeStyle='#555047';ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(-75,-120,150,240,16);ctx.fill();ctx.stroke();for(const y of [-56,55]){ctx.fillStyle='#080909';ctx.beginPath();ctx.arc(0,y,47,0,TAU);ctx.fill();ctx.strokeStyle=`rgba(232,169,59,${.25+.45*p})`;ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,y,35+p*8,0,TAU);ctx.stroke()}ctx.restore()}
    // disco ball
    ctx.save();ctx.translate(1115,170+Math.sin(t*1.2)*2);ctx.fillStyle='#9ea7aa';ctx.strokeStyle='#363b3d';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,42,0,TAU);ctx.fill();ctx.stroke();ctx.globalAlpha=.45;for(let yy=-28;yy<=28;yy+=14)for(let xx=-28;xx<=28;xx+=14)if(xx*xx+yy*yy<1200){ctx.fillStyle=((xx+yy)/14)%2?'#e9d58c':'#8aa6b8';ctx.fillRect(xx-5,yy-5,10,10)}ctx.restore()
  }
  snapshot(){return{magnet:{enabled:this.enabled('magnet'),pinned:this.pin?.id||null},gravity:{level:this.prevGravity,factor:GRAVITY[this.prevGravity]},trampoline:{kick:this.padKick},disco:{enabled:this.enabled('disco'),beat:this.discoBeatIndex},vacuum:{enabled:this.enabled('vacuum')}}}
}
function boot(){const game=window.__FNAF_GAME,env=window.__FNAF_ENV_V195;if(!game||!env?.onChange||!env?.addPainter){setTimeout(boot,50);return}if(window.__FNAF_ENV_GAMEPLAY_V196)return;const ctl=new EnvironmentGameplay196(game,env);window.__FNAF_ENV_GAMEPLAY_V196=ctl;document.documentElement.dataset.environmentGameplay='v199';console.info('[FNAF v1.99] magnetic capture and duct suction tuned to central fixtures')}
boot();
})();

;
