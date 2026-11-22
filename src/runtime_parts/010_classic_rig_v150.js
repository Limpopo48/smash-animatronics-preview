// classic_rig_v150.js
/* FNAF1 repair: independent anatomy, registered sprite canvases and anchored jaws.
 * Registered rigs for the repaired classic and Toy characters. Freddy keeps its original rig. */
(()=>{'use strict';
 const D=Math.PI/180;
 const profiles={
  toy_bonnie:{massScale:.98,linearDamping:.15,angularDamping:.51,restitution:.06,dragHz:6.7,dragDamping:.94,recoveryDelay:1.4,recoveryDuration:2.5},
  toy_chica:{massScale:1.02,linearDamping:.21,angularDamping:.72,restitution:.04,dragHz:5.9,dragDamping:.97,recoveryDelay:1.6,recoveryDuration:2.85},
  golden_freddy:{massScale:1.06,linearDamping:.24,angularDamping:.85,restitution:.025,dragHz:5.4,dragDamping:.99,recoveryDelay:1.9,recoveryDuration:3.15},
  toy_freddy:{massScale:1.08,linearDamping:.19,angularDamping:.70,restitution:.045,dragHz:6.05,dragDamping:.96,recoveryDelay:1.55,recoveryDuration:2.8},
  bonnie:{massScale:1,linearDamping:.18,angularDamping:.64,restitution:.045,dragHz:6.2,dragDamping:.96,recoveryDelay:1.4,recoveryDuration:2.65},
  chica:{massScale:1.08,linearDamping:.23,angularDamping:.82,restitution:.035,dragHz:5.6,dragDamping:.98,recoveryDelay:1.75,recoveryDuration:3.1},
  foxy:{massScale:.92,linearDamping:.145,angularDamping:.48,restitution:.065,dragHz:6.8,dragDamping:.93,recoveryDelay:1.35,recoveryDuration:2.45},
  circus_baby:{massScale:1.08,linearDamping:.19,angularDamping:.66,restitution:.045,dragHz:6.15,dragDamping:.97,recoveryDelay:1.58,recoveryDuration:2.82},
  glamrock_freddy:{massScale:1.16,linearDamping:.21,angularDamping:.73,restitution:.038,dragHz:5.85,dragDamping:.985,recoveryDelay:1.72,recoveryDuration:3.08},
  roxanne_wolf:{massScale:.94,linearDamping:.145,angularDamping:.47,restitution:.068,dragHz:6.9,dragDamping:.92,recoveryDelay:1.32,recoveryDuration:2.38}
 };
 const configs={
  toy_bonnie:{torso:[567,175,209,11.7,203,254],pelvis:[713,151,70,5.5,183,113],head:[402,182,135,4.25,252,277,-51],neck:451,spine:684,shoulder:[94,468],elbow:[135,599],wrist:[153,714],tip:[160,782],hip:[47,738],knee:[51,846],ankle:[56,945],foot:[60,971,106,60],jaw:null,extras:[[-58,-119,51,131],[58,-119,51,131]],armMass:[2.25,1.8,.95],legMass:[3.0,2.2,1.65],torque:1.12,shoulderLimit:104,elbowLimit:128,kneeLimit:44},
  toy_chica:{torso:[563,178,207,12.8,207,254],pelvis:[710,162,74,6.7,195,122],head:[368,210,160,4.9,274,250,0],neck:447,spine:680,shoulder:[96,469],elbow:[140,600],wrist:[157,714],tip:[164,782],hip:[52,738],knee:[57,846],ankle:[62,945],foot:[67,971,111,60],jaw:null,extras:[[0,-102,111,37]],armMass:[2.4,1.95,1.0],legMass:[3.5,2.7,1.95],torque:1.26,shoulderLimit:91,elbowLimit:119,kneeLimit:40},
  golden_freddy:{torso:[566,185,213,13.8,221,255],pelvis:[714,153,70,6.8,180,112],head:[342,192,174,5.4,300,257,-3],neck:440,spine:688,shoulder:[99,464],elbow:[137,597],wrist:[151,709],tip:[156,778],hip:[48,740],knee:[53,848],ankle:[57,944],foot:[60,972,107,59],jaw:null,extras:[[0,-106,79,64]],armMass:[2.8,2.1,1.1],legMass:[3.5,2.8,1.9],torque:1.12,shoulderLimit:104,elbowLimit:128,kneeLimit:45},
  toy_freddy:{torso:[565,209,224,17.8,237,267],pelvis:[710,166,75,7.1,194,121],head:[335,217,174,6.2,318,272,3],neck:445,spine:680,shoulder:[110,469],elbow:[150,602],wrist:[163,716],tip:[168,786],hip:[52,740],knee:[56,850],ankle:[61,945],foot:[64,971,112,60],jaw:null,extras:[[0,-107,81,58]],armMass:[3.2,2.5,1.35],legMass:[4.2,3.2,2.15],torque:1.42,shoulderLimit:86,elbowLimit:117,kneeLimit:39},
  bonnie:{torso:[592,178,210,10.8,204,244],pelvis:[718,151,67,5.2,178,112],head:[394,179,146,4.4,250,345,-83],neck:480,spine:687,shoulder:[99,498],elbow:[133,616],wrist:[145,719],tip:[151,782],hip:[48,741],knee:[53,848],ankle:[57,944],foot:[60,974,106,62],jaw:[152,82,0,65],extras:[[-49,-151,40,144],[48,-151,40,144],[0,73,115,48]],armMass:[2.4,1.8,1.0],legMass:[3.1,2.3,1.65],torque:1.12,shoulderLimit:96,elbowLimit:124,kneeLimit:42},
  chica:{torso:[563,200,213,16.2,232,255],pelvis:[693,174,75,7.2,198,115],head:[335,199,158,5.8,244,258,-23],neck:443,spine:656,shoulder:[109,469],elbow:[151,599],wrist:[165,713],tip:[173,775],hip:[56,721],knee:[62,839],ankle:[67,944],foot:[75,970,119,64],jaw:[124,65,0,98],extras:[[0,-113,38,42],[0,91,107,51]],armMass:[3.2,2.6,1.5],legMass:[4.5,3.5,2.4],torque:1.38,shoulderLimit:83,elbowLimit:115,kneeLimit:38},
  foxy:{torso:[556,162,225,9.3,195,275],pelvis:[693,148,74,4.7,174,119],head:[335,183,141,3.7,270,189,-23],neck:436,spine:666,shoulder:[91,460],elbow:[139,585],wrist:[163,708],tip:[176,780],hip:[45,723],knee:[49,834],ankle:[57,945],foot:[62,972,103,61],jaw:[149,84,0,59],extras:[[-81,-85,44,45],[77,-85,44,45],[0,75,113,51]],armMass:[2.0,1.55,.85],legMass:[2.9,2.3,1.5],torque:.98,shoulderLimit:110,elbowLimit:133,kneeLimit:48},
  circus_baby:{torso:[566,188,214,13.6,226,270],pelvis:[711,160,74,6.5,192,120],head:[348,206,164,5.2,294,286,0],neck:447,spine:681,shoulder:[106,470],elbow:[148,602],wrist:[164,716],tip:[172,786],hip:[53,740],knee:[58,849],ankle:[63,945],foot:[68,972,112,61],jaw:null,extras:[],armMass:[2.75,2.10,1.12],legMass:[3.75,2.85,1.92],torque:1.28,shoulderLimit:90,elbowLimit:120,kneeLimit:40},
  glamrock_freddy:{torso:[568,214,230,18.8,245,282],pelvis:[716,171,79,7.8,204,128],head:[340,224,178,6.6,326,286,4],neck:451,spine:688,shoulder:[114,478],elbow:[154,610],wrist:[168,720],tip:[174,790],hip:[55,746],knee:[60,855],ankle:[65,947],foot:[70,973,116,62],jaw:null,extras:[],armMass:[3.35,2.65,1.42],legMass:[4.45,3.45,2.28],torque:1.48,shoulderLimit:84,elbowLimit:114,kneeLimit:38},
  roxanne_wolf:{torso:[558,170,198,10.4,205,258],pelvis:[700,154,70,5.1,180,116],head:[342,194,152,4.1,286,268,2],neck:439,spine:670,shoulder:[98,463],elbow:[142,590],wrist:[162,706],tip:[176,780],hip:[48,729],knee:[54,840],ankle:[60,946],foot:[65,973,108,61],jaw:null,extras:[],armMass:[2.1,1.62,.9],legMass:[3.0,2.28,1.52],torque:1.02,shoulderLimit:108,elbowLimit:132,kneeLimit:47}
 };
 function has(id){return Object.hasOwn(configs,id)}
 function build(id){
  const c=configs[id];if(!c)return null;const specs=[],joints=[];
  function body(name,x,y,w,h,mass,layer,art,v){const b={id:name,x:960+x,y,w,h,mass,layer,art,angle:0,visual:{w,h,x:0,y:0,angle:0,...v}};specs.push(b);return b}
  function segment(name,a,b,w,mass,layer,kind){
   const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
   const canvas={upperArm:[112,190],foreArm:[100,174],hand:[126,142],thigh:[126,196],shin:[112,190]}[kind];
   const h=len*(kind==='hand'?1.25:1.25),vw=h*canvas[0]/canvas[1];
   const p=body(name,(a[0]+b[0])/2,(a[1]+b[1])/2,w,len,mass,layer,name,{w:vw,h});
   p.angle=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2;return p;
  }
  function joint(a,b,x,y,lo,hi,torque,radius){joints.push({a,b,x:960+x,y,lo:lo*D,hi:hi*D,torque:torque*c.torque,radius})}
  body('torso',0,c.torso[0],c.torso[1],c.torso[2],c.torso[3],50,'torso',{w:c.torso[4],h:c.torso[5]});
  body('pelvis',0,c.pelvis[0],c.pelvis[1],c.pelvis[2],c.pelvis[3],40,'pelvis',{w:c.pelvis[4],h:c.pelvis[5]});
  const head=body('head',0,c.head[0],c.head[1],c.head[2],c.head[3],90,'head_idle',{w:c.head[4],h:c.head[5],y:c.head[6]});head.headExtras=c.extras;
  joint('pelvis','torso',0,c.spine,-21,21,58,17);joint('torso','head',0,c.neck,-28,28,24,16);
  for(const [side,sign]of[['L',-1],['R',1]]){
   const point=name=>[sign*c[name][0],c[name][1]],sh=point('shoulder'),el=point('elbow'),wr=point('wrist'),tip=point('tip'),hip=point('hip'),knee=point('knee'),ankle=point('ankle');
   segment('upperArm'+side,sh,el,58,c.armMass[0],56,'upperArm');
   segment('foreArm'+side,el,wr,46,c.armMass[1],60,'foreArm');
   const hand=segment('hand'+side,wr,tip,46,c.armMass[2],65,'hand');
   if(id==='foxy'&&side==='R'){hand.visual.w=60;hand.visual.h=99;hand.mass=.7}
   segment('thigh'+side,hip,knee,66,c.legMass[0],22,'thigh');
   segment('shin'+side,knee,ankle,57,c.legMass[1],24,'shin');
   body('foot'+side,sign*c.foot[0],c.foot[1],c.foot[2],c.foot[3],c.legMass[2],30,'foot'+side,{w:c.foot[2]*1.24,h:c.foot[3]*1.43});
   joint('torso','upperArm'+side,...sh,-c.shoulderLimit,c.shoulderLimit,46,17);
   joint('upperArm'+side,'foreArm'+side,...el,side==='L'?-c.elbowLimit:-18,side==='L'?18:c.elbowLimit,18,13);
   joint('foreArm'+side,'hand'+side,...wr,-43,43,5,12);
   joint('pelvis','thigh'+side,...hip,-63,63,41,18);
   joint('thigh'+side,'shin'+side,...knee,-c.kneeLimit,c.kneeLimit,34,15);
   joint('shin'+side,'foot'+side,...ankle,-27,27,26,14);
  }
  return {specs,joints};
 }
 function tune(game){
  game.__classicFootMode=null;
  if(!game.__classicRecovery){
   const controller=game.controller;
   game.controller=function(dt){
    controller.call(this,dt);
    if(!has(this.animatronicId))return;
    const sliding=this.mode==='recovering';
    if(this.__classicFootMode!==sliding){
     this.__classicFootMode=sliding;
     for(const id of ['footL','footR'])for(let f=this.bodies[id].getFixtureList();f;f=f.getNext())f.setFriction(sliding?.16:.94);
     for(let c=this.world.getContactList();c;c=c.getNext())c.resetFriction();
    }
   };
   game.__classicRecovery=true;
  }

  // These specs are already authored for upright assets; do not restore Freddy's
  // sideways arm dimensions or multiply another character's visual transforms.
  for(const {joint,definition:d}of game.motors||[]){joint.setLimits(d.lo,d.hi);joint.setMaxMotorTorque(d.torque)}
 }
 function sprites(game,images){
  const out=[],id=game.animatronicId,c=configs[id];
  const add=(name,art,body,v,layer,reaction=-1)=>{
   const p=game.position(body),stage=game.stage(body),key=reaction>=0?`s${stage}_r${reaction}_${art.split('_')[0]}`:`s${stage}_${art}`,im=images[key];
   if(!im)return;const ca=Math.cos(p.a),sa=Math.sin(p.a),x=v.x||0,y=v.y||0;
   out.push({id:name,part:art,bodyId:body,key,stage,reaction,x:p.x+x*ca-y*sa,y:p.y+x*sa+y*ca,a:p.a+(v.angle||0),w:v.w,h:v.h,layer,rect:[0,0,im.width,im.height]});
  };
  for(const sp of game.rig.specs)add(sp.id,sp.art,sp.id,sp.visual,sp.layer,sp.id==='head'?game.reaction:-1);
  const jaw=c.jaw,headStage=game.stage('head');
  // v1.53 clean stage-0 Bonnie/Chica heads are authored as complete front-facing heads.
  // Suppress the legacy separate jaw only while the head is pristine; damaged stages keep the old split-jaw rig.
  const cleanFullHead=(id==='chica')||(headStage===0&&id==='bonnie');
  if(jaw&&!cleanFullHead)add('jaw','jaw_idle','head',{w:jaw[0],h:jaw[1],x:jaw[2],y:jaw[3]+game.jawOpen*7,angle:game.jawOpen*.025},89,game.reaction);
  if(id==='toy_bonnie')add('microphone','microphone','handR',{w:92,h:184,x:-20,y:-15,angle:.34},68);
  if(id==='toy_chica')add('microphone','microphone','handL',{w:68,h:94,x:-24,y:-43,angle:-.06},68);
  if(id==='toy_freddy')add('microphone','microphone','handR',{w:44,h:112,x:7,y:-26,angle:-.1},68);
  if(id==='chica')add('microphone','microphone','handL',{w:65,h:89,x:-29,y:-42,angle:-.08},68);
  return out.sort((a,b)=>a.layer-b.layer);
 }
 window.__FNAF_CLASSIC_RIG={version:'1.53',has,build,tune,sprites,profiles,configs};
})();

;
