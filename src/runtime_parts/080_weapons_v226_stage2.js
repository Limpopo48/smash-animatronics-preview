// weapons_v226_stage2.js
(()=>{'use strict';
/* FNAF 2.26, stage 2. No new physics loop: existing Planck worlds retain control.
   Existing 55 IDs stay unchanged; these are distinct IDs appended to the shop. */
const W=1920,H=1080,TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
let game,hub,ui,canvas,overlay,ctx,lastTime=0,lastDraw=false;
const artwork={};const systems={};const paths={ufo:'ufo_body',laser:'laser_pen',head:'mace_head',mount:'mace_mount'};
const paused=()=>!!(document.hidden||window.__FNAF_PLATFORM_PAUSED||window.__FNAF_RUNTIME_PAUSED||ui?.modal||ui?.panel>.35);
function worlds(){const main=window.__FNAF_GAME,ex=window.__FNAF_MULTI?.extras||[];return [{game:main,slot:0,limbs:window.__FNAF_LIMBS_V127},...ex.filter(e=>e.game&&e.game!==main).map(e=>({game:e.game,slot:e.id??(ex.indexOf(e)+1),limbs:e.limbs}))]}
function physical(){const out=[];for(const w of worlds())for(const [id,b] of Object.entries(w.game?.bodies||{})){try{const p=b.getWorldCenter();out.push({...w,id,body:b,x:p.x*100,y:p.y*100})}catch{}}return out}
function target(x,y,r=260){let b=null,d=r;for(const t of physical()){const dd=dist(x,y,t.x,t.y);if(dd<d){b=t;d=dd}}return b}
function massImpulse(b,x,y){try{const m=Math.max(.1,b.getMass());b.applyLinearImpulse({x:m*x,y:m*y},b.getWorldCenter(),true);b.setAwake?.(true)}catch(e){console.warn('[226 impulse]',e)}}
function hit(t,dmg,x=t.x,y=t.y,weapon){try{t.game?.hit?.(t.id,dmg,x,y,{weapon,noImpulse:true,speed:12})}catch(e){console.warn('[226 hit]',e)}}
function map(ev){const rect=canvas.getBoundingClientRect(),s=Math.min(rect.width/W,rect.height/H)||1;return{x:(ev.clientX-rect.left-(rect.width-s*W)/2)/s,y:(ev.clientY-rect.top-(rect.height-s*H)/2)/s}}
function sprite(c,k,x,y,w,h,a=0){const i=artwork[k];if(!i?.naturalWidth)return;c.save();c.translate(x,y);c.rotate(a);c.drawImage(i,-w/2,-h/2,w,h);c.restore()}
function imageLoad(){return Promise.all(Object.entries(paths).map(([name,file])=>new Promise(resolve=>{const im=new Image;artwork[name]=im;im.onload=()=>resolve(true);im.onerror=()=>{console.warn('[226 stage2] missing '+file);resolve(false)};im.src='assets/weapons/v226/'+file+'.webp?v=2290'})))}
class Tool{constructor(id){this.id=id;this.selected=false;this.ready=true;this.cooldown=0;this.down=false;this.pointer=null;this.aimX=960;this.aimY=570;this.live=null;this.totalFires=0}onDown(x,y){this.aimX=x;this.aimY=y;this.down=true}onMove(x,y){this.aimX=x;this.aimY=y}onUp(){this.down=false}reset(){this.live=null;this.cooldown=0;this.down=false;this.pointer=null}update(dt){this.cooldown=Math.max(0,this.cooldown-dt)}draw(){} }

/* The new mace uses the original cabinet's swept impact geometry, but has a
   separate weapon controller. Mount + heavy head are sprites, rope is code. */
class Morningstar extends Tool{
 constructor(){super('morningstar');this.dir=-1;this.mount={x:960,y:46}}
 onDown(x,y){super.onDown(x,y);if(this.live||this.cooldown>0)return;this.dir*=-1;this.mount.x=960;this.live={t:0,duration:3.75,hit:new WeakSet(),old:null,dir:this.dir};this.cooldown=4.10;this.totalFires++}
 location(o){const f=clamp(o.t/o.duration,0,1),theta=o.dir*1.06*Math.cos(TAU*f),length=828;return{x:this.mount.x+Math.sin(theta)*length,y:this.mount.y+Math.cos(theta)*length}}
 update(dt){super.update(dt);if(!this.live||dt<=0)return;const o=this.live;o.t+=dt;const p=this.location(o),start=o.old||p;o.old=p;const sx=p.x-start.x,sy=p.y-start.y,len2=sx*sx+sy*sy;for(const t of physical()){if(o.hit.has(t.body))continue;const q= len2<1?0:clamp(((t.x-start.x)*sx+(t.y-start.y)*sy)/len2,0,1);if(o.t<.21||o.t>o.duration-.24||dist(t.x,t.y,start.x+sx*q,start.y+sy*q)>217)continue;o.hit.add(t.body);massImpulse(t.body,Math.sign(sx||1)*16.5,-7.5);hit(t,12,t.x,t.y,'morningstar');game.shake=Math.max(game.shake||0,7)}if(o.t>=o.duration)this.live=null}
 draw(c){const o=this.live;if(!o)return;const p=this.location(o),dx=p.x-this.mount.x,dy=p.y-this.mount.y,len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),fade=clamp(Math.min(o.t/.27,(o.duration-o.t)/.33),0,1);c.save();c.globalAlpha=fade;c.translate(this.mount.x,this.mount.y);c.rotate(angle);c.strokeStyle='#303137';c.lineWidth=10;c.beginPath();c.moveTo(0,0);c.lineTo(len,0);c.stroke();for(let i=10;i<len-10;i+=23){c.strokeStyle=i%46?'#abb2b7':'#778289';c.lineWidth=3;c.beginPath();c.ellipse(i,0,11,5,0,0,TAU);c.stroke()}c.restore();c.save();c.globalAlpha=fade;sprite(c,'mount',this.mount.x,this.mount.y,102,101);sprite(c,'head',p.x,p.y,418,418,o.t*3.2*o.dir);c.restore()}
}

/* Stage 11: cinematic UFO abduction. Move the WHOLE rig as a rigid translation;
   never destroy/reassign Planck joints (the old method lost socket anchors).
   Alien mutation is a visually obvious arm/leg-art substitution on existing bones. */
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
class UFO extends Tool{
 constructor(){super('ufo');this.transformations=new WeakMap;this.changed=new Set;this.serial=0}
 capture(g){const parts=[];let bottom=-Infinity;
  for(const b of Object.values(g?.bodies||{}))try{
   const p=b.getPosition(),v=b.getLinearVelocity();
   parts.push({b,x:p.x,y:p.y,a:b.getAngle(),vx:v.x,vy:v.y,va:b.getAngularVelocity?.()||0,
    gravity:b.getGravityScale?.()??1});bottom=Math.max(bottom,p.y*100);
  }catch{}return{parts,bottom};}
 onDown(x,y){super.onDown(x,y);if(this.cooldown>0||this.live)return;
  const t=target(x,y,460)||target(960,570,2500)||physical()[0];const g=t?.game||game;
  const scene=this.capture(g),head=g?.bodies?.head||t?.body,p=head?.getWorldCenter?.();
  this.live={world:g,slot:t?.slot??0,x:clamp(p?p.x*100:x,180,1740),y:155,clock:0,duration:4.35,
   pieces:scene.parts,offset:0,maxLift:-Math.max(960,scene.bottom+250),released:false,mutated:false,swapSucceeded:false};
  this.cooldown=5.6;this.totalFires++;
  for(const d of scene.parts)try{d.b.setGravityScale?.(0);d.b.setLinearVelocity({x:0,y:0});d.b.setAngularVelocity?.(0)}catch{}
 }
 restoreGravity(o,fall=false){if(!o||o.released)return;o.released=true;
  for(const d of o.pieces)try{d.b.setGravityScale?.(d.gravity);d.b.setLinearVelocity(fall?{x:d.vx*.18,y:Math.max(4.8,d.vy)}:{x:d.vx,y:d.vy});d.b.setAngularVelocity?.(fall?0:d.va);d.b.setAwake?.(true)}catch{}
 }
 flipRig(o){
  // Rotate all connected bones as one rigid assembly while off-screen;
  // local joint anchors remain valid because every body undergoes the same transform.
  const torso=o.world?.bodies?.torso;
  const d=o.pieces.find(e=>e.b===torso)||o.pieces[0];
  if(!d)return;
  const cx=d.x,cy=d.y;
  for(const part of o.pieces){part.x=2*cx-part.x;part.y=2*cy-part.y;part.a+=Math.PI}
  o.flipped=true;
 }
 restoreGame(g){const orig=this.transformations.get(g);if(orig){for(const [s,x] of orig){s.art=x.art;if(s.visual){s.visual.w=x.w;s.visual.h=x.h}}}this.transformations.delete(g);this.changed.delete(g)}
 mutate(g){if(!g?.rig?.specs?.length)return false;if(this.changed.has(g))this.restoreGame(g);
  const specs=Object.fromEntries(g.rig.specs.map(s=>[s.id,s]));
  const originals=new Map(g.rig.specs.map(s=>[s,{art:s.art,w:s.visual?.w,h:s.visual?.h}]));
  const mode=this.serial++%3,sides=['L','R'];let n=0;
  for(const side of sides)for(const [arm,leg] of [['upperArm','thigh'],['foreArm','shin'],['hand','foot']]){
   const a=specs[arm+side],b=specs[leg+side];if(!a||!b)continue;
   [a.art,b.art]=[b.art,a.art];
   // Do NOT swap dimensions/anchors: the drawings remain centred on their
   // original bones. Joint motors and all original collision fixtures survive.
   n++;
  }
  if(!n)return false;this.transformations.set(g,originals);this.changed.add(g);return true;
 }
 update(dt){super.update(dt);const o=this.live;if(!o||dt<=0)return;
  if(!worlds().some(w=>w.game===o.world)){this.restoreGravity(o);this.live=null;return}
  o.clock+=dt;const f=clamp(o.clock/o.duration,0,1);
  if(!o.released){let shift;
   if(f<.44)shift=o.maxLift*smooth(f/.44);
   else if(f<.67)shift=o.maxLift;
   else shift=o.maxLift+(-380-o.maxLift)*smooth((f-.67)/.13);
   o.offset=shift;
   for(const d of o.pieces)try{
    d.b.setTransform({x:d.x,y:d.y+shift/100},d.a);
    d.b.setLinearVelocity({x:0,y:0});d.b.setAngularVelocity?.(0);
   }catch(e){if(!o.warned){o.warned=true;console.warn('[UFO translate]',e)}}
   if(f>=.48&&!o.mutated){o.mutated=true;o.swapSucceeded=this.mutate(o.world);if(this.serial%2===1)this.flipRig(o);o.world.shake=Math.max(o.world.shake||0,5)}
   if(f>.34&&f<.71&&Math.floor(o.clock*9)%4===0)o.world.shake=Math.max(o.world.shake||0,2.2);
   if(f>=.80){this.restoreGravity(o,true);o.world.shake=Math.max(o.world.shake||0,7)}
  }
  if(f>=1){this.restoreGravity(o,true);this.live=null}
 }
 reset(){this.restoreGravity(this.live);super.reset();for(const g of [...this.changed])this.restoreGame(g)}
 draw(c){const o=this.live;if(!o)return;const f=o.clock/o.duration,sway=Math.sin(o.clock*3)*7;
  const beam=clamp(Math.min((f-.035)*10,1,(.43-f)*14),0,1);
  if(beam>0){c.save();c.globalAlpha=beam*.8;const grad=c.createLinearGradient(o.x,180,o.x,1000);grad.addColorStop(0,'rgba(175,255,235,.86)');grad.addColorStop(1,'rgba(45,240,165,.02)');c.fillStyle=grad;c.beginPath();c.moveTo(o.x-55,200);c.lineTo(o.x+55,200);c.lineTo(o.x+270,1030);c.lineTo(o.x-270,1030);c.fill();c.restore()}
  const shipY=f<.10?-290+430*smooth(f/.10):140-520*smooth((f-.19)/.29);
  if(shipY< -170)return;
  sprite(c,'ufo',o.x+sway,shipY,470,253);c.save();c.globalAlpha=.32;c.strokeStyle='#91ffe3';c.lineWidth=7;c.beginPath();c.ellipse(o.x+sway,shipY+78,180,30,0,0,TAU);c.stroke();c.restore();
 }
}

function halfPlane(poly,a,b,keepPositive){const result=[];const side=p=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],sp=side(p),sq=side(q),ip=keepPositive?sp>=-.00001:sp<=.00001,iq=keepPositive?sq>=-.00001:sq<=.00001;if(ip)result.push(p);if(ip!==iq){const d=sp/(sp-sq);result.push({x:p.x+(q.x-p.x)*d,y:p.y+(q.y-p.y)*d})}}return result}
function area(poly){let a=0;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];a+=p.x*q.y-q.x*p.y}return Math.abs(a)/2}
function circlePolygon(shape){
  const radius=shape?.m_radius,center=shape?.m_p||{x:0,y:0};
  if(!(radius>0))return null;
  // Planck supports convex octagons (up to 8 vertices per fixture).
  return Array.from({length:8},(_,i)=>({x:center.x+radius*Math.cos(i*TAU/8+Math.PI/8),y:center.y+radius*Math.sin(i*TAU/8+Math.PI/8)}));
}
function fixturePolygon(shape){return Array.isArray(shape?.m_vertices)&&shape.m_vertices.length>=3?shape.m_vertices:circlePolygon(shape)}
function pos(body){const p=body.getWorldCenter();return{x:p.x*100,y:p.y*100}}
/* Geometric cut of a Planck convex fixture. The artwork stays in the same
   local coordinate system as the original sprite, so a second cut of a free
   fragment does not shift its texture. All changes are reversible on Reset. */
