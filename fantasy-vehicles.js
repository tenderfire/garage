// Original authored fantasy vehicles: coordinates recovered from the exact pinned GLBs.
const battery=['#526c7c','#dca944'];
const strut=['#dba53e','#e06240','stock','lifted'];
const serviceChoices={battery,FL:strut,FR:strut,RL:strut,RR:strut,cargoL:['crate','gear'],cargoR:['crate','gear']};
const offroad=['original','steel','allterrain','mud','mudplus','crawler','extreme','sand','beadlock'];
const base={
 'lunar-survey-rover':{
  label:'Лунный разведчик',W:.71,L:2.12,R:-.58,F:.83,deck:.91,cy:1.09,hy:1.97,tw:.56,kind:'lunar',wheelKind:'trail',extras:['lunar-sample-module','rack','light','flag','winch'],wheelChoices:offroad,wheelRatios:Object.fromEntries(offroad.map((k,i)=>[k,[1,1,1.04,1.05,1.07,1.08,1.08,1.06,1.04][i]])),arSteerDegrees:33,cargoScale:.89,frontMount:[.72,2.13]},
 'amphibious-hydro-explorer':{
  label:'Амфибия Гидра',W:.72,L:2.22,R:-.51,F:.78,deck:.83,cy:1.04,hy:1.87,tw:.56,kind:'amphib',wheelKind:'trail',extras:['hydro-rescue-ring','rack','cargo','light','flag'],wheelChoices:offroad,wheelRatios:Object.fromEntries(offroad.map((k,i)=>[k,[1,1,1.02,1.04,1.05,1.04,1.05,1.05,1.03][i]])),arSteerDegrees:30,cargoScale:.87,frontMount:[.70,2.65]},
 'solar-city-pod':{
  label:'Солнечный мобиль Сол',W:.50,L:1.65,R:-.40,F:.48,deck:.57,cy:.73,hy:1.43,tw:.40,kind:'solar',wheelKind:'civil',extras:['solar-range-pack','light','flag','spotlights'],wheelChoices:['original','cream','sport','steel','gold','blue'],wheelRatios:{cream:1,sport:1.02,steel:1,gold:1,blue:1.01},arSteerDegrees:35,cargoScale:.61,frontMount:[.39,1.76]}
};
export const fantasyVehicles=Object.fromEntries(Object.entries(base).map(([id,s])=>{
 const {W,L,R,F,deck,cy,hy,tw,kind,frontMount,cargoScale,...spec}=s,lunar=kind==='lunar',solar=kind==='solar';
 const rear=-L+.16,front=R-.22,floor=deck+.018,y=floor+.015,z=(rear+front)/2;
 const top=lunar?Math.max(cy+.45,floor+.60):floor+(solar?.39:.56);
 const roofFront=F-(solar?.42:.23),roofRear=R-(solar?.15:.23);
 const anchorX=W*.48,anchorY=deck+.015,anchorZ=L-.09+.101;
 const doors={Service_Door_FL:{axis:solar?[0,0,1]:[0,1,0],deg:solar?73:-67},
 Service_Door_FR:{axis:solar?[0,0,1]:[0,1,0],deg:solar?-73:67},
 Service_Door_REAR:{axis:[1,0,0],deg:107}};
 return [id,{...spec,category:'fantasy',cloudLocalOnly:true,physicalService:true,wheel:true,wheelWidthCap:1.04,doors,
 suspensionKeys:['FL','FR','RL','RR'],serviceChoices,
 serviceRackOffset:solar?1.00:1.45,liftLayout:{portraitRackOffset:solar?1.05:1.45,portraitElevation:.20,removedWheelOffset:.56},
 cargoBay:{slots:{cargoL:[W*.43,y,z],cargoR:[-W*.43,y,z]},floor:y,front:front-.04,rear:rear+.05,x:W*.76,loadScale:cargoScale},
 lamps:{anchors:[[-anchorX,anchorY,anchorZ],[anchorX,anchorY,anchorZ]],materials:[{material:lunar?'Projector':'DRL'}]},
 mounts:{front:frontMount,rear:[deck-.17,-L],panel:[floor+.17,rear-.025],roof:hy+.09,width:W*1.72},
 roof:{kind:'trail',x:tw*.81,z:[roofRear+.14,roofFront-.13],y:[hy+.103,hy+.103],deck:hy+.175,L:roofFront-roofRear-.04,rail:true,light:[0,hy+.060,roofFront+.055],lightStand:.025,flag:[-W*.90,top+.072,rear+.05]},
 extraMounts:lunar?{'lunar-sample-module':[0,2.073,-.105]}:solar?{'solar-range-pack':[0,1.172,-1.095]}:{'hydro-rescue-ring':[.744,1.168,-1.74]},
 extraZones:lunar?{'lunar-sample-module':'roof'}:solar?{'solar-range-pack':'roof'}:{'hydro-rescue-ring':'rear'},
 }];
}));
