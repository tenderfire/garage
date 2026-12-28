// Original civilian utility vehicles, measured in exported GLB metres.
const corners=['FL','FR','RL','RR'],strut=['stock','reinforced','#dba53e','#e06240'];
const serviceChoices={battery:['#526c7c','#dca944'],...Object.fromEntries(corners.map(k=>[k,strut])),cargoL:['crate','gear'],cargoR:['crate','gear']};
const wheels=['original','steel','cream','allterrain'];
function doors(){return {Service_Door_FL:{axis:[0,1,0],deg:-67},Service_Door_FR:{axis:[0,1,0],deg:67},Service_Door_REAR:{axis:[1,0,0],deg:92}};}
function data({label,category,width,length,hood,cabTop,F,A,floor,steer,extras,roof,slots}){
 const Z=length/2,H=width/2,nose=Z-.13,rear=-Z-.07;
 const lamps={anchors:[-1,1].flatMap(s=>[[s*(H-.245-.053),hood-.245,nose+.195],[s*(H-.245+.09),hood-.245,nose+.191]]),materials:[{material:'Projector'},{material:'DRL'}]};
 return {label,category,cloudLocalOnly:true,physicalService:true,heavyLift:true,doors:doors(),wheel:true,
  wheelChoices:wheels,wheelRatios:{steel:1,cream:1,allterrain:1.04},wheelWidthCap:1.0,arSteerDegrees:steer,
  suspensionKeys:corners,serviceChoices,serviceRackOffset:width/2+1.18,
  liftLayout:{portraitRackOffset:width/2+1.18,portraitElevation:.12,removedWheelOffset:.08},
  extras,lamps,mounts:{width,front:[hood-.50,nose+.205],rear:[floor-.01,rear],panel:[floor+.45,rear],roof:cabTop+.028},
  roof,armorContact:{f:[nose+.185,nose+.175],r:[rear+.04,rear+.04]},
  cargoBay:{slots:{cargoL:[.30,slots.floor,slots.z],cargoR:[-.30,slots.floor,slots.z]},floor:slots.floor,front:slots.front,rear:slots.rear,x:slots.x,loadScale:slots.scale}};
}
export const specialVehicles={
 'city-midibus':data({label:'Городской шаттл',category:'van',width:2.18,length:7.14,hood:1.38,cabTop:2.58,F:2.25,A:-2.05,floor:.97,steer:32,
  extras:['light','flag','spotlights'],roof:{x:.59,z:[.40,1.58],y:[2.608,2.608],deck:2.69,L:1.48,kind:'work',light:[0,2.608,1.42],lightStand:.08,flag:[-.62,2.608,-2.83]},
  slots:{floor:.97,z:-3.10,front:-2.80,rear:-3.46,x:.72,scale:.62}}),
 'municipal-sweeper':data({label:'Подметальная машина',category:'special',width:1.84,length:4.90,hood:1.33,cabTop:2.37,F:1.35,A:-1.47,floor:.89,steer:37,
  extras:['light','flag','spotlights','towhitch'],roof:{x:.48,z:[.40,1.02],y:[2.398,2.398],deck:2.48,L:.87,kind:'work',light:[0,2.398,.78],lightStand:.08,flag:[-.65,2.398,.54]},
  slots:{floor:1.1275,z:-2.00,front:-1.70,rear:-2.34,x:.65,scale:.61}}),
 'utility-cherry-picker':data({label:'Автовышка',category:'special',width:2.05,length:6.20,hood:1.41,cabTop:2.51,F:1.82,A:-1.80,floor:.99,steer:33,
  extras:['light','flag','spotlights','towhitch','trailer'],roof:{x:.53,z:[.84,1.50],y:[2.538,2.538],deck:2.62,L:.94,kind:'work',light:[0,2.538,1.30],lightStand:.08,flag:[-.69,2.538,.97]},
  slots:{floor:1.2275,z:-2.65,front:-2.35,rear:-2.99,x:.72,scale:.61}})
};
