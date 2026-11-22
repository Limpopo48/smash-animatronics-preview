// animatronics_patch.js
(()=>{
"use strict";

const STORAGE_KEY='fnaf-selected-animatronic';
const PARTS=['footL','footR','foreArmL','foreArmR','handL','handR','head_idle','jaw_idle','pelvis','r0_head','r0_jaw','r1_head','r1_jaw','r2_head','r2_jaw','shinL','shinR','thighL','thighR','torso','upperArmL','upperArmR','microphone'];
const BODY_PARTS=['footL','footR','foreArmL','foreArmR','handL','handR','head_idle','jaw_idle','pelvis','shinL','shinR','thighL','thighR','torso','upperArmL','upperArmR','microphone'];
const STANDARD_KEYS=[];
for(let s=0;s<3;s++) for(const p of PARTS) STANDARD_KEYS.push(`s${s}_${p}`);

const CHAR_META={
  freddy:{id:'freddy',label:'FREDDY',accent:'#9e6d3c',feel:'КЛАССИКА',physics:{}},
  bonnie:{id:'bonnie',label:'BONNIE',accent:'#7256df',base:'assets/animatronics/bonnie',preview:'assets/ui/anim_portraits/bonnie.webp',feel:'УПРУГИЙ · ЛЁГКИЙ',physics:window.__FNAF_CLASSIC_RIG.profiles.bonnie},
  chica:{id:'chica',label:'CHICA',accent:'#d3a92d',base:'assets/animatronics/chica',preview:'assets/ui/anim_portraits/chica.webp',feel:'ТЯЖЁЛЫЙ ВЕРХ · ИНЕРТНЫЙ',physics:window.__FNAF_CLASSIC_RIG.profiles.chica},
  foxy:{id:'foxy',label:'FOXY',accent:'#b43b31',base:'assets/animatronics/foxy',preview:'assets/ui/anim_portraits/foxy.webp',feel:'ЛЁГКИЙ · РЕЗКИЙ',physics:window.__FNAF_CLASSIC_RIG.profiles.foxy},
  toy_freddy:{id:'toy_freddy',label:'TOY FREDDY',accent:'#c67d39',base:'assets/animatronics/toy_freddy',preview:'assets/ui/anim_portraits/toy_freddy.webp',feel:'ТЯЖЁЛЫЙ · ИНЕРТНЫЙ',physics:window.__FNAF_CLASSIC_RIG.profiles.toy_freddy},
  toy_bonnie:{id:'toy_bonnie',label:'TOY BONNIE',accent:'#248fe2',base:'assets/animatronics/toy_bonnie',preview:'assets/ui/anim_portraits/toy_bonnie.webp',feel:'УПРУГИЙ · ЛЁГКИЙ',physics:window.__FNAF_CLASSIC_RIG.profiles.toy_bonnie},
  toy_chica:{id:'toy_chica',label:'TOY CHICA',accent:'#e2b522',base:'assets/animatronics/toy_chica',preview:'assets/ui/anim_portraits/toy_chica.webp',feel:'СРЕДНИЙ · СБАЛАНСИРОВАННЫЙ',physics:window.__FNAF_CLASSIC_RIG.profiles.toy_chica},
  circus_baby:{id:'circus_baby',label:'CIRCUS BABY',accent:'#d53a43',base:'assets/animatronics/circus_baby',preview:'assets/ui/anim_portraits/circus_baby.webp',feel:'СЕРВО · СРЕДНЕ-ТЯЖЁЛАЯ',physics:window.__FNAF_CLASSIC_RIG.profiles.circus_baby,rig:{spine:.83,neck:.81,shoulder:.88,elbow:.89,wrist:.93,hip:.85,knee:.87,ankle:.89,torque:1.12},premium:true},
  glamrock_freddy:{id:'glamrock_freddy',label:'GLAMROCK FREDDY',accent:'#38b8c9',base:'assets/animatronics/glamrock_freddy',preview:'assets/ui/anim_portraits/glamrock_freddy.webp',feel:'ПРЕМИУМ · ТЯЖЁЛЫЙ ТАНК',physics:window.__FNAF_CLASSIC_RIG.profiles.glamrock_freddy,rig:{spine:.89,neck:.87,shoulder:.93,elbow:.92,wrist:.95,hip:.90,knee:.91,ankle:.92,torque:1.18},premium:true},
  roxanne_wolf:{id:'roxanne_wolf',label:'ROXANNE WOLF',accent:'#a23abb',base:'assets/animatronics/roxanne_wolf',preview:'assets/ui/anim_portraits/roxanne_wolf.webp',feel:'ПРЕМИУМ · БЫСТРАЯ И ГИБКАЯ',physics:window.__FNAF_CLASSIC_RIG.profiles.roxanne_wolf,rig:{spine:.72,neck:.73,shoulder:.79,elbow:.82,wrist:.89,hip:.76,knee:.80,ankle:.84,torque:1.05},premium:true},
  nightmare_freddy:{id:'nightmare_freddy',label:'NIGHTMARE FREDDY',accent:'#6f4931',base:'assets/animatronics/nightmare_freddy',preview:'assets/ui/anim_portraits/nightmare_freddy.webp',feel:'ТЯЖЁЛЫЙ · ЖЁСТКИЙ',physics:{massScale:1.10,restitution:.043,linearDamping:.185,angularDamping:.64,dragHz:6.1,dragDamping:.96,recoveryDelay:1.60,recoveryDuration:2.88},rig:{spine:.84,neck:.84,shoulder:.90,elbow:.90,wrist:.94,hip:.86,knee:.88,ankle:.90,torque:1.12}},
  nightmare_bonnie:{id:'nightmare_bonnie',label:'NIGHTMARE BONNIE',accent:'#493b9e',base:'assets/animatronics/nightmare_bonnie',preview:'assets/ui/anim_portraits/nightmare_bonnie.webp',feel:'СИЛЬНЫЙ · УПРУГИЙ',physics:{massScale:1.04,restitution:.050,linearDamping:.175,angularDamping:.60,dragHz:6.25,dragDamping:.95,recoveryDelay:1.54,recoveryDuration:2.74},rig:{spine:.82,neck:.80,shoulder:.88,elbow:.88,wrist:.92,hip:.84,knee:.86,ankle:.88,torque:1.12}},
  nightmare_chica:{id:'nightmare_chica',label:'NIGHTMARE CHICA',accent:'#b79117',base:'assets/animatronics/nightmare_chica',preview:'assets/ui/anim_portraits/nightmare_chica.webp',feel:'ТЯЖЁЛЫЙ ВЕРХ · СТАБИЛЬНЫЙ',physics:{massScale:1.07,restitution:.046,linearDamping:.18,angularDamping:.62,dragHz:6.15,dragDamping:.96,recoveryDelay:1.58,recoveryDuration:2.82},rig:{spine:.84,neck:.82,shoulder:.88,elbow:.89,wrist:.93,hip:.85,knee:.87,ankle:.89,torque:1.13}},
  nightmare_foxy:{id:'nightmare_foxy',label:'NIGHTMARE FOXY',accent:'#8d241e',base:'assets/animatronics/nightmare_foxy',preview:'assets/ui/anim_portraits/nightmare_foxy.webp',feel:'РЕЗКИЙ · ПОДВИЖНЫЙ',physics:{massScale:.96,restitution:.052,linearDamping:.17,angularDamping:.60,dragHz:6.5,dragDamping:.95,recoveryDelay:1.48,recoveryDuration:2.66},rig:{spine:.76,neck:.76,shoulder:.84,elbow:.86,wrist:.90,hip:.80,knee:.83,ankle:.86,torque:1.12}},

  puppet:{id:'puppet',label:'THE PUPPET',accent:'#d8d8e0',base:'assets/animatronics/puppet',preview:'assets/ui/anim_portraits/puppet.webp',feel:'ЛЁГКАЯ · ГИБКАЯ',physics:{massScale:.82,restitution:.062,linearDamping:.14,angularDamping:.49,dragHz:6.9,dragDamping:.92,recoveryDelay:1.38,recoveryDuration:2.46},rig:{spine:.72,neck:.72,shoulder:.76,elbow:.80,wrist:.88,hip:.74,knee:.78,ankle:.82,torque:1.04}},
  balloon_boy:{id:'balloon_boy',label:'BALLOON BOY',accent:'#d94a3e',base:'assets/animatronics/balloon_boy',preview:'assets/ui/anim_portraits/balloon_boy.webp',feel:'КОМПАКТНЫЙ · ПРУЖИНИСТЫЙ',physics:{massScale:.91,restitution:.064,linearDamping:.15,angularDamping:.52,dragHz:6.75,dragDamping:.93,recoveryDelay:1.42,recoveryDuration:2.55},rig:{spine:.80,neck:.84,shoulder:.86,elbow:.87,wrist:.92,hip:.82,knee:.85,ankle:.88,torque:1.06}},
  old_golden_freddy:{id:'old_golden_freddy',label:'WITHERED GOLDEN FREDDY',accent:'#c69a24',base:'assets/animatronics/old_golden_freddy',preview:'assets/ui/anim_portraits/old_golden_freddy.webp',feel:'ТЯЖЁЛЫЙ · ВЯЗКИЙ',physics:{massScale:1.11,restitution:.039,linearDamping:.205,angularDamping:.69,dragHz:5.85,dragDamping:.98,recoveryDelay:1.74,recoveryDuration:3.10},rig:{spine:.84,neck:.84,shoulder:.88,elbow:.89,wrist:.92,hip:.85,knee:.87,ankle:.89,torque:1.13}},
  nightmare_golden_freddy:{id:'nightmare_golden_freddy',label:'NIGHTMARE GOLDEN FREDDY',accent:'#c58a18',base:'assets/animatronics/nightmare_golden_freddy',preview:'assets/ui/anim_portraits/nightmare_golden_freddy.webp',feel:'ОЧЕНЬ ТЯЖЁЛЫЙ · ЖЁСТКИЙ',physics:{massScale:1.16,restitution:.041,linearDamping:.19,angularDamping:.67,dragHz:5.95,dragDamping:.97,recoveryDelay:1.66,recoveryDuration:3.00},rig:{spine:.87,neck:.85,shoulder:.91,elbow:.91,wrist:.94,hip:.88,knee:.90,ankle:.91,torque:1.15}},
  mangle:{id:'mangle',label:'MANGLE',accent:'#e45b9c',base:'assets/animatronics/mangle',preview:'assets/ui/anim_portraits/mangle.webp',feel:'ЛЁГКАЯ · ХАОТИЧНАЯ',physics:{massScale:.90,restitution:.064,linearDamping:.145,angularDamping:.51,dragHz:6.8,dragDamping:.93,recoveryDelay:1.42,recoveryDuration:2.52},rig:{spine:.70,neck:.72,shoulder:.78,elbow:.82,wrist:.90,hip:.74,knee:.80,ankle:.84,torque:1.10}},
  springtrap:{id:'springtrap',label:'SPRINGTRAP',accent:'#6d7130',base:'assets/animatronics/springtrap',preview:'assets/ui/anim_portraits/springtrap.webp',feel:'ТЯЖЁЛЫЙ · ЖЁСТКИЙ',physics:{massScale:1.13,restitution:.041,linearDamping:.19,angularDamping:.66,dragHz:6.0,dragDamping:.97,recoveryDelay:1.64,recoveryDuration:2.96},rig:{spine:.86,neck:.82,shoulder:.88,elbow:.89,wrist:.92,hip:.86,knee:.88,ankle:.90,torque:1.14}},
  golden_freddy:{id:'golden_freddy',label:'GOLDEN FREDDY',accent:'#b58a18',base:'assets/animatronics/golden_freddy',preview:'assets/ui/anim_portraits/golden_freddy.webp',feel:'ВЯЗКИЙ · ТЯЖЁЛЫЙ',physics:window.__FNAF_CLASSIC_RIG.profiles.golden_freddy},
  withered_freddy:{id:'withered_freddy',label:'WITHERED FREDDY',accent:'#80502f',base:'assets/animatronics/withered_freddy',preview:'assets/ui/anim_portraits/withered_freddy.webp',feel:'МАССИВНЫЙ · УСТОЙЧИВЫЙ',physics:{massScale:1.12,restitution:.044,linearDamping:.185,angularDamping:.64,dragHz:6.05,dragDamping:.97,recoveryDelay:1.62,recoveryDuration:2.92},rig:{spine:.86,neck:.86,shoulder:.90,elbow:.90,wrist:.93,hip:.87,knee:.89,ankle:.91,torque:1.13}},
  withered_bonnie:{id:'withered_bonnie',label:'WITHERED BONNIE',accent:'#51458b',base:'assets/animatronics/withered_bonnie',preview:'assets/ui/anim_portraits/withered_bonnie.webp',feel:'АСИММЕТРИЧНЫЙ · НЕУСТОЙЧИВЫЙ',physics:{massScale:.98,restitution:.052,linearDamping:.17,angularDamping:.58,dragHz:6.35,dragDamping:.95,recoveryDelay:1.50,recoveryDuration:2.70},rig:{spine:.80,neck:.78,shoulder:.84,elbow:.86,wrist:.90,hip:.82,knee:.85,ankle:.88,torque:1.08}},
  withered_chica:{id:'withered_chica',label:'WITHERED CHICA',accent:'#b8911f',base:'assets/animatronics/withered_chica',preview:'assets/ui/anim_portraits/withered_chica.webp',feel:'ТЯЖЁЛЫЙ ВЕРХ · ИНЕРТНЫЙ',physics:{massScale:1.09,restitution:.045,linearDamping:.185,angularDamping:.63,dragHz:6.1,dragDamping:.97,recoveryDelay:1.61,recoveryDuration:2.90},rig:{spine:.85,neck:.81,shoulder:.88,elbow:.89,wrist:.92,hip:.86,knee:.88,ankle:.90,torque:1.13}},

  phantom_freddy:{id:'phantom_freddy',label:'PHANTOM FREDDY',accent:'#6d7a2c',base:'assets/animatronics/phantom_freddy',preview:'assets/ui/anim_portraits/phantom_freddy.webp',feel:'ТЯЖЁЛЫЙ · ЖЁСТКИЙ',physics:{massScale:1.08,restitution:.044,linearDamping:.18,angularDamping:.63,dragHz:6.1,dragDamping:.96,recoveryDelay:1.58,recoveryDuration:2.84},rig:{spine:.84,neck:.84,shoulder:.89,elbow:.89,wrist:.93,hip:.85,knee:.87,ankle:.89,torque:1.12}},
  phantom_chica:{id:'phantom_chica',label:'PHANTOM CHICA',accent:'#7f842b',base:'assets/animatronics/phantom_chica',preview:'assets/ui/anim_portraits/phantom_chica.webp',feel:'ТЯЖЁЛЫЙ ВЕРХ · СТАБИЛЬНЫЙ',physics:{massScale:1.06,restitution:.046,linearDamping:.18,angularDamping:.62,dragHz:6.15,dragDamping:.96,recoveryDelay:1.58,recoveryDuration:2.82},rig:{spine:.84,neck:.82,shoulder:.88,elbow:.89,wrist:.93,hip:.85,knee:.87,ankle:.89,torque:1.12}},
  phantom_puppet:{id:'phantom_puppet',label:'PHANTOM PUPPET',accent:'#78806d',base:'assets/animatronics/phantom_puppet',preview:'assets/ui/anim_portraits/phantom_puppet.webp',feel:'ЛЁГКАЯ · ГИБКАЯ',physics:{massScale:.80,restitution:.062,linearDamping:.14,angularDamping:.49,dragHz:6.9,dragDamping:.92,recoveryDelay:1.38,recoveryDuration:2.46},rig:{spine:.72,neck:.72,shoulder:.76,elbow:.80,wrist:.88,hip:.74,knee:.78,ankle:.82,torque:1.04}},
  phantom_balloon_boy:{id:'phantom_balloon_boy',label:'PHANTOM BALLOON BOY',accent:'#71812f',base:'assets/animatronics/phantom_balloon_boy',preview:'assets/ui/anim_portraits/phantom_balloon_boy.webp',feel:'КОМПАКТНЫЙ · ПРУЖИНИСТЫЙ',physics:{massScale:.86,restitution:.064,linearDamping:.15,angularDamping:.52,dragHz:6.75,dragDamping:.93,recoveryDelay:1.42,recoveryDuration:2.55},rig:{spine:.80,neck:.84,shoulder:.86,elbow:.87,wrist:.92,hip:.82,knee:.85,ankle:.88,torque:1.06}},
  phantom_bonnie:{id:'phantom_bonnie',label:'PHANTOM BONNIE',accent:'#5f667f',base:'assets/animatronics/phantom_bonnie',preview:'assets/ui/anim_portraits/phantom_bonnie.webp',feel:'СИЛЬНЫЙ · УПРУГИЙ',physics:{massScale:1.02,restitution:.051,linearDamping:.17,angularDamping:.59,dragHz:6.3,dragDamping:.95,recoveryDelay:1.52,recoveryDuration:2.72},rig:{spine:.82,neck:.80,shoulder:.88,elbow:.88,wrist:.92,hip:.84,knee:.86,ankle:.88,torque:1.11}},
  withered_foxy:{id:'withered_foxy',label:'WITHERED FOXY',accent:'#9f3028',base:'assets/animatronics/withered_foxy',preview:'assets/ui/anim_portraits/withered_foxy.webp',feel:'ЛЁГКИЙ · РЕЗКИЙ',physics:{massScale:.95,restitution:.055,linearDamping:.165,angularDamping:.57,dragHz:6.55,dragDamping:.94,recoveryDelay:1.47,recoveryDuration:2.64},rig:{spine:.75,neck:.74,shoulder:.83,elbow:.85,wrist:.90,hip:.79,knee:.82,ankle:.85,torque:1.12}},

};
const ORDER=['freddy','bonnie','chica','foxy','golden_freddy','toy_freddy','toy_bonnie','toy_chica','mangle','balloon_boy','puppet','withered_freddy','withered_bonnie','withered_chica','withered_foxy','old_golden_freddy','springtrap','nightmare_freddy','nightmare_bonnie','nightmare_chica','nightmare_foxy','nightmare_golden_freddy','phantom_freddy','phantom_chica','phantom_puppet','phantom_balloon_boy','phantom_bonnie','circus_baby','glamrock_freddy','roxanne_wolf'];
const ANIM_I18N={
 ru:{
  names:{phantom_freddy:'ФАНТОМНЫЙ ФРЕДДИ',phantom_chica:'ФАНТОМНАЯ ЧИКА',phantom_puppet:'ФАНТОМНАЯ МАРИОНЕТКА',phantom_balloon_boy:'ФАНТОМНЫЙ БАЛУН БОЙ',phantom_bonnie:'ФАНТОМНЫЙ БОННИ',freddy:'ФРЕДДИ',bonnie:'БОННИ',chica:'ЧИКА',foxy:'ФОКСИ',golden_freddy:'ЗОЛОТОЙ ФРЕДДИ',toy_freddy:'ТОЙ ФРЕДДИ',toy_bonnie:'ТОЙ БОННИ',toy_chica:'ТОЙ ЧИКА',mangle:'МАНГЛ',withered_freddy:'ОЛД ФРЕДДИ',withered_bonnie:'ОЛД БОННИ',withered_chica:'ОЛД ЧИКА',withered_foxy:'ОЛД ФОКСИ',springtrap:'СПРИНГТРАП',nightmare_freddy:'КОШМАРНЫЙ ФРЕДДИ',nightmare_bonnie:'КОШМАРНЫЙ БОННИ',nightmare_chica:'КОШМАРНАЯ ЧИКА',nightmare_foxy:'КОШМАРНЫЙ ФОКСИ',puppet:'МАРИОНЕТКА',balloon_boy:'БАЛУН БОЙ',old_golden_freddy:'ОЛД ГОЛДЕН ФРЕДДИ',nightmare_golden_freddy:'КОШМАРНЫЙ ГОЛДЕН ФРЕДДИ',circus_baby:'ЦИРКУС БЭЙБИ',glamrock_freddy:'ГЛЭМРОК ФРЕДДИ',roxanne_wolf:'РОКСАНА ВУЛЬФ'},
  title:'АНИМАТРОНИКИ',sub:'Листайте вбок · финальный дизайн выбора добавим позже',close:'Закрыть',prev:'Назад',next:'Вперёд',badge:'АНИМАТРОНИК',loading:'ЗАГРУЗКА АНИМАТРОНИКА…',
  feel:{'КЛАССИКА':'КЛАССИКА','ЛЁГКИЙ · РЕЗКИЙ':'ЛЁГКИЙ · РЕЗКИЙ','ТЯЖЁЛЫЙ · ИНЕРТНЫЙ':'ТЯЖЁЛЫЙ · ИНЕРТНЫЙ','УПРУГИЙ · ЛЁГКИЙ':'УПРУГИЙ · ЛЁГКИЙ','СРЕДНИЙ · СБАЛАНСИРОВАННЫЙ':'СРЕДНИЙ · СБАЛАНСИРОВАННЫЙ','ТЯЖЁЛЫЙ · ЖЁСТКИЙ':'ТЯЖЁЛЫЙ · ЖЁСТКИЙ','СИЛЬНЫЙ · УПРУГИЙ':'СИЛЬНЫЙ · УПРУГИЙ','ТЯЖЁЛЫЙ ВЕРХ · СТАБИЛЬНЫЙ':'ТЯЖЁЛЫЙ ВЕРХ · СТАБИЛЬНЫЙ','РЕЗКИЙ · ПОДВИЖНЫЙ':'РЕЗКИЙ · ПОДВИЖНЫЙ','ЛЁГКАЯ · ХАОТИЧНАЯ':'ЛЁГКАЯ · ХАОТИЧНАЯ','ВЯЗКИЙ · ТЯЖЁЛЫЙ':'ВЯЗКИЙ · ТЯЖЁЛЫЙ','МАССИВНЫЙ · УСТОЙЧИВЫЙ':'МАССИВНЫЙ · УСТОЙЧИВЫЙ','АСИММЕТРИЧНЫЙ · НЕУСТОЙЧИВЫЙ':'АСИММЕТРИЧНЫЙ · НЕУСТОЙЧИВЫЙ','ТЯЖЁЛЫЙ ВЕРХ · ИНЕРТНЫЙ':'ТЯЖЁЛЫЙ ВЕРХ · ИНЕРТНЫЙ','ЛЁГКАЯ · ГИБКАЯ':'ЛЁГКАЯ · ГИБКАЯ','КОМПАКТНЫЙ · ПРУЖИНИСТЫЙ':'КОМПАКТНЫЙ · ПРУЖИНИСТЫЙ','ТЯЖЁЛЫЙ · ВЯЗКИЙ':'ТЯЖЁЛЫЙ · ВЯЗКИЙ','ОЧЕНЬ ТЯЖЁЛЫЙ · ЖЁСТКИЙ':'ОЧЕНЬ ТЯЖЁЛЫЙ · ЖЁСТКИЙ','СЕРВО · СРЕДНЕ-ТЯЖЁЛАЯ':'СЕРВО · СРЕДНЕ-ТЯЖЁЛАЯ','ПРЕМИУМ · ТЯЖЁЛЫЙ ТАНК':'ПРЕМИУМ · ТЯЖЁЛЫЙ ТАНК','ПРЕМИУМ · БЫСТРАЯ И ГИБКАЯ':'ПРЕМИУМ · БЫСТРАЯ И ГИБКАЯ'}
 },
 en:{
  names:{phantom_freddy:'PHANTOM FREDDY',phantom_chica:'PHANTOM CHICA',phantom_puppet:'PHANTOM PUPPET',phantom_balloon_boy:'PHANTOM BALLOON BOY',phantom_bonnie:'PHANTOM BONNIE',freddy:'FREDDY',bonnie:'BONNIE',chica:'CHICA',foxy:'FOXY',golden_freddy:'GOLDEN FREDDY',toy_freddy:'TOY FREDDY',toy_bonnie:'TOY BONNIE',toy_chica:'TOY CHICA',mangle:'MANGLE',withered_freddy:'WITHERED FREDDY',withered_bonnie:'WITHERED BONNIE',withered_chica:'WITHERED CHICA',withered_foxy:'WITHERED FOXY',springtrap:'SPRINGTRAP',nightmare_freddy:'NIGHTMARE FREDDY',nightmare_bonnie:'NIGHTMARE BONNIE',nightmare_chica:'NIGHTMARE CHICA',nightmare_foxy:'NIGHTMARE FOXY',puppet:'THE PUPPET',balloon_boy:'BALLOON BOY',old_golden_freddy:'WITHERED GOLDEN FREDDY',nightmare_golden_freddy:'NIGHTMARE GOLDEN FREDDY',circus_baby:'CIRCUS BABY',glamrock_freddy:'GLAMROCK FREDDY',roxanne_wolf:'ROXANNE WOLF'},
  title:'ANIMATRONICS',sub:'Swipe sideways · final selector design comes later',close:'Close',prev:'Previous',next:'Next',badge:'ANIMATRONIC',loading:'LOADING ANIMATRONIC…',
  feel:{'КЛАССИКА':'CLASSIC','ЛЁГКИЙ · РЕЗКИЙ':'LIGHT · QUICK','ТЯЖЁЛЫЙ · ИНЕРТНЫЙ':'HEAVY · INERTIAL','УПРУГИЙ · ЛЁГКИЙ':'BOUNCY · LIGHT','СРЕДНИЙ · СБАЛАНСИРОВАННЫЙ':'MEDIUM · BALANCED','ТЯЖЁЛЫЙ · ЖЁСТКИЙ':'HEAVY · STIFF','СИЛЬНЫЙ · УПРУГИЙ':'STRONG · BOUNCY','ТЯЖЁЛЫЙ ВЕРХ · СТАБИЛЬНЫЙ':'TOP-HEAVY · STABLE','РЕЗКИЙ · ПОДВИЖНЫЙ':'QUICK · MOBILE','ЛЁГКАЯ · ХАОТИЧНАЯ':'LIGHT · CHAOTIC','ВЯЗКИЙ · ТЯЖЁЛЫЙ':'DENSE · HEAVY','МАССИВНЫЙ · УСТОЙЧИВЫЙ':'MASSIVE · STABLE','АСИММЕТРИЧНЫЙ · НЕУСТОЙЧИВЫЙ':'ASYMMETRIC · UNSTABLE','ТЯЖЁЛЫЙ ВЕРХ · ИНЕРТНЫЙ':'TOP-HEAVY · INERTIAL','ЛЁГКАЯ · ГИБКАЯ':'LIGHT · FLEXIBLE','КОМПАКТНЫЙ · ПРУЖИНИСТЫЙ':'COMPACT · BOUNCY','ТЯЖЁЛЫЙ · ВЯЗКИЙ':'HEAVY · DENSE','ОЧЕНЬ ТЯЖЁЛЫЙ · ЖЁСТКИЙ':'VERY HEAVY · STIFF','СЕРВО · СРЕДНЕ-ТЯЖЁЛАЯ':'SERVO · MID-HEAVY','ПРЕМИУМ · ТЯЖЁЛЫЙ ТАНК':'PREMIUM · HEAVY TANK','ПРЕМИУМ · БЫСТРАЯ И ГИБКАЯ':'PREMIUM · QUICK & FLEXIBLE'}
 },
 tr:{
  names:{phantom_freddy:'PHANTOM FREDDY',phantom_chica:'PHANTOM CHICA',phantom_puppet:'PHANTOM PUPPET',phantom_balloon_boy:'PHANTOM BALLOON BOY',phantom_bonnie:'PHANTOM BONNIE',freddy:'FREDDY',bonnie:'BONNIE',chica:'CHICA',foxy:'FOXY',golden_freddy:'GOLDEN FREDDY',toy_freddy:'TOY FREDDY',toy_bonnie:'TOY BONNIE',toy_chica:'TOY CHICA',mangle:'MANGLE',withered_freddy:'WITHERED FREDDY',withered_bonnie:'WITHERED BONNIE',withered_chica:'WITHERED CHICA',withered_foxy:'WITHERED FOXY',springtrap:'SPRINGTRAP',nightmare_freddy:'NIGHTMARE FREDDY',nightmare_bonnie:'NIGHTMARE BONNIE',nightmare_chica:'NIGHTMARE CHICA',nightmare_foxy:'NIGHTMARE FOXY',puppet:'PUPPET',balloon_boy:'BALLOON BOY',old_golden_freddy:'WITHERED GOLDEN FREDDY',nightmare_golden_freddy:'NIGHTMARE GOLDEN FREDDY',circus_baby:'CIRCUS BABY',glamrock_freddy:'GLAMROCK FREDDY',roxanne_wolf:'ROXANNE WOLF'},
  title:'ANİMATRONİKLER',sub:'Yana kaydır · son seçim tasarımı daha sonra eklenecek',close:'Kapat',prev:'Önceki',next:'Sonraki',badge:'ANİMATRONİK',loading:'ANİMATRONİK YÜKLENİYOR…',
  feel:{'КЛАССИКА':'KLASİK','ЛЁГКИЙ · РЕЗКИЙ':'HAFİF · HIZLI','ТЯЖЁЛЫЙ · ИНЕРТНЫЙ':'AĞIR · ATALETLİ','УПРУГИЙ · ЛЁГКИЙ':'ESNEK · HAFİF','СРЕДНИЙ · СБАЛАНСИРОВАННЫЙ':'ORTA · DENGELİ','ТЯЖЁЛЫЙ · ЖЁСТКИЙ':'AĞIR · SERT','СИЛЬНЫЙ · УПРУГИЙ':'GÜÇLÜ · ESNEK','ТЯЖЁЛЫЙ ВЕРХ · СТАБИЛЬНЫЙ':'ÜSTÜ AĞIR · DENGELİ','РЕЗКИЙ · ПОДВИЖНЫЙ':'HIZLI · HAREKETLİ','ЛЁГКАЯ · ХАОТИЧНАЯ':'HAFİF · KAOTİK','ВЯЗКИЙ · ТЯЖЁЛЫЙ':'YOĞUN · AĞIR','МАССИВНЫЙ · УСТОЙЧИВЫЙ':'İRİ · DENGELİ','АСИММЕТРИЧНЫЙ · НЕУСТОЙЧИВЫЙ':'ASİMETRİK · DENGESİZ','ТЯЖЁЛЫЙ ВЕРХ · ИНЕРТНЫЙ':'ÜSTÜ AĞIR · ATALETLİ','ЛЁГКАЯ · ГИБКАЯ':'HAFİF · ESNEK','КОМПАКТНЫЙ · ПРУЖИНИСТЫЙ':'KOMPAKT · ESNEK','ТЯЖЁЛЫЙ · ВЯЗКИЙ':'AĞIR · YOĞUN','ОЧЕНЬ ТЯЖЁЛЫЙ · ЖЁСТКИЙ':'ÇOK AĞIR · SERT','СЕРВО · СРЕДНЕ-ТЯЖЁЛАЯ':'SERVO · ORTA AĞIR','ПРЕМИУМ · ТЯЖЁЛЫЙ ТАНК':'PREMİUM · AĞIR TANK','ПРЕМИУМ · БЫСТРАЯ И ГИБКАЯ':'PREMİUM · HIZLI & ESNEK'}
 }
};
const normLang=l=>l==='en'||l==='tr'?l:'ru';
const copyFor=l=>ANIM_I18N[normLang(l)];
const labelFor=(id,l)=>copyFor(l).names[id]||CHAR_META[id]?.label||id;
const feelFor=(meta,l)=>copyFor(l).feel[meta.feel]||meta.feel;
const VISUAL_TUNE={"foxy":{"headScale":1.02,"headY":4,"armStretch":1.04,"legStretch":1.03,"angles":{"upperArmL":-3.6,"upperArmR":4.3,"foreArmR":-3.1,"shinL":-3.9}},"toy_freddy":{"headScale":1.02,"headY":4,"armStretch":1.03,"legStretch":1.03,"angles":{"shinL":-5.6}},"toy_bonnie":{"headScale":1.07,"headY":6,"armStretch":1.04,"legStretch":1.04,"angles":{"upperArmL":3.4,"thighL":-3.3,"shinL":-7.6}},"toy_chica":{"headScale":1.03,"headY":4,"armStretch":1.03,"legStretch":1.04,"angles":{"thighL":-2.2,"shinL":-6.2}},"nightmare_freddy":{"headScale":1.02,"headY":10,"armStretch":1.08,"legStretch":1.06,"angles":{"upperArmL":-14.2,"upperArmR":15.6,"foreArmL":-8.6,"foreArmR":9.0,"thighL":-7.3,"thighR":6.5,"shinL":-5.8,"shinR":6.9}},"nightmare_bonnie":{"headScale":1.02,"headY":10,"armStretch":1.08,"legStretch":1.06,"angles":{"upperArmL":17.6,"upperArmR":-10.3,"foreArmL":-2.8,"foreArmR":6.9,"thighL":-7.6,"thighR":12.7,"shinL":11.0}},"nightmare_chica":{"headScale":1.03,"headY":6,"armStretch":1.08,"legStretch":1.06,"angles":{"upperArmL":10.3,"upperArmR":-10.4,"foreArmL":9.0,"foreArmR":2.8,"thighL":-7.5,"thighR":7.3}},"nightmare_foxy":{"headScale":1.03,"headY":5,"armStretch":1.07,"legStretch":1.06,"angles":{"upperArmL":15.9,"upperArmR":-16.1,"foreArmL":11.2,"foreArmR":-10.2,"thighL":-14.4,"thighR":14.4,"shinL":3.2,"shinR":-2.1}},"mangle":{"headScale":1.12,"headY":5,"armStretch":1.05,"legStretch":1.04,"angles":{"upperArmL":2.6,"upperArmR":2.7,"thighR":5.2,"shinL":-3.5}},"springtrap":{"headScale":1.05,"headY":6,"armStretch":1.1,"legStretch":1.06,"angles":{"upperArmL":-14.7,"upperArmR":18.7,"foreArmL":-10.5,"foreArmR":9.8,"thighR":8.7,"shinR":3.5}},"golden_freddy":{"headScale":1.03,"headY":6,"armStretch":1.08,"legStretch":1.05,"angles":{"upperArmL":-12.2,"upperArmR":11.0,"foreArmL":-9.2,"foreArmR":7.3,"thighL":-4.2,"shinL":-2.5}},"withered_freddy":{"headScale":1.03,"headY":6,"armStretch":1.06,"legStretch":1.05,"angles":{"upperArmL":6.3,"upperArmR":4.6,"foreArmR":8.0,"thighL":-2.6,"shinL":-4.2,"shinR":-2.2}},"withered_bonnie":{"headScale":1.06,"headY":12,"armStretch":1.04,"legStretch":1.04,"angles":{"upperArmL":5.5,"foreArmL":-3.0,"thighL":-2.5,"thighR":2.5,"shinL":-2.0,"shinR":2.0}},"withered_chica":{"headScale":1.08,"headY":11,"armStretch":1.07,"legStretch":1.05,"angles":{"upperArmL":7.0,"upperArmR":-7.0,"foreArmL":4.0,"foreArmR":-4.0,"thighL":-4.0,"thighR":4.0}},"withered_foxy":{"headScale":1.07,"headY":9,"armStretch":1.07,"legStretch":1.06,"angles":{"upperArmL":10.0,"upperArmR":-10.0,"foreArmL":6.0,"foreArmR":-6.0,"thighL":-7.0,"thighR":7.0,"shinL":2.0,"shinR":-2.0}},"puppet":{"headScale":1.10,"headY":2,"armStretch":1.08,"legStretch":1.05,"angles":{"upperArmL":-4.0,"upperArmR":4.0,"foreArmL":-2.0,"foreArmR":2.0}},"balloon_boy":{"headScale":1.30,"headY":5,"armStretch":0.98,"legStretch":0.92,"angles":{"upperArmL":-5.0,"upperArmR":5.0,"thighL":-3.0,"thighR":3.0}},"old_golden_freddy":{"headScale":1.04,"headY":7,"armStretch":1.07,"legStretch":1.05,"angles":{"upperArmL":6.0,"upperArmR":-5.0,"foreArmL":4.0,"foreArmR":-3.0}},"nightmare_golden_freddy":{"headScale":1.04,"headY":9,"armStretch":1.08,"legStretch":1.06,"angles":{"upperArmL":-12.0,"upperArmR":13.0,"foreArmL":-8.0,"foreArmR":8.0,"thighL":-6.0,"thighR":6.0}},"phantom_freddy":{"headScale":0.96,"headY":4,"armStretch":1.00,"legStretch":1.00,"angles":{}},"phantom_chica":{"headScale":0.98,"headY":4,"armStretch":1.00,"legStretch":1.00,"angles":{}},"phantom_puppet":{"headScale":0.86,"headY":0,"armStretch":1.00,"legStretch":1.00,"angles":{}},"phantom_balloon_boy":{"headScale":1.12,"headY":3,"armStretch":1.00,"legStretch":1.00,"angles":{}},"phantom_bonnie":{"headScale":0.90,"headY":2,"armStretch":1.00,"legStretch":1.00,"angles":{}},"circus_baby":{"headScale":1.05,"headY":4,"armStretch":1.04,"legStretch":1.03,"angles":{}},"glamrock_freddy":{"headScale":1.04,"headY":6,"armStretch":1.05,"legStretch":1.04,"angles":{}},"roxanne_wolf":{"headScale":1.06,"headY":4,"armStretch":1.07,"legStretch":1.06,"angles":{}}};


// Fetch only the currently requested character's animation frames.
const framePacks = new Map();
async function loadFrames(base) {
  const response = await fetch(base + '/frames.bin');
  if (!response.ok) throw new Error('Missing frame pack: ' + base);
  const buffer = await response.arrayBuffer();
  const indexSize = new DataView(buffer).getUint32(0, true);
  const first = 4 + indexSize;
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, indexSize)));
  const blob = new Blob([buffer]);
  const urls = new Map();
  for (const [name, [offset, length]] of Object.entries(index)) {
    urls.set(base + '/' + name, URL.createObjectURL(blob.slice(first + offset, first + offset + length, 'image/webp')));
  }
  return urls;
}
function frames(base) {
  if (!framePacks.has(base)) framePacks.set(base, loadFrames(base).catch(error => {
    framePacks.delete(base);
    throw error;
  }));
  return framePacks.get(base);
}
function loadImage(src, packed){
  src=window.__FNAF_ASSET?.resolve?.(src)||src;
  src = packed?.get(src) || src;
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.decoding='async';
    img.onload=async()=>{
      try{if(typeof img.decode==='function')await img.decode();}catch{}
      resolve(img);
    };
    img.onerror=()=>reject(new Error('Не удалось загрузить '+src));
    img.src=src;
  });
}

