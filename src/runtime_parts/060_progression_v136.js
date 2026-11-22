// progression_v136.js
(()=>{
"use strict";
// Keep the v1.35 storage keys so existing test progress migrates instead of being wiped.
const KEY='fnaf-meta-v135';
const CLOUD_KEY='meta_v135';
const VERSION=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const now=()=>Date.now();

const TASK_CHAINS=[
  [
    {id:'kills_15',kind:'kills',target:15,reward:15,title:'Убей аниматроников 15 раз'},
    {id:'kills_30',kind:'kills',target:30,reward:20,title:'Убей аниматроников 30 раз'},
    {id:'kills_60',kind:'kills',target:60,reward:25,title:'Убей аниматроников 60 раз'},
    {id:'kills_100',kind:'kills',target:100,reward:35,title:'Убей аниматроников 100 раз'},
    {id:'kills_150',kind:'kills',target:150,reward:45,title:'Убей аниматроников 150 раз'},
    {id:'kills_250',kind:'kills',target:250,reward:60,title:'Убей аниматроников 250 раз'}
  ],
  [
    {id:'gems_100k',kind:'gemsEarned',target:100000,reward:15,title:'Заработай 100K гемов'},
    {id:'gems_250k',kind:'gemsEarned',target:250000,reward:20,title:'Заработай 250K гемов'},
    {id:'gems_500k',kind:'gemsEarned',target:500000,reward:25,title:'Заработай 500K гемов'},
    {id:'gems_750k',kind:'gemsEarned',target:750000,reward:35,title:'Заработай 750K гемов'},
    {id:'gems_1m',kind:'gemsEarned',target:1000000,reward:45,title:'Заработай 1M гемов'},
    {id:'gems_2m',kind:'gemsEarned',target:2000000,reward:60,title:'Заработай 2M гемов'}
  ],
  [
    {id:'anims_10',kind:'animUnlocked',target:10,reward:15,title:'Разблокируй 10 аниматроников'},
    {id:'anims_15',kind:'animUnlocked',target:15,reward:20,title:'Разблокируй 15 аниматроников'},
    {id:'anims_20',kind:'animUnlocked',target:20,reward:25,title:'Разблокируй 20 аниматроников'},
    {id:'anims_24',kind:'animUnlocked',target:24,reward:35,title:'Разблокируй 24 аниматроника'},
    {id:'anims_27',kind:'animUnlocked',target:27,reward:45,title:'Разблокируй 27 аниматроников'},
    {id:'anims_future',kind:'animUnlocked',target:30,reward:60,title:'Разблокируй 30 аниматроников'}
  ],
  [
    {id:'weapons_10',kind:'weaponUnlocked',target:10,reward:15,title:'Разблокируй 10 оружий'},
    {id:'weapons_15',kind:'weaponUnlocked',target:15,reward:20,title:'Разблокируй 15 оружий'},
    {id:'weapons_20',kind:'weaponUnlocked',target:20,reward:25,title:'Разблокируй 20 оружий'},
    {id:'weapons_25',kind:'weaponUnlocked',target:25,reward:30,title:'Разблокируй 25 оружий'},
    {id:'weapons_30',kind:'weaponUnlocked',target:30,reward:40,title:'Разблокируй 30 оружий'},
    {id:'weapons_35',kind:'weaponUnlocked',target:35,reward:50,title:'Разблокируй 35 оружий'},
    {id:'weapons_40',kind:'weaponUnlocked',target:40,reward:60,title:'Разблокируй 40 оружий'}
  ]
];
const TASK_TOTAL=TASK_CHAINS.reduce((s,c)=>s+c.length,0);
const TASK_IDS=new Set(TASK_CHAINS.flat().map(t=>t.id));
const DAILY_MAX=7;
const DAILY_REWARDS={
  1:{type:'gems',amount:1500,label:'1 500'},2:{type:'gems',amount:3000,label:'3 000'},
  3:{type:'gems',amount:5000,label:'5 000'},4:{type:'gems',amount:7500,label:'7 500'},
  5:{type:'gems',amount:10000,label:'10K'},6:{type:'gems',amount:15000,label:'15K'},
  7:{type:'special',amount:25000,label:'АНИМАТРОНИК + 25K',placeholder:'animatronic'}
};
function defaults(){return{
  version:VERSION,createdAt:now(),updatedAt:now(),playSeconds:0,damageDealt:0,gemsEarned:0,limbsDetached:0,
  taskChains:[0,0,0,0],taskClaimed:[],timerClaims:0,daily:{streak:0,lastClaimDay:null,claimed:[]},
  entitlements:{noReload:false,noAds:false,premiumWeapons:[],premiumAnimatronics:[],premiumBackgrounds:[]},
  mastery:{weapons:{},animatronics:{}},
  masteryProgress:{weapons:{},animatronics:{}},backgroundsUnlocked:['office_fnaf2'],selectedBackground:'office_fnaf2'
}}
function merge(base,extra){
  const out={...base,...extra,version:VERSION};
  out.daily={...base.daily,...(extra.daily||{})};out.entitlements={...base.entitlements,...(extra.entitlements||{})};
  out.mastery={...base.mastery,...(extra.mastery||{}),weapons:{...base.mastery.weapons,...(extra.mastery?.weapons||{})},animatronics:{...base.mastery.animatronics,...(extra.mastery?.animatronics||{})}};
  out.masteryProgress={...base.masteryProgress,...(extra.masteryProgress||{}),weapons:{...base.masteryProgress.weapons,...(extra.masteryProgress?.weapons||{})},animatronics:{...base.masteryProgress.animatronics,...(extra.masteryProgress?.animatronics||{})}};
  out.taskChains=Array.isArray(extra.taskChains)?extra.taskChains.slice(0,4):base.taskChains.slice();while(out.taskChains.length<4)out.taskChains.push(0);
  out.taskChains=out.taskChains.map((v,i)=>clamp(Math.floor(num(v)),0,TASK_CHAINS[i].length));
  out.taskClaimed=Array.isArray(extra.taskClaimed)?extra.taskClaimed.filter(id=>TASK_IDS.has(id)):[];
  out.daily.streak=clamp(Math.floor(num(out.daily.streak)),0,DAILY_MAX);
  out.daily.claimed=Array.isArray(out.daily.claimed)?[...new Set(out.daily.claimed.map(Number).filter(day=>day>=1&&day<=DAILY_MAX))]:[];
  out.backgroundsUnlocked=['office_fnaf2'];
  out.selectedBackground='office_fnaf2';
  // v2.12: the original harpoon slot represented Tank in old releases.
  // Transfer historical Tank mastery once, then reserve harpoon for Cable Gun.
  if(!out.migrations?.tankIdV212){
    out.migrations={...(out.migrations||{}),tankIdV212:true};
    if(Object.prototype.hasOwnProperty.call(out.mastery.weapons,'harpoon')){
      if(!Object.prototype.hasOwnProperty.call(out.mastery.weapons,'tank'))out.mastery.weapons.tank=out.mastery.weapons.harpoon;
      delete out.mastery.weapons.harpoon;
    }
    if(Object.prototype.hasOwnProperty.call(out.masteryProgress.weapons,'harpoon')){
      if(!Object.prototype.hasOwnProperty.call(out.masteryProgress.weapons,'tank'))out.masteryProgress.weapons.tank=out.masteryProgress.weapons.harpoon;
      delete out.masteryProgress.weapons.harpoon;
    }
  }
  return out
}
function load(){try{const v=JSON.parse(GameStore.getItem(KEY)||'null');if(v&&typeof v==='object')return merge(defaults(),v)}catch{}return defaults()}
let state=load(),game=null,limbs=null,lastHp=null,lastCoins=null,lastHits=null,lastKills=null,lastSave=0,lastCloud=0,lastFrame=performance.now(),ready=false;
const listeners=new Set();
function notify(type='change'){state.updatedAt=now();for(const fn of listeners)try{fn(type,state)}catch(e){console.warn('[META v1.36] listener',e)}}
function save(force=false){const t=performance.now();if(!force&&t-lastSave<800)return;lastSave=t;try{GameStore.setItem(KEY,JSON.stringify(state))}catch{}}
function weaponCount(){const list=window.__FNAF_MENU_IDS_V214;if(Array.isArray(list)&&list.length)return list.length;const s=window.__FNAF_WEAPON_HUB?.systems;return s?Math.max(56,Object.keys(s).length):56}
function animCount(){try{return window.__FNAF_ANIM?.list?.().length||30}catch{return 30}}
function masteryStars(){let n=0;for(const group of [state.mastery.weapons,state.mastery.animatronics])for(const arr of Object.values(group||{}))n+=(Array.isArray(arr)?arr:[]).filter(Boolean).length;return n}
function stats(){const gs=game?.stats||{};return{
  hits:num(gs.hits),kills:num(gs.kills),gems:num(gs.coins),bestImpact:num(gs.bestImpact),damageDealt:Math.floor(state.damageDealt),
  gemsEarned:Math.floor(state.gemsEarned),playSeconds:Math.floor(state.playSeconds),limbsDetached:state.limbsDetached,
  weaponUnlocked:(window.__FNAF_ACCESS_V215?.count?.()??weaponCount()),weaponTotal:weaponCount(),animUnlocked:animCount(),animTotal:animCount(),
  backgroundsUnlocked:state.backgroundsUnlocked.length,backgroundTotal:(window.__FNAF_BG_REGISTRY?.length||10),tasksCompleted:state.taskClaimed.length,tasksTotal:TASK_TOTAL,
  masteryStars:masteryStars(),masteryMax:(weaponCount()+animCount())*3
}}
function taskValue(kind){return num(stats()[kind])}
function currentTask(chainIndex){const idx=state.taskChains[chainIndex]||0;return TASK_CHAINS[chainIndex]?.[idx]||null}
function taskProgress(chainIndex){const t=currentTask(chainIndex);if(!t)return{task:null,value:0,ratio:1,complete:true,finished:true};const value=taskValue(t.kind);return{task:t,value,ratio:clamp(value/t.target,0,1),complete:value>=t.target,finished:false}}
async function grantGems(amount){amount=Math.max(0,Math.floor(num(amount)));if(!amount)return 0;if(game?.stats){game.stats.coins=num(game.stats.coins)+amount;GameStore.setItem('freddy-v11-stats',JSON.stringify(game.stats))}state.gemsEarned+=amount;if(game?.stats)lastCoins=num(game.stats.coins,0);save(true);notify('gems');return amount}
async function spendGems(amount){amount=Math.max(0,Math.floor(num(amount)));if(!amount)return true;const coins=num(game?.stats?.coins,0);if(coins<amount)return false;if(game?.stats){game.stats.coins=coins-amount;lastCoins=game.stats.coins;try{GameStore.setItem('freddy-v11-stats',JSON.stringify(game.stats))}catch{};}save(true);notify('gems-spent');return true}
function backgroundUnlocked(id){return state.backgroundsUnlocked.includes(String(id))}
function selectBackground(id){id=String(id||'office_fnaf2');if(!backgroundUnlocked(id))return false;state.selectedBackground=id;save(true);notify('background-selected');return true}
function unlockBackground(id){id=String(id||'');if(!id)return false;if(!state.backgroundsUnlocked.includes(id))state.backgroundsUnlocked.push(id);save(true);notify('background-unlocked');return true}
async function buyBackground(id,price){id=String(id||'');if(!id)return{ok:false,reason:'invalid'};if(backgroundUnlocked(id)){selectBackground(id);return{ok:true,already:true}};price=Math.max(0,Math.floor(num(price)));if(!(await spendGems(price)))return{ok:false,reason:'coins'};unlockBackground(id);selectBackground(id);return{ok:true}}
async function claimTask(chainIndex){const p=taskProgress(chainIndex);if(!p.task||!p.complete)return false;await grantGems(p.task.reward||15);if(!state.taskClaimed.includes(p.task.id))state.taskClaimed.push(p.task.id);state.taskChains[chainIndex]=(state.taskChains[chainIndex]||0)+1;save(true);notify('task');return true}
function timerDue(){return Math.max(0,Math.floor(state.playSeconds/300)-state.timerClaims)}
function timerRemaining(){if(timerDue()>0)return 0;return Math.max(0,300-(state.playSeconds-state.timerClaims*300))}
async function claimTimer(){if(timerDue()<1)return false;state.timerClaims++;await grantGems(15);save(true);notify('timer');return true}
const dayKey=ms=>{const d=new Date(ms);return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`};
const diffDays=(a,b)=>{const A=Date.parse(a+'T00:00:00Z'),B=Date.parse(b+'T00:00:00Z');return Math.round((B-A)/86400000)};
async function dailyStatus(){const ms=await (window.FNAF_SDK?.serverTime?.()||Promise.resolve(Date.now()));const today=dayKey(ms),d=state.daily;let canClaim=false,next=Math.min(DAILY_MAX,(d.streak||0)+1),reset=false;if(!d.lastClaimDay)canClaim=true;else{const dd=diffDays(d.lastClaimDay,today);if((d.streak||0)>=DAILY_MAX){canClaim=false;next=DAILY_MAX}else if(dd===0)canClaim=false;else if(dd===1)canClaim=true;else if(dd>1){canClaim=true;next=1;reset=true}}return{today,canClaim,nextDay:next,reset,streak:d.streak||0,claimed:d.claimed.slice()}}
async function claimDaily(){const st=await dailyStatus();if(!st.canClaim)return{ok:false,reason:'already'};if(st.reset){state.daily.streak=0;state.daily.claimed=[]}const day=Math.min(DAILY_MAX,(state.daily.streak||0)+1),reward=DAILY_REWARDS[day];state.daily.streak=day;state.daily.lastClaimDay=st.today;if(!state.daily.claimed.includes(day))state.daily.claimed.push(day);if(reward?.amount)await grantGems(reward.amount);save(true);notify('daily');return{ok:true,day,reward}}
function formatTime(sec){sec=Math.max(0,Math.ceil(sec));const m=Math.floor(sec/60),s=sec%60;return `${m}:${String(s).padStart(2,'0')}`}

function activeWeapon(){return window.__FNAF_ACTIVE_WEAPON||null}
function activeAnim(){return window.__FNAF_ANIM?.getCurrent?.()||game?.animatronicId||'freddy'}
function wprog(id){if(!id)return null;return state.masteryProgress.weapons[id]||(state.masteryProgress.weapons[id]={hits:0,kills:0})}
function aprog(id){if(!id)return null;return state.masteryProgress.animatronics[id]||(state.masteryProgress.animatronics[id]={kills:0,limbs:0,killWeapons:[]})}
function setStars(group,id,next){const old=state.mastery[group][id]||[false,false,false];let changed=false;for(let i=0;i<3;i++)if(!!old[i]!==!!next[i])changed=true;if(changed){state.mastery[group][id]=next;notify('mastery');save()}return changed}
function refreshWeapon(id){const p=wprog(id);if(!p)return;setStars('weapons',id,[p.hits>=25,p.hits>=50,p.kills>=5])}
function refreshAnim(id){const p=aprog(id);if(!p)return;setStars('animatronics',id,[p.kills>=3,p.limbs>=1,(p.killWeapons?.length||0)>=3])}
function recordHitDelta(delta){const w=activeWeapon();if(!w||delta<=0)return;const p=wprog(w);p.hits+=delta;refreshWeapon(w)}
function recordKillDelta(delta){if(delta<=0)return;const w=activeWeapon(),a=activeAnim();if(w){const p=wprog(w);p.kills+=delta;refreshWeapon(w)}if(a){const p=aprog(a);p.kills+=delta;if(w&&!p.killWeapons.includes(w))p.killWeapons.push(w);refreshAnim(a)}}
function patchLimbCounter(){limbs=window.__FNAF_LIMBS_V127;if(!limbs||limbs.__meta136Patched)return;limbs.__meta136Patched=true;const orig=limbs.sever.bind(limbs);limbs.sever=function(...args){const before=this.detached?.size||0,r=orig(...args),after=this.detached?.size||0;if(r&&after>before){const d=Math.max(1,after-before);state.limbsDetached+=d;const a=activeAnim();if(a){const p=aprog(a);p.limbs+=d;refreshAnim(a)}save();notify('limb')}return r}}
function tick(ms){if(!ready){requestAnimationFrame(tick);return}const dt=clamp((ms-lastFrame)/1000,0,.1);lastFrame=ms;if(!document.hidden&&!window.__FNAF_PLATFORM_PAUSED&&!window.__FNAF_UI?.modal)state.playSeconds+=dt;
  if(game){const hp=num(game.hp,NaN);if(Number.isFinite(hp)){if(lastHp!=null&&hp<lastHp&&lastHp-hp<100000)state.damageDealt+=lastHp-hp;lastHp=hp}const coins=num(game.stats?.coins,0);if(lastCoins!=null&&coins>lastCoins)state.gemsEarned+=coins-lastCoins;lastCoins=coins;
    const hits=num(game.stats?.hits,0),kills=num(game.stats?.kills,0);if(lastHits!=null&&hits>lastHits)recordHitDelta(hits-lastHits);if(lastKills!=null&&kills>lastKills)recordKillDelta(kills-lastKills);lastHits=hits;lastKills=kills}
  if(ms-lastSave>1500)save();requestAnimationFrame(tick)}
function boot(){game=window.__FNAF_GAME;if(!game||!window.__FNAF_UI||!window.__FNAF_WEAPON_HUB||!window.__FNAF_ANIM||!window.__FNAF_LIMBS_V127){setTimeout(boot,50);return}if(window.__FNAF_META_PROGRESS)return;lastHp=num(game.hp,NaN);lastCoins=num(game.stats?.coins,0);lastHits=num(game.stats?.hits,0);lastKills=num(game.stats?.kills,0);patchLimbCounter();ready=true;lastFrame=performance.now();requestAnimationFrame(tick);addEventListener('pagehide',()=>save(true));addEventListener('beforeunload',()=>save(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true)});
  const pendingClaims=new Set();
  function claimOnce(key,fn){return async(...args)=>{const id=key+String(args[0]??'');if(pendingClaims.has(id))return false;pendingClaims.add(id);try{return await fn(...args)}finally{pendingClaims.delete(id)}}}
  window.__FNAF_META_PROGRESS={version:'1.80',get state(){return state},stats,TASK_CHAINS,TASK_TOTAL,DAILY_REWARDS,currentTask,taskProgress,claimTask:claimOnce('task',claimTask),timerDue,timerRemaining,claimTimer:claimOnce('timer',claimTimer),dailyStatus,claimDaily:claimOnce('daily',claimDaily),grantGems,spendGems,backgroundUnlocked,unlockBackground,selectBackground,buyBackground,formatTime,on(fn){listeners.add(fn);return()=>listeners.delete(fn)},save:()=>save(true)};document.documentElement.dataset.progressionV136='ready';console.info('[FNAF v1.36] progression + mastery tracking ready')}
boot();
})();

;
