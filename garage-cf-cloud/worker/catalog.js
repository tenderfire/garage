import {withFieldGear,compatible,fieldGear,offroadModels} from './field-gear.js';
// The Pages client can ship new models independently of the frozen CF client.
// Keep using the existing validators for every model in the CF catalogue.
import * as base from '../public/gallery-catalog.js';
import {validServiceSpec as validService, cleanServiceSpec as cleanService,
        SERVICE_MODEL} from '../public/service-recipe.js';
const {PUBLIC_PALETTE, PUBLIC_STICKER_KINDS, MAX_PUBLIC_STICKERS, MAX_PUBLIC_SPRAY_DABS} = base;
const choices = {"wheels":["original","pajero-mt","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["rooftent","boattow","rack","rackspare","cargo","light","flag","roofbox","aurora560","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","teardrop","expedition","caravan"],"door":["original"]};
const surfaces = {
  "Service_Door_FL_garage_paint_Taiga": {"idx":[0],"lo":[-0.085,-0.68,-0.98],"hi":[0.2695,0.234,0],"scale":[1,1,1],"path":[5,4]},
  "Service_Door_FR_garage_paint_Taiga": {"idx":[0],"lo":[-0.2695,-0.68,-0.98],"hi":[0.085,0.234,0],"scale":[1,1,1],"path":[6,4]},
  "Service_Door_REAR_garage_paint_Taiga": {"idx":[0],"lo":[-1.5135,-0.42,0.0435],"hi":[-0.0205,0.206,0.1565],"scale":[1,1,1],"path":[7,1]},
  "Service_Door_RL_garage_paint_Taiga": {"idx":[0],"lo":[-0.085,-0.68,-0.985],"hi":[0.019,0.019,0],"scale":[1,1,1],"path":[8,3]},
  "Service_Door_RR_garage_paint_Taiga": {"idx":[0],"lo":[-0.019,-0.68,-0.985],"hi":[0.085,0.019,0],"scale":[1,1,1],"path":[9,3]},
  "Service_Hood_garage_paint_Taiga": {"idx":[0],"lo":[-0.80491,-0.14645,0.028],"hi":[0.80491,0.044,1.3],"scale":[1,1,1],"path":[10,1]},
  "Taiga_garage_paint_Taiga": {"idx":[0],"lo":[-1,0.41824,-2.272],"hi":[0.9895,1.89304,2.2875],"scale":[1,1,1],"path":[23,4]}
};
const meshes = [...Object.keys(surfaces), 'Taiga_Porcelain'];

// Paint bounds, paths and choices measured in the Pages client.
const expeditionModels = new Map([
  ['tundra-6x6', {"choices":{"wheels":["original","steel","allterrain","mud","mudplus","crawler","extreme","sand","beadlock"],"extra":["snowblower","rack","cargo","light","flag","roofbox","aurora560"],"door":["original"]},"surfaces":{"Service_Door_FL_garage_paint_Tundra":{"idx":[0],"lo":[-0.103,-0.106,-1.48291],"hi":[-0.001,0.29644,-0.0175],"scale":[1,1,1],"path":[5,2]},"Service_Door_FR_garage_paint_Tundra":{"idx":[0],"lo":[0.001,-0.106,-1.48291],"hi":[0.103,0.29644,-0.0175],"scale":[1,1,1],"path":[6,2]},"Service_Door_REAR_garage_paint_Tundra":{"idx":[0],"lo":[-1.7095,0.0015,-0.037],"hi":[-0.0225,0.3445,0.085],"scale":[1,1,1],"path":[7,1]},"Service_Hood_garage_paint_Tundra":{"idx":[0],"lo":[-0.6575,-0.1464,0.02362],"hi":[0.6575,0.1144,0.81238],"scale":[1,1,1],"path":[8,0]},"Tundra_garage_paint_Tundra":{"idx":[0],"lo":[-1.044,1.574,-2.77956],"hi":[1.044,2.87,2.64288],"scale":[1,1,1],"path":[25,6]}},"meshes":["Service_Door_FL_garage_paint_Tundra","Service_Door_FR_garage_paint_Tundra","Service_Door_REAR_garage_paint_Tundra","Service_Hood_garage_paint_Tundra","Tundra_garage_paint_Tundra"]}],
  ['shaman-8x8', {choices: {"wheels":["original","steel","allterrain","mud","mudplus","crawler","extreme","sand","beadlock"],"extra":["snowblower","lighttower","rack","cargo","light","flag","roofbox","aurora560"],"door":["original"]}, surfaces: {
    "Service_Door_FL_garage_paint_Shaman": {"idx":[0],"lo":[-0.1275,-0.2095,-1.227],"hi":[-0.0145,0.2475,-0.009],"scale":[1,1,1],"path":[5,3]},
    "Service_Door_FR_garage_paint_Shaman": {"idx":[0],"lo":[0.0145,-0.2095,-1.227],"hi":[0.1275,0.2475,-0.009],"scale":[1,1,1],"path":[6,3]},
    "Service_Door_REAR_garage_paint_Shaman": {"idx":[0],"lo":[-1.48,-0.255,0.0325],"hi":[-0.012,0.283,0.1335],"scale":[1,1,1],"path":[7,2]},
    "Service_Hood_garage_paint_Shaman": {"idx":[0],"lo":[-0.617,-0.14427,0.0083],"hi":[0.617,0.06341,0.8037],"scale":[1,1,1],"path":[8,1]},
    "Shaman_garage_paint_Shaman": {"idx":[0],"lo":[-1.16193,1.206,-2.981],"hi":[1.16206,2.57,3.029],"scale":[1,1,1],"path":[25,5]}
  }}],
  ['taiga-4x4', {choices, surfaces, meshes}],
  ['toros-4x4', {choices: {"wheels":["original","steel","allterrain","mud","mudplus","crawler","extreme","sand","beadlock"],"extra":["snowblower","bogtipper","rack","cargo","light","flag","roofbox","aurora560"],"door":["original"]}, surfaces: {
    "Service_Door_FL_garage_paint_Toros": {"idx":[0],"lo":[-0.106,-0.202,-1.4505],"hi":[-0.004,0.164,-0.0195],"scale":[1,1,1],"path":[5,2]},
    "Service_Door_FR_garage_paint_Toros": {"idx":[0],"lo":[0.004,-0.202,-1.4505],"hi":[0.106,0.164,-0.0195],"scale":[1,1,1],"path":[6,2]},
    "Service_Door_REAR_garage_paint_Toros": {"idx":[0],"lo":[-1.497,-0.225,0.016],"hi":[-0.005,0.237,0.11],"scale":[1,1,1],"path":[7,1]},
    "Service_Hood_garage_paint_Toros": {"idx":[0],"lo":[-0.5935,-0.048,0.0175],"hi":[0.5935,0.0435,0.7485],"scale":[1,1,1],"path":[8,1]},
    "Toros_garage_paint_Toros": {"idx":[0],"lo":[-1.3745,1.6645,-1.982],"hi":[1.3745,2.874,2.025],"scale":[1,1,1],"path":[21,5]}
  }}],
  ['pajero-iv-adapted', {choices: {"wheels":["original","pajero-mt","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["rooftent","boattow","sleeper","rack","rackspare","cargo","light","flag","roofbox","aurora560","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","teardrop","expedition","caravan"],"door":["original"]}, surfaces: {
    "Door_Other_Front_garage_paint_Pajero": {"idx":[0],"lo":[-0.20328,-0.60553,-1.0592],"hi":[0.22696,0.63525,0.05057],"scale":[1,1,1],"path":[0,0]},
    "Door_Rear_Left_garage_paint_Pajero": {"idx":[0],"lo":[-0.24628,-0.59412,-0.94186],"hi":[0.06335,0.6546,0.01907],"scale":[1,1,1],"path":[1,0]},
    "Door_Rear_Right_garage_paint_Pajero": {"idx":[0],"lo":[-0.06335,-0.59412,-0.94186],"hi":[0.24628,0.6546,0.01907],"scale":[1,1,1],"path":[2,0]},
    "Front_Door_garage_paint_Pajero": {"idx":[0],"lo":[-0.22607,-0.60553,-1.0592],"hi":[0.20502,0.63525,0.05057],"scale":[1,1,1],"path":[3,0]},
    "Pajero_Body_garage_paint_Pajero": {"idx":[0],"lo":[-0.91684,0.26498,-2.16351],"hi":[0.91425,1.78079,2.36057],"scale":[1,1,1],"path":[4,1]},
    "Rear_Door_garage_paint_Pajero": {"idx":[0],"lo":[-1.35892,-0.56619,-0.2041],"hi":[0.02902,0.62112,0.12845],"scale":[1,1,1],"path":[5,0]},
    "Spare_Wheel_garage_paint_Pajero": {"idx":[0],"lo":[-1.35373,-0.49142,-0.5018],"hi":[0.0325,0.19543,-0.16245],"scale":[1,1,1],"path":[5,6,0]},
    "Service_Hood_Paint_garage_paint": {"idx":[0],"lo":[-0.75983,0.93066,1.0867],"hi":[0.76071,1.18216,2.22537],"scale":[1,1,1],"path":[10,0]},
  }}],
  ['pajero-iv-studio', {choices: {"wheels":["original","pajero-mt","allterrain","mud","mudplus","crawler","steel","beadlock"],"extra":["rooftent","boattow","roofbox","aurora560","rack","rackspare","towhitch","trailer","teardrop","expedition","caravan"],"door":["original"]}, surfaces: {
    "Service_Door_FL_Paint_garage_paint": {"idx":[0],"lo":[-0.15749,-0.04681,-0.9688],"hi":[0.24345,0.9298,0.17465],"scale":[1,1,1],"path":[0,6]},
    "Service_Door_FL_Paint_garage_paint_side_cladding": {"idx":[0],"lo":[-0.00535,-0.3348,-0.9688],"hi":[0.07099,-0.04,0.10756],"scale":[1,1,1],"path":[0,7]},
    "Side_moulding002": {"idx":[0],"lo":[0.8919,0.783,-0.00028],"hi":[0.954,0.817,0.96845],"scale":[1,1,1],"path":[0,9]},
    "Service_Door_RL_Paint_garage_paint": {"idx":[0],"lo":[-0.1562,-0.0791,-0.93966],"hi":[0.07681,0.9298,0.07885],"scale":[1,1,1],"path":[1,5]},
    "Service_Door_RL_Paint_garage_paint_side_cladding": {"idx":[0],"lo":[-0.01036,-0.3348,-0.584],"hi":[0.07679,-0.03784,0.07881],"scale":[1,1,1],"path":[1,6]},
    "Side_moulding003": {"idx":[0],"lo":[0.8919,0.783,-0.62428],"hi":[0.954,0.817,-0.07655],"scale":[1,1,1],"path":[1,8]},
    "Service_Door_RR_Paint_garage_paint": {"idx":[0],"lo":[-0.07681,-0.0791,-0.93966],"hi":[0.15619,0.9298,0.07884],"scale":[1,1,1],"path":[2,5]},
    "Service_Door_RR_Paint_garage_paint_side_cladding": {"idx":[0],"lo":[-0.07679,-0.3348,-0.584],"hi":[0.01022,-0.03796,0.07882],"scale":[1,1,1],"path":[2,6]},
    "Side_moulding001": {"idx":[0],"lo":[-0.954,0.783,-0.62428],"hi":[-0.8919,0.817,-0.07655],"scale":[1,1,1],"path":[2,8]},
    "Service_Door_FR_Paint_garage_paint": {"idx":[0],"lo":[-0.24348,-0.0468,-0.9688],"hi":[0.15745,0.9298,0.17548],"scale":[1,1,1],"path":[3,6]},
    "Service_Door_FR_Paint_garage_paint_side_cladding": {"idx":[0],"lo":[-0.07096,-0.3348,-0.9688],"hi":[0.00535,-0.04,0.10772],"scale":[1,1,1],"path":[3,7]},
    "Side_moulding": {"idx":[0],"lo":[-0.954,0.783,-0.00028],"hi":[-0.8919,0.817,0.96845],"scale":[1,1,1],"path":[3,9]},
    "Bumper_bridge": {"idx":[0],"lo":[-0.434,0.7105,2.4145],"hi":[0.434,0.7815,2.458],"scale":[1,1,1],"path":[4,39]},
    "Bumper_lower_edge": {"idx":[0],"lo":[-0.858,0.39,2.09774],"hi":[0.858,0.503,2.413],"scale":[1,1,1],"path":[4,40]},
    "Fender_return": {"idx":[0],"lo":[-0.879,0.796,1.95102],"hi":[-0.506,1.071,2.3732],"scale":[1,1,1],"path":[4,48]},
    "Fender_return001": {"idx":[0],"lo":[0.506,0.796,1.95102],"hi":[0.879,1.071,2.3732],"scale":[1,1,1],"path":[4,49]},
    "pajero_body": {"idx":[0],"lo":[-0.941,0.42105,-2.22691],"hi":[0.941,1.85559,2.43185],"scale":[1,1,1],"path":[4,105]},
    "pajero_bodyEXP001": {"idx":[0],"lo":[-0.93727,0.49,-0.56289],"hi":[0.93727,0.79,1.13],"scale":[1,1,1],"path":[4,106]},
    "Upper_rail": {"idx":[0],"lo":[-0.52,1.003,2.383],"hi":[0.52,1.04,2.437],"scale":[1,1,1],"path":[4,137]},
    "Wing_under_lamp": {"idx":[0],"lo":[-0.903,0.78,1.9076],"hi":[-0.688,1.03,2.31397],"scale":[1,1,1],"path":[4,145]},
    "Wing_under_lamp001": {"idx":[0],"lo":[0.688,0.78,1.9076],"hi":[0.903,1.03,2.31397],"scale":[1,1,1],"path":[4,146]},
    "Service_Door_REAR_Paint_garage_paint": {"idx":[0],"lo":[0.01457,-0.4408,-0.14651],"hi":[1.53567,0.6938,0.14724],"scale":[1,1,1],"path":[5,7]},
    "Spare_Wheel_Paint_garage_paint": {"idx":[0],"lo":[-0.4561,-0.323,-0.17694],"hi":[0.4561,0.389,-0.10192],"scale":[1,1,1],"path":[5,8,6]},
    "Service_Hood_Paint_garage_paint": {"idx":[0],"lo":[-0.77791,1.03015,1.23661],"hi":[0.77791,1.27995,2.465],"scale":[1,1,1],"path":[9,0]},
  }}],
]);
for(const [name,model] of expeditionModels)model.choices.extra=withFieldGear(name,model.choices.extra);
const serviceSchema = name => expeditionModels.has(name) ? SERVICE_MODEL : name;
// Garage has always kept its fitted sleeper on the rear accessory shelf.
export const cargoCompatible = v => !(v.name==='pajero-iv-adapted'&&v.extra.includes('sleeper')&&(v.service?.cargoL||v.service?.cargoR||v.service?.sleeper));
// Shaman has four additional independent struts with the same options.
// Validate each against the existing strut schema, then check the cabin as usual.
const innerStruts=new Set(['F2L','F2R','R2L','R2R']);
export function validServiceSpec(name,value){
 if(name!=='shaman-8x8'&&name!=='tundra-6x6')return validService(serviceSchema(name),value);
 if(!plain(value)||name==='tundra-6x6'&&owned(value,'sleeper'))return false;
 const cabin={...value};
 for(const k of innerStruts)if(owned(cabin,k)){
  if(name==='tundra-6x6'&&k.startsWith('F')||!validService(SERVICE_MODEL,{FL:cabin[k]}))return false;
  delete cabin[k];
 }
 return validService(SERVICE_MODEL,cabin);
}
function cleanServiceSpec(name,value){
 const out=cleanService(serviceSchema(name),value);
 if(name==='shaman-8x8'||name==='tundra-6x6')for(const k of innerStruts)if(owned(value,k))out[k]=value[k];
 return out;
}

const PUBLIC_KEYS=['name','color','wheels','door','extra','stickers'],WHEEL_KEYS=['front','rear'],STICKER_KEYS=['kind','mesh','pos','normal','size'];
const owned=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>owned(v,k));
const finiteBound=(x,max)=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=max;
const vector3=(v,max)=>Array.isArray(v)&&v.length===3&&v.every(x=>finiteBound(x,max));
function validPublicSticker(sticker,model){
 if(!exact(sticker,STICKER_KEYS)||!PUBLIC_STICKER_KINDS.includes(sticker.kind)||typeof sticker.mesh!=='string'||!(model.meshes?model.meshes.includes(sticker.mesh):owned(model.surfaces,sticker.mesh)))return false;
 if(!vector3(sticker.pos,20)||!vector3(sticker.normal,1.001))return false;
 const norm=Math.hypot(...sticker.normal);
 return norm>=.99&&norm<=1.01&&typeof sticker.size==='number'&&Number.isFinite(sticker.size)&&sticker.size>=.30&&sticker.size<=.90;
}
const round=x=>Math.round(x*100000)/100000;
function normalizedSticker(sticker){
 const norm=Math.hypot(...sticker.normal);
 return {kind:sticker.kind,mesh:sticker.mesh,pos:sticker.pos.map(round),normal:sticker.normal.map(n=>round(n/norm)),size:round(sticker.size)};
}
const SPRAY_KEYS=['n','p','i','m','c'];
const finite5=x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<10000;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function validPublicSpray(d,surfaces){
 if(!exact(d,SPRAY_KEYS)||typeof d.n!=='string'||!owned(surfaces,d.n))return false;
 const s=surfaces[d.n];
 if(!Array.isArray(d.p)||d.p.length!==s.path.length||!d.p.every((n,i)=>n===s.path[i]))return false;
 if(!Number.isSafeInteger(d.i)||!s.idx.includes(d.i)||!PUBLIC_PALETTE.includes(d.c))return false;
 const m=d.m;
 if(!Array.isArray(m)||m.length!==16||!m.every(finite5)||m[3]!==0||m[7]!==0||m[11]!==0||m[15]!==1)return false;
 // Transform local axes back to world-scale brush units. The original matrix
 // is orthogonal and uniformly scaled; tolerance permits five-decimal rounding.
 const c=[0,4,8].map(j=>m.slice(j,j+3).map((v,k)=>v*s.scale[k]));
 const lengths=c.map(v=>Math.hypot(...v));
 if(lengths.some(r=>r<.1498||r>.2902)||Math.max(...lengths)-Math.min(...lengths)>.0005)return false;
 if(Math.abs(dot(c[0],c[1]))>.0001||Math.abs(dot(c[0],c[2]))>.0001||Math.abs(dot(c[1],c[2]))>.0001)return false;
 if(c[0][0]*(c[1][1]*c[2][2]-c[1][2]*c[2][1])-c[0][1]*(c[1][0]*c[2][2]-c[1][2]*c[2][0])+c[0][2]*(c[1][0]*c[2][1]-c[1][1]*c[2][0])<.0033)return false;
 return m.slice(12,15).every((v,k)=>v>=s.lo[k]-.002&&v<=s.hi[k]+.002);
}
function normalizedSpray(d){return {n:d.n,p:[...d.p],i:d.i,m:d.m.map(round),c:d.c};}
// Delegate the rest of each existing public model to its original validator.
function withoutGear(v){return {...v,extra:v.extra.filter(t=>!fieldGear.includes(t))};}
export function validPublicRecipe(v){
 const model=expeditionModels.get(v?.name);
 if(!model){
  if(!offroadModels.includes(v?.name))return base.validPublicRecipe(v);
  return plain(v)&&compatible(v.extra)&&base.validPublicRecipe(withoutGear(v));
 }
 if(!plain(v)||!PUBLIC_KEYS.every(k=>owned(v,k))||!Object.keys(v).every(k=>PUBLIC_KEYS.includes(k)||k==='service'||k==='spray')||(owned(v,'service')&&!validServiceSpec(v.name,v.service)))return false;
 const c=model.choices;
 if(v.color!==null&&!PUBLIC_PALETTE.includes(v.color))return false;
 if(!exact(v.wheels,WHEEL_KEYS)||!c.wheels.includes(v.wheels.front)||!c.wheels.includes(v.wheels.rear)||!c.door.includes(v.door))return false;
 if(!compatible(v.extra)||!v.extra.every(t=>c.extra.includes(t)))return false;
 if(!cargoCompatible(v))return false;
 if(!Array.isArray(v.stickers)||v.stickers.length>MAX_PUBLIC_STICKERS||!v.stickers.every(s=>validPublicSticker(s,model)))return false;
 if(owned(v,'spray')&&(!Array.isArray(v.spray)||v.spray.length>MAX_PUBLIC_SPRAY_DABS||!v.spray.every(s=>validPublicSpray(s,model.surfaces))))return false;
 return true;
}

export function normalizePublicRecipe(v){
 if(!expeditionModels.has(v?.name)){
  if(!offroadModels.includes(v?.name))return base.normalizePublicRecipe(v);
  if(!validPublicRecipe(v))return null;
  return {...base.normalizePublicRecipe(withoutGear(v)),extra:[...v.extra].sort()};
 }
 if(!validPublicRecipe(v))return null;
 return {name:v.name,color:v.color,wheels:{front:v.wheels.front,rear:v.wheels.rear},door:v.door,extra:[...v.extra].sort(),stickers:v.stickers.map(normalizedSticker),...(v.service&&Object.keys(v.service).length?{service:cleanServiceSpec(v.name,v.service)}:{}),...(v.spray?.length?{spray:v.spray.map(normalizedSpray)}:{})};
}
