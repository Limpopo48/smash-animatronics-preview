// weapon_panel_physics_v233.js
(()=>{'use strict';
const WIDTH=1920;
class PhysicalWeaponPanel233{
 constructor(game,ui){this.game=game;this.ui=ui;this.world=null;this.floor=null;this.handle=null;this.ready=false;this.impactBudget=0;this.protectUntil=-1;this.panelWasRequested=false;this.lastLiftAt=-1;this.install();}
 boxCtor(){try{return this.game.ground.getFixtureList().getShape().constructor}catch{return null}}
 attach(){const game=this.game,w=game.world,Box=this.boxCtor();if(!w||!Box)return false;this.world=w;
  // Kinematic panel edge and separate shallow close-tab bump (metres).
  this.floor=w.createKinematicBody({position:{x:9.60,y:11.35},fixedRotation:true});
  this.floor.createFixture(new Box(9.47,.21),{friction:.88,restitution:.035});
  this.handle=w.createKinematicBody({position:{x:9.60,y:11.25},fixedRotation:true});
  this.handle.createFixture(new Box(1.60,.27),{friction:.9,restitution:.025});
  this.ready=true;return true;
 }
 install(){const g=this.game,originalStep=g.step.bind(g),originalReset=g.reset.bind(g);
  // UI movement should never generate weapon rewards or accidental injuries.
  // Kinematic contacts still push the ragdoll; weapon hits are unchanged.
  if(typeof g.hit==='function'){const originalHit=g.hit.bind(g);
  g.hit=(id,damage,x,y,options)=>{
    const uiMoving=!!this.ui.panelOpen||this.ui.panel>.012||(g.time||0)<this.protectUntil;
    if(options?.collision&&uiMoving)return;
    return originalHit(id,damage,x,y,options);
  };}
  g.step=(dt)=>{this.sync(dt);return originalStep(dt)};
  g.reset=(...args)=>{const result=originalReset(...args);this.world=null;this.floor=null;this.handle=null;this.ready=false;this.impactBudget=0;this.protectUntil=-1;this.panelWasRequested=false;this.lastLiftAt=-1;this.attach();return result};
  this.attach();
 }
 nudgeOnOpen(){
  // Single impulse only on opening (not every frame); physical overlap remains
  // handled by the moving colliders. Avoid damaging joints or health directly.
  const bodies=Object.values(this.game?.bodies||{});
  let nudged=0;
  for(const b of bodies){try{
    const p=b.getWorldCenter(),v=b.getLinearVelocity();
    if(p.y<7.7||p.y>10.7||p.x<.3||p.x>18.9)continue;
    const m=Math.max(.1,b.getMass());
    b.applyLinearImpulse({x:0,y:-m*3.2},p,true);nudged++;
  }catch{}}
  if(nudged){this.game.shake=Math.max(this.game.shake||0,3.2);this.lastLiftAt=this.game.time||0}
 }
 sync(dt){
  const requested=!!this.ui.panelOpen;
  if(requested&&!this.panelWasRequested){this.impactBudget=0;this.protectUntil=(this.game.time||0)+.9;this.nudgeOnOpen();}
  if(!requested&&this.panelWasRequested)this.protectUntil=(this.game.time||0)+1.25;
  this.panelWasRequested=requested;
  if(this.world!==this.game.world){this.ready=false;this.attach()}
  if(!this.ready)return;
  const py=Math.max(890,Math.min(1081,Number(this.ui.panelY)||1081));
  const active=this.ui.panel>.012||!!this.ui.panelOpen;
  // Closed collision surfaces travel below the visible playfield.
  const fy=active?(py+30)/100:11.35;
  const hy=active?(py-16)/100:11.25;
  const move=(body,to)=>{if(!body)return;const from=body.getPosition(),step=Math.max(.001,dt),dy=to-from.y;
    // Keep solver-informed velocity rather than teleport with no impulse.
    if(Math.abs(dy)>0.000001){body.setLinearVelocity({x:0,y:Math.max(-17,Math.min(17,dy/step))})}
    else body.setLinearVelocity({x:0,y:0});
  };
  move(this.floor,fy);move(this.handle,hy);
 }
 snapshot(){return{active:!!this.ui.panelOpen||this.ui.panel>.012,floorY:this.floor?.getPosition().y,handleY:this.handle?.getPosition().y,bodyCount:!!this.floor+!!this.handle}}
}
function boot(){const game=window.__FNAF_GAME,ui=window.__FNAF_UI;if(!game||!ui?.panelY||!game?.world?.createKinematicBody){setTimeout(boot,60);return}if(window.__FNAF_PANEL_PHYSICS_V233)return;window.__FNAF_PANEL_PHYSICS_V233=new PhysicalWeaponPanel233(game,ui);document.documentElement.dataset.panelPhysics='v233'}boot();
})();
;
