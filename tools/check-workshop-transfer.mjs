import assert from 'node:assert/strict';
import * as T from '../assets/three/three.module.js';
import {roundedTransfer,poseAlong} from '../workshop-transfer.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
const cases=[
 {p:[V(-2,2,0),V(0,2,0),V(0,1,0)],r:.075},
 {p:[V(0,1,0),V(0,2,0),V(-2,2,0)],r:.075},
 {p:[V(-2,0,0),V(0,0,0),V(0,0,2),V(.3,0,2)],r:[0,.1,.055,0]},
 {p:[V(0,0,0),V(0,0,1),V(0,0,2)],r:.1},
 {p:[V(0,0,0),V(0,0,0),V(1,0,0)],r:.1},
];
for(const {p,r} of cases){
 const route=roundedTransfer(p,r);
 assert(route.at(0).distanceTo(p[0])<1e-8&&route.at(1).distanceTo(p.at(-1))<1e-8);
 let last=route.at(0);
 for(let i=1;i<=1000;i++){
   const a=route.at(i/1000);assert(a.toArray().every(Number.isFinite));
   assert(a.distanceTo(last)<=route.length/1000+1e-5,'speed spike');
   const nearest=p.slice(1).reduce((d,b,j)=>Math.min(d,p[j].distanceTo(b)<1e-8?p[j].distanceTo(a):new T.Line3(p[j],b).closestPointToPoint(a,true,new T.Vector3()).distanceTo(a)),Infinity);
   assert(nearest<=.11,'corner leaves safe corridor');
   const {i:k,t}=poseAlong(route.stops,i/1000);assert(k>=0&&k<route.stops.length-1&&t>=0&&t<=1);
   last=a;
 }
}
console.log('PASS endpoints, bounded rounding, constant-distance speed and pose progress',cases.length,'routes 5,000 samples');
