const corners=['FL','FR','RL','RR'],strut=['stock','reinforced','#dba53e','#e06240'];
const serviceChoices={battery:['#526c7c','#dca944'],...Object.fromEntries(corners.map(k=>[k,strut])),cargoL:['crate','gear'],cargoR:['crate','gear']};
const names=['atlas-crane','port-container-lifter','rescue-engineering-rover'];
const data=[['Мобильный кран «Атлас»',1.05,3.42,2.1,2.53,1.46,33,-2.20,.40],
 ['Робот-погрузчик',1.10,3.22,1.65,2.95,1.54,30,-2.16,-.25],
 ['Спасательный вездеход',1.10,3.12,2.10,2.48,1.46,35,-2.10,.35]];
export const futureSpecialVehicles=Object.fromEntries(names.map((id,i)=>{
 const [label,W,Z,cabF,roofY,hood,steer,A,cabR]=data[i],front=Z-.13,rear=-Z+.10,a=(A-.12+rear)/2;
 const doors={Service_Door_FL:{axis:[0,1,0],deg:-67},Service_Door_FR:{axis:[0,1,0],deg:67},Service_Door_REAR:{axis:[1,0,0],deg:92}};
 const extras=['light','towhitch'];
 return [id,{label,category:'special',cloudLocalOnly:true,physicalService:true,heavyLift:true,doors,wheel:true,
 wheelChoices:['original','steel','cream','allterrain'],wheelRatios:{steel:1,cream:1,allterrain:1.04},wheelWidthCap:1,arSteerDegrees:steer,
 suspensionKeys:corners,serviceChoices,serviceRackOffset:W+1.35,
 liftLayout:{portraitRackOffset:W+1.35,portraitElevation:.12,removedWheelOffset:.08},extras,
 lamps:{anchors:[-1,1].flatMap(s=>[[s*.65,1.21,front+.23],[s*.79,1.21,front+.23]]),materials:[{material:'Projector'},{material:'DRL'}]},
 mounts:{width:W*2,front:[.76,front+.26],rear:[.65,rear-.19],panel:[1.39,rear],roof:roofY+.025},
 roof:{x:.48,z:[cabR+.26,cabF-.43],y:[roofY+.025,roofY+.025],deck:roofY+.1,L:Math.max(.35,cabF-cabR-.69),kind:'work',light:[i===1?-.28:.65,roofY+.025,cabR+.4],lightStand:.08,flag:[-.62,roofY+.025,cabR+.38]},
 cargoBay:{slots:{cargoL:[.30,1.24,a],cargoR:[-.30,1.24,a]},floor:1.24,front:A-.17,rear:rear+.065,x:.78,loadScale:.57},
 armorContact:{f:[front+.20,front+.26],r:[rear-.10,rear-.15]}}];
}));
