export const GARAGE_PAJERO='pajero-iv-adapted';
export const PAJERO_ROAD='pajero-road';
export const PAJERO_MT='pajero-mt';
const VERSION=1;
const batteries=Object.freeze(['#526c7c','#dca944']);
const liquidLevels=Object.freeze(Array.from({length:100},(_,index)=>index+1));
export const PAJERO_SERVICE=Object.freeze({
 batteryB:batteries,
 washerLevel:liquidLevels,
 oilLevel:liquidLevels,
 coolantLevel:liquidLevels,
 linerL:Object.freeze(['removed']),
 linerR:Object.freeze(['removed']),
 deckPose:Object.freeze(['travel','night']),
 underDeck:Object.freeze(['box75']),
 rimFront:Object.freeze(['road','mt']),
 rimRear:Object.freeze(['road','mt']),
 pajeroVersion:Object.freeze([VERSION]),
});
const fields=Object.keys(PAJERO_SERVICE).filter(key=>key!=='pajeroVersion');
const hasRoad=recipe=>recipe?.wheels?.front===PAJERO_ROAD||recipe?.wheels?.rear===PAJERO_ROAD;

// Reject extension data at legacy network boundaries before any projection can drop it.
export function hasPajeroExtension(recipe){
 return hasRoad(recipe)||!!recipe?.service&&Object.keys(PAJERO_SERVICE).some(key=>Object.hasOwn(recipe.service,key));
}

// Legacy service.sleeper is accepted on input. The live recipe has one source
// of truth, extra.sleeper, and only contains settled changes to the assembly.
export function normalizePajero(state,{migrateLegacy=true}={}){
 if(state?.name!==GARAGE_PAJERO||!migrateLegacy&&!hasPajeroExtension(state))return state;
 const service=state.service??={};
 const extra=state.extra??=[];
 for(const field of fields){
  if(!PAJERO_SERVICE[field].includes(service[field]))delete service[field];
 }
 if(service.sleeper==='platform'&&!extra.includes('sleeper'))extra.push('sleeper');
 delete service.sleeper;
 if(extra.includes('sleeper')){
  delete service.cargoL;
  delete service.cargoR;
 }else{
  delete service.deckPose;
  delete service.underDeck;
 }
 if(state.wheels?.front===PAJERO_MT&&(migrateLegacy||hasPajeroExtension(state))){
  service.linerL='removed';
  service.linerR='removed';
 }
 if(fields.some(key=>Object.hasOwn(service,key))||hasRoad(state))service.pajeroVersion=VERSION;
 else delete service.pajeroVersion;
 return state;
}

// The service allowlist checks individual values. Import additionally checks
// dependencies on the rest of the recipe before altering local data.
export function validPajeroRecipe(recipe){
 if(recipe?.name!==GARAGE_PAJERO)return !hasPajeroExtension(recipe);
 const service=recipe.service??{};
 const sleeper=recipe.extra.includes('sleeper');
 if(sleeper&&(service.cargoL||service.cargoR||service.sleeper))return false;
 if((service.underDeck||service.deckPose)&&!sleeper)return false;
 if(!hasPajeroExtension(recipe))return true;
 if(service.sleeper||service.pajeroVersion!==VERSION)return false;
 if(recipe.wheels.front===PAJERO_MT&&(service.linerL!=='removed'||service.linerR!=='removed'))return false;
 return true;
}
