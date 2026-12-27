// The Pages client can ship new models independently of the frozen CF client.
// Keep using the existing validators for every model in the CF catalogue.
import * as base from '../public/gallery-catalog.js';
import {validServiceSpec as validService, cleanServiceSpec as cleanService,
        SERVICE_MODEL} from '../public/service-recipe.js';
const {PUBLIC_PALETTE, PUBLIC_STICKER_KINDS, MAX_PUBLIC_STICKERS, MAX_PUBLIC_SPRAY_DABS} = base;
const model = 'taiga-4x4';
const choices = {"wheels":["original","pajero-mt","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["rack","rackspare","cargo","light","flag","roofbox","aurora560","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","teardrop","expedition","caravan"],"door":["original"]};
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

// Taiga has the same four struts, battery, cargo slots and bed as the expedition cabin.
const serviceSchema = name => name === model ? SERVICE_MODEL : name;
export const validServiceSpec = (name, value) => validService(serviceSchema(name), value);
const cleanServiceSpec = (name, value) => cleanService(serviceSchema(name), value);

const PUBLIC_KEYS=['name','color','wheels','door','extra','stickers'],WHEEL_KEYS=['front','rear'],STICKER_KEYS=['kind','mesh','pos','normal','size'];
const owned=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>owned(v,k));
const noDuplicate=a=>new Set(a).size===a.length;
const STORAGE_SLOT=['rack','roofbox','aurora560','rackspare','ladder','cargo','bedspares'],
 FRONT_FRAME=['bullbar','steelbumper','plow'],TRAILER_SLOT=['trailer','teardrop','expedition','caravan'];
function extraSlot(t){
 if(STORAGE_SLOT.includes(t))return 'storage';
 if(FRONT_FRAME.includes(t))return 'frontFrame';
 if(TRAILER_SLOT.includes(t))return 'trailer';
 return t;
}
const finiteBound=(x,max)=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=max;
const vector3=(v,max)=>Array.isArray(v)&&v.length===3&&v.every(x=>finiteBound(x,max));
function validPublicSticker(sticker){
 if(!exact(sticker,STICKER_KEYS)||!PUBLIC_STICKER_KINDS.includes(sticker.kind)||!meshes.includes(sticker.mesh))return false;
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
function validPublicSpray(d){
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
export function validPublicRecipe(v){
 if(v?.name!==model)return base.validPublicRecipe(v);
 if(!plain(v)||!PUBLIC_KEYS.every(k=>owned(v,k))||!Object.keys(v).every(k=>PUBLIC_KEYS.includes(k)||k==='service'||k==='spray')||(owned(v,'service')&&!validServiceSpec(v.name,v.service)))return false;
 const c=choices;
 if(v.color!==null&&!PUBLIC_PALETTE.includes(v.color))return false;
 if(!exact(v.wheels,WHEEL_KEYS)||!c.wheels.includes(v.wheels.front)||!c.wheels.includes(v.wheels.rear)||!c.door.includes(v.door))return false;
 if(!Array.isArray(v.extra)||v.extra.length>16||!v.extra.every(t=>c.extra.includes(t))||!noDuplicate(v.extra.map(extraSlot)))return false;
 if(v.extra.includes('plow')&&v.extra.some(t=>['winch','spotlights','recovery'].includes(t)))return false;
 if(!Array.isArray(v.stickers)||v.stickers.length>MAX_PUBLIC_STICKERS||!v.stickers.every(s=>validPublicSticker(s)))return false;
 if(owned(v,'spray')&&(!Array.isArray(v.spray)||v.spray.length>MAX_PUBLIC_SPRAY_DABS||!v.spray.every(s=>validPublicSpray(s))))return false;
 return true;
}

export function normalizePublicRecipe(v){
 if(v?.name!==model)return base.normalizePublicRecipe(v);
 if(!validPublicRecipe(v))return null;
 return {name:v.name,color:v.color,wheels:{front:v.wheels.front,rear:v.wheels.rear},door:v.door,extra:[...v.extra].sort(),stickers:v.stickers.map(normalizedSticker),...(v.service&&Object.keys(v.service).length?{service:cleanServiceSpec(v.name,v.service)}:{}),...(v.spray?.length?{spray:v.spray.map(normalizedSpray)}:{})};
}
