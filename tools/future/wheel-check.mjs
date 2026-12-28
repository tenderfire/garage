import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';import {registerHooks} from 'node:module';
import {futureVehicles} from '../../future-vehicles.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),base=process.env.GARAGE_BASE||root,file=p=>pathToFileURL(path.join(base,p)).href;
registerHooks({resolve(specifier,ctx,next){if(specifier==='three')return {url:file('assets/three/three.module.js'),shortCircuit:true};return next(specifier,ctx);}});
const T=await import(file('assets/three/three.module.js')),{GLTFLoader}=await import(file('assets/three/GLTFLoader.js'));globalThis.self=globalThis;
const loader=new GLTFLoader(),source=await fs.readFile(path.join(base,'game.js'),'utf8');
const fn=new Function('THREE','pajeroMT',source.slice(source.indexOf('function material(color'),source.indexOf('// Vehicle wheels and matching spares'))+'\nreturn wheelGeometry;')(T,'n/a');
for(const id of ['field-robot-lab','cargo-shuttle']){
 const bytes=await fs.readFile(path.join(root,'assets/models',id+'.glb'));const car=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;car.updateMatrixWorld(true);
 const stock=car.getObjectByName('Wheel_FL'),b=new T.Box3().setFromObject(stock),s=b.getSize(new T.Vector3()),pos=stock.getWorldPosition(new T.Vector3()),r=Math.max(s.y,s.z)/2;
 const variants={};
 for(const type of futureVehicles[id].wheelChoices.slice(1)){
  const mul=({allterrain:1.13,mud:1.18}[type]||1),g=fn(r,s.x/mul,type),bb=new T.Box3().setFromObject(g),sz=bb.getSize(new T.Vector3()),ride=Math.max(0,sz.y-b.max.y>.008?sz.y-b.max.y+.018:0);
  // Match replacementWheel + updateRideHeight; world matrices serialized for Blender BVH testing.
  g.position.set(pos.x+Math.max(0,(sz.x-s.x)/2),-bb.min.y-ride,pos.z);g.updateMatrixWorld(true);
  let verts=[],faces=[];
  g.traverse(o=>{if(!o.isMesh)return;const attr=o.geometry.attributes.position,index=o.geometry.index,m=new T.Matrix4(),v=new T.Vector3();for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
   const off=verts.length;if(o.isInstancedMesh){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);}else m.copy(o.matrixWorld);
   for(let j=0;j<attr.count;j++){v.fromBufferAttribute(attr,j).applyMatrix4(m);verts.push([v.x,-v.z,v.y]);}
   const n=index?.count||attr.count;for(let j=0;j<n;j+=3)faces.push([0,1,2].map(k=>off+(index?index.getX(j+k):j+k)));
  }});
  variants[type]={verts,faces,radius:sz.y/2,width:sz.x,ride};console.log(id,type,variants[type].radius,variants[type].width,ride);
 }
 await fs.writeFile('/tmp/'+id+'-replacement.json',JSON.stringify(variants));
}