function cutPolygon(t,a,b,renderer,part=null){
 const g=t.game,body=t.body,world=g?.world;if(!body||!world?.createDynamicBody||world?.isLocked?.())return null;
 let fixture=body.getFixtureList?.(),polygonFixture=null,fixtures=[];
 for(let f=fixture;f;f=f.getNext?.()){fixtures.push(f);const sh=f.getShape?.();if(fixturePolygon(sh))polygonFixture=f;}
 if(!polygonFixture)return null;const shape=polygonFixture.getShape(),spec=g?.rig?.specs?.find(e=>e.id===t.id);
 const sw=Number(spec?.w),sh=Number(spec?.h);const poly=fixtures.length>1&&sw>2&&sh>2? [{x:-sw/200,y:-sh/200},{x:sw/200,y:-sh/200},{x:sw/200,y:sh/200},{x:-sw/200,y:sh/200}]:fixturePolygon(shape);
 if(!Array.isArray(poly)||poly.length<3)return null;
 const A=body.getLocalPoint({x:a.x/100,y:a.y/100}),B=body.getLocalPoint({x:b.x/100,y:b.y/100});
 const verts=poly.map(v=>({x:v.x,y:v.y}));const left=halfPlane(verts,A,B,true),right=halfPlane(verts,A,B,false);
 if(left.length<3||right.length<3||left.length>8||right.length>8||area(left)<.0015||area(right)<.0015)return null;
 let tex,center,relative,w,h,s,visual=null,original=null;
 if(part){tex=part.sprite;center=part.center;relative=part.relative;w=part.w;h=part.h}
 else{
  if(!g?.rig?.specs)return null;
  const Spec=g.rig.specs.find(e=>e.id===t.id);
  const all=window.__FNAF_RENDER_HELPERS?.sprites?.(g,renderer?.images||{});s=all?.find(e=>e.id===t.id);
  const asset=renderer?.images?.[s?.key];if(!Spec||!s||!asset?.width||!s?.w||!s?.h)return null;
  w=Math.max(4,Math.round(s.w));h=Math.max(4,Math.round(s.h));
  tex=document.createElement('canvas');tex.width=w;tex.height=h;
  tex.getContext('2d').drawImage(asset,...s.rect,0,0,w,h);
  center=body.getLocalPoint({x:s.x/100,y:s.y/100});relative=s.a-body.getAngle();
  visual=Spec.visual;original={w:visual.w,h:visual.h};
 }
 // Convert the cut line from body-local metres to sprite-local pixels.
 const toPx=P=>{const dx=(P.x-center.x)*100,dy=(P.y-center.y)*100,co=Math.cos(relative),si=Math.sin(relative);
  return{x:w/2+dx*co+dy*si,y:h/2-dx*si+dy*co}};
 const pa=toPx(A),pb=toPx(B);
 function mask(positive){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');
  const clipping=halfPlane([{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}],pa,pb,positive);
  if(clipping.length>=3){c.beginPath();clipping.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.clip();c.drawImage(tex,0,0)}return cv}
 const Constructor=Array.isArray(shape?.m_vertices)?shape.constructor:g.ground?.getFixtureList?.()?.getShape?.()?.constructor;
 if(!Constructor)return null;let sh1,sh2,maskedA,maskedB;
 try{sh1=new Constructor;sh2=new Constructor;(sh1._set||sh1.set).call(sh1,left);(sh2._set||sh2.set).call(sh2,right);maskedA=mask(true);maskedB=mask(false)}catch{return null}
 const props={density:polygonFixture.getDensity?.()||1,friction:polygonFixture.getFriction?.()??.65,restitution:polygonFixture.getRestitution?.()??.05,
  isSensor:polygonFixture.isSensor?.()||false,filterGroupIndex:polygonFixture.getFilterGroupIndex?.()??-1,
  filterCategoryBits:polygonFixture.getFilterCategoryBits?.()??1,filterMaskBits:polygonFixture.getFilterMaskBits?.()??65535};
 const originals=fixtures.map(f=>({shape:f.getShape(),props:{density:f.getDensity?.()||1,friction:f.getFriction?.()??.65,restitution:f.getRestitution?.()??.05,isSensor:f.isSensor?.()||false,filterGroupIndex:f.getFilterGroupIndex?.()??-1,filterCategoryBits:f.getFilterCategoryBits?.()??1,filterMaskBits:f.getFilterMaskBits?.()??65535}}));
 let other,f2,f1;
 try{
  const p=body.getPosition();other=world.createDynamicBody({position:{x:p.x,y:p.y},angle:body.getAngle(),linearDamping:.25,angularDamping:.25,bullet:true});
  f2=other.createFixture(sh2,props);f1=body.createFixture(sh1,props);
  // Stage 5: finish every potentially failing setup step before removing the old fixture.
  const vel=body.getLinearVelocity();other.setLinearVelocity({x:vel.x,y:vel.y});other.setAngularVelocity(body.getAngularVelocity?.()||0);
  other.applyAngularImpulse((Math.random()-.5)*.12,true);
  for(const f of fixtures)body.destroyFixture(f); // Commit only after both half fixtures exist.
 }catch(e){try{if(f1)body.destroyFixture(f1)}catch{}try{if(other)world.destroyBody(other)}catch{}
  // Even a partial multi-fixture commit must not leave the limb without collision.
  if(body.getFixtureList?.()===null)for(const f of originals)try{body.createFixture(f.shape,f.props)}catch{}return null}
 if(visual){visual.w=.001;visual.h=.001}
 if(t.id==='head')g.__fnafSlicedHead=true; // Keep floating jaw sprites hidden while head halves are drawn independently.
 return{game:g,world,body,other,id:t.id,spriteA:maskedA,spriteB:maskedB,center,relative,w,h,visual,original,
  restore:part?null:{body,world,verts,props,originalFixtures:originals,visual,original,Constructor}};
}
function split(t,a,b,renderer){return cutPolygon(t,a,b,renderer)}
/* Stage 11: one touch gesture == one user-drawn cutting path. No auto-cut at
   90px, no fallback diagonal and no sticky sprite at the screen edge. */
