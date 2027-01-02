import assert from 'node:assert/strict';
import {createCloudSync,mergeCloud} from '../cloud-sync.js';
import {PUBLIC_PALETTE,validPublicRecipe} from '../gallery-catalog.js';
import {PUBLIC_MESHES} from '../gallery-mesh-catalog.js';
import {PUBLIC_SPRAY_SURFACES} from '../gallery-spray-surfaces.js';
import {backupData,readBackup,validateBackup} from '../local-backup.js';
import {cleanServiceSpec,validServiceSpec} from '../service-recipe.js';
import {GARAGE_PAJERO,PAJERO_MT,PAJERO_ROAD,hasPajeroExtension,normalizePajero} from '../pajero/recipe.js';

const name=GARAGE_PAJERO;
const [n,surface]=Object.entries(PUBLIC_SPRAY_SURFACES[name])[0];
const spray=[{n,p:[...surface.path],i:surface.idx[0],m:[.15/surface.scale[0],0,0,0,0,.15/surface.scale[1],0,0,0,0,.15/surface.scale[2],0,...surface.lo.map((value,i)=>(value+surface.hi[i])/2),1],c:'#358bd0'}];
const stickers=[{kind:'dino',mesh:PUBLIC_MESHES[name][0],pos:[0,.5,0],normal:[1,0,0],size:.5}];
const stock={name,color:PUBLIC_PALETTE[0],wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers,spray};
const mt={...stock,wheels:{front:PAJERO_MT,rear:PAJERO_MT},extra:['steelbumper','winch','recovery','rackspare'],service:{battery:'#dca944',FL:'lifted',FR:'#e06240'}};
const oldRack={...stock,extra:['rooftent','winch']};
const legacySleeper={...stock,extra:['aurora560'],service:{sleeper:'platform'}};
const oldSleeper={...stock,extra:['sleeper','aurora560']};
const luggage={...stock,extra:['rooftent'],service:{cargoL:'crate',cargoR:'bag'}};
const foreign={...stock,name:'taiga-4x4',wheels:{front:PAJERO_MT,rear:PAJERO_MT},extra:[],service:{cargoR:'bag'},spray:[],stickers:[]};
const legacyRecipes=[stock,mt,oldRack,legacySleeper,oldSleeper,luggage,foreign];
const read=(value,options)=>normalizePajero({...structuredClone(value),service:cleanServiceSpec(value.name,value.service)},options);
const wire=value=>{const loaded=read(value,{migrateLegacy:false});if(!Object.keys(loaded.service).length)delete loaded.service;return loaded;};

for(const old of legacyRecipes){
 assert(validPublicRecipe(old),JSON.stringify(old));
 assert.deepEqual(wire(old),old);
 assert.equal(hasPajeroExtension(old),false);
}
const migrated=read(mt);
assert.equal(migrated.service.pajeroVersion,1);
assert(!validPublicRecipe(migrated),'the public validator rejects a versioned service recipe');
assert.equal(migrated.service.linerL,'removed');
assert.equal(migrated.service.linerR,'removed');
for(const key of ['wheels','extra','spray','stickers'])assert.deepEqual(migrated[key],mt[key]);
for(const [field,value] of Object.entries(mt.service))assert.equal(migrated.service[field],value);
assert.deepEqual(read(legacySleeper).extra,['aurora560','sleeper']);
assert.deepEqual(read(legacySleeper).service,{});
assert(!Object.hasOwn(read(oldSleeper).service,'deckPose'));
assert.deepEqual(read(luggage).service,luggage.service);
assert.deepEqual(read(foreign),foreign);

