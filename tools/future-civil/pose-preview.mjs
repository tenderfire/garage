// Render actual Three.js controller poses through an exported copy of each GLB.
// A pose copy is QA-only, not an installed model.
import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import {registerHooks} from 'node:module';
import {prepareFutureCivilWorkVehicle} from '../../future-civil-work.js';
const [src,p,out]=process.argv.slice(2),base=path.resolve(process.env.GARAGE_BASE||'.'),url=x=>pathToFileURL(path.join(base,x)).href;
registerHooks({resolve(s,c,n){return s==='three'?{url:url('assets/three/three.module.js'),shortCircuit:true}:n(s,c)}});globalThis.self=globalThis;
const T=await import(url('assets/three/three.module.js')),{GLTFLoader}=await import(url('assets/three/GLTFLoader.js'));
const bytes=await fs.readFile(src),len=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+len).toString('utf8')),bin=bytes.subarray(20+len);
const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const ctrl=prepareFutureCivilWorkVehicle(T,scene,path.basename(src,'.glb'));if(!ctrl)throw Error('Missing work controller');
ctrl.pose(Number(p));for(const [name,o] of ctrl.joints){const j=doc.nodes.find(n=>n.name===name);delete j.matrix;j.translation=o.position.toArray();j.rotation=o.quaternion.toArray();j.scale=o.scale.toArray();}
let data=Buffer.from(JSON.stringify(doc));if(data.length%4)data=Buffer.concat([data,Buffer.alloc(4-data.length%4,32)]);const header=Buffer.alloc(20);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(20+data.length+bin.length,8);header.writeUInt32LE(data.length,12);header.write('JSON',16);await fs.writeFile(out,Buffer.concat([header,data,bin]));
