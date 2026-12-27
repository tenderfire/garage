// Run from any directory after exporting the GLB. No viewer or network required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PUBLIC_SPRAY_SURFACES} from '../gallery-spray-surfaces.js';
import {PUBLIC_MESHES} from '../gallery-mesh-catalog.js';
import {PUBLIC_CATALOG,validPublicRecipe} from '../gallery-catalog.js';
import {newVehicles} from '../vehicles-v12.js';

export function measureVehicle(id){
  assert(/^[a-z0-9-]+$/.test(id));
  const file=readFileSync(new URL('../assets/models/'+id+'.glb',import.meta.url));
  assert.equal(file.toString('ascii',0,4),'glTF');
  assert.equal(file.readUInt32LE(8),file.length);
  const gltf=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  assert(!gltf.buffers.some(b=>b.uri),'Unexpected external buffer');
  const nodes=new Map(),paint={};
  function visit(indices, path=[], parent=null){
    for(const [i,index] of indices.entries()){
      const n=gltf.nodes[index],p=[...path,i];
      assert(!nodes.has(n.name),'Duplicate node '+n.name);
      nodes.set(n.name,{...n,parent});
      if(n.children)visit(n.children,p,n.name);
      if(n.mesh==null)continue;
      const primitives=gltf.meshes[n.mesh].primitives;
      for(const primitive of primitives){
        if(!gltf.materials[primitive.material].name.startsWith('garage_paint'))continue;
        assert.equal(primitives.length,1,'Measure material groups again in GLTFLoader');
        const attr=gltf.accessors[primitive.attributes.POSITION];
        const round=a=>a.map(x=>+x.toFixed(5));
        paint[n.name]={idx:[0],lo:round(attr.min),hi:round(attr.max),scale:n.scale||[1,1,1],path:p};
      }
    }
  }
  visit(gltf.scenes[gltf.scene].nodes);
  const triangles=mesh=>mesh.primitives.reduce((sum,p)=>sum+gltf.accessors[p.indices].count/3,0);
  const stored=gltf.meshes.reduce((sum,m)=>sum+triangles(m),0);
  const visible=[...nodes.values()].reduce((sum,n)=>sum+(n.mesh==null?0:triangles(gltf.meshes[n.mesh])),0);
  return {nodes,paint,gltf,bytes:file.length,stored,visible};
}

export function checkVehicle(id,{wheelRadius,extra,otherMeshes=[],axles}){
  const model=newVehicles[id];
  const {nodes,paint,gltf,bytes,stored,visible}=measureVehicle(id);
  assert.deepEqual(paint,PUBLIC_SPRAY_SURFACES[id],'Recheck local paint coordinates and paths in both catalogues');
  assert.deepEqual(new Set(PUBLIC_MESHES[id]),new Set([...Object.keys(paint),...otherMeshes]));
  for(const [name,pose] of Object.entries(model.doors))assert.equal(nodes.get(name).extras.serviceDeg,pose.deg);
  if(model.stockSpareAxis)assert.equal(nodes.get('Spare_Wheel').parent,'Service_Door_REAR');
  const corners=['FL','FR','RL','RR'],keys=model.suspensionKeys||corners;
  const wheels=[...nodes.keys()].filter(k=>/^Wheel_[FR]\d?[LR]$/.test(k));
  assert.deepEqual(wheels.sort(),keys.map(k=>'Wheel_'+k).sort());
  for(const k of corners)assert(nodes.has('Service_Jack_'+k));
  for(const k of keys){
    const [x,y,z]=nodes.get('Wheel_'+k).translation;
    assert(x*(k.endsWith('L')?1:-1)>0&&z*(k[0]==='F'?1:-1)>0);
    assert(Math.abs(y-wheelRadius)<.002);
    if(axles)assert(Math.abs(z-axles[k.slice(0,-1)])<.002,'Axle mismatch '+k);
    for(const part of ['Shock','Spring'])assert.equal(nodes.get('Service_'+part+'_'+k).parent,'Service_Suspension_'+k);
  }
  for(const part of ['Hood','Battery','CoolantCap','OilCap','WasherCap','RearSeat'])assert(nodes.has('Service_'+part));
  for(const {material} of model.lamps.materials)assert(gltf.materials.some(m=>m.name===material));
  assert.deepEqual(PUBLIC_CATALOG[id].wheels,model.wheelChoices);
  assert.deepEqual(PUBLIC_CATALOG[id].extra,model.extras);
  const example={name:id,color:null,wheels:{front:'mud',rear:'steel'},extra,
    door:'original',stickers:[],service:{battery:'#526c7c',cargoL:'bag',FL:'lifted'}};
  assert(validPublicRecipe(example));
  assert(!validPublicRecipe({...example,service:{...example.service,sleeper:'platform'}}));
  console.log(id, nodes.size,'nodes,',Object.keys(paint).length,'paint meshes,',bytes,'bytes,',stored,'stored triangles,',visible,'with instances');
}
