import fs from 'node:fs/promises';import {registerHooks} from 'node:module';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),base=process.env.GARAGE_BASE||root;const file=p=>pathToFileURL(path.resolve(base,p)).href;
registerHooks({resolve(specifier,ctx,next){if(specifier==='three')return {url:file('assets/three/three.module.js'),shortCircuit:true};return next(specifier,ctx);}});
import {futureSpecialVehicles} from '../../future-special-vehicles.js';import {prepareFutureSpecialWork} from '../../future-special-work.js';
const T=await import(file('assets/three/three.module.js')),{GLTFLoader}=await import(file('assets/three/GLTFLoader.js'));const loader=new GLTFLoader();
const result={};for(const id of Object.keys(futureSpecialVehicles)){
 const b=await fs.readFile(path.join(root,'assets/models',id+'.glb'));const car=(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;const ctrl=prepareFutureSpecialWork(T,car,id);let frames={};
 for(const p of [.37,.60,.75]){
  ctrl.pose(p);const a=[];car.traverse(o=>{if(o.name.startsWith('Work_'))a.push({name:o.name,m:o.matrixWorld.toArray(),visible:o.visible})});frames[p]=a;
 }result[id]=frames;
}
console.log(JSON.stringify(result));
