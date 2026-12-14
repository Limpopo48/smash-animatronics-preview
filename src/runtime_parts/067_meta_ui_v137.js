// meta_ui_v137.js
(()=>{
"use strict";
const WPN_ORDER=['slap','bottles','darts','grenade','pistol','hammer','spring','blower','flamethrower','rifle','chainsaw','tesla','bowling','shotgun','boomerang','awp','sawlauncher','rpg','tennis','piratecannon','nailgun','fan','spinner','yoyo','lmg','harpoon','tank','laser','cryo','minigun','fireaxe','jackhammer','firework','glue','paint','balloon','gas','airstrike','seismic','incendiary','nuke','bouncebomb','satchel','shuriken','shredder','singularity','railgun','sonic','trap','press','morphizer','drones','orbital','lunar'];
const WPN_RU={harpoon:'Стяжкомёт',tank:'Танк',cryo:'Перепрошиватель',lunar:'Болтовёрт',bottles:'Стеклянные бутылки',darts:'Цветные дротики',pistol:'Пистолет',rifle:'Автомат',awp:'AWP',shotgun:'Дробовик',hammer:'Молот Тора',bowling:'Боулинг',grenade:'Граната',chainsaw:'Бензопила',spring:'Пружина',sawlauncher:'Пила-пушка',flamethrower:'Огнемёт',rpg:'РПГ',nailgun:'Гвоздомёт',boomerang:'Бумеранг',blower:'Воздуходувка',fan:'Вентилятор',spinner:'Спиннер',yoyo:'Йо-йо',lmg:'Пулемёт',tesla:'Tesla',laser:'Javelin',minigun:'Миниган',fireaxe:'Пожарный топор',jackhammer:'Отбойный молоток',firework:'Фейерверк-пистолет',glue:'Суперклей',paint:'Пейнтбол',balloon:'Пушка с шарами',gas:'Газовый гранатомёт',airstrike:'Авианалёт',seismic:'Сейсмический заряд',cluster:'Кластерный заряд',incendiary:'Зажигательный артобстрел',nuke:'Ядерная бомба',bouncebomb:'Прыгающая бомба',satchel:'Взрывные заряды',shuriken:'Сюрикены',shredder:'Разрывной диск',singularity:'Чёрная дыра',railgun:'Рельсовая пушка',sonic:'Звуковая пушка',trap:'Капкан',press:'Промышленный пресс',morphizer:'Морфайзер',slap:'Шлепок',tennis:'Теннисная пушка',piratecannon:'Пиратская пушка',drones:'Дроны-камикадзе',orbital:'Орбитальная пушка'};
const ANIM_ORDER=['freddy','bonnie','chica','foxy','golden_freddy','toy_freddy','toy_bonnie','toy_chica','mangle','balloon_boy','puppet','withered_freddy','withered_bonnie','withered_chica','withered_foxy','old_golden_freddy','springtrap','phantom_freddy','phantom_bonnie','phantom_chica','phantom_puppet','phantom_balloon_boy','nightmare_freddy','nightmare_bonnie','nightmare_chica','nightmare_foxy','nightmare_golden_freddy','circus_baby','glamrock_freddy','roxanne_wolf'];
const ANIM_RU={freddy:'Фредди',bonnie:'Бонни',chica:'Чика',foxy:'Фокси',golden_freddy:'Голден Фредди',toy_freddy:'Той Фредди',toy_bonnie:'Той Бонни',toy_chica:'Той Чика',mangle:'Мангл',balloon_boy:'Балун Бой',puppet:'Марионетка',withered_freddy:'Олд Фредди',withered_bonnie:'Олд Бонни',withered_chica:'Олд Чика',withered_foxy:'Олд Фокси',old_golden_freddy:'Олд Голден Фредди',springtrap:'Спрингтрап',phantom_freddy:'Фантомный Фредди',phantom_bonnie:'Фантомный Бонни',phantom_chica:'Фантомная Чика',phantom_puppet:'Фантомная Марионетка',phantom_balloon_boy:'Фантомный Балун Бой',nightmare_freddy:'Кошмарный Фредди',nightmare_bonnie:'Кошмарный Бонни',nightmare_chica:'Кошмарная Чика',nightmare_foxy:'Кошмарный Фокси',nightmare_golden_freddy:'Кошмарный Голден Фредди',circus_baby:'Циркус Бэйби',glamrock_freddy:'Глэмрок Фредди',roxanne_wolf:'Роксана Вульф'};
const FAMILIES={all:ANIM_ORDER,freddy:['freddy','toy_freddy','withered_freddy','phantom_freddy','nightmare_freddy'],bonnie:['bonnie','toy_bonnie','withered_bonnie','phantom_bonnie','nightmare_bonnie'],chica:['chica','toy_chica','withered_chica','phantom_chica','nightmare_chica'],foxy:['foxy','mangle','withered_foxy','nightmare_foxy'],golden:['golden_freddy','old_golden_freddy','nightmare_golden_freddy'],other:['puppet','phantom_puppet','balloon_boy','phantom_balloon_boy','springtrap'],premium:['circus_baby','glamrock_freddy','roxanne_wolf']};
const FAMILY_ICONS={freddy:'freddy',bonnie:'bonnie',chica:'chica',foxy:'foxy',golden:'golden_freddy',other:'puppet'};
const BG_ITEMS=window.__FNAF_BG_REGISTRY||[{id:'office_fnaf2',name:{ru:'Офис FNAF 2'},full:'assets/environment/v195/office_v199.webp',thumb:'assets/environment/v195/office_v199_thumb.webp',price:0}];

const STAR_OFF='assets/ui/meta_v136/star_off.webp',STAR_ON='assets/ui/meta_v136/star_on.webp';
const $=(sel,root=document)=>root.querySelector(sel), $$=(sel,root=document)=>[...root.querySelectorAll(sel)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>{n=Math.max(0,Math.floor(Number(n)||0));if(n>=1e6)return(n/1e6).toFixed(n%1e6?1:0).replace('.',',')+'M';if(n>=1e3)return(n/1e3).toFixed(n%1e3?1:0).replace('.',',')+'K';return String(n)};
const I=()=>window.FNAF_I18N; const T=(k,v)=>I()?.t(k,v)||k; const WN=id=>(I()?.lang==='ru' && WPN_RU[id] ? WPN_RU[id] : I()?.weapon(id) || id); const TT=t=>I()?.task(t)||t?.title||''; const DL=r=>I()?.daily(r)||r?.label||T('daily.gift');
const AN=id=>window.__FNAF_UI?.lang==='ru'?(ANIM_RU[id]||id):(window.__FNAF_ANIM?.meta?.[id]?.label||ANIM_RU[id]||id);
const BGN=b=>{const l=window.__FNAF_UI?.lang||'ru',k=String(l).startsWith('en')?'en':String(l).startsWith('tr')?'tr':'ru';return b?.name?.[k]||b?.name?.ru||b?.id||''};
const animPortraitSrc=id=>`assets/ui/anim_portraits/${id}.webp`;
function animSrc(id,head=false){let src;if(id==='freddy')src='assets/freddy/s0_head_idle.webp';else{const m=window.__FNAF_ANIM?.meta?.[id];src=head?`${m?.base||`assets/animatronics/${id}`}/s0_head_idle.webp`:(m?.preview||animPortraitSrc(id))}return window.__FNAF_ASSET?.resolve?.(src)||src}
function bgFace(url,label,extra=''){return `<span class="meta-face" aria-label="${esc(label)}" role="img" style="display:block;background-image:url('${url}');background-position:center;background-repeat:no-repeat;background-size:contain;pointer-events:none;user-select:none;-webkit-user-drag:none;${extra}"></span>`}
function weaponCanvas(id){const box=document.createElement('canvas');box.width=150;box.height=105;const c=box.getContext('2d'),im=window.__FNAF_WEAPON_MENU?.imageFor?.(id);if(im?.complete&&im.naturalWidth){const s=Math.min(140/im.width,92/im.height),w=im.width*s,h=im.height*s;c.save();c.translate(75,52);c.rotate(['hammer','fireaxe'].includes(id)?-.12:0);c.drawImage(im,-w/2,-h/2,w,h);c.restore()}else{c.font='800 13px Montserrat';c.textAlign='center';c.textBaseline='middle';c.fillText(WN(id),75,52)}return box}
function buildRoot(){const root=document.createElement('div');root.id='fnaf-meta-root';root.innerHTML=`<div class="meta-stage"><div class="meta-modal"><button class="meta-close" aria-label="${T('close')}"></button><div id="meta-content"></div></div></div>`;document.body.appendChild(root);return root}
function boot(){const ui=window.__FNAF_UI,game=window.__FNAF_GAME,progress=window.__FNAF_META_PROGRESS,renderer=window.__FNAF_RENDERER;if(!ui||!game||!progress||!renderer||!window.__FNAF_ANIM||!window.__FNAF_WEAPON_MENU){setTimeout(boot,55);return}if(window.__FNAF_META_UI)return;
 const root=buildRoot(),content=$('#meta-content',root),closeBtn=$('.meta-close',root);let view=null,animTab='animatronics',family='all',masteryTab='weapons',dailyToken=0,animPage=0; let characterBusy=false;
 const fit=()=>{const vw=Math.max(1,window.innerWidth||document.documentElement.clientWidth||1920),vh=Math.max(1,window.innerHeight||document.documentElement.clientHeight||1080);root.style.setProperty('--meta-scale',String(Math.min(vw/1920,vh/1080)))};fit();addEventListener('resize',fit);window.visualViewport?.addEventListener?.('resize',fit);
 const oldSelector=document.getElementById('anim-selector');if(oldSelector)oldSelector.style.display='none';
 const baseEntries=ui.entries?.bind(ui);if(baseEntries&&!ui.__v181EntriesPatched){ui.__v181EntriesPatched=true;ui.entries=function(){return baseEntries()}};
 const badgeAsset=new Image();badgeAsset.src='assets/ui/v219/reward_notice.png';
 let dailyCanClaim=false,dailyNextRefresh=0,badgeFetchBusy=false;
 async function updateDailyBadge(){if(badgeFetchBusy)return;badgeFetchBusy=true;try{const st=await progress.dailyStatus();dailyCanClaim=!!st.canClaim}catch{}finally{badgeNextRefresh=Date.now()+30000;badgeFetchBusy=false}}
 let badgeNextRefresh=0;
 function canClaimBonus(){if(progress.timerDue()>0||dailyCanClaim)return true;for(let i=0;i<4;i++){const p=progress.taskProgress(i);if(!p.finished&&p.complete)return true}return false}
 // v2.23: notification belongs to the foreground HUD, not the world renderer.
 const noticeCanvas=document.createElement('canvas');noticeCanvas.id='v223-reward-foreground';
 Object.assign(noticeCanvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:'74',pointerEvents:'none'});
 document.body.appendChild(noticeCanvas);const noticeCtx=noticeCanvas.getContext('2d');
 let noticeW=0,noticeH=0;
 function renderRewardBadges(u){
   const main=document.getElementById('game'),w=main?.width||innerWidth,h=main?.height||innerHeight;
   if(w!==noticeW||h!==noticeH){noticeCanvas.width=noticeW=w;noticeCanvas.height=noticeH=h}
   noticeCtx.clearRect(0,0,w,h);
   if(!u||u.modal||view!==null||!badgeAsset.complete||!badgeAsset.naturalWidth)return;
   if(Date.now()>=badgeNextRefresh)updateDailyBadge();if(!canClaimBonus())return;
   const btn=u.entries?.().find(e=>e.id==='bonus');if(!btn)return;
   const n=Math.min(w/1920,h/1080),ox=(w-1920*n)/2,oy=(h-1080*n)/2;
   const now=performance.now(),size=69*(1+.105*Math.sin(now*.0055));
   const x=btn.x+btn.w*.40,y=btn.y-btn.h*.38;
   noticeCtx.save();noticeCtx.translate(ox,oy);noticeCtx.scale(n,n);
   noticeCtx.drawImage(badgeAsset,x-size/2,y-size/2,size,size);noticeCtx.restore();
 }
 function noticeFrame(){renderRewardBadges(ui);requestAnimationFrame(noticeFrame)}requestAnimationFrame(noticeFrame);
 const prevRenderer=renderer.ui.bind(renderer);renderer.ui=function(ctx,g,u,s=false){if(root.classList.contains('open')){const m=u.modal;u.modal=null;try{return prevRenderer(ctx,g,u,s)}finally{u.modal=m}}return prevRenderer(ctx,g,u,s)};
 updateDailyBadge();

  function open(name){if(!['bonus','stats','animatronics'].includes(name))return;view=name;if(name==='animatronics')animPage=0;fit();window.__FNAF_RUNTIME?.mark?.('menu:open-request');window.FNAF_SDK?.setPauseReason?.('menu',true);ui.modal=`meta:${name}`;ui.panelOpen=false;root.classList.add('open');root.style.display='block';render();requestAnimationFrame(()=>window.__FNAF_RUNTIME?.mark?.('menu:first-frame'));window.FNAF_SDK?.syncGameplay?.()}
 function close(){if(window.FNAF_SDK?.ads?.busy)return;animCardObserver?.disconnect();view=null;delete root.dataset.layout004;root.classList.remove('open');root.style.display='none';content.innerHTML='';ui.modal=null;window.FNAF_SDK?.setPauseReason?.('menu',false);window.FNAF_SDK?.syncGameplay?.()}
 closeBtn.addEventListener('click',close);root.addEventListener('pointerdown',e=>e.stopPropagation());root.addEventListener('click',e=>{if(e.target===root)close()});root.addEventListener('dragstart',e=>{if(e.target.closest?.('.anim-card,.family-filter,.bg-card'))e.preventDefault()},true);root.addEventListener('contextmenu',e=>{if(e.target.closest?.('.anim-card,.family-filter,.bg-card'))e.preventDefault()},true);addEventListener('keydown',e=>{if(e.code==='Escape'&&view){e.preventDefault();e.stopImmediatePropagation();close()}},true);
 const prevActivate=ui.activate.bind(ui);ui.activate=function(id,...args){if(id==='bonus'||id==='stats'||id==='animatronics'){open(id);return}return prevActivate(id,...args)};
 // Preview 004: independent component layout, existing progression remains authoritative.
 const lang004=()=>String(ui.lang||I()?.lang||'ru').slice(0,2);
 const words004={ru:{tasks:'ЗАДАНИЯ',streak:'СЕРИЯ ВХОДОВ',gems:'ПОЛУЧИТЬ ГЕМЫ',shop:'Магазин внутриигровой валюты',soon:'Покупки будут доступны в RuStore',ready:'Награды доступны: {n}',remaining:'Выполнено: {a} / {b}',all:'Все',prev:'Предыдущая страница',next:'Следующая страница',page:'Страница',more:'Прокрутите список',chain:'Цепочка завершена',claim:'Забрать'},en:{tasks:'TASKS',streak:'LOGIN STREAK',gems:'GET GEMS',shop:'In-game currency store',soon:'Purchases will be available in RuStore',ready:'Rewards available: {n}',remaining:'Completed: {a} / {b}',all:'All',prev:'Previous page',next:'Next page',page:'Page',more:'Scroll for more',chain:'Chain complete',claim:'Claim'},tr:{tasks:'GÖREVLER',streak:'GİRİŞ SERİSİ',gems:'GEM AL',shop:'Oyun içi para mağazası',soon:'Satın alma RuStore’da sunulacak',ready:'Alınabilir ödül: {n}',remaining:'Tamamlanan: {a} / {b}',all:'Tümü',prev:'Önceki sayfa',next:'Sonraki sayfa',page:'Sayfa',more:'Daha fazlası için kaydır',chain:'Zincir tamamlandı',claim:'Al'}};
 const L4=(k,v={})=>Object.entries(v).reduce((x,[n,z])=>x.replace('{'+n+'}',String(z)),(words004[lang004()]||words004.ru)[k]||k);
 const icon4=(id,cls='')=>`<img class="v4-icon ${cls}" src="assets/ui/preview004/${id}.svg" alt="" draggable="false">`;
 const taskIcons4=['target','coins','character','unlock'];
 const busyClaims4=new Set();
 function taskRow4(i){const timer=i===-1,p=timer?null:progress.taskProgress(i),due=timer&&progress.timerDue()>0,done=!timer&&p.finished,t=timer?null:p.task,ready=timer?due:(!done&&p.complete),reward=timer?15:t?.reward||0,key=String(i),title=timer?T('bonus.every5'):done?TT(progress.TASK_CHAINS[i][0]):TT(t),value=timer?'':done?L4('chain'):`${fmt(Math.min(t.target,Math.floor(p.value)))} / ${fmt(t.target)}`;
  return `<div class="v4-task ${ready?'ready':''} ${done?'finished':''}">${icon4(timer?'clock':taskIcons4[i])}<div class="v4-task-name">${esc(title)}</div><div class="v4-task-number"><small>${esc(ready?T('bonus.ready'):done?T('bonus.completed'):T('bonus.progress'))}</small><b ${timer?'data-v4-timer':''}>${esc(value)}</b></div>${done?`<span class="v4-task-done">${icon4('check')}</span>`:`<button class="v4-reward" data-v4-claim="${key}" ${!ready||busyClaims4.has(key)?'disabled':''} aria-label="${esc(T('bonus.claim')+' +'+reward)}"><b>+${reward}</b>${ready?`<small>${esc(L4('claim'))}</small>`:''}</button><span class="v4-task-arrow" aria-hidden="true">${ready?'›':''}</span>`}</div>`
 }
 async function renderDaily(){if(view!=='bonus')return;const token=++dailyToken,host=$('#daily-wrap',content);if(!host)return;let st;try{st=await progress.dailyStatus()}catch{if(token===dailyToken&&view==='bonus')host.textContent=T('shop.unavailable');return}if(token!==dailyToken||view!=='bonus')return;dailyCanClaim=!!st.canClaim;badgeNextRefresh=Date.now()+30000;let html='';for(let day=1;day<=7;day++){const claimed=!st.reset&&st.claimed.includes(day),available=st.canClaim&&st.nextDay===day,amount=progress.DAILY_REWARDS[day]?.amount||0;html+=`<button class="v4-day ${day===7?'big':''} ${claimed?'claimed':''} ${available?'available':''}" data-v4-day="${day}" aria-label="${esc(T('daily.day',{day})+' · '+fmt(amount))}" ${available&&!busyClaims4.has('daily')?'':'disabled'}><b>${esc(T('daily.day',{day}))}</b>${day===7?icon4('gift'):''}<span class="v4-day-mark ${claimed?'checked':''}">${claimed?'✓':available?'↓':''}</span><small>${fmt(amount)} <img class="v4-icon" src="assets/ui/coin.webp" alt=""></small></button>`}host.innerHTML=html;$$('.v4-day.available',host).forEach(b=>b.addEventListener('click',async()=>{if(b.disabled||busyClaims4.has('daily'))return;busyClaims4.add('daily');b.disabled=true;try{await progress.claimDaily()}finally{busyClaims4.delete('daily');await renderDaily();refreshBonusCards()}}));refreshBonusSummary4()}
 function refreshBonusSummary4(){if(view!=='bonus')return;const st=progress.stats(),ready=[0,1,2,3].filter(i=>{const p=progress.taskProgress(i);return p.complete&&!p.finished}).length+(progress.timerDue()>0?1:0)+(dailyCanClaim?1:0),summary=$('.v4-summary-text',content);if(summary)summary.textContent=st.tasksCompleted===st.tasksTotal?T('bonus.allDone'):ready?L4('ready',{n:ready}):L4('remaining',{a:st.tasksCompleted,b:st.tasksTotal});const count=$('.v4-bonus-count',content);if(count)count.textContent=T('bonus.completedCount',{done:st.tasksCompleted,total:st.tasksTotal})}
 function refreshBonusCards(){if(view!=='bonus')return;const host=$('.v4-task-list',content);if(!host)return;const markup=[0,1,3,2,-1].map(taskRow4).join('');if(host.dataset.markup!==markup){const scroll=host.scrollTop;host.innerHTML=markup;host.dataset.markup=markup;host.scrollTop=scroll;$$('[data-v4-claim]',host).forEach(b=>b.addEventListener('click',async()=>{const key=b.dataset.v4Claim;if(b.disabled||busyClaims4.has(key))return;busyClaims4.add(key);b.disabled=true;try{if(key==='-1')await progress.claimTimer();else await progress.claimTask(Number(key))}finally{busyClaims4.delete(key);refreshBonusCards()}}))}const clock=$('[data-v4-timer]',host);if(clock)clock.textContent=progress.formatTime(progress.timerRemaining());refreshBonusSummary4()}
 const videoCopy = {
   en: ['Watch an ad · +250 gems', 'Continue playing', 'Loading video…', '+250 gems added', 'Video unavailable. You can keep playing.'],
   ru: ['Посмотреть рекламу · +250 гемов', 'Продолжить игру', 'Загрузка видео…', '+250 гемов на балансе', 'Видео недоступно. Можно продолжить игру.'],
   tr: ['Reklam izle · +250 mücevher', 'Oyuna devam et', 'Video yükleniyor…', '+250 mücevher eklendi', 'Video kullanılamıyor. Oyuna devam edebilirsin.']
 };
 function bindVideoOffer() {
   const ads = window.FNAF_SDK.ads;
   if (!ads?.canOffer()) return;
   const copy = videoCopy[window.FNAF_SDK.lang] || videoCopy.en;
   const box = document.createElement('div');
   box.className = 'cg-video-offer';
   const watch = document.createElement('button'), skip = document.createElement('button');
   const status = document.createElement('span');
   status.setAttribute('role','status');
   watch.textContent = copy[0]; skip.textContent = copy[1];
   watch.addEventListener('click', async () => {
     if (watch.disabled || ads.busy) return;
     watch.disabled = skip.disabled = closeBtn.disabled = true;
     status.textContent = copy[2];
     try {
       const result = await ads.rewardVideo();
       watch.hidden = true;
       status.textContent = result === 'granted' ? copy[3] : copy[4];
       refreshBonusCards();
     } finally {skip.disabled = closeBtn.disabled = false;}
   });
   skip.addEventListener('click',close);
   box.append(watch,skip,status); ($('.v4-gems-area',content)||content).appendChild(box);
 }
 function renderBonuses(){if(view!=='bonus')return;root.dataset.layout004='bonus';const st=progress.stats();content.innerHTML=`<div class="v4-frame v4-bonus"><header class="v4-header"><span class="v4-logo">${icon4('gift-white')}</span><h1>${esc(T('bonus.title'))}</h1><div class="v4-bonus-count">${esc(T('bonus.completedCount',{done:st.tasksCompleted,total:st.tasksTotal}))}</div></header><div class="v4-bonus-cols"><section class="v4-bonus-box"><div class="v4-ribbon">${icon4('calendar')}<span>${esc(L4('tasks'))}</span></div><div class="v4-task-list" tabindex="0"></div><span class="v4-more">${esc(L4('more'))} ↓</span></section><section class="v4-bonus-box"><div class="v4-ribbon">${icon4('calendar')}<span>${esc(L4('streak'))}</span></div><div id="daily-wrap" class="v4-days"></div></section></div><footer class="v4-bonus-footer"><div class="v4-gems-area"><button class="v4-gems" disabled>${icon4('coins')}<span><b>${esc(L4('gems'))}</b><small>${esc(L4('soon'))}</small></span>${icon4('coins','v4-gems-art')}</button></div><div class="v4-summary">${icon4('laurel')}<span>${icon4('target')}<b class="v4-summary-text"></b></span>${icon4('laurel','reverse')}</div></footer></div>`;refreshBonusCards();renderDaily();enableMouseDrag($('.v4-task-list',content),'y');bindVideoOffer()}

  function masteryConditions(type){return type==='weapons'?[T('mastery.wh25'),T('mastery.wh50'),T('mastery.wk5')]:[T('mastery.ak3'),T('mastery.alimb'),T('mastery.aw3')]}
 function masteryRow(id,type){const label=type==='weapons'?WN(id):AN(id),conds=masteryConditions(type),stars=progress.state.mastery?.[type]?.[id]||[false,false,false];return `<div class="mastery-row ${stars.every(Boolean)?'mastery-done':''}" data-master-id="${esc(id)}"><div class="mastery-icon" title="${esc(label)}"></div><div class="mastery-sep"></div><div class="mastery-stars">${conds.map((c,i)=>`<div class="star-line"><img class="mastery-star" src="${stars[i]?STAR_ON:STAR_OFF}" alt="${stars[i]?T('mastery.got'):T('mastery.notGot')}"><span>${esc(c)}</span></div>`).join('')}</div></div>`}
 function fillMasteryIcons(type){$$('.mastery-row',content).forEach(row=>{const id=row.dataset.masterId,host=$('.mastery-icon',row);if(type==='weapons')host.appendChild(weaponCanvas(id));else{const im=new Image;im.loading='lazy';im.decoding='async';im.fetchPriority='low';im.src=animSrc(id,true);im.alt=ANIM_RU[id]||id;host.appendChild(im)}})}
 function renderStats(){const s=progress.stats(),items=masteryTab==='weapons'?(window.__FNAF_MENU_IDS_V214 || WPN_ORDER):ANIM_ORDER,pct=s.tasksTotal?Math.max(0,Math.min(100,Math.round(s.tasksCompleted/s.tasksTotal*100))):0;content.innerHTML=`<h1 class="meta-title stats-title">${T('stats.title')}</h1><div class="stats-lines"><div class="stats-line">${T('stats.tasks',{a:s.tasksCompleted,b:s.tasksTotal})}</div><div class="stats-line">${T('stats.damage',{n:fmt(s.damageDealt)})}</div><div class="stats-line">${T('stats.kills',{n:fmt(s.kills)})}</div><div class="stats-line">${T('stats.weapons',{a:s.weaponUnlocked,b:s.weaponTotal})}</div><div class="stats-line">${T('stats.anims',{a:s.animUnlocked,b:s.animTotal})}</div><div class="stats-line">${T('stats.stars',{a:s.masteryStars,b:s.masteryMax})}</div></div><div class="stats-current">${T('stats.completed')}<strong>${pct}%</strong></div><div class="stats-track"><div class="stats-track-line"><div class="stats-track-fill" style="width:${pct}%"></div></div><div class="milestone-reward r25" aria-hidden="true"></div><div class="milestone-reward r50" aria-hidden="true"></div><div class="milestone-reward r75" aria-hidden="true"></div><div class="milestone-reward r100" aria-hidden="true"></div><div class="milestone m25 ${pct>=25?'achieved':''}">25%</div><div class="milestone m50 ${pct>=50?'achieved':''}">50%</div><div class="milestone m75 ${pct>=75?'achieved':''}">75%</div><div class="milestone m100 ${pct>=100?'achieved':''}">100%</div></div><div class="stats-hint">${T('stats.hint')}</div><section class="mastery"><div class="mastery-head"><span class="mastery-title">${T('mastery.title')}</span><button class="mastery-tab ${masteryTab==='weapons'?'active':''}" data-mtab="weapons"><span class="mastery-tab-icon mastery-pistol" aria-hidden="true"></span><span class="mastery-tab-label">${T('mastery.weapons')}</span></button><button class="mastery-tab ${masteryTab==='animatronics'?'active':''}" data-mtab="animatronics"><span class="mastery-tab-icon mastery-freddy" aria-hidden="true"></span><span class="mastery-tab-label">${T('mastery.anims')}</span></button></div><div class="mastery-list meta-scroll">${items.map(id=>masteryRow(id,masteryTab)).join('')}</div></section>`;$$('[data-mtab]',content).forEach(b=>b.addEventListener('click',()=>{masteryTab=b.dataset.mtab;renderStats()}));fillMasteryIcons(masteryTab);enableMouseDrag($('.mastery-list',content),'y')}

 function familyButton(key){const id=FAMILY_ICONS[key],label=key==='all'?`${L4('all')} (${progress.stats().animUnlocked} / ${progress.stats().animTotal})`:key==='other'?T('anim.other'):key==='golden'?(lang004()==='ru'?'Голден':'Golden'):AN(id);return `<button class="v4-family ${family===key?'active':''}" data-family="${key}" aria-pressed="${family===key}">${key==='all'?icon4('grid'):`<img src="assets/ui/family_icons/${id}.webp" alt="" draggable="false">`}<span>${esc(label)}</span></button>`}
 function animCard(id){const selected=window.__FNAF_ANIM?.getCurrent?.()===id,url=`assets/ui/preview004/portraits/${id}.webp`,label=AN(id);return `<button class="v4-character ${selected?'selected':''}" data-anim-card="${id}" aria-label="${esc(label)}" ${characterBusy?'disabled':''}><div class="v4-char-name">${esc(label)}</div><div class="v4-char-panel"><img class="v4-portrait" src="${url}" alt="${esc(label)}" draggable="false"><div class="v4-char-label">${esc(selected?T('anim.selected'):T('anim.open'))}</div></div></button>`}
 let animCardObserver=null;
 function hydrateAnimCardImages(){
  animCardObserver?.disconnect?.();
  const list=$('.anim-list',content),items=$$('[data-anim-src]',content);let visibleDone=0,marked=false;
  function load(el, priority) {
    if (!el || el.dataset.loading || el.dataset.loaded) return;
    el.dataset.loading='1';
    el.decoding='async';
    el.fetchPriority=priority;
    el.onload=()=>{
      el.dataset.loaded='1';
      delete el.dataset.loading;
      if (++visibleDone>=4 && !marked && el.isConnected) {
        marked=true;
        window.__FNAF_RUNTIME?.mark?.('menu:visible-previews-ready');
      }
    };
    el.onerror=()=>{delete el.dataset.loading;};
    el.src=el.dataset.animSrc;
  }
  const first=items.slice(0,5);
  first.forEach(el=>load(el,'high'));
  const remaining=items.slice(first.length);
  if (!list || !('IntersectionObserver' in window)) {
    remaining.forEach(el=>load(el,'auto'));
    return;
  }
  const observer=new IntersectionObserver(entries=>{
    for (const entry of entries) if (entry.isIntersecting) {
      load(entry.target,'auto');
      observer.unobserve(entry.target);
    }
  },{root:list,rootMargin:'0px 160px'});
  animCardObserver=observer;
  remaining.forEach(el=>observer.observe(el));
 }

 function warmFirstRow() {
  if (document.hidden || navigator.connection?.saveData) return;
  for (const id of ANIM_ORDER.slice(0,5)) {
    const image=new Image();
    image.decoding='async';
    image.fetchPriority='low';
    image.src=animPortraitSrc(id);
  }
 }
 if ('requestIdleCallback' in window) requestIdleCallback(warmFirstRow,{timeout:1600});
 else setTimeout(warmFirstRow,400);

 function enableMouseDrag(el,axis='x'){if(!el||el.__dragScrollBound)return;el.__dragScrollBound=true;let active=false,moved=false,pid=null,last=0,lastT=0,velocity=0,raf=0;const pos=e=>axis==='x'?e.clientX:e.clientY,read=()=>axis==='x'?el.scrollLeft:el.scrollTop,write=v=>{if(axis==='x')el.scrollLeft=v;else el.scrollTop=v};const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;el.classList.remove('inertial')};const coast=()=>{stop();if(Math.abs(velocity)<.18){velocity=0;return}el.classList.add('inertial');let prev=performance.now();const tick=now=>{const dt=Math.min(34,Math.max(1,now-prev));prev=now;write(read()+velocity*(dt/16.67));velocity*=Math.pow(.90,dt/16.67);if(Math.abs(velocity)<.18){velocity=0;raf=0;el.classList.remove('inertial');return}raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)};el.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;stop();active=true;moved=false;pid=e.pointerId;last=pos(e);lastT=performance.now();velocity=0;el.classList.add('dragging')});el.addEventListener('pointermove',e=>{if(!active||e.pointerId!==pid)return;const cur=pos(e),now=performance.now(),delta=cur-last,dt=Math.max(1,now-lastT);if(!moved&&Math.abs(delta)>6){moved=true;try{el.setPointerCapture(e.pointerId)}catch{}}if(moved){const gain=axis==='x'?1.55:1.25,step=-delta*gain;write(read()+step);const frameV=step*(16.67/dt);velocity=velocity*.58+frameV*.42;e.preventDefault()}last=cur;lastT=now});const end=e=>{if(!active||e.pointerId!==pid)return;active=false;el.classList.remove('dragging');try{el.releasePointerCapture(e.pointerId)}catch{};if(moved){el.__suppressClick=true;setTimeout(()=>el.__suppressClick=false,120);coast()}pid=null};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',e=>{velocity=0;stop();end(e)});el.addEventListener('click',e=>{if(el.__suppressClick){e.preventDefault();e.stopPropagation()}},true);if(axis==='x')el.addEventListener('wheel',e=>{const d=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(!d)return;stop();const step=d*1.45;write(read()+step);velocity=velocity*.35+step*.65;coast();e.preventDefault()},{passive:false})}
 function renderAnimatronics(){const s=progress.stats();if(animTab==='backgrounds'){delete root.dataset.layout004;
 const locale=String(window.__FNAF_UI?.lang||'ru').slice(0,2);
 const labels={ru:['Гравитация','Замедление','Диско','Магнит','Вытяжка','Пружина','Мастерская'],en:['Gravity','Slow Motion','Disco','Magnet','Vacuum','Spring','Workshop'],tr:['Yerçekimi','Yavaş çekim','Disko','Mıknatıs','Vakum','Yay','Atölye']};
 const items=['gravity','slow','disco','magnet','vacuum','trampoline','workshop'];
 const names=labels[locale]||labels.ru;
 content.innerHTML=`<div class="anim-wrap upgrades-wrap"><div class="anim-head"><div><h1 class="meta-title">${T('anim.backgrounds')}</h1></div><div class="anim-tabs"><button class="meta-btn anim-tab" data-atab="animatronics">${T('anim.tab')}</button><button class="meta-btn anim-tab active" data-atab="backgrounds">${T('anim.bg')}</button></div></div><div class="upgrades-grid">${items.map((id,i)=>`<button class="anim-card upgrade-card" data-upgrade="${id}" aria-label="${esc(names[i])}"><div class="anim-name">${esc(names[i])}</div><div class="anim-image"><img src="assets/ui/upgrade_icons/${id}.webp" alt="${esc(names[i])}" draggable="false"></div><div class="anim-price">${T('anim.open')}</div></button>`).join('')}</div></div>`;
 bindAnimTabs();$$('[data-upgrade]',content).forEach(b=>b.addEventListener('click',()=>{
   const env=window.__FNAF_ENV_V195,id=b.dataset.upgrade,d=env?.defs?.find(x=>x.id===id),st=env?.state?.[id];if(!env||!d||!st)return;
   // Same mechanic as the actual cabinet button; no new unlock economy.
   let next=0;
   if(d.type==='toggle')next=st.value?0:1;
   else if(d.type==='gravity')next=(st.value+1)%4;
   else if(d.type==='slider')next=(st.value+1)%3;
   if(d.type==='action'||d.type==='terminal'){
     close();env.set(id,st.value,{unlock:true,reason:'trigger'});
   }else{env.set(id,next,{unlock:true,reason:'change'});close()}
  }));return}
 root.dataset.layout004='anim';if(family==='premium')family='all';const ids=FAMILIES[family]||ANIM_ORDER,familyKeys=['all','freddy','bonnie','chica','foxy','golden','other'],pages=Math.max(1,Math.ceil(ids.length/5));animPage=Math.min(Math.max(0,animPage),pages-1);const pct=s.animTotal?Math.round(100*s.animUnlocked/s.animTotal):0;
 content.innerHTML=`<div class="v4-frame v4-anim"><header class="v4-header"><span class="v4-logo"><img src="assets/ui/family_icons/freddy.webp" alt=""></span><h1>${esc(T('anim.title'))}</h1><div class="v4-tabs"><button class="active" data-atab="animatronics">${esc(T('anim.tab'))}</button><button data-atab="backgrounds">${esc(T('anim.bg'))}</button></div></header><div class="v4-anim-body"><aside class="v4-sidebar">${familyKeys.map(familyButton).join('')}</aside><section class="v4-gallery"><div class="v4-unlock-count">${esc(T('anim.opened',{a:s.animUnlocked,b:s.animTotal}))}</div><div class="v4-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i><b>${pct}%</b></div><div class="v4-character-grid">${ids.slice(animPage*5,animPage*5+5).map(animCard).join('')}</div><nav class="v4-pagination" aria-label="${esc(L4('page'))}"><span class="v4-page-line"></span><button class="v4-arrow" data-v4-page="${animPage-1}" aria-label="${esc(L4('prev'))}" ${animPage===0?'disabled':''}>‹</button><div class="v4-dots">${Array.from({length:pages},(_,i)=>`<button class="v4-dot ${i===animPage?'active':''}" data-v4-page="${i}" aria-label="${esc(L4('page')+' '+(i+1))}" ${i===animPage?'aria-current="page"':''}></button>`).join('')}</div><button class="v4-arrow" data-v4-page="${animPage+1}" aria-label="${esc(L4('next'))}" ${animPage===pages-1?'disabled':''}>›</button><span class="v4-page-line"></span></nav></section></div></div>`;
 bindAnimTabs();$$('[data-family]',content).forEach(b=>b.addEventListener('click',()=>{family=b.dataset.family;animPage=0;renderAnimatronics()}));$$('[data-v4-page]',content).forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;animPage=Number(b.dataset.v4Page);renderAnimatronics()}));
 const gallery=$('.v4-character-grid',content);let swipe=null;gallery.addEventListener('pointerdown',e=>{swipe={x:e.clientX,y:e.clientY}});gallery.addEventListener('pointercancel',()=>swipe=null);gallery.addEventListener('pointerup',e=>{if(!swipe)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.5){const next=Math.max(0,Math.min(pages-1,animPage+(dx<0?1:-1)));if(next!==animPage){e.preventDefault();animPage=next;renderAnimatronics()}}});
 $$('[data-anim-card]',content).forEach(b=>b.addEventListener('click',async()=>{if(characterBusy)return;characterBusy=true;$$('[data-anim-card]',content).forEach(x=>x.disabled=true);try{window.__FNAF_RUNTIME?.mark?.('character:select-request');await window.__FNAF_ANIM.applyCharacter(b.dataset.animCard,{reset:true,close:false});window.__FNAF_RUNTIME?.mark?.('character:ready');if(view==='animatronics'&&window.__FNAF_ANIM.getCurrent?.()===b.dataset.animCard)close()}catch(err){console.error('Character selection failed',err)}finally{characterBusy=false;if(view==='animatronics'&&root.dataset.layout004==='anim')renderAnimatronics()}}))}

 function bindAnimTabs(){$$('[data-atab]',content).forEach(b=>b.addEventListener('click',()=>{animTab=b.dataset.atab;animPage=0;renderAnimatronics()}))}
 function render(){if(view==='bonus')renderBonuses();else if(view==='stats'){delete root.dataset.layout004;renderStats();}else if(view==='animatronics')renderAnimatronics();}

 progress.on(type=>{if(view==='stats'&&['task','timer','daily','mastery'].includes(type))renderStats();if(view==='bonus'&&['task','timer','daily'].includes(type)){refreshBonusCards();if(type==='daily')renderDaily()} });
 setInterval(()=>{if(view!=='bonus')return;refreshBonusCards();if(Date.now()>=badgeNextRefresh)renderDaily()},1000);
 window.addEventListener('fnaf-language-applied',()=>{if(view)render()});
 window.__FNAF_META_UI={version:'2.19-preview004',open,close,get view(){return view},isOpen:()=>!!view,render,fit};document.documentElement.dataset.metaUiV219='ready';console.info('[FNAF v1.81] Meta UI ready')
}
boot();
})();

;
