// weapons_v212.js
(()=>{'use strict';
/* v2.13 Three physics toys. Single game-clock update, one shared RAF, no timers
   per object, no new permanent Planck fixtures. IDs retained for existing saves. */
const W=1920,H=1080,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hub=window.__FNAF_WEAPON_HUB;
if(!hub){console.error('[v212] weapon hub missing');return}
const src={harpoon:'cable',cryo:'reboot',lunar:'bolt'};
try{window.__FNAF_IDLE_RISE_ENABLED=GameStore.getItem('fnaf-idle-rise')!=='off'}catch{window.__FNAF_IDLE_RISE_ENABLED=true}

const assets={};let canvas,ctx,ui,game,overlay,lastTime=0;
const modes={cryo:['ВСТАТЬ','ИДИ СЮДА','СБОЙ']};
const paused=()=>!!(window.__FNAF_PLATFORM_PAUSED||window.__FNAF_RUNTIME_PAUSED||document.hidden||ui?.modal||ui?.panel>.35);
function worlds(){const out=[{game,limbs:window.__FNAF_LIMBS_V127,slot:0}];for(const [i,e] of (window.__FNAF_MULTI?.extras||[]).entries())if(e?.game&&e.game!==game)out.push({game:e.game,limbs:e.limbs,slot:i+1});return out}
function point(b){const c=b?.getWorldCenter?.();return c?{x:c.x*100,y:c.y*100}:null}
function targetsAt(x,y,radius=92){let best=null,dMin=radius;for(const w of worlds())for(const [id,body] of Object.entries(w.game?.bodies||{})){const p=point(body);if(!p)continue;const d=Math.hypot(p.x-x,p.y-y);if(d<dMin){dMin=d;best={...w,id,body,x:p.x,y:p.y}}}return best}
function part(w,id){const b=w.game?.bodies?.[id];return b?{...w,id,body:b}:null}
function liveWorld(g){return !!g&&worlds().some(w=>w.game===g)}
function liveAnchor(a){return !!a&&(!a.body||(liveWorld(a.game)&&a.game.bodies?.[a.id]===a.body))}
function anchorAt(x,y){const t=targetsAt(x,y,98);if(!t)return {x,y,body:null,slot:-1};let local=null;try{local=t.body.getLocalPoint({x:x/100,y:y/100})}catch{};return{body:t.body,game:t.game,slot:t.slot,id:t.id,local,x,y}}
function position(a){if(!a.body)return{x:a.x,y:a.y};try{const q=a.local?a.body.getWorldPoint(a.local):a.body.getWorldCenter();return{x:q.x*100,y:q.y*100}}catch{return{x:a.x,y:a.y}}}
function impulse(anchor,ux,uy,magnitude){if(!anchor?.body)return;try{const b=anchor.body,m=Math.max(.12,b.getMass()),c=b.getWorldCenter(),limit=clamp(magnitude,0,4.2*m);b.applyLinearImpulse({x:ux*limit,y:uy*limit},c,true);b.setAwake?.(true)}catch{}}
function vibrate(f=155,g=.012,d=.045){try{if(window.__FNAF_SUPPRESS_WEAPON_SYNTH)return;const A=window.__FNAF_V212_AC||(window.__FNAF_V212_AC=new (window.AudioContext||window.webkitAudioContext)()),o=A.createOscillator(),v=A.createGain(),t=A.currentTime;o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(50,f*.58),t+d);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v);v.connect(GameSound.output(A));o.start(t);o.stop(t+d+.01)}catch{}}
function remap(ev){const r=canvas.getBoundingClientRect(),n=Math.min(r.width/W,r.height/H);return{x:(ev.clientX-r.left-(r.width-W*n)/2)/n,y:(ev.clientY-r.top-(r.height-H*n)/2)/n}}
class Toy{
 constructor(id){this.id=id;this.name=id;this.__v169PosePatched=true;this.selected=false;this.ready=false;this.images={weapon:null};this.aimX=650;this.aimY=540;this.held=false;this.pointerId=null;this.mode=0;this.flashes=[];this.pending=null;this.loadAttempts=0;this.loading=null}
 load(){
  const key=src[this.id];
  if(assets[key]?.naturalWidth){this.images.weapon=assets[key];this.ready=true;return Promise.resolve(this)}
  if(this.loading)return this.loading;
  if(this.loadAttempts>=5)return Promise.resolve(this);
  this.loadAttempts++;
  this.loading=new Promise(resolve=>{
    const im=new Image();let settled=false;
    const done=(ok)=>{if(settled)return;settled=true;if(ok&&im.naturalWidth){assets[key]=im;this.images.weapon=im;this.ready=true}else{this.ready=false;console.warn('[FNAF v2.14] sprite unavailable',key,this.loadAttempts)}this.loading=null;resolve(this)};
    im.onload=()=>done(true);im.onerror=()=>done(false);
    im.src='assets/weapons/v212/'+key+'.webp?v=214&try='+this.loadAttempts;
  });return this.loading;
 }
 active(){return this.selected&&!paused()}
 reset(){this.held=false;this.pointerId=null;this.flashes.length=0;this.pending=null;this.mode=0}
 modeChange(){this.mode=(this.mode+1)%modes[this.id].length;vibrate(430,.009,.05)}
 pose(){const direction=this.aimX>960?1:-1,px=clamp(this.aimX-direction*315,260,1630),py=clamp(580+(this.aimY-540)*.34,310,840);this.__stableFacing=direction;let a=clamp(Math.atan2(this.aimY-py,this.aimX-px)-(direction<0?Math.PI:0),-.42,.42);a=window.__FNAF_AIM?.angle(this,a,.42)??a;return{x:px,y:py,dir:direction,angle:a}}
 start(x,y){this.aimX=x;this.aimY=y;this.flashes.push({x,y,ttl:.22,life:.22})}
 end(){this.held=false}
 update(dt){this.flashes=this.flashes.filter(f=>(f.ttl-=dt)>0)}
 paint(c){if(!this.active()||!this.ready)return;const p=this.pose(),im=this.images.weapon,w=390,h=w*im.naturalHeight/im.naturalWidth;c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(-p.dir,1);c.drawImage(im,-w*.50,-h*.50,w,h);c.restore()}
 drawFx(c){for(const p of this.flashes){c.save();c.globalAlpha=clamp(p.ttl/p.life,0,1);c.strokeStyle='#e9c486';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,15+(1-p.ttl/p.life)*32,0,TAU);c.stroke();c.restore()}}
}
/* v2.16: phase-based joint-pose assistance; uses the existing motor constraints. */
function v216JointKind(d){const a=d?.a||'',b=d?.b||'';if(a==='pelvis'&&b==='torso')return'spine';if(a==='torso'&&b.startsWith('upperArm'))return'shoulder';if(a.startsWith('upperArm')&&b.startsWith('foreArm'))return'elbow';if(a==='pelvis'&&b.startsWith('thigh'))return'hip';if(a.startsWith('thigh')&&b.startsWith('shin'))return'knee';if(a.startsWith('shin')&&b.startsWith('foot'))return'ankle';return'other'}
function stageTarget(kind,side,phase,walk){
 const sign=side==='L'?1:-1;
 if(walk&&phase>3.0){const gait=Math.sin((phase-3)*7+(side==='L'?0:Math.PI));return {hip:.25*gait,knee:Math.abs(gait)*.38*sign,ankle:-.10*gait,shoulder:-.20*gait,elbow:.16*sign,spine:0}[kind]??0}
 if(phase<1.35)return {hip:.63*sign,knee:-.82*sign,ankle:.26*sign,shoulder:-.65*sign,elbow:.78*sign,spine:.23}[kind]??0;
 if(phase<2.85)return {hip:.38*sign,knee:-.57*sign,ankle:.15*sign,shoulder:-.48*sign,elbow:.38*sign,spine:.12}[kind]??0;
 const t=clamp((phase-2.85)/1.75,0,1);return ({hip:.35*sign,knee:-.55*sign,ankle:.14*sign,shoulder:-.28*sign,elbow:.36*sign,spine:.10}[kind]??0)*(1-t);
}
function v216ExtraAssist(p){if(p.core||p.behavior===2)return;const g=p.game;if(!g?.motors)return;
 for(const e of g.motors){const d=e?.definition,j=e?.joint;if(!d||!j)continue;const kind=v216JointKind(d),side=String(d.b).endsWith('L')?'L':'R';if(kind==='other')continue;
  try{const lo=Number.isFinite(d.lo)?d.lo:-1.3,hi=Number.isFinite(d.hi)?d.hi:1.3,target=clamp(stageTarget(kind,side,p.phase,p.behavior===1),lo+.015,hi-.015);
   const err=Math.atan2(Math.sin(target-j.getJointAngle()),Math.cos(target-j.getJointAngle()));j.setMotorSpeed(clamp(err*5.7,-3.7,3.7));j.setMaxMotorTorque((d.torque||20)*.7)
  }catch{}}
}
function installRebootMotors(core){if(!core||core.__v216JointAssist)return;core.__v216JointAssist=true;
 const active=core.activeJoints.bind(core),balance=core.balance.bind(core);
 core.activeJoints=function(strength=1,phase=1){const p=this.__v216Program;
  if(!p||p.time<=0||!liveWorld(p.game)||p.game.dead||window.__FNAF_LIMBS_V127?.missingLeg)return active(strength,phase);
  const det=window.__FNAF_LIMBS_V127?.detached||new Set(),gain=p.phase<1.35?.62:p.phase<2.85?.76:1.0;
  for(const e of p.game.motors||[]){const d=e?.definition,j=e?.joint;if(!d||!j||det.has(d.a)||det.has(d.b))continue;
   const kind=v216JointKind(d),side=String(d.b).endsWith('L')?'L':'R';
   if(kind==='other')continue;
   try{const lo=Number.isFinite(d.lo)?d.lo:-1.3,hi=Number.isFinite(d.hi)?d.hi:1.3;
     const desired=clamp(stageTarget(kind,side,p.phase,p.behavior===1),lo+.015,hi-.015);
     const err=Math.atan2(Math.sin(desired-j.getJointAngle()),Math.cos(desired-j.getJointAngle()));
     j.setMotorSpeed(clamp(err*6.6,-4.2,4.2));j.setMaxMotorTorque(Math.max(.3,(d.torque||20)*gain*strength*1.6));
   }catch{}}
 };
 core.balance=function(strength=1,phase=1,branch=0){const p=this.__v216Program;if(p&&p.time>0&&liveWorld(p.game)&&!p.game.dead){const factor=p.phase<1.3?.05:p.phase<2.85?.28:clamp(.4+(p.phase-2.85)*.35,.4,1);return balance(strength*factor,phase,branch)}return balance(strength,phase,branch)};
}
/* v2.14: targeted physics with observable effects; preserves the legacy save keys. */
class Reboot extends Toy{
 constructor(){super('cryo');this.programs=[];this.nextAim=null;this.status=''}
 modeChange(){super.modeChange();this.nextAim=null}
 reset(){super.reset();for(const p of this.programs){if(p.core?.__v216Program===p)p.core.__v216Program=null}this.programs=[];this.nextAim=null;this.status=''}
 start(x,y){
  if(this.mode===1&&this.nextAim){const q=this.nextAim;q.target={x:clamp(x,110,1810),y:clamp(y,180,925)};q.time=8;q.phase=0;q.behavior=1;this.programs=this.programs.filter(a=>{if(a.game===q.game&&a.core?.__v216Program===a)a.core.__v216Program=null;return a.game!==q.game});this.programs.push(q);this.nextAim=null;this.status='ДВИЖЕНИЕ ЗАПУЩЕНО';vibrate(420,.022,.13);super.start(x,y);return}
  const t=targetsAt(x,y,155);if(!t){this.nextAim=null;this.status='НАВЕДИТЕСЬ НА АНИМАТРОНИКА';super.start(x,y);return}
  const q={slot:t.slot,game:t.game,core:t.slot===0?window.__FNAF_PHYSICS_V171?.core:null,behavior:this.mode,time:this.mode===2?5:6,target:null,phase:0,requested:false};
  if(this.mode===1){this.nextAim=q;this.status='УКАЖИТЕ МЕСТО НАЗНАЧЕНИЯ'}else{this.programs=this.programs.filter(a=>{if(a.game===q.game&&a.core?.__v216Program===a)a.core.__v216Program=null;return a.game!==q.game});this.programs.push(q);this.status=this.mode===0?'ВОССТАНОВЛЕНИЕ':'СИСТЕМНЫЙ СБОЙ'}
  vibrate(500,.03,.11);super.start(x,y)
 }
 update(dt){super.update(dt);if(!this.selected)this.nextAim=null;if(this.nextAim&&!liveWorld(this.nextAim.game))this.nextAim=null;
  const active=[];for(const p of this.programs){if(!liveWorld(p.game)||p.time<=0){if(p.core?.__v216Program===p)p.core.__v216Program=null;continue}p.time-=dt;p.phase+=dt;active.push(p);const g=p.game;if(!g||g.dead||g.drag)continue;
   const torso=g.bodies?.torso||g.bodies?.pelvis,pelvis=g.bodies?.pelvis,head=g.bodies?.head;
   if(!p.core)v216ExtraAssist(p);
   if(p.behavior===0){
    if(p.core&&!p.requested){installRebootMotors(p.core);try{p.core.setState('RECOVERING');p.core.__v216Program=p;p.requested=true}catch{}}
    // Hands and bent legs lead the recovery. No impulses on the head.
    if(p.phase>=1.65&&p.phase<4.2&&pelvis){const m=pelvis.getMass(),up=clamp((p.phase-1.65)/1.1,0,1);impulse({body:pelvis},0,-1,m*clamp(up*4.1*dt,0,.11))}
    if(p.phase>4.8&&p.core?.__v216Program===p)p.core.__v216Program=null;
   }else if(p.behavior===1){
    if(!p.target)continue;
    if(p.core&&!p.requested){installRebootMotors(p.core);try{p.core.setState('RECOVERING');p.core.__v216Program=p;p.requested=true}catch{}}
    const center=point(pelvis||torso);if(!center)continue;
    // Complete the rise before attempting walking.
    if(p.phase<3){if(p.phase>1.7&&pelvis)impulse({body:pelvis},0,-1,pelvis.getMass()*clamp(2.7*dt,0,.09));continue}
    const dx=p.target.x-center.x,dy=p.target.y-center.y,speed=clamp(dx/95,-2.2,2.2);
    const drive=b=>{if(!b)return;const m=b.getMass(),vx=b.getLinearVelocity().x,dvx=clamp(speed-vx,-3.3,3.3);impulse({body:b},Math.sign(dvx),0,Math.abs(dvx)*m*clamp(3.0*dt,0,.12))};
    drive(pelvis);if(torso!==pelvis)drive(torso);
    if(Math.abs(dx)<32&&Math.abs(dy)<115)p.time=Math.min(p.time,.35);
   }else{
    // Strong, bounded electrical malfunction: real limb impulses and visible shudder.
    for(const [i,k] of ['head','upperArmL','upperArmR','foreArmL','foreArmR','thighL','thighR','shinL','shinR','pelvis'].entries()){
     const b=g.bodies?.[k];if(!b)continue;const a=Math.sin(p.phase*29+i*2.8),v=Math.cos(p.phase*23+i*1.3);
     impulse({body:b},a,v*.65,b.getMass()*clamp(14*dt,0,.32));try{b.applyAngularImpulse(a*b.getMass()*clamp(1.1*dt,0,.04),true)}catch{}
    }
    g.shake=Math.max(g.shake||0,1.5+Math.abs(Math.sin(p.phase*34))*2.2);
   }
  }this.programs=active;
 }
 drawFx(c){super.drawFx(c);
  if(!this.active())return;
  if(this.nextAim){const p=point(this.nextAim.game?.bodies?.head||this.nextAim.game?.bodies?.torso);if(p){c.save();c.strokeStyle='#75ffbe';c.setLineDash([10,6]);c.lineWidth=4;c.beginPath();c.moveTo(p.x,p.y-30);c.lineTo(this.aimX,this.aimY);c.stroke();c.setLineDash([]);c.strokeStyle='#b8ffdf';c.beginPath();c.arc(this.aimX,this.aimY,30,0,TAU);c.stroke();c.restore()}}
  for(const q of this.programs){const b=q.game?.bodies?.head||q.game?.bodies?.torso,v=point(b);if(!v)continue;c.save();const flicker=q.behavior===2?Math.sin(q.phase*33):Math.sin(q.phase*7);c.strokeStyle=q.behavior===2?'rgba(255,83,105,.9)':'rgba(90,255,145,.92)';c.lineWidth=4;c.beginPath();c.arc(v.x,v.y,58+Math.abs(flicker)*9,0,TAU);c.stroke();c.font='bold 24px Montserrat,Arial';c.fillStyle='#eeffda';c.textAlign='center';/* Legacy Reboot floating status removed */if(q.behavior===1&&q.target){c.setLineDash([8,8]);c.strokeStyle='#9dffce';c.beginPath();c.moveTo(v.x,v.y);c.lineTo(q.target.x,q.target.y);c.stroke()}c.restore()}
  /* Status text removed: visual response only. */
 }
}
class Cable extends Toy{
 constructor(){super('harpoon');this.ropes=[];this.removeHold=null;this.snapFx=[]}
 reset(){super.reset();this.ropes=[];this.removeHold=null;this.snapFx=[]}
 start(x,y){if(this.pending){const a=this.pending,b=anchorAt(x,y);this.pending=null;
   if(a.body&&b.body&&a.body===b.body)return;if(!a.body&&!b.body)return;
   const pa=position(a),pb=position(b),len=Math.hypot(pa.x-pb.x,pa.y-pb.y);
   if(len<42||len>1550)return;if(this.ropes.length>=8){vibrate(95,.025,.12);return}
   this.ropes.push({a,b,length:clamp(len*.50,52,1050),original:len,age:0,mode:1,stretch:len});
   vibrate(250,.033,.16);
  }else{this.pending=anchorAt(x,y);vibrate(630,.013,.08)}super.start(x,y)}
 update(dt){super.update(dt);if(!this.selected)this.pending=null;if(this.pending&&!liveAnchor(this.pending))this.pending=null;
   if(this.removeHold){const h=this.removeHold;if(!this.ropes.includes(h.rope)||!liveAnchor(h.rope.a)||!liveAnchor(h.rope.b)){this.removeHold=null}else{h.progress=clamp(h.progress+dt/.92,0,1);if(h.progress>=1){const a=position(h.rope.a),b=position(h.rope.b);this.snapFx.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,life:.33});this.ropes.splice(this.ropes.indexOf(h.rope),1);this.removeHold=null;vibrate(140,.03,.09)}}}
   this.snapFx=this.snapFx.filter(f=>(f.life-=dt)>0);
  const out=[];for(const r of this.ropes){if(!liveAnchor(r.a)||!liveAnchor(r.b))continue;
   const a=position(r.a),b=position(r.b),dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
   if(d>1650||!Number.isFinite(d))continue;
   r.age+=dt;r.length=Math.max(52,r.length-(r.mode===1?420:105)*dt);
   r.stretch=Math.max(0,d-r.length);if(r.stretch>1){const nx=dx/d,ny=dy/d;
    const va=r.a.body?.getLinearVelocity?.()||{x:0,y:0},vb=r.b.body?.getLinearVelocity?.()||{x:0,y:0};
    const radial=(vb.x-va.x)*nx+(vb.y-va.y)*ny;
    const tension=clamp((r.stretch/100)*(r.mode===1?14:10)+radial*1.5,0,56);
    const perFrame=clamp(tension*dt,0,r.mode===1?.62:.45);
    impulse(r.a,nx,ny,perFrame*(r.a.body?.getMass?.()||1));
    impulse(r.b,-nx,-ny,perFrame*(r.b.body?.getMass?.()||1));
   }out.push(r)
  }this.ropes=out
 }
 drawFx(c){super.drawFx(c);for(const r of this.ropes){if(!liveAnchor(r.a)||!liveAnchor(r.b))continue;const a=position(r.a),b=position(r.b),d=Math.hypot(a.x-b.x,a.y-b.y),taut=d>=r.length-4,mid=(a.x+b.x)/2,drop=taut?0:clamp((r.length-d)*.18,4,55);
   c.save();c.lineCap='round';c.strokeStyle='#1c2529';c.lineWidth=8;c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(mid,(a.y+b.y)/2+drop,b.x,b.y);c.stroke();c.strokeStyle=taut?'#ffce79':'#9baeb7';c.lineWidth=3;c.stroke();
   for(const q of [a,b]){c.fillStyle='#252a30';c.strokeStyle='#FF8800';c.lineWidth=3;c.beginPath();c.arc(q.x,q.y,10,0,TAU);c.fill();c.stroke()}c.restore()}
  if(this.removeHold){const h=this.removeHold,q=position(h.rope[h.end]);c.save();c.lineWidth=6;c.strokeStyle='rgba(255,136,0,.18)';c.beginPath();c.arc(q.x,q.y,24,0,TAU);c.stroke();c.strokeStyle='#FF8800';c.beginPath();c.arc(q.x,q.y,24,-Math.PI/2,-Math.PI/2+TAU*h.progress);c.stroke();c.restore()}
  for(const f of this.snapFx){c.save();c.globalAlpha=clamp(f.life/.33,0,1);c.strokeStyle='#FF8800';c.lineWidth=4;c.beginPath();c.arc(f.x,f.y,12+(1-f.life/.33)*46,0,TAU);c.stroke();c.restore()}
  if(this.pending&&this.selected){const a=position(this.pending);c.save();c.setLineDash([8,7]);c.strokeStyle='#ffbd64';c.lineWidth=3;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(this.aimX,this.aimY);c.stroke();c.restore()}
 }
}
class Bolt extends Toy{
 constructor(){super('lunar');this.progress=new WeakMap();this.focus=null;this.debris=[];this.message=''}
 // Tool body vibrates while the drill is engaged, without shifting the aim point.
 paint(c){
  if(!this.active()||!this.ready)return;
  const p=this.pose(),im=this.images.weapon,w=390,h=w*im.naturalHeight/im.naturalWidth;
  const drilling=!!(this.held&&this.focus);
  const t=performance.now()*.001;
  const dx=drilling?(Math.sin(t*129)*3.3+Math.sin(t*187)*1.2):0;
  const dy=drilling?Math.cos(t*163)*2.8:0;
  const twist=drilling?Math.sin(t*118)*.014:0;
  c.save();c.translate(p.x+dx,p.y+dy);c.rotate(p.angle+twist);c.scale(-p.dir,1);
  c.drawImage(im,-w*.50,-h*.50,w,h);
  if(drilling){c.globalCompositeOperation='screen';c.globalAlpha=.48;c.strokeStyle='#FF8800';c.lineWidth=3;
   c.beginPath();c.moveTo(w*.27,-h*.12);c.lineTo(w*.42+Math.sin(t*115)*5,-h*.12);c.stroke()}
  c.restore();
 }
 reset(){super.reset();this.progress=new WeakMap();this.focus=null;this.debris=[];this.message='';window.__FNAF_AUDIO_V216?.stop('drill')}
 jointAt(x,y,radius=128){let best=null,bestDist=radius;
  for(const w of worlds())for(const entry of w.game?.motors||[]){if(!entry.joint||!entry.definition)continue;let pt;try{pt=entry.joint.getAnchorA()}catch{continue};const px=pt.x*100,py=pt.y*100,d=Math.hypot(x-px,y-py);if(d<bestDist){best={...w,entry,x:px,y:py};bestDist=d}}return best
 }
 start(x,y){super.start(x,y);this.focus=this.jointAt(x,y);this.held=!!this.focus;this.message='';if(this.focus){vibrate(190,.025,.08);window.__FNAF_AUDIO_V216?.loop('drill',true)}}
 end(){this.held=false;this.focus=null;window.__FNAF_AUDIO_V216?.stop('drill')}
 update(dt){super.update(dt);if(!this.selected){this.held=false;this.focus=null;window.__FNAF_AUDIO_V216?.stop('drill')}if(this.held&&this.focus){const f=this.focus,j=f.entry,detail=j.definition;
   if(!liveWorld(f.game)||!f.game.motors.includes(j)){this.focus=null;this.held=false;window.__FNAF_AUDIO_V216?.stop('drill');return}
   const scale=/head|neck|pelvis|torso/.test(detail.b)?1.35:/thigh|upperArm/.test(detail.b)?1.10:/hand|foot/.test(detail.b)?.65:.86;
   const value=clamp((this.progress.get(j)||0)+dt/scale,0,1);this.progress.set(j,value);
   if(value>=1){const limbs=f.limbs||window.__FNAF_LIMBS_V127;let ok=false;
    try{if(limbs?.game===f.game)ok=!!limbs.sever?.(detail.b,j);else if(f.slot===0)ok=!!window.__FNAF_LIMBS_V127?.sever?.(detail.b,j)}catch(e){console.warn('[Bolt sever]',e)}
    if(ok){this.debris.push({x:f.x,y:f.y,vx:(Math.random()-.5)*100,vy:-120,life:3.5,spin:0});this.debris=this.debris.slice(-18);this.message='';vibrate(70,.04,.16)}else{this.message='';this.progress.delete(j)}
    this.held=false;this.focus=null;window.__FNAF_AUDIO_V216?.stop('drill');
   }
  }this.debris=this.debris.filter(o=>(o.life-=dt)>0);for(const p of this.debris){p.vy+=420*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.spin+=dt*8;if(p.y>1006)p.y=1006}
 }
 drawFx(c){super.drawFx(c);if(this.active()){
  // Pre-highlight actual physics joints BEFORE mouse-down; aim reticle snaps to nearest.
  const hovered=this.held?this.focus:this.jointAt(this.aimX,this.aimY,145);
  for(const w of worlds())for(const e of w.game?.motors||[]){if(!e.joint||!e.definition)continue;let pt;try{pt=e.joint.getAnchorA()}catch{continue};const x=pt.x*100,y=pt.y*100;c.save();c.strokeStyle='#FF8800';c.lineWidth=hovered?.entry===e?4:2.2;c.beginPath();c.arc(x,y,hovered?.entry===e?21:13,0,TAU);c.stroke();c.restore()}
  const x=hovered?.x??this.aimX,y=hovered?.y??this.aimY;c.save();c.strokeStyle='#FF8800';c.lineWidth=3;c.beginPath();c.arc(x,y,28,0,TAU);c.moveTo(x-46,y);c.lineTo(x-13,y);c.moveTo(x+13,y);c.lineTo(x+46,y);c.moveTo(x,y-46);c.lineTo(x,y-13);c.moveTo(x,y+13);c.lineTo(x,y+46);c.stroke();c.restore();
  /* Status text removed: visual response only. */
 }
 const f=this.focus;if(f){let pt;try{pt=f.entry.joint.getAnchorA()}catch{pt=null}if(pt){const x=pt.x*100,y=pt.y*100,v=this.progress.get(f.entry)||0;c.save();c.lineWidth=7;c.strokeStyle='#563a26';c.beginPath();c.arc(x,y,36,0,TAU);c.stroke();c.strokeStyle='#FF8800';c.beginPath();c.arc(x,y,36,-Math.PI/2,-Math.PI/2+TAU*v);c.stroke();c.restore()}}
 for(const p of this.debris){c.save();c.translate(p.x,p.y);c.rotate(p.spin);c.fillStyle='#c2cad0';c.fillRect(-4,-8,8,16);c.strokeStyle='#4b5154';c.lineWidth=2;c.beginPath();c.moveTo(-4,-4);c.lineTo(4,-4);c.moveTo(-4,2);c.lineTo(4,2);c.stroke();c.restore()}
 }
}
let reboot,cable,bolt;
function cableTipAt(x,y,radius=27){let best=null,dist=radius;for(const rope of cable?.ropes||[]){for(const end of ['a','b']){const p=position(rope[end]);const d=Math.hypot(p.x-x,p.y-y);if(d<dist){best={rope,end,progress:0};dist=d}}}return best}
function tipDown(ev){if(!cable||ev.button>0||ev.isPrimary===false||paused()||ui?.modal)return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const p=remap(ev);if(ui?.hit?.(p.x,p.y))return;const hit=cableTipAt(p.x,p.y);if(!hit)return;cable.removeHold=hit;cable.pointerHold=ev.pointerId;ev.preventDefault();ev.stopImmediatePropagation();try{canvas.setPointerCapture(ev.pointerId)}catch{}}
function tipMove(ev){if(cable?.pointerHold!==ev.pointerId||!cable.removeHold)return;const p=remap(ev),h=cable.removeHold,q=position(h.rope[h.end]);if(Math.hypot(p.x-q.x,p.y-q.y)>56){cable.removeHold=null;cable.pointerHold=null}else{ev.preventDefault();ev.stopImmediatePropagation()}}
function tipEnd(ev){if(cable?.pointerHold!==ev.pointerId)return;cable.pointerHold=null;cable.removeHold=null;ev.preventDefault();ev.stopImmediatePropagation()}
function buttonHit(p,sys){if(!p||!sys||sys.id!=='cryo')return null;if(p.x>=290&&p.x<=470&&p.y>=892&&p.y<=969)return'mode';if(p.x>=472&&p.x<=595&&p.y>=892&&p.y<=969)return'clear';return null}
function pointerDown(ev){const sys=[reboot,cable,bolt].find(s=>s?.selected);if(!sys||ev.button>0||ev.isPrimary===false||paused()||!sys.ready)return;const p=remap(ev);if(ui?.hit?.(p.x,p.y))return;
 const b=buttonHit(p,sys);if(b){if(b==='mode')sys.modeChange();if(b==='clear'){if(sys===cable){cable.ropes=[];cable.pending=null}else if(sys===reboot){reboot.programs=[];reboot.nextAim=null}}ev.preventDefault();ev.stopImmediatePropagation();return}
 window.__FNAF_V212_LAST_INTERACTION=game.time||0;sys.held=true;sys.pointerId=ev.pointerId;sys.start(p.x,p.y);ev.preventDefault();ev.stopImmediatePropagation();try{canvas.setPointerCapture(ev.pointerId)}catch{}
}
function pointerMove(ev){const sys=[reboot,cable,bolt].find(s=>s?.selected);if(!sys)return;const p=remap(ev);sys.aimX=p.x;sys.aimY=p.y; if(sys.held&&sys.pointerId===ev.pointerId){ev.stopImmediatePropagation();ev.preventDefault()}}
function pointerEnd(ev){for(const sys of [reboot,cable,bolt])if(sys?.pointerId===ev.pointerId){sys.end();sys.pointerId=null;ev.stopImmediatePropagation();ev.preventDefault()}}
function controls(c){const selected=[reboot,cable,bolt].find(s=>s?.active());if(!selected)return;
 const labels=modes[selected.id]||[];if(labels.length){c.save();c.fillStyle='rgba(29,22,18,.86)';c.strokeStyle='#c99043';c.lineWidth=2;c.beginPath();c.roundRect(290,892,180,77,13);c.fill();c.stroke();c.fillStyle='#f7c77c';c.textAlign='center';c.font='bold 19px Montserrat,Arial';c.fillText(labels[selected.mode],380,938);c.restore()}
 if(selected===reboot){c.save();c.fillStyle='rgba(29,22,18,.86)';c.strokeStyle='#c99043';c.lineWidth=2;c.beginPath();c.roundRect(472,892,123,77,13);c.fill();c.stroke();c.fillStyle='#eee';c.textAlign='center';c.font='bold 16px Montserrat,Arial';c.fillText('СБРОС',534,938);c.restore()}

  /* Legacy Reboot floating hint removed */
 
}
function draw(){if(!overlay)return;const w=overlay.width,h=overlay.height;c=ctx;if(ui?.modal||ui?.panel>.015)return;c.clearRect(0,0,w,h);const sc=Math.min(w/W,h/H);c.save();c.translate((w-W*sc)/2,(h-H*sc)/2);c.scale(sc,sc);c.beginPath();c.rect(0,0,W,H);c.clip();
 // Shared physical links stay visible even if player switches weapon.
 for(const s of [cable,reboot,bolt])s?.drawFx(c);
 for(const s of [reboot,cable,bolt])s?.paint(c);
 controls(c);c.restore()}
