// ui_foreground_v184.js
(()=>{
'use strict';
/* v1.86: keep the whole persistent HUD above gameplay overlays (balloon strings, floor saws, VFX). */
function boot(){
  const gameCanvas=document.getElementById('game'),ui=window.__FNAF_UI,renderer=window.__FNAF_RENDERER;
  if(!gameCanvas||!ui||!renderer?.images){setTimeout(boot,50);return}
  if(window.__FNAF_UI_FOREGROUND_V184)return;
  const cv=document.createElement('canvas');cv.id='ui-foreground-v184';
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'65'});
  document.body.appendChild(cv);const ctx=cv.getContext('2d');
  function resize(){cv.width=gameCanvas.width||innerWidth;cv.height=gameCanvas.height||innerHeight}
  resize();addEventListener('resize',resize);
  function frame(){
    const w=cv.width,h=cv.height;ctx.clearRect(0,0,w,h);
    try{
      if(!ui.modal){
        const n=Math.min(w/1920,h/1080),ox=(w-1920*n)/2,oy=(h-1080*n)/2;
        ctx.save();ctx.translate(ox,oy);ctx.scale(n,n);
        for(const e of ui.entries?.()||[]){
          const im=renderer.images?.[e.key],sc=ui.buttons?.[e.id]??1;
          if(im)ctx.drawImage(im,e.x-e.w*sc/2,e.y-e.h*sc/2,e.w*sc,e.h*sc);
        }
        // v1.92: wallet is also redrawn on the foreground HUD so tall weapon overlays
        // (notably Industrial Press) can never cover the player's gem balance.
        const game=window.__FNAF_GAME,gem=renderer.images?.ui_coin;
        if(game){
          const coins=Math.max(0,Math.floor(Number(game.stats?.coins)||0));
          const txt=String(coins).replace(/\B(?=(\d{3})+(?!\d))/g,' '),fs=56,gs=39,gap=14;
          ctx.save();ctx.font=`400 ${fs}px "Rubik One", sans-serif`;ctx.textBaseline='middle';
          const tw=ctx.measureText(txt).width,gw=gem?.width?gs:0,total=tw+(gw?gap+gw:0),x=960-total/2;
          ctx.fillStyle='#fff';ctx.textAlign='left';ctx.shadowColor='rgba(0,0,0,.88)';ctx.shadowBlur=11;ctx.shadowOffsetY=3;
          ctx.fillText(txt,x,55);if(gem?.width)ctx.drawImage(gem,x+tw+gap,55-gs/2,gs,gs);ctx.restore();
        }
        ctx.restore();
      }
    }catch{}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__FNAF_UI_FOREGROUND_V184={version:'2.21',canvas:cv};
  document.documentElement.dataset.uiForegroundV184='ready';
}
boot();
})();

;