async function loadCharacter(id){
  if(id==='freddy') return null;
  const meta=CHAR_META[id];
  if(meta.assets){window.__FNAF_ANIM_CACHE_TRACK_V203?.(id);return meta.assets;}
  if(meta.loading) return meta.loading;
  meta.loading=(async()=>{
    const packed = await frames(meta.base);
    const entries=[];
    for(let s=0;s<3;s++){
      for(const p of BODY_PARTS){
        const file=(p==='microphone')?`s${s}_accessory.webp`:`s${s}_${p}.webp`;
        entries.push([`s${s}_${p}`,`${meta.base}/${file}`]);
      }
      if(!meta.legacy){
        for(const r of ['r0','r1','r2']){
          entries.push([`s${s}_${r}_head`,`${meta.base}/s${s}_${r}_head.webp`]);
          entries.push([`s${s}_${r}_jaw`,`${meta.base}/s${s}_${r}_jaw.webp`]);
        }
      }
    }
    const imagesByPath = new Map();
    const loaded = Object.fromEntries(await Promise.all(entries.map(async ([key, src]) => {
      const path = window.__FNAF_ASSET?.resolve?.(src) || src;
      if (!imagesByPath.has(path)) imagesByPath.set(path, loadImage(path, packed));
      return [key, await imagesByPath.get(path)];
    })));
    if(meta.legacy){
      for(let s=0;s<3;s++) for(const r of ['r0','r1','r2']){
        loaded[`s${s}_${r}_head`]=loaded[`s${s}_head_idle`];
        loaded[`s${s}_${r}_jaw`]=loaded[`s${s}_jaw_idle`];
      }
    }
    loaded.preview=loaded.s0_head_idle;
    meta.assets=loaded;
    meta.loading=null;
    window.__FNAF_ANIM_CACHE_TRACK_V203?.(id);
    return loaded;
  })().catch(err=>{ meta.loading=null; console.error('[ANIM v1.32]',err); throw err; });
  return meta.loading;
}

