// Measured geometry in game axes: +Z nose, +X left, Y up. Authored vehicles only.
const battery=['#526c7c','#dca944'];
const strut=['#dba53e','#e06240','stock','reinforced'];
const wheels=['original','steel','allterrain','mud'];
const wheelSpec={wheel:true,wheelChoices:wheels,wheelRatios:{steel:1,allterrain:1,mud:1},wheelWidthCap:1,wheelKind:'trail',noSuspension:true,physicalService:true,suspensionKeys:['FL','FR','RL','RR'],serviceRackOffset:1.13,liftLayout:{portraitRackOffset:1.14,portraitElevation:.30,removedWheelOffset:.56}};
const serviceChoices={battery,FL:strut,FR:strut,RL:strut,RR:strut};
const doors={Service_Door_FL:{axis:[0,1,0],deg:-70},Service_Door_FR:{axis:[0,1,0],deg:70}};
const mounts=(c)=>({front:[1.05,2.067],rear:[.91,-2.067],panel:[1.18,-2.067],roof:2.44,width:1.66});
const roof=c=>({kind:'work',x:.51,z:[c-.42,c+.43],y:[2.515,2.515],deck:2.59,L:.92,light:[0,2.515,c-.28],lightStand:.07,flag:[-.55,2.515,c-.34]});
const lamps=c=>({anchors:[[-.64,1.05,2.067],[.64,1.05,2.067],[-.55,2.545,c+.38],[.55,2.545,c+.38]],materials:[{material:'DRL'},{material:'Projector'}]});
export const futureVehicles={
 'tunnel-borer':{label:'Тоннельный проходчик',category:'fantasy',cloudLocalOnly:true,wheel:false,wheelChoices:['original'],wheelKind:'track',noSuspension:true,suspensionKeys:[],physicalService:true,serviceChoices:{battery},doors,extras:['light','flag','drill-sampler'],extraMounts:{'drill-sampler':[.57,2.515,-1.05]},extraZones:{'drill-sampler':'roof'},mounts:mounts(-.78),roof:roof(-.78),lamps:lamps(-.78),arSteerDegrees:30},
 'field-robot-lab':{label:'Робот-лаборатория',category:'fantasy',cloudLocalOnly:true,...wheelSpec,doors,serviceChoices,extras:['light','flag','lab-instrument-pod'],extraMounts:{'lab-instrument-pod':[.58,2.515,1.05]},extraZones:{'lab-instrument-pod':'roof'},mounts:mounts(1.05),roof:roof(1.05),lamps:lamps(1.05),arSteerDegrees:32},
 'cargo-shuttle':{label:'Грузовой шаттл',category:'fantasy',cloudLocalOnly:true,...wheelSpec,doors:{...doors,Service_Door_REAR:{axis:[1,0,0],deg:-95}},serviceChoices:{...serviceChoices,cargoL:['crate','gear'],cargoR:['crate','gear']},cargoBay:{slots:{cargoL:[.34,1.30,-1.38],cargoR:[-.34,1.30,-1.38]},floor:1.30,front:-.61,rear:-1.96,x:.67,loadScale:.82},extras:['light','flag','shuttle-cargo-rack'],extraMounts:{'shuttle-cargo-rack':[0,2.45,.90]},extraZones:{'shuttle-cargo-rack':'roof'},mounts:mounts(1.05),roof:{...roof(.90),z:[.62,1.15],y:[2.45,2.45],deck:2.52,L:.52,light:[0,2.45,.70],flag:[-.50,2.45,.67]},lamps:{...lamps(1.05),anchors:[[-.64,1.05,2.067],[.64,1.05,2.067],[-.43,1.67,1.95],[.43,1.67,1.95],[-.55,2.497,1.18],[.55,2.497,1.18]]},arSteerDegrees:32}
};
