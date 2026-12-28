// The first-generation Grab3D geometry is no longer distributed or playable.
// These stable IDs are only a data-compatibility contract for old saves and
// publications. Never use them to request a GLB/WebP or rewrite an original.
export const retiredLabels=Object.freeze({
 'off-road-4x4':'Джип','pickup-truck':'Пикап','tractor':'Трактор',
 'sedan':'Седан','sports-car':'Спортивная машина','suv':'Внедорожник',
 'monster-truck':'Монстр-трак','fire-truck':'Пожарная машина',
 'delivery-van':'Фургон','camper-van':'Дом на колёсах','forklift':'Погрузчик',
 'classic-car':'Ретро-автомобиль','compact-car':'Компактный автомобиль',
 'convertible':'Кабриолет','coupe':'Купе','dune-buggy':'Багги',
 'electric-car':'Электромобиль','golf-cart':'Гольф-кар',
 'ice-cream-truck':'Мороженое','microcar':'Микромобиль','minivan':'Минивэн',
 'muscle-car':'Маслкар','tuk-tuk':'Тук-тук','vintage-truck':'Ретро-пикап'
});
export const isRetired=name=>Object.hasOwn(retiredLabels,name);
export const retiredIds=Object.freeze(Object.keys(retiredLabels));
// Only genuine same-category alternatives; other archived cars point to the
// catalogue, not a fictional replacement for their own model.
export const modernEquivalent=Object.freeze({
 'off-road-4x4':'boxy-off-roader','pickup-truck':'desert-performance-pickup',
 'tractor':'loader-tractor','sedan':'flagship-luxury-saloon',
 'sports-car':'mid-engine-supercar','suv':'luxury-suv',
 'delivery-van':'transporter-t6-original','camper-van':'classic-camper-van-vinish',
 'compact-car':'retro-city-car','coupe':'v12-grand-tourer','dune-buggy':'rock-crawler',
 'electric-car':'tesla-model3-2018-open','minivan':'vip-luxury-van','muscle-car':'muscle-coupe'
});
// A deliberate NEW draft, never an update of the stable original recipe.
// Mesh-local stickers, spray and service positions have no valid counterpart.
export function modernDraft(source,catalog,conflicts){
 const name=Object.hasOwn(modernEquivalent,source?.name)?modernEquivalent[source.name]:null;
 const spec=name&&catalog[name];
 if(!spec)return null;
 const wheel=k=>spec.wheels.includes(source?.wheels?.[k])?source.wheels[k]:'original';
 const extra=[];
 for(const t of Array.isArray(source.extra)?source.extra:[])
  if(spec.extra.includes(t)&&!extra.includes(t)&&!extra.some(x=>conflicts(x,t)))extra.push(t);
 return {name,color:/^#[0-9a-f]{6}$/i.test(source.color||'')?source.color:null,
   wheels:{front:wheel('front'),rear:wheel('rear')},extra,
   door:spec.door.includes(source.door)?source.door:'original',
   stickers:[],spray:[],service:{}};
}
// Keep a draft with all original settings and optional existing user thumbnail
// in the normal collection. Only the exact canonical recipe deduplicates.
export function retainRetiredDraft(collection,source,canonical,id,now=Date.now()){
 if(!isRetired(source?.name))return collection;
 const recipe=canonical(source);
 if(!recipe||collection.some(x=>JSON.stringify(canonical(x))===JSON.stringify(recipe)))return collection;
 return [...collection,{...source,_cloudId:id(),_cloudCreated:now}];
}