let c;
function frame(){if(!game)return;const now=game.time||0,dt=clamp(now-lastTime,0,.05);lastTime=now;
 if(dt>0&&!paused())for(const s of [reboot,cable,bolt])s.update(dt);
 try{draw()}catch(e){console.warn('[v212 draw]',e)}requestAnimationFrame(frame)}
function boot(){if(window.__FNAF_WEAPONS_V212)return;game=window.__FNAF_GAME;ui=window.__FNAF_UI;canvas=document.getElementById('game');if(!game||!ui||!canvas||!window.__FNAF_V194||!window.__FNAF_WEAPONS_V188_PREMIUM||!window.__FNAF_V133){setTimeout(boot,70);return}
 const root=document.createElement('canvas');overlay=root;root.id='weapon-v212-overlay';Object.assign(root.style,{position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:'9',pointerEvents:'none'});document.body.appendChild(root);ctx=root.getContext('2d');const resize=()=>{root.width=canvas.width||innerWidth;root.height=canvas.height||innerHeight};resize();addEventListener('resize',resize);
 reboot=new Reboot();cable=new Cable();bolt=new Bolt();const sys=[reboot,cable,bolt];
 const oldReset=game.reset.bind(game);game.reset=function(...args){sys.forEach(s=>s.reset());const result=oldReset(...args);lastTime=game.time||0;return result};
 for(const s of sys)hub.register(s.id,s);
 document.addEventListener('pointerdown',tipDown,true);document.addEventListener('pointermove',tipMove,true);document.addEventListener('pointerup',tipEnd,true);document.addEventListener('pointercancel',tipEnd,true);
 canvas.addEventListener('pointerdown',()=>{if(!ui?.modal&&ui?.panel<.35)window.__FNAF_V212_LAST_INTERACTION=game.time||0},true);canvas.addEventListener('pointerdown',pointerDown,true);canvas.addEventListener('pointermove',pointerMove,true);canvas.addEventListener('pointerup',pointerEnd,true);canvas.addEventListener('pointercancel',pointerEnd,true);canvas.addEventListener('lostpointercapture',pointerEnd,true);
 Promise.all(sys.map(s=>s.load())).then(()=>{if(!sys.every(s=>s.ready))console.warn('[FNAF v2.14] retryable sprites not fully loaded')});
 window.__FNAF_REBOOT_V212=reboot;window.__FNAF_CABLE_V212=cable;window.__FNAF_BOLT_V212=bolt;
 window.__FNAF_WEAPONS_V212={version:'2.14',reboot,cable,bolt,get ready(){return sys.every(s=>s.ready)},get ropeCount(){return cable.ropes.length},get programCount(){return reboot.programs.length}};
 const bindIdleToggle=()=>{const root=document.getElementById('fnaf-meta-root');if(!root){setTimeout(bindIdleToggle,250);return}root.addEventListener('click',ev=>{const b=ev.target?.closest?.('[data-idle-toggle]');if(!b)return;window.__FNAF_IDLE_RISE_ENABLED=!window.__FNAF_IDLE_RISE_ENABLED;try{GameStore.setItem('fnaf-idle-rise',window.__FNAF_IDLE_RISE_ENABLED?'on':'off')}catch{};b.textContent='Живые аниматроники: '+(window.__FNAF_IDLE_RISE_ENABLED?'ВКЛ':'ВЫКЛ')},true)};bindIdleToggle();
 lastTime=game.time||0;requestAnimationFrame(frame);document.documentElement.dataset.weaponsV212='ready';console.info('[FNAF v2.14] Reboot, Cable and Bolt systems ready')}
boot();
})();

;