function inPoly(pt,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
 const a=poly[i],b=poly[j];if((a.y>pt.y)!==(b.y>pt.y)&&pt.x<(b.x-a.x)*(pt.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside}
function segCross(a,b,c,d){const cross=(u,v)=>u.x*v.y-u.y*v.x;
 const r={x:b.x-a.x,y:b.y-a.y},s={x:d.x-c.x,y:d.y-c.y},den=cross(r,s);
 if(Math.abs(den)<1e-8)return false;const q={x:c.x-a.x,y:c.y-a.y};
 const t=cross(q,s)/den,u=cross(q,r)/den;return t>=0&&t<=1&&u>=0&&u<=1;}
function segmentTouches(t,a,b){try{
 const body=t.body,shape=body.getFixtureList()?.getShape(),sp=t.game?.rig?.specs?.find(s=>s.id===t.id);
 let poly=fixturePolygon(shape);
 if(body.getFixtureList()?.getNext?.()&&sp?.w&&sp?.h)poly=[{x:-sp.w/200,y:-sp.h/200},{x:sp.w/200,y:-sp.h/200},{x:sp.w/200,y:sp.h/200},{x:-sp.w/200,y:sp.h/200}];
 if(!poly?.length)return false;
 const A=body.getLocalPoint({x:a.x/100,y:a.y/100}),B=body.getLocalPoint({x:b.x/100,y:b.y/100});
 if(inPoly(A,poly)||inPoly(B,poly))return true;
 for(let i=0;i<poly.length;i++)if(segCross(A,B,poly[i],poly[(i+1)%poly.length]))return true;
 }catch{}return false;}
class LaserSlicer extends Tool{
 constructor(){super('laser_slicer');this.path=[];this.lines=[];this.fragments=[];this.restores=[];this.maxCuts=14;this.rejected=0}
 onDown(x,y){if(this.cooldown>0){this.down=false;return}super.onDown(x,y);this.path=[{x,y}]}
 onMove(x,y){super.onMove(x,y);if(this.down&&this.path.length){const p=this.path[this.path.length-1];if(dist(x,y,p.x,p.y)>=6){this.path.push({x,y});if(this.path.length>240)this.path.splice(1,1)}}}
 onUp(x,y){if(!this.down)return;this.down=false;
  if(!this.path.length)return;const end={x,y},last=this.path[this.path.length-1];if(dist(last.x,last.y,x,y)>1)this.path.push(end);
  const points=this.path;this.path=[];
  if(this.cooldown>0||this.fragments.length>=this.maxCuts)return;
  const length=points.slice(1).reduce((v,p,i)=>v+dist(p.x,p.y,points[i].x,points[i].y),0);
  if(length<28){this.lines.push({path:points,time:.22,failed:true});return}
  const candidates=physical().filter(t=>/^(head|upperArm|foreArm|thigh|shin|hand|foot|torso|pelvis)/.test(t.id)&&
   !this.fragments.some(f=>f.game===t.game&&f.id===t.id)).sort((a,b)=>Number(b.id.startsWith('head'))-Number(a.id.startsWith('head')));
  let cuts=0;const maxPerSwipe=9;
  for(const t of candidates){if(cuts>=maxPerSwipe||this.fragments.length>=this.maxCuts)break;
   let cut=null;for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];if(!segmentTouches(t,a,b))continue;
    cut=cutPolygon(t,a,b,window.__FNAF_RENDERER);if(cut)break;
   }
   if(!cut)continue;
   this.fragments.push(cut);if(cut.restore)this.restores.push(cut.restore);
   hit(t,11,t.x,t.y,'laser_slicer');cuts++;
  }
  this.lines.push({path:points,time:.58,failed:cuts===0});
  if(cuts){this.cooldown=.30;this.totalFires++;}else this.rejected++;
 }
 update(dt){super.update(dt);for(const l of this.lines)l.time-=dt;this.lines=this.lines.filter(l=>l.time>0)}
 reset(){const extra=new Set();for(const f of this.fragments){if(f.other)extra.add([f.world,f.other]);if(f.restore===null&&f.body)extra.add([f.world,f.body])}
  for(const [world,body] of extra)try{if(!world.isLocked?.())world.destroyBody(body)}catch{}
  for(const r of this.restores)try{
   if(r.visual){r.visual.w=r.original.w;r.visual.h=r.original.h}
   if(r.world.isLocked?.())continue;
   for(let fixture=r.body.getFixtureList();fixture;){const next=fixture.getNext();r.body.destroyFixture(fixture);fixture=next}
   if(r.originalFixtures?.length){for(const fx of r.originalFixtures)r.body.createFixture(fx.shape,fx.props)}else{const shape=new r.Constructor;(shape._set||shape.set).call(shape,r.verts);r.body.createFixture(shape,r.props)};
  }catch{}
  for(const f of this.fragments)if(f.id==='head'&&f.game)f.game.__fnafSlicedHead=false;
  this.fragments=[];this.restores=[];this.lines=[];this.path=[];super.reset()
 }
 draw(c){
  if(this.selected&&this.down&&this.path.length){c.save();c.strokeStyle='#ffebdd';c.lineWidth=4;c.lineCap='round';c.lineJoin='round';c.shadowColor='#ff5e3a';c.shadowBlur=12;
   c.beginPath();for(let i=0;i<this.path.length;i++){const p=this.path[i];if(!i)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y)}c.lineTo(this.aimX,this.aimY);c.stroke();c.restore()}
  for(const f of this.fragments)for(const [b,img] of [[f.body,f.spriteA],[f.other,f.spriteB]])if(b&&img){try{const p=b.getWorldPoint(f.center),x=p.x*100,y=p.y*100;c.save();c.translate(x,y);c.rotate(b.getAngle()+f.relative);c.drawImage(img,-f.w/2,-f.h/2,f.w,f.h);c.restore()}catch{}}
  for(const l of this.lines){c.save();c.globalAlpha=clamp(l.time/.58,0,1);c.strokeStyle=l.failed?'#ff645b':'#ffc783';c.lineWidth=l.failed?2.5:6;c.lineCap='round';c.lineJoin='round';c.shadowBlur=11;c.shadowColor='#ff6d29';
   c.beginPath();l.path.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();c.restore()}
 }
}

