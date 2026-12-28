// Shared by the Jeep shelf, workshop, mission vehicle selection and gallery.
export const offroadModels=Object.freeze('boxy-off-roader desert-performance-pickup luxury-suv off-road-4x4 pickup-truck suv monster-truck dune-buggy shaman-8x8 toros-4x4 taiga-4x4 tundra-6x6 pajero-iv-adapted pajero-iv-studio hilux-2016-original pajero-iv-2011-remastered pajero-iv-2011-original niva-legend-2021-original soft-top-4x4 rock-crawler expedition-truck pajero-mk4-local pajero-iii-local'.split(' '));
export const fieldGear=Object.freeze(['snowblower','rooftent','boattow','bogtipper','lighttower']);
export const towTypes=Object.freeze(['bogtipper','lighttower','boattow','trailer','teardrop','expedition','caravan']);
export function withFieldGear(name,extras=[]){
 if(!offroadModels.includes(name))return extras;
 return [...new Set([...extras,...fieldGear])];
}
function slot(t){
 if(['rooftent','rack','roofbox','aurora560','rackspare','ladder','cargo','bedspares','lunar-sample-module'].includes(t))return 'storage';
 if(['bullbar','steelbumper','snowblower','plow'].includes(t))return 'frontFrame';
 return towTypes.includes(t)?'trailer':t;
}
function blocks(a,b){
 return (a==='snowblower'||a==='plow')&&['winch','spotlights','recovery'].includes(b);
}
export function conflicts(a,b){
 return slot(a)===slot(b)||blocks(a,b)||blocks(b,a);
}
export function compatible(extras){
 return Array.isArray(extras)&&extras.length<=16&&extras.every((a,i)=>!extras.some((b,j)=>j<i&&conflicts(a,b)));
}
