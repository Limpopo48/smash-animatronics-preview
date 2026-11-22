// gravity_mode_v188.js
(()=>{'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
class GravityMode188{
 constructor(game){this.game=game;this.active=false;this.elapsed=0;this.duration=8;this.saved=new Map;this.factor=1;this.phase='idle';this.prev=performance.now();this._patchReset();requestAnimationFrame(t=>this.loop(t));}
 _patchReset(){if(this.game.__gravity188Reset)return;this.game.__gravity188Reset=true;const old=this.game.reset.bind(this.game);this.game.reset=(...a)=>{this.cancel();return old(...a)}}
 activate(duration=8){if(window.__FNAF_PLATFORM_PAUSED)return false;this.cancel();this.duration=Math.max(4,Number(duration)||8);this.elapsed=0;this.prev=performance.now();this.active=true;this.phase='zero';this.capture();this.lift();try{window.__FNAF_PHYSICS_V171?.core?.notifyExternal?.(this.duration+.4)}catch{};return true}
 capture(){this.saved.clear();for(const b of Object.values(this.game.bodies||{})){if(!b)continue;try{this.saved.set(b,{g:b.getGravityScale(),ld:b.getLinearDamping(),ad:b.getAngularDamping()})}catch{}}}
 lift(){let i=0;for(const b of this.saved.keys()){try{const m=Math.max(.1,b.getMass()),p=b.getWorldCenter();b.applyLinearImpulse({x:((i++%3)-1)*m*.055,y:-m*.72},p,true)}catch{}}}
 apply(f){this.factor=f;for(const [b,s] of this.saved){try{b.setGravityScale(s.g*f);const zero=clamp(1-f,0,1);b.setLinearDamping(Math.max(.015,s.ld*(1-.62*zero)));b.setAngularDamping(Math.max(.025,s.ad*(1-.48*zero)))}catch{}}}
 cancel(){if(this.saved.size){for(const [b,s] of this.saved){try{b.setGravityScale(s.g);b.setLinearDamping(s.ld);b.setAngularDamping(s.ad)}catch{}}}this.saved.clear();this.active=false;this.elapsed=0;this.factor=1;this.phase='idle'}
 remaining(){return this.active?Math.max(0,this.duration-this.elapsed):0}
 update(dt){if(!this.active)return;this.elapsed+=Math.max(0,Math.min(.05,Number(dt)||0));const t=this.elapsed,d=this.duration;let f=.065;if(t<.32){this.phase='enter';f=1-(1-.065)*clamp(t/.32,0,1)}else if(t<d-1.35){this.phase='zero';f=.065}else if(t<d-.55){this.phase='return';f=.065+(1-.065)*clamp((t-(d-1.35))/.80,0,1)}else if(t<d){this.phase='slam';f=1.58}else{this.cancel();return}this.apply(f);try{window.__FNAF_PHYSICS_V171?.core?.notifyExternal?.(.22)}catch{}}
 loop(ms){const dt=Math.max(0,(ms-this.prev)/1000);this.prev=ms;if(!document.hidden&&!window.__FNAF_PLATFORM_PAUSED)this.update(dt);requestAnimationFrame(t=>this.loop(t))}
 snapshot(){return{active:this.active,phase:this.phase,factor:this.factor,remaining:this.remaining(),bodies:this.saved.size}}
}
function boot(){if(!window.__FNAF_GAME||!window.__FNAF_PHYSICS_V171){setTimeout(boot,40);return}if(window.__FNAF_GRAVITY_V188)return;window.__FNAF_GRAVITY_V188=new GravityMode188(window.__FNAF_GAME);document.documentElement.dataset.gravityV188='ready';console.info('[FNAF v1.88] Gravity mode ready')}
boot();
})();

;