function pointerDown(ev){if(ev.button>0||ev.isPrimary===false||paused())return;const s=Object.values(systems).find(x=>x.selected);if(!s)return;const q=map(ev);if(q.x<0||q.x>W||q.y<0||q.y>H||ui?.hit?.(q.x,q.y))return;s.onDown(q.x,q.y);s.pointer=ev.pointerId;try{canvas.setPointerCapture?.(ev.pointerId)}catch{}ev.preventDefault();ev.stopImmediatePropagation()}
function pointerMove(ev){const s=Object.values(systems).find(x=>x.selected);if(!s)return;if(s.down&&s.pointer!==ev.pointerId)return;const q=map(ev);s.onMove(q.x,q.y);if(s.pointer===ev.pointerId){ev.preventDefault();ev.stopImmediatePropagation()}}
function pointerUp(ev){const s=Object.values(systems).find(x=>x.selected&&x.pointer===ev.pointerId);if(!s)return;const q=map(ev);s.onUp(q.x,q.y);s.pointer=null;ev.preventDefault();ev.stopImmediatePropagation()}
function pointerCancel(ev){const s=Object.values(systems).find(x=>x.pointer===ev.pointerId);if(!s)return;s.down=false;s.pointer=null;s.path=[];ev.stopImmediatePropagation()}
function frame(){if(canvas&&(overlay.width!==canvas.width||overlay.height!==canvas.height)){overlay.width=canvas.width;overlay.height=canvas.height}const current=game?.time||0,dt=paused()?0:clamp(current-lastTime,0,.05);lastTime=current;
 /* Cancel an unfinished pointer gesture if selection changed while pressed. Active physical effects persist. */
 for(const s of Object.values(systems))if((!s.selected||paused())&&(s.down||s.pointer!==null)){s.down=false;s.pointer=null;s.path=[];}
 if(dt)for(const s of Object.values(systems))s.update(dt);
 const needs=Object.values(systems).some(s=>s.live||s.fragments?.length||s.lines?.length||(s.selected&&s.down));
 if(needs||lastDraw){ctx.clearRect(0,0,overlay.width,overlay.height);if(needs){const k=Math.min(overlay.width/W,overlay.height/H);ctx.save();ctx.translate((overlay.width-W*k)/2,(overlay.height-H*k)/2);ctx.scale(k,k);for(const s of Object.values(systems))s.draw(ctx);ctx.restore()}}lastDraw=needs;requestAnimationFrame(frame)}
