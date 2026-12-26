// Fixed palette, fixed vehicle, fixed part identifiers. No free text or uploaded assets.
export const SERVICE_MODEL='pajero-iv-2011-original';
const colours=Object.freeze({battery:['#526c7c','#dca944'],FL:['#dba53e','#e06240'],FR:['#dba53e','#e06240'],RL:['#dba53e','#e06240'],RR:['#dba53e','#e06240'],cargoL:['crate','bag','mat'],cargoR:['crate','bag','mat'],sleeper:['platform']});
export function cleanServiceSpec(name,value){return name===SERVICE_MODEL?Object.fromEntries(Object.keys(colours).filter(k=>colours[k].includes(value?.[k])&&!(value?.sleeper==='platform'&&k.startsWith('cargo'))).map(k=>[k,value[k]])):{}}
export function validServiceSpec(name,value){return name===SERVICE_MODEL&&value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).every(k=>Object.hasOwn(colours,k)&&colours[k].includes(value[k]))&&!(value.sleeper&&(value.cargoL||value.cargoR));}
