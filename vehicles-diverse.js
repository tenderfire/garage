// Original authored GLB pivots; dimensions in metres, nose +Z.
// New IDs stay local until the independent cloud allowlist is updated.
const battery=['#526c7c','#dca944'];
const strut=['#dba53e','#e06240','stock','reinforced'];
const civil=['original','cream','sport','steel'];
const doors=(rear=false)=>({Service_Door_FL:{axis:[0,1,0],deg:-68},Service_Door_FR:{axis:[0,1,0],deg:68},...(rear?{Service_Door_REAR:{axis:[0,1,0],deg:-102}}:{})});
const coils={FL:strut,FR:strut,RL:strut,RR:strut};
export const diverseVehicles={
 'formula-electric':{
 label:'Электрическая Формула',category:'road',cloudLocalOnly:true,
 wheel:true,wheelChoices:['original','sport','gold','blue'],wheelRatios:{sport:1,gold:1,blue:1},
 wheelWidthCap:1,wheelKind:'road',noSuspension:true,physicalService:true,suspensionKeys:['FL','FR','RL','RR'],
 serviceChoices:{battery,...coils},liftLowProfile:true,serviceRackOffset:1.28,liftLayout:{portraitRackOffset:1.04,portraitElevation:.37,removedWheelOffset:.68},
 doors:{},extras:['race-telemetry','race-aerolets'],extraMounts:{'race-telemetry':[0,1.138,-.61],'race-aerolets':[0,.39,1.43]},extraZones:{'race-telemetry':'roof','race-aerolets':'front'},arSteerDegrees:30,
 lamps:{anchors:[[-.14,.36,2.298],[.14,.36,2.298]],materials:[{material:'DRL',object:'Formula'}]}
 },
 'airport-tug':{
 label:'Аэродромный тягач',category:'special',cloudLocalOnly:true,
 wheel:true,wheelChoices:['original','steel','cream','allterrain'],wheelRatios:{steel:1,cream:1,allterrain:1},
 wheelWidthCap:1,wheelKind:'road',noSuspension:true,physicalService:true,suspensionKeys:['FL','FR','RL','RR'],
 serviceChoices:{battery,...coils},serviceRackOffset:1.20,liftLayout:{portraitRackOffset:1.10,portraitElevation:.28,removedWheelOffset:.68},
 doors:doors(),extras:['light','flag','winch'],arSteerDegrees:42,
 mounts:{front:[.70,2.03],rear:[.55,-2.015],panel:[.87,-2.015],roof:2.025,width:1.65},
 roof:{x:.47,z:[-.60,.23],y:[2.025,2.025],deck:2.10,L:1.06,kind:'work',light:[.47,2.025,.23],lightStand:.08,flag:[-.46,2.025,-.60]},
 lamps:{anchors:[[-.72,.80,2.038],[.72,.80,2.038]],materials:[{material:'DRL',object:'Airport_Tug'}]}
 },
 'parcel-trike':{
 label:'Почтовый трицикл',category:'road',cloudLocalOnly:true,
 wheel:true,wheelChoices:civil,wheelRatios:{cream:1,sport:1,steel:1},wheelWidthCap:1,wheelKind:'road',noSuspension:true,
 suspensionKeys:['RL','RR'],physicalService:true,allowThreeWheelLift:true,serviceChoices:{battery,RL:strut,RR:strut},serviceRackOffset:1.12,
 doors:doors(true),extras:['rack','cargo','roofbox','flag'],arSteerDegrees:37,
 mounts:{front:[.70,1.45],rear:[.70,-1.84],panel:[1.15,-1.8],roof:1.89,width:1.22},
 roof:{x:.43,z:[-1.42,-.57],y:[1.89,1.89],deck:1.95,L:1.07,kind:'civil',flag:[-.46,1.89,-1.45]},
 lamps:{anchors:[[-.26,.70,1.468],[.26,.70,1.468]],materials:[{material:'DRL',object:'Parcel_Trike'}]}
 },
 'alpine-snowcat':{
 label:'Горный ратрак',category:'special',cloudLocalOnly:true,
 wheel:false,wheelChoices:['original'],wheelKind:'track',noSuspension:true,suspensionKeys:[],
 serviceChoices:{battery},doors:doors(),extras:['light','flag','snowcat-shoe-kit'],extraMounts:{'snowcat-shoe-kit':[0,1.69,-1.65]},extraZones:{'snowcat-shoe-kit':'rear'},arSteerDegrees:35,
 mounts:{front:[.72,1.98],rear:[.76,-1.82],panel:[1.38,-1.82],roof:2.465,width:1.86},
 roof:{x:.59,z:[.04,.91],y:[2.465,2.465],deck:2.55,L:1.07,kind:'work',light:[.55,2.465,.08],lightStand:.075,flag:[-.52,2.465,.09]},
 lamps:{anchors:[[-.72,1.27,2.108],[.72,1.27,2.108],[-.59,2.49,1.288],[.59,2.49,1.288]],materials:[{material:'DRL',object:'Snowcat'}]}
 }
};