const extended=normalizePajero({
 ...structuredClone(stock),wheels:{front:PAJERO_ROAD,rear:PAJERO_MT},extra:['sleeper','aurora560'],
 service:{battery:'#526c7c',batteryB:'#dca944',washerLevel:1,oilLevel:63,coolantLevel:100,linerL:'removed',deckPose:'night',underDeck:'box75',rimFront:'mt',rimRear:'road',FL:'#dba53e',FR:'stock'},
});
assert.equal(normalizePajero(extended),extended);
assert.deepEqual(read(extended),extended);
assert.equal(extended.service.pajeroVersion,1);
assert(hasPajeroExtension(extended));
assert.deepEqual(cleanServiceSpec(name,extended.service),extended.service);
assert(validServiceSpec(name,extended.service));
assert(!validServiceSpec(foreign.name,extended.service));
const disassembled=read({...extended,extra:['aurora560']});
assert(!Object.hasOwn(disassembled.service,'deckPose'));
assert(!Object.hasOwn(disassembled.service,'underDeck'));
const roadOnly=read({...stock,wheels:{front:PAJERO_ROAD,rear:'original'}});
assert.deepEqual(roadOnly.service,{pajeroVersion:1});
const liquidOnly=read({...stock,service:{oilLevel:75}});
assert.deepEqual(liquidOnly.service,{oilLevel:75,pajeroVersion:1});
assert(hasPajeroExtension(liquidOnly));
assert.deepEqual(cleanServiceSpec(foreign.name,{oilLevel:75}),{});
const record=(recipe,index)=>({id:`synthetic-${index}`,created:index+1,recipe});
const fixture=backupData({current:extended,records:[...legacyRecipes,migrated,extended].map(record),completed:[1,3],storyDone:['quarry']});
const encoded=JSON.stringify(fixture);
assert.deepEqual(await readBackup(new File([encoded],'pajero.json'),wire),fixture);
assert.equal(JSON.stringify(fixture),encoded);
for(const invalid of [
 {...extended,name:'taiga-4x4'},
 {...extended,extra:['aurora560']},
 {...extended,service:{...extended.service,cargoL:'crate'}},
 {...extended,service:{...extended.service,underDeck:'box76'}},
 {...extended,service:{...extended.service,deckPose:'opening'}},
 {...extended,service:{...extended.service,batteryB:'stock'}},
 {...extended,service:{...extended.service,oilLevel:24.5}},
 {...extended,service:{...extended.service,washerLevel:0}},
 {...extended,service:{...extended.service,coolantLevel:101}},
 {...extended,service:{...extended.service,oilLevel:'63'}},
 {...extended,service:{...extended.service,pajeroVersion:2}},
 {...extended,service:{...extended.service,pajeroVersion:undefined}},
 {...extended,service:{...extended.service,looseBolts:2}},
 {...extended,wheels:mt.wheels},
 {...stock,wheels:{front:PAJERO_ROAD,rear:'original'}},
])assert.throws(()=>validateBackup({...fixture,current:invalid},wire),/резервной копией/);
assert.throws(()=>validateBackup(fixture,v=>({...wire(v),service:{...v.service,batteryB:undefined}})),/резервной копией/);

const empty={schema:1,records:[],completed:[],storyDone:[]};
const remote={...empty,records:[record(mt,0)],current:mt,completed:[0]};
const merged=await mergeCloud({...empty,current:null,completed:[1],isPristine:false},remote,{localHash:'previous',cloudHash:'previous'});
assert.deepEqual(merged.snapshot,{...remote,completed:[0,1]});
const collision=await mergeCloud({...empty,records:[record(extended,0)],current:extended},remote,{},true);
assert(collision.snapshot.records.some(r=>r.id===remote.records[0].id&&r.recipe===mt));
assert(collision.snapshot.records.some(r=>r.recipe===extended));

// Simulate a programming error sending an extended recipe through a legacy network path.
const noop=()=>{};
const calls=[];
const cloud=createCloudSync({getLocal:()=>fixture,storage:{getItem:()=>null,setItem:noop},apply:()=>assert.fail('unexpected apply'),fetcher:async(_url,{method})=>{
 calls.push(method);
 assert.equal(method,'GET');
 return Response.json({revision:1,snapshot:remote});
}});
assert.equal(await cloud.create('synthetic-challenge'),false);
assert.deepEqual(calls,[]);
assert.equal(await cloud.connect('g1_'+'A'.repeat(43)),false);
assert.deepEqual(calls,['GET']);
assert.match(cloud.info.status,/Новые детали Pajero/);

console.log('Pajero V10 recipe, legacy gallery, backup validation, merge, and cloud write guard PASS');
