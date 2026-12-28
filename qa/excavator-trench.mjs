import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../assets/three/three.module.js';
import {prepareExcavator,TRENCH,EXCAVATOR_DIG_RISE} from '../excavator.js';
registerHooks({resolve(s,c,n){return s==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:n(s,c)}});
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');import {MeshoptDecoder} from '../assets/three/meshopt_decoder.module.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const b=readFileSync('assets/models/tracked-excavator.glb'),a=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const root=new T.Group();root.add(a.scene);
const e=prepareExcavator(T,a.scene,a.animations);e.begin(root);
const scale=e.scale,h=EXCAVATOR_DIG_RISE*scale,[xl,xr,z0,z1]=TRENCH.inside.map(v=>v*scale);
const tracks=new T.Box3().setFromObject(e.track,true);
assert(Math.abs(tracks.min.y-h)<1e-6);assert(tracks.max.z<TRENCH.outside[2]*scale);
let clearance=Infinity,low=Infinity,poses=0;
const p=new T.Vector3();
for(let t=0;t<=12.0001;t+=.025){e.pose(t);poses++;e.bucket.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){
 p.fromBufferAttribute(a,i);o.localToWorld(p);if(p.y<h-1e-6){const gap=Math.min(p.x-xl,xr-p.x,p.z-z0,z1-p.z);clearance=Math.min(clearance,gap);low=Math.min(low,p.y);assert(gap>0,'bucket enters trench side at '+t);assert(p.y>=TRENCH.floor*scale-.006,'bucket below cut floor at '+t+' '+p.y);}
 }});}
e.pose(12);const chunks=e.site.terrain.children.filter(o=>o.isMesh);
assert.equal(chunks.length,14);
let heapMin=Infinity;for(const c of chunks){const box=new T.Box3().setFromObject(c,true);heapMin=Math.min(heapMin,box.min.y);assert(box.min.y>=h-.02,'dump rock below grade '+box.min.y);}
e.reset(root);assert.equal(e.site,null);assert.equal(a.scene.position.y,0);
console.log('EXCAVATOR_TRENCH_CONTACT_PASS',JSON.stringify({poses,trackContact:tracks.min.y-h,minWallClearance:clearance,minBucketFloor:low,minHeapAboveGrade:heapMin-h}));
