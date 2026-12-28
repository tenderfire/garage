import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';import {registerHooks} from 'node:module';
import {futureVehicles} from '../../future-vehicles.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),base=process.env.GARAGE_BASE||root,file=p=>pathToFileURL(path.join(base,p)).href;
registerHooks({resolve(specifier,ctx,next){if(specifier==='three')return {url:file('assets/three/three.module.js'),shortCircuit:true};return next(specifier,ctx);}});
const T=await import(file('assets/three/three.module.js')),{GLTFLoader}=await import(file('assets/three/GLTFLoader.js')),{prepareBed,cargoObject,bedCargoRoute}=await import(file('bed-cargo.js'));globalThis.self=globalThis;
const id='cargo-shuttle',bytes=await fs.readFile(path.join(root,'assets/models',id+'.glb')),car=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;car.updateMatrixWorld(true);
const tail=car.getObjectByName('Service_Door_REAR');tail.rotateX(-95*Math.PI/180);car.updateMatrixWorld(true);
const rig=prepareBed(T,car,futureVehicles[id].cargoBay),results={};
for(const slot of Object.keys(rig.slots))for(const type of ['crate','gear']){
 const model=cargoObject(T,type);model.scale.setScalar(rig.loadScale);model.updateMatrixWorld(true);
 const verts=[],faces=[];
 model.traverse(o=>{if(!o.isMesh)return;let attr=o.geometry.attributes.position,index=o.geometry.index,off=verts.length,v=new T.Vector3();for(let i=0;i<attr.count;i++){v.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);verts.push([v.x,-v.z,v.y]);}for(let j=0;j<(index?.count||attr.count);j+=3)faces.push([0,1,2].map(k=>off+(index?index.getX(j+k):j+k)));});
 const route=bedCargoRoute(T,car,rig,slot),poses=[];
 for(let i=0;i<route.length-1;i++)for(let j=0;j<=32;j++){const v=route[i].clone().lerp(route[i+1],j/32);poses.push([v.x,-v.z,v.y]);}
 results[slot+'-'+type]={verts,faces,poses};
}
await fs.writeFile('/tmp/cargo-shuttle-cargo.json',JSON.stringify(results));