function buildOverlay(lang="ru"){
  const cp=copyFor(lang);
  const wrap=document.createElement('div');
  wrap.id='anim-selector';
  wrap.style.cssText='position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.76);z-index:40;font-family:"Montserrat ExtraBold",Montserrat,sans-serif;overscroll-behavior:contain;';
  wrap.innerHTML=`
    <div style="width:min(1180px,94vw);background:linear-gradient(180deg,#1e1712,#100d0b);border:2px solid #8b5b25;border-radius:24px;padding:20px 18px 18px;color:#f5e4ce;box-shadow:0 24px 70px rgba(0,0,0,.58)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;margin:0 6px 16px">
        <div>
          <div id="anim-title" style="font-size:clamp(20px,3vw,30px);font-weight:800;letter-spacing:.06em">${cp.title}</div>
          <div id="anim-subtitle" style="font:600 13px Montserrat,sans-serif;opacity:.7;margin-top:5px">${cp.sub}</div>
        </div>
        <button id="anim-close" type="button" style="cursor:pointer;border:2px solid #fff;border-radius:14px;padding:10px 15px;background:#a76600;color:white;font:800 14px Montserrat,sans-serif">${cp.close}</button>
      </div>
      <div style="position:relative">
        <button id="anim-prev" type="button" aria-label="${cp.prev}" style="position:absolute;z-index:2;left:4px;top:50%;transform:translateY(-50%);width:45px;height:64px;border:2px solid #fff;border-radius:15px;background:rgba(166,102,0,.92);color:#fff;font-size:30px;font-weight:900;cursor:pointer">‹</button>
        <div id="anim-track" style="display:flex;gap:14px;overflow-x:auto;padding:8px 56px 16px;scroll-snap-type:x mandatory;scroll-behavior:smooth;-webkit-overflow-scrolling:touch;touch-action:pan-x;scrollbar-width:thin;scrollbar-color:#a76600 #251a12"></div>
        <button id="anim-next" type="button" aria-label="${cp.next}" style="position:absolute;z-index:2;right:4px;top:50%;transform:translateY(-50%);width:45px;height:64px;border:2px solid #fff;border-radius:15px;background:rgba(166,102,0,.92);color:#fff;font-size:30px;font-weight:900;cursor:pointer">›</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  /* v1.86: the extra selected-animatronic badge was not part of the requested HUD. Keep a tiny non-DOM shim because selection code updates dom.badge. */
  const badge={textContent:'',style:{}};
  return {wrap,badge,track:wrap.querySelector('#anim-track'),close:wrap.querySelector('#anim-close'),prev:wrap.querySelector('#anim-prev'),next:wrap.querySelector('#anim-next')};
}

function shopPortraitSrc(id){return `assets/ui/anim_portraits/${id}.webp`;}

function makeCard(meta,preview,lang="ru"){
  const btn=document.createElement('button');
  btn.type='button'; btn.dataset.animId=meta.id;
  btn.style.cssText='flex:0 0 clamp(178px,22vw,218px);scroll-snap-align:center;cursor:pointer;text-align:center;border-radius:20px;border:2px solid rgba(255,255,255,.11);padding:12px;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.025));color:#f4e0c8;display:flex;flex-direction:column;align-items:center;gap:8px;min-height:270px;transition:transform .14s,border-color .14s,box-shadow .14s;';
  const iw=document.createElement('div');
  iw.style.cssText='height:178px;width:100%;display:flex;align-items:center;justify-content:center;border-radius:15px;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.08),rgba(0,0,0,.2));overflow:hidden';
  if(preview){const img=document.createElement('img');img.dataset.previewSrc=preview.src;img.alt=labelFor(meta.id,lang);img.draggable=false;img.loading='lazy';img.decoding='async';img.fetchPriority='low';img.style.cssText='max-height:172px;max-width:100%;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.4))';iw.style.contentVisibility='auto';iw.style.contain='layout paint style';iw.appendChild(img);}
  const title=document.createElement('div'); title.textContent=labelFor(meta.id,lang); title.dataset.role='anim-title'; title.style.cssText='font-size:clamp(17px,2vw,23px);font-weight:800;letter-spacing:.045em;white-space:nowrap';
  const feel=document.createElement('div'); feel.textContent=feelFor(meta,lang); feel.dataset.role='anim-feel'; feel.style.cssText=`padding:6px 9px;border-radius:999px;background:${meta.accent};color:#fff;font:800 10px Montserrat,sans-serif;letter-spacing:.035em;white-space:nowrap`;
  btn.append(iw,title,feel);
  return btn;
}