function install(){if(window.__FNAF_WEAPONS_V226_STAGE2)return true;game=window.__FNAF_GAME;hub=window.__FNAF_WEAPON_HUB;ui=window.__FNAF_UI;canvas=document.getElementById('game');if(!game||!hub||!ui||!canvas||!window.__FNAF_WEAPONS_V226)return false;
 // Preserve the original renderer while hiding the unsliced jaw only when
 // the head is actually cut into two independently drawn halves.
 const helpers=window.__FNAF_RENDER_HELPERS;
 if(helpers?.sprites&&!helpers.__stage19HeadMask){
  const originalSprites=helpers.sprites;
  helpers.sprites=function(g,images){const list=originalSprites(g,images);return g?.__fnafSlicedHead?list.filter(x=>x.id!=='jaw'):list};
  helpers.__stage19HeadMask=true;
 }
 Object.assign(systems,{morningstar:new Morningstar,ufo:new UFO,laser_slicer:new LaserSlicer});for(const [id,s] of Object.entries(systems)){window.__FNAF_TIME_V197?.systems?.add(s);hub.register(id,s)};
 overlay=document.createElement('canvas');overlay.id='weapon-v226-stage2';Object.assign(overlay.style,{position:'fixed',inset:0,width:'100%',height:'100%',zIndex:'9',pointerEvents:'none'});document.body.appendChild(overlay);ctx=overlay.getContext('2d');function resize(){overlay.width=canvas.width||innerWidth;overlay.height=canvas.height||innerHeight}resize();addEventListener('resize',resize);
 canvas.addEventListener('pointerdown',pointerDown,true);canvas.addEventListener('pointermove',pointerMove,true);canvas.addEventListener('pointerup',pointerUp,true);canvas.addEventListener('pointercancel',pointerCancel,true);
 addEventListener('pointermove',pointerMove,true);addEventListener('pointerup',pointerUp,true);addEventListener('pointercancel',pointerCancel,true);
 canvas.addEventListener('lostpointercapture',ev=>{const t=Object.values(systems).find(q=>q.pointer===ev.pointerId);if(t&&!t.down)t.pointer=null},true);
 addEventListener('blur',()=>{for(const t of Object.values(systems)){t.down=false;t.pointer=null;t.path=[]}});
 const previous=game.reset.bind(game);game.reset=function(...args){for(const x of Object.values(systems))x.reset();return previous(...args)};
 window.__FNAF_WEAPONS_V226_STAGE2={systems,worlds,split,reset:()=>Object.values(systems).forEach(s=>s.reset())};imageLoad().then(()=>{for(const s of Object.values(systems))s.ready=Object.values(artwork).every(i=>i.naturalWidth>0)});lastTime=game.time||0;requestAnimationFrame(frame);return true}
function boot(){if(!install())setTimeout(boot,80)}boot();
})();

;
