import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {retiredIds,isRetired,modernDraft,retainRetiredDraft} from '../retired-models.js';
import {PUBLIC_CATALOG,validPublicRecipe} from '../gallery-catalog.js';
import {PUBLIC_MESHES} from '../gallery-mesh-catalog.js';
import {PUBLIC_SPRAY_SURFACES} from '../gallery-spray-surfaces.js';
import {conflicts} from '../field-gear.js';
import {validateBackup} from '../local-backup.js';
import {mergeCloud} from '../cloud-sync.js';
import {stories} from '../mission-catalog.js';
const manifest=JSON.parse(readFileSync('assets/lamps/manifest.json'));
const names=[...readFileSync('game.js','utf8').match(/const names=\[([^;]+)\];/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
assert.equal(retiredIds.length,24);
export function sampleRecipe(name) {
 const spec=PUBLIC_CATALOG[name];
 const mesh=PUBLIC_MESHES[name]?.find(x=>!x.startsWith('door_variant_'));
 const [n,s]=Object.entries(PUBLIC_SPRAY_SURFACES[name]||{}).find(([n])=>!n.startsWith('door_variant_'))||[];
 const wheel=spec.wheels.at(-1);
 const spray=s?[{n,p:[...s.path],i:s.idx[0],m:[.2/s.scale[0],0,0,0,0,.2/s.scale[1],0,0,0,0,.2/s.scale[2],0,...s.lo.map((v,k)=>(v+s.hi[k])/2),1],c:'#358bd0'}]:[];
 const stickers=mesh?[{kind:'dino',mesh,pos:[0,.5,0],normal:[1,0,0],size:.5}]:[];
 return {name,color:'#e44b43',wheels:{front:wheel,rear:spec.wheels[0]},extra:spec.extra.slice(0,1),door:'original',stickers,spray};
}
export const examples=retiredIds.map(name=>{
 assert(!names.includes(name),'retired ID in active list');
 assert(!Object.hasOwn(manifest,name),'retired ID in lamp manifest');
 for(const path of [`assets/models/${name}.glb`,`assets/thumbs/${name}.webp`,`assets/lamps/${name}.png`,`assets/paint/${name}.png`])
  assert(!existsSync(path),'legacy file '+path);
 const old=sampleRecipe(name),before=JSON.stringify(old);
 assert(validPublicRecipe(old),name+' old public schema rejected');
 const canonical=x=>{const {_cloudId,_cloudCreated,thumbnail,...recipe}=x;return recipe};
 const collection=retainRetiredDraft([],old,canonical,()=>name+'-saved-id',1234);
 assert.equal(retainRetiredDraft(collection,old,canonical,()=>{throw Error('duplicate not detected')}),collection);
 assert.equal(JSON.stringify(collection[0].spray),JSON.stringify(old.spray));
 assert.equal(JSON.stringify(collection[0].stickers),JSON.stringify(old.stickers));
 const draft=modernDraft(old,PUBLIC_CATALOG,conflicts);
 if(draft){
  const {service,...publicDraft}=draft;
  assert(names.includes(draft.name)||existsSync(`assets/models/${draft.name}.glb`),'replacement not active');
  assert(!isRetired(draft.name)&&validPublicRecipe(publicDraft),'invalid replacement');
  assert.equal(draft.color,old.color);
  assert.deepEqual(draft.spray,[]);assert.deepEqual(draft.stickers,[]);
 }
 assert.equal(JSON.stringify(old),before,'original mutated');
 return {id:name+'-saved-id',created:1234,recipe:old};
});
const fixture={schema:1,records:examples,completed:[0,1,2],storyDone:['quarry','boat'],current:examples[0].recipe};
assert.equal(validateBackup(fixture,x=>x),fixture);
const merged=await mergeCloud({records:[],completed:[],storyDone:[],current:null,isPristine:true},fixture,{},true);
assert.equal(merged.restore,true);assert.deepEqual(merged.snapshot.records,[...examples].sort((a,b)=>a.id.localeCompare(b.id)));assert.deepEqual(merged.snapshot.current,fixture.current);
console.log('Retired data/schema/asset coverage PASS',examples.length,'legacy IDs;',examples.filter(x=>x.recipe.spray.length).length,'with spray;',examples.filter(x=>modernDraft(x.recipe,PUBLIC_CATALOG,conflicts)).length,'explicit equivalents.');

assert.equal(stories.length,9);
for(const s of stories){
 assert(!isRetired(s.fallback)&&existsSync('assets/models/'+s.fallback+'.glb'));
 assert(existsSync('assets/mission-thumbs/'+s.id+'.webp'));
 assert.equal(typeof await s.load(),'function');
}
console.log('Retained mission fallback assets/modules PASS',stories.length);
