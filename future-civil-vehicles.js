// Coordinates from tools/future-civil/build.py (metres). All four use physical ground wheels in AR.
const wheelChoices=['original','steel','allterrain','mud','mudplus','crawler','extreme','sand','beadlock'];
const battery=['#526c7c','#dca944'];const strut=['#dba53e','#e06240','stock','lifted'];
const data={
 'atlas-planet-lab':{label:'Атлас — планетарная лаборатория',W:.66,L:2.38,R:.41,TX:.90,TOP:2.13,axes:['F','R2','R'],extra:'atlas-sample-box',steer:32},
 'aero-cargo-lifter':{label:'Аэро — транспортёр с турбинами',W:.82,L:2.12,R:.32,TX:1.02,TOP:1.76,axes:['F','R'],extra:'aero-charge-module',steer:33},
 'abyss-ocean-lab':{label:'Абисс — морской исследователь',W:.74,L:1.98,R:.39,TX:.86,TOP:2.13,axes:['F','R'],extra:'abyss-beacon',steer:30},
 'canopy-rescue-carrier':{label:'Канопи — спасательный манипулятор',W:.76,L:2.29,R:.46,TX:.96,TOP:2.39,axes:['F','R'],extra:'canopy-medical-box',steer:32}
};
export const futureCivilVehicles=Object.fromEntries(Object.entries(data).map(([id,p])=>{
 const {label,W,L,R,TX,TOP,axes,extra,steer}=p,FLOOR=2*R+.25;
 const mountY=TOP+(id==='atlas-planet-lab'?.102:.042);const keys=axes.flatMap(a=>[a+'L',a+'R']),cargoZ=(-L+.16-.39)/2;
 const serviceChoices={battery,...Object.fromEntries(keys.map(k=>[k,strut])),cargoL:['crate','gear'],cargoR:['crate','gear']};
 const ratio=[1,1,1.015,1.025,1.035,1.04,1.045,1.03,1.02];
 return [id,{label,category:'fantasy',cloudLocalOnly:true,physicalService:true,wheel:true,wheelKind:'trail',wheelChoices,wheelRatios:Object.fromEntries(wheelChoices.map((w,i)=>[w,ratio[i]])),wheelWidthCap:1.01,frontHingedHood:id==='abyss-ocean-lab',arSteerDegrees:steer,
 doors:{Service_Door_FL:{axis:[0,1,0],deg:-66},Service_Door_FR:{axis:[0,1,0],deg:66},Service_Door_REAR:{axis:[1,0,0],deg:95}},
 suspensionKeys:keys,serviceChoices,serviceRackOffset:1.55,liftLayout:{portraitRackOffset:1.55,portraitElevation:.24,removedWheelOffset:.56},
 cargoBay:{slots:{cargoL:[W*.43,FLOOR+.038,cargoZ],cargoR:[-W*.43,FLOOR+.038,cargoZ]},floor:FLOOR+.038,front:-.44,rear:-L+.19,x:W*.76,loadScale:.66},
 lamps:{anchors:[[-W*.52,FLOOR+.117,L+.068],[W*.52,FLOOR+.117,L+.068]],materials:[{material:'DRL'},{material:'Projector'}]},
 // Unique, fitted and mutually compatible accessory uses the real bolted plate.
 extras:[extra,'spotlights','recovery'],extraMounts:{[extra]:[0,mountY,.46]},extraZones:{[extra]:'roof'},
 armorContact:{f:[L+.07,L+.07],r:[-L,-L]},
 mounts:{front:[FLOOR-.045,L+.16],rear:[FLOOR-.06,-L-.025],panel:[FLOOR+.28,-L-.05],roof:TOP+.042,width:W*1.66},
 roof:{kind:'trail',x:.35,z:[-.08,.44],y:[TOP+.026,TOP+.026],deck:TOP+.08,L:.63,rail:true,light:[0,TOP+.042,.46],lightStand:.025},
 }];
}));
