import {GARAGE_PAJERO,PAJERO_SERVICE} from './pajero/recipe.js?v=1';
export {GARAGE_PAJERO};
import {expansionVehicles} from './catalog-expansion.js?v=52-future';
// Fixed service choices for actual model capabilities; no free identifiers.
export const SERVICE_MODEL='pajero-iv-2011-original';
export const REMASTERED_MODEL='pajero-iv-2011-remastered';
export const isPajeroServiceModel=name=>name===GARAGE_PAJERO||name===SERVICE_MODEL||name===REMASTERED_MODEL||name==='pajero-iv-studio';
export const HILUX_MODEL='hilux-2016-original';
const colours=Object.freeze({battery:PAJERO_SERVICE.batteryB,FL:['#dba53e','#e06240'],FR:['#dba53e','#e06240'],RL:['#dba53e','#e06240'],RR:['#dba53e','#e06240']});
const strut=['#dba53e','#e06240','stock','lifted'],leaf=['#dba53e','#e06240','stock','reinforced'];
const pajero=Object.freeze({...colours,FL:strut,FR:strut,RL:strut,RR:strut,cargoL:['crate','bag','mat'],cargoR:['crate','bag','mat'],sleeper:['platform']});
const garagePajero=Object.freeze({...pajero,...PAJERO_SERVICE});
const hilux=Object.freeze({...colours,FL:strut,FR:strut,RL:leaf,RR:leaf,cargoL:['crate','gear'],cargoR:['crate','gear'],cargoRack:['dualspare']});
const coil=['#dba53e','#e06240','stock','reinforced'];
const transporter=Object.freeze({...colours,FL:coil,FR:coil,RL:coil,RR:coil,cargoL:['crate','gear'],cargoR:['crate','gear']});
export const TRANSPORTER_MODEL='transporter-t6-original';
export const NIVA_MODEL='niva-legend-2021-original';
export const UAZ_MODEL='uaz-390995-combi-original';
const uaz=Object.freeze({battery:colours.battery,FL:leaf,FR:leaf,RL:leaf,RR:leaf,cargoL:['crate','gear'],cargoR:['crate','gear']});
const niva=Object.freeze({battery:colours.battery,FL:coil,FR:coil,RL:coil,RR:coil,cargoL:['crate','gear'],cargoR:['crate','gear']});
// Strict per-model allowlist for the actual extracted Vinish stock parts and cargo lanes.
const vinishCoils=new Set(['boxy-off-roader','desert-performance-pickup','luxury-suv','flagship-luxury-saloon','v12-grand-tourer','mid-engine-supercar','soft-top-4x4','expedition-truck','rock-crawler','retro-city-car','hot-hatchback','muscle-coupe','electric-luxury-fastback']);
const vinishCargo=new Set(['flatbed-tow-truck','tipper-dump-truck','school-bus','ambulance-van','expedition-truck','rock-crawler','boxy-off-roader','soft-top-4x4','retro-city-car','hot-hatchback','muscle-coupe','mid-engine-supercar','desert-performance-pickup','luxury-suv','flagship-luxury-saloon','v12-grand-tourer','electric-luxury-fastback','vip-luxury-van']);
const air=['stock','air-heavy'];
const vinishAir=new Set(['vip-luxury-van','ambulance-van']),vinishLeaf=new Set(['flatbed-tow-truck','tipper-dump-truck','school-bus']);
const vinishSpec=name=>vinishCoils.has(name)||vinishCargo.has(name)||vinishAir.has(name)||vinishLeaf.has(name)?{...(vinishCoils.has(name)?{FL:strut,FR:strut,RL:strut,RR:strut}:{}),...(vinishAir.has(name)?{FL:air,FR:air,RL:air,RR:air}:{}),...(vinishLeaf.has(name)?{FL:leaf,FR:leaf,RL:leaf,RR:leaf,...name==='tipper-dump-truck'?{F2L:leaf,F2R:leaf,R2L:leaf,R2R:leaf}:{}}:{}),...(vinishCargo.has(name)?{cargoL:['crate','gear'],cargoR:['crate','gear']}: {}),...(name==='tipper-dump-truck'?{workLoad:['gravel']}:name==='flatbed-tow-truck'?{workLoad:['crawler']}:{})}:null;
const shaman=Object.freeze({...pajero,F2L:strut,F2R:strut,R2L:strut,R2R:strut});
const tundra=Object.freeze({...colours,FL:strut,FR:strut,RL:strut,RR:strut,R2L:strut,R2R:strut,cargoL:pajero.cargoL,cargoR:pajero.cargoR});
export const hasExpeditionCabin=name=>name==='tundra-6x6'||name==='shaman-8x8'||name==='toros-4x4'||name==='taiga-4x4'||isPajeroServiceModel(name);
const tesla=Object.freeze({FL:coil,FR:coil,RL:coil,RR:coil,cargoL:["crate","gear"],cargoR:["crate","gear"]});
const camper=Object.freeze({FL:coil,FR:coil,RL:coil,RR:coil,cargoL:["crate","gear"],cargoR:["crate","gear"]});
const allowed=name=>name===GARAGE_PAJERO?garagePajero:expansionVehicles[name]?.serviceChoices||(name==='tundra-6x6'?tundra:name==="classic-camper-van-vinish"?camper:name==="tesla-model3-2018-open"?tesla:name==='shaman-8x8'?shaman:hasExpeditionCabin(name)?pajero:name===HILUX_MODEL?hilux:name===TRANSPORTER_MODEL?transporter:name===NIVA_MODEL?niva:name===UAZ_MODEL?uaz:vinishSpec(name));
export function cleanServiceSpec(name,value){const spec=allowed(name);if(!spec)return {};const out=Object.fromEntries(Object.keys(spec).filter(k=>spec[k].includes(value?.[k])).map(k=>[k,value[k]]));if(out.cargoRack||out.sleeper){delete out.cargoL;delete out.cargoR;}return out;}
export function validServiceSpec(name,value){const spec=allowed(name);return !!spec&&value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).every(k=>Object.hasOwn(spec,k)&&spec[k].includes(value[k]))&&!((value.cargoRack||value.sleeper)&&(value.cargoL||value.cargoR));}