function wait(){
  const game=window.__FNAF_GAME,ui=window.__FNAF_UI,renderer=window.__FNAF_RENDERER;
  if(!game||!ui||!renderer){setTimeout(wait,40);return;}
  if(window.__ANIM_PATCH_READY)return;
  window.__ANIM_PATCH_READY=true;

  const originals={};
  for(const key of STANDARD_KEYS) originals[key]=renderer.images[key];
  const BASE_PROFILE={...game.profile};
  const BASE_VISUAL=Object.fromEntries((game.rig?.specs||[]).map(sp=>[sp.id,{...sp.visual}]));
  const BASE_TORQUE=Object.fromEntries((game.rig?.joints||[]).map(d=>[`${d.a}|${d.b}`,d.torque]));
  const dom=buildOverlay(ui.lang);
  const state={current:'freddy',busy:false};
  // Keep all active Garage slots and the selected character, plus one warm extra.
  // Assets requested by Workshop donors are tracked as well (not just menu selections).
  const ASSET_CACHE_WARM_EXTRAS=1;
  const loadedCharacterOrder=[];
  let garagePinnedIds=new Set();
  function trackCharacterCache(id){
    if(!id||id==='freddy'||!CHAR_META[id])return;
    const at=loadedCharacterOrder.indexOf(id);
    if(at>=0)loadedCharacterOrder.splice(at,1);
    loadedCharacterOrder.push(id);
  }
  function setGarageAssetPins(ids){
    garagePinnedIds=new Set((ids||[]).filter(id=>id&&id!=='freddy'&&CHAR_META[id]));
  }
  function compactCharacterCache(){
    const pinned=new Set(garagePinnedIds);
    if(state.current&&state.current!=='freddy')pinned.add(state.current);
    let warm=0,removed=0;
    for(let i=loadedCharacterOrder.length-1;i>=0;i--){
      const id=loadedCharacterOrder[i];
      if(pinned.has(id))continue;
      if(warm<ASSET_CACHE_WARM_EXTRAS){warm++;continue}
      loadedCharacterOrder.splice(i,1);
      if(CHAR_META[id]?.assets){
        const base=CHAR_META[id].base;
        framePacks.get(base)?.then(urls=>{for(const url of urls.values()) URL.revokeObjectURL(url)});
        framePacks.delete(base);
        CHAR_META[id].assets=null;
        removed++;
      }
    }
    // A previously loaded character can have been evicted before this tracking
    // was introduced; no renderer or active slot references are changed here.
    document.documentElement.dataset.animCachePacks=String(loadedCharacterOrder.length);
    return removed;
  }
  window.__FNAF_ANIM_CACHE_TRACK_V203=trackCharacterCache;
  const ensurePreview=img=>{if(img&&!img.src&&img.dataset.previewSrc)img.src=img.dataset.previewSrc;};
  let previewObserver=null;
  if('IntersectionObserver' in window){
    previewObserver=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)ensurePreview(e.target);},{root:dom.track,rootMargin:'260px'});
  }
  function warmPreviewNeighborhood(id,radius=3){
    const idx=Math.max(0,ORDER.indexOf(id));
    const lo=Math.max(0,idx-radius),hi=Math.min(ORDER.length-1,idx+radius);
    for(let i=lo;i<=hi;i++){const img=dom.track.querySelector(`[data-anim-id="${ORDER[i]}"] img[data-preview-src]`);ensurePreview(img);}
  }
  function touchCharacterCache(id){trackCharacterCache(id);compactCharacterCache();}

  // v2.21: no floating character-name plate on the gameplay HUD.
  // Character names remain inside the character-selection window only.

  function setPhysics(id){
    const p=CHAR_META[id]?.physics||{};
    for(const k of Object.keys(game.profile)) if(!(k in BASE_PROFILE)) delete game.profile[k];
    Object.assign(game.profile,BASE_PROFILE,p);
    game.animatronicId=id;
    window.__FNAF_ACTIVE_ANIM_ID=id;
  }

  function jointKind(d){
    if((d.a==='pelvis'&&d.b==='torso')||(d.a==='torso'&&d.b==='pelvis')) return 'spine';
    if(d.a==='torso'&&d.b==='head') return 'neck';
    if(d.a==='torso'&&String(d.b).startsWith('upperArm')) return 'shoulder';
    if(String(d.a).startsWith('upperArm')&&String(d.b).startsWith('foreArm')) return 'elbow';
    if(String(d.a).startsWith('foreArm')&&String(d.b).startsWith('hand')) return 'wrist';
    if(d.a==='pelvis'&&String(d.b).startsWith('thigh')) return 'hip';
    if(String(d.a).startsWith('thigh')&&String(d.b).startsWith('shin')) return 'knee';
    if(String(d.a).startsWith('shin')&&String(d.b).startsWith('foot')) return 'ankle';
    return 'other';
  }

  function tuneRig(id){
    if(window.__FNAF_CLASSIC_RIG?.has(id))return window.__FNAF_CLASSIC_RIG.tune(game);
    // Always restore the neutral renderer geometry before applying a character preset.
    // This prevents visual scaling/rotation from accumulating when the player switches characters.
    if(Array.isArray(game.rig?.specs)){
      for(const sp of game.rig.specs){
        const base=BASE_VISUAL[sp.id];
        if(base&&sp.visual) Object.assign(sp.visual,base);
      }
    }
    const cfg=CHAR_META[id]?.rig;
    if(Array.isArray(game.motors)){
      for(const entry of game.motors){
        const d=entry?.definition,j=entry?.joint;if(!d||!j)continue;
        const f=cfg?.[jointKind(d)]??1;
        if(typeof j.setLimits==='function')j.setLimits(d.lo*f,d.hi*f);
        const bt=BASE_TORQUE[`${d.a}|${d.b}`]??d.torque;
        const torque=bt*(Number.isFinite(cfg?.torque)?cfg.torque:1);
        d.torque=torque;
        if(typeof j.setMaxMotorTorque==='function')j.setMaxMotorTorque(torque);
      }
    }
    const vc=VISUAL_TUNE[id];
    if(vc&&Array.isArray(game.rig?.specs)){
      const RAD=Math.PI/180;
      for(const sp of game.rig.specs){
        const v=sp?.visual;if(!v)continue;
        if(sp.id==='head'){const sc=vc.headScale||1;v.w*=sc;v.h*=sc;v.y+=(vc.headY||0);}
        if(sp.id.startsWith('upperArm')||sp.id.startsWith('foreArm'))v.w*=vc.armStretch||1;
        if(sp.id.startsWith('thigh')||sp.id.startsWith('shin'))v.h*=vc.legStretch||1;
        const deg=vc.angles?.[sp.id]||0;if(deg)v.angle+=deg*RAD;
      }
    }
  }

  const rawReset=game.reset.bind(game);
  game.reset=function(...args){
    const requested=state.current||game.animatronicId||'freddy';
    // Phantom Puppet and Phantom Balloon Boy must use the same physical skeleton
    // proportions as their canonical counterparts. v1.31 only scaled their art,
    // leaving Freddy-sized colliders underneath; that caused overlaps and visual chaos.
    const rigAlias=requested==='phantom_puppet'?'puppet':requested==='phantom_balloon_boy'?'balloon_boy':requested;
    const prev=game.animatronicId;
    game.animatronicId=rigAlias;
    const out=rawReset(...args);
    game.animatronicId=requested;
    tuneRig(requested);
    return out;
  };
  function updateUI(){
    const meta=CHAR_META[state.current]||CHAR_META.freddy;
    const cp=copyFor(ui.lang);
    dom.badge.textContent=`${cp.badge}: ${labelFor(meta.id,ui.lang)}`;
    dom.badge.style.boxShadow=`inset 0 0 0 1px ${meta.accent}66,0 5px 20px rgba(0,0,0,.22)`;
    dom.track.querySelectorAll('[data-anim-id]').forEach(btn=>{
      const active=btn.dataset.animId===state.current;
      const m=CHAR_META[btn.dataset.animId];
      btn.style.borderColor=active?m.accent:'rgba(255,255,255,.11)';
      btn.style.boxShadow=active?`0 0 0 2px ${m.accent}33,0 10px 30px rgba(0,0,0,.28)`:'none';
      btn.style.transform=active?'translateY(-3px)':'none';
      const title=btn.querySelector('[data-role="anim-title"]'),feel=btn.querySelector('[data-role="anim-feel"]');
      if(title)title.textContent=labelFor(btn.dataset.animId,ui.lang);
      if(feel)feel.textContent=feelFor(m,ui.lang);
    });
  }

  async function applyCharacter(id,{reset=true,close=true,fromGarage=false}={}){
    if(state.busy)return;

    try{performance.mark('character:select-request')}catch{}
    const meta=CHAR_META[id]||CHAR_META.freddy;
    state.busy=true;
    dom.badge.textContent=copyFor(ui.lang).loading;
    try{
      if(meta.id==='freddy'){
        for(const key of STANDARD_KEYS) renderer.images[key]=originals[key];
      }else{
        const assets=await loadCharacter(meta.id);
        for(const key of STANDARD_KEYS) renderer.images[key]=assets[key]||originals[key];
        touchCharacterCache(meta.id);
      }
      setPhysics(meta.id);
      state.current=meta.id;
      try{GameStore.setItem(STORAGE_KEY,meta.id);}catch{}
      const garage = window.__FNAF_MULTI;
      if (garage && !fromGarage) {
        garage.primaryCustom = null;
        garage.primaryCustomImages = null;
        garage.roster[0] = meta.id;
        garage.saveRoster();
      }
      if(reset) game.reset();
      try{performance.mark('character:ready');performance.mark('character:committed')}catch{}
      updateUI();
      compactCharacterCache();
      if(close)dom.wrap.style.display='none';
    }catch(err){console.error('[ANIM v1.32] apply failed',err);}
    finally{state.busy=false;}
  }

  function populateCards(){
    dom.track.innerHTML='';
    for(const id of ORDER){
      const meta=CHAR_META[id];
      let preview=null;
      preview={src:shopPortraitSrc(id)};
      dom.track.appendChild(makeCard(meta,preview,ui.lang));
    }
    dom.track.querySelectorAll('[data-anim-id]').forEach(btn=>btn.addEventListener('click',()=>applyCharacter(btn.dataset.animId)));
    dom.track.querySelectorAll('img[data-preview-src]').forEach(img=>previewObserver?.observe(img));
    updateUI();
  }

  const openSelector=()=>{if(!dom.track.children.length)populateCards();try{performance.mark('menu:open-request')}catch{}warmPreviewNeighborhood(state.current,4);dom.wrap.style.display='flex';updateUI();requestAnimationFrame(()=>{try{performance.mark('menu:first-frame')}catch{}});const a=dom.track.querySelector(`[data-anim-id="${state.current}"]`);a?.scrollIntoView({behavior:'auto',inline:'center',block:'nearest'});};
  const closeSelector=()=>{dom.wrap.style.display='none';};
  dom.close.addEventListener('click',closeSelector);
  dom.wrap.addEventListener('click',e=>{if(e.target===dom.wrap)closeSelector();});
  dom.prev.addEventListener('click',()=>dom.track.scrollBy({left:-Math.max(240,dom.track.clientWidth*.65),behavior:'smooth'}));
  dom.next.addEventListener('click',()=>dom.track.scrollBy({left:Math.max(240,dom.track.clientWidth*.65),behavior:'smooth'}));
  dom.track.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){dom.track.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});

  const originalActivate=ui.activate.bind(ui);
  ui.activate=function(id,...rest){if(id==='animatronics'){openSelector();return;}return originalActivate(id,...rest);};

  // The older selector is reachable through the public API. Build it on first use.
  // v1.24: full character packs lazy-load only when selected; the selector loads only tiny previews.


  const saved=(()=>{try{return GameStore.getItem(STORAGE_KEY)||'freddy';}catch{return'freddy';}})();
  if(CHAR_META[saved]&&saved!=='freddy')applyCharacter(saved,{reset:true,close:false,fromGarage:true});
  else{setPhysics('freddy');state.current='freddy';updateUI();}
  window.addEventListener('keydown',e=>{if(e.code==='Escape'&&dom.wrap.style.display!=='none'){e.stopImmediatePropagation();closeSelector();}},true);
  function tuneRigFor(target,id){
    if(!target)return;
    if(window.__FNAF_CLASSIC_RIG?.has(id)){try{return window.__FNAF_CLASSIC_RIG.tune(target)}catch{}}
    if(Array.isArray(target.rig?.specs))for(const sp of target.rig.specs){const base=BASE_VISUAL[sp.id];if(base&&sp.visual)Object.assign(sp.visual,base)}
    const cfg=CHAR_META[id]?.rig;
    if(Array.isArray(target.motors))for(const entry of target.motors){const d=entry?.definition,j=entry?.joint;if(!d||!j)continue;const f=cfg?.[jointKind(d)]??1;if(typeof j.setLimits==='function')j.setLimits(d.lo*f,d.hi*f);const bt=BASE_TORQUE[`${d.a}|${d.b}`]??d.torque,dq=bt*(Number.isFinite(cfg?.torque)?cfg.torque:1);d.torque=dq;if(typeof j.setMaxMotorTorque==='function')j.setMaxMotorTorque(dq)}
    const vc=VISUAL_TUNE[id];if(vc&&Array.isArray(target.rig?.specs)){const RAD=Math.PI/180;for(const sp of target.rig.specs){const v=sp?.visual;if(!v)continue;if(sp.id==='head'){const sc=vc.headScale||1;v.w*=sc;v.h*=sc;v.y+=(vc.headY||0)}if(sp.id.startsWith('upperArm')||sp.id.startsWith('foreArm'))v.w*=vc.armStretch||1;if(sp.id.startsWith('thigh')||sp.id.startsWith('shin'))v.h*=vc.legStretch||1;const deg=vc.angles?.[sp.id]||0;if(deg)v.angle+=deg*RAD}}
  }
  function configureGame(target,id,{reset=true}={}){id=CHAR_META[id]?id:'freddy';const p=CHAR_META[id]?.physics||{};for(const k of Object.keys(target.profile||{}))if(!(k in BASE_PROFILE))delete target.profile[k];Object.assign(target.profile,BASE_PROFILE,p);const rigAlias=id==='phantom_puppet'?'puppet':id==='phantom_balloon_boy'?'balloon_boy':id;target.animatronicId=rigAlias;if(reset)target.reset();target.animatronicId=id;tuneRigFor(target,id);return target}
  async function assetsFor(id){id=CHAR_META[id]?id:'freddy';if(id==='freddy')return Object.fromEntries(STANDARD_KEYS.map(k=>[k,originals[k]]));return await loadCharacter(id)}
  window.__FNAF_ANIM={applyCharacter,openSelector,closeSelector,getCurrent:()=>state.current,list:()=>ORDER.slice(),meta:CHAR_META,configureGame,assetsFor,setGarageAssetPins,compactCharacterCache,cacheInfo:()=>({pinned:[...garagePinnedIds],loaded:loadedCharacterOrder.slice()})};
}
wait();
})();

;
