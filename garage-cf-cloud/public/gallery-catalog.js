// Reviewable allowlist of public model IDs and compatible choices, from the game
// wheelChoices(), doorChoices(), allowedExtras() and vehicles-v12.js (Dec 26 2026).
// No private model, freeform label, text or uploaded asset is supported.
import {PUBLIC_MESHES} from "./gallery-mesh-catalog.js";
import {validServiceSpec,cleanServiceSpec} from "./service-recipe.js";
export const PUBLIC_CATALOG=Object.freeze({
 "pajero-iv-2011-original":{"wheels": ["original", "pajero-mt", "allterrain", "mud", "mudplus", "crawler", "steel", "beadlock"], "extra": ["roofbox", "aurora560", "rack", "rackspare", "towhitch", "trailer", "teardrop", "expedition", "caravan"], "door": ["original"]},
 "boxy-off-roader":{"wheels":["original","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["rack","rackspare","cargo","light","flag","aurora560","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","sparecarrier","rearladder","jerrycans","teardrop","expedition","caravan"],"door":["original"]},
 "desert-performance-pickup":{"wheels":["original","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["cargo","light","flag","bedspares","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","sparecarrier","teardrop","expedition","caravan"],"door":["original","mesh-gate"]},
 "luxury-suv":{"wheels":["original","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["roofbox","aurora560","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","sparecarrier","teardrop","expedition","caravan"],"door":["original"]},
 "flagship-luxury-saloon":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":["roofbox"],"door":["original"]},
 "v12-grand-tourer":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":[],"door":["original"]},
 "mid-engine-supercar":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":[],"door":["original"]},
 "vip-luxury-van":{"wheels":["original","cream","steel","allterrain","mud","mudplus"],"extra":["roofbox","rack","cargo","trailer"],"door":["original","blank","swing-glazed","swing-solid"]},
 "off-road-4x4":{"wheels":["original","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["rack","rackspare","cargo","light","flag","aurora560","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","sparecarrier","rearladder","jerrycans","teardrop","expedition","caravan"],"door":["original","glazed-rear"]},
 "pickup-truck":{"wheels":["original","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["cargo","light","flag","bedspares","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","sparecarrier","rearladder","jerrycans","teardrop","expedition","caravan"],"door":["original","mesh-gate"]},
 "tractor":{"wheels":["original","agri","mud","steel","cream","beadlock"],"extra":["light","flag","winch","plow","trailer"],"door":["original"]},
 "loader-tractor":{"wheels":["original","agri","mud","steel","cream","beadlock"],"extra":["backhoe"],"door":["original"]},
 "fleet-tractor":{"wheels":["original","agri","mud","steel","cream","beadlock"],"extra":[],"door":["original"]},
 "tracked-excavator":{"wheels":["original"],"extra":[],"door":["original"]},
 "sedan":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":["roofbox","trailer"],"door":["original"]},
 "sports-car":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":[],"door":["original"]},
 "suv":{"wheels":["original","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["roofbox","rack","aurora560","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","sparecarrier","rearladder","jerrycans","teardrop","expedition","caravan"],"door":["original"]},
 "monster-truck":{"wheels":["original","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper"],"door":["original"]},
 "fire-truck":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":["light","trailer"],"door":["original"]},
 "delivery-van":{"wheels":["original","cream","steel","allterrain","mud","mudplus"],"extra":["light","flag","rack","roofbox","cargo","ladder","trailer"],"door":["original","glazed","swing-solid","swing-glazed","double-solid","double-glazed"]},
 "camper-van":{"wheels":["original","cream","steel","allterrain","mud","mudplus"],"extra":["trailer"],"door":["original"]},
 "forklift":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":[],"door":["original"]},
 "classic-car":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":["roofbox","trailer"],"door":["original"]},
 "compact-car":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":["roofbox","trailer"],"door":["original"]},
 "convertible":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":["softtop"],"door":["original"]},
 "coupe":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":[],"door":["original"]},
 "dune-buggy":{"wheels":["original","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper"],"door":["original"]},
 "electric-car":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":["roofbox","trailer"],"door":["original"]},
 "golf-cart":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":[],"door":["original"]},
 "ice-cream-truck":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":["trailer"],"door":["original"]},
 "microcar":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":[],"door":["original"]},
 "minivan":{"wheels":["original","cream","steel","allterrain","mud","mudplus"],"extra":["roofbox","trailer"],"door":["original","blank","swing-glazed","swing-solid"]},
 "muscle-car":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":["trailer"],"door":["original"]},
 "tuk-tuk":{"wheels":["original","cream","sport","mud","steel","gold","blue"],"extra":[],"door":["original"]},
 "vintage-truck":{"wheels":["original","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"extra":["cargo","light","flag","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","sparecarrier","rearladder","jerrycans","teardrop","expedition","caravan"],"door":["original","mesh-gate"]},
 "soft-top-4x4":{"wheels":["original","allterrain","mud","mudplus","crawler","steel","beadlock","sand"],"extra":["towhitch","trailer","teardrop","expedition","caravan"],"door":["original"]},
 "rock-crawler":{"wheels":["original","allterrain","mud","mudplus","crawler","steel","beadlock","sand"],"extra":[],"door":["original"]},
 "expedition-truck":{"wheels":["original","allterrain","mud","mudplus","crawler","steel","beadlock","sand"],"extra":[],"door":["original"]},
 "retro-city-car":{"wheels":["original","cream","sport","steel","gold","blue"],"extra":["roofbox"],"door":["original"]},
 "muscle-coupe":{"wheels":["original","cream","sport","steel","gold","blue"],"extra":[],"door":["original"]},
 "hot-hatchback":{"wheels":["original","cream","sport","steel","gold","blue"],"extra":["roofbox"],"door":["original"]},
 "electric-luxury-fastback":{"wheels":["original","cream","sport","steel","gold","blue"],"extra":[],"door":["original"]},
 "tipper-dump-truck":{"wheels":["original"],"extra":[],"door":["original"]},
 "flatbed-tow-truck":{"wheels":["original"],"extra":[],"door":["original"]},
 "school-bus":{"wheels":["original"],"extra":[],"door":["original"]},
 "ambulance-van":{"wheels":["original","cream","steel"],"extra":[],"door":["original"]}
});
export const PUBLIC_PALETTE=Object.freeze(["#e44b43","#f2bd34","#3ca969","#358bd0","#9c70c9","#f08438","#f4f2e9","#454c59"]);

const PUBLIC_KEYS=['name','color','wheels','door','extra','stickers'],WHEEL_KEYS=['front','rear'],STICKER_KEYS=['kind','mesh','pos','normal','size'];
export const PUBLIC_STICKER_KINDS=Object.freeze(['star','bolt','flame','mountain','paw','dino','checkered','rainbow','rally','planet']);
export const MAX_PUBLIC_STICKERS=24;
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
export function validPublicSticker(name,sticker,door="original"){
 if(!owned(PUBLIC_CATALOG,name)||!owned(PUBLIC_MESHES,name)||!exact(sticker,STICKER_KEYS))return false;
 if(!PUBLIC_STICKER_KINDS.includes(sticker.kind)||typeof sticker.mesh!=='string'||!sticker.mesh||!PUBLIC_MESHES[name].includes(sticker.mesh))return false;
 if(sticker.mesh.startsWith('door_variant_')&&(!PUBLIC_CATALOG[name].door.includes(door)||!sticker.mesh.startsWith('door_variant_'+door+'_')))return false;
 if(!vector3(sticker.pos,20)||!vector3(sticker.normal,1.001))return false;
 const norm=Math.hypot(...sticker.normal);
 return norm>=.99&&norm<=1.01&&typeof sticker.size==='number'&&Number.isFinite(sticker.size)&&sticker.size>=.30&&sticker.size<=.90;
}
const round=x=>Math.round(x*100000)/100000;
function normalizedSticker(sticker){
 const norm=Math.hypot(...sticker.normal);
 return {kind:sticker.kind,mesh:sticker.mesh,pos:sticker.pos.map(round),normal:sticker.normal.map(n=>round(n/norm)),size:round(sticker.size)};
}
// Only verified generated door names tied to the selected door variant may
// be published. The UI must report omitted placements rather than imply an
// exact public copy. Never alter the user's private original.
export function projectPublicStickers(name,stickers,door="original"){
 const all=Array.isArray(stickers)?stickers:[],valid=all.filter(s=>validPublicSticker(name,s,door)).slice(-MAX_PUBLIC_STICKERS);
 return {stickers:valid.map(normalizedSticker),omitted:all.length-valid.length};
}
export function validPublicRecipe(v){
 if(!plain(v)||!PUBLIC_KEYS.every(k=>owned(v,k))||!Object.keys(v).every(k=>PUBLIC_KEYS.includes(k)||k==='service')||(owned(v,'service')&&!validServiceSpec(v.name,v.service))||typeof v.name!=='string'||!owned(PUBLIC_CATALOG,v.name))return false;
 const c=PUBLIC_CATALOG[v.name];
 if(v.color!==null&&!PUBLIC_PALETTE.includes(v.color))return false;
 if(!exact(v.wheels,WHEEL_KEYS)||!c.wheels.includes(v.wheels.front)||!c.wheels.includes(v.wheels.rear)||!c.door.includes(v.door))return false;
 if(!Array.isArray(v.extra)||v.extra.length>16||!v.extra.every(t=>c.extra.includes(t))||!noDuplicate(v.extra.map(extraSlot)))return false;
 if(v.extra.includes('plow')&&v.extra.some(t=>['winch','spotlights','recovery'].includes(t)))return false;
 if(!Array.isArray(v.stickers)||v.stickers.length>MAX_PUBLIC_STICKERS||!v.stickers.every(s=>validPublicSticker(v.name,s,v.door)))return false;
 return true;
}

export function normalizePublicRecipe(v){
 if(!validPublicRecipe(v))return null;
 return {name:v.name,color:v.color,wheels:{front:v.wheels.front,rear:v.wheels.rear},door:v.door,extra:[...v.extra].sort(),stickers:v.stickers.map(normalizedSticker),...(v.service&&Object.keys(v.service).length?{service:cleanServiceSpec(v.name,v.service)}:{})};
}
