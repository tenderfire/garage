import test from 'node:test'
import assert from 'node:assert/strict'
import {cleanMesh,cameraUp} from './garage-scan/mesh-clean.mjs'
import {autoMask} from './garage-scan/mask.mjs'
function scene(){const pos=[],idx=[],uv=[],angle=.24
 const transform=([x,y,z])=>[x,y*Math.cos(angle)-z*Math.sin(angle),y*Math.sin(angle)+z*Math.cos(angle)]
 const add=v=>{const i=pos.length/3;pos.push(...transform(v));uv.push(0,0);return i}
 function surface(a,b,c,d,steps){for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){
 const point=(u,v)=>a.map((x,k)=>x*(1-u)*(1-v)+b[k]*u*(1-v)+c[k]*u*v+d[k]*(1-u)*v)
 const p=add(point(i/steps,j/steps)),q=add(point((i+1)/steps,j/steps)),r=add(point((i+1)/steps,(j+1)/steps)),s=add(point(i/steps,(j+1)/steps));idx.push(p,q,r,p,r,s)
 }}
 surface([-3,-3,0],[3,-3,0],[3,3,0],[-3,3,0],18)
 surface([-.6,-.6,0],[.6,-.6,0],[.6,-.6,1.3],[-.6,-.6,1.3],8)
 surface([.6,-.6,0],[.6,.6,0],[.6,.6,1.3],[.6,-.6,1.3],8)
 surface([.6,.6,0],[-.6,.6,0],[-.6,.6,1.3],[.6,.6,1.3],8)
 surface([-.6,.6,0],[-.6,-.6,0],[-.6,-.6,1.3],[-.6,.6,1.3],8)
 surface([-.6,-.6,1.3],[.6,-.6,1.3],[.6,.6,1.3],[-.6,.6,1.3],8)
 return {pos:new Float32Array(pos),idx:new Uint32Array(idx),uv:new Float32Array(uv),count:idx.length/3,nVerts:pos.length/3,texture:{data:new Uint8Array(8),pages:[{offset:0,length:8}],groups:[{start:0,count:idx.length/3,page:0}]}}
}
test('remove tilted support plane and orient connected object to vertical, compact UV vertices',()=>{
 const original=scene(),cams=Array.from({length:8},()=>({R:[[1,0,0],[0,0,-1],[0,1,0]]})),result=cleanMesh(original,cams);
 assert.ok(result.mesh,result.error);assert.ok(result.stats.supportPlane);assert.ok(result.stats.planeShare>.5);assert.ok(result.stats.residualPlaneShare<.03);assert.ok(result.stats.aspect>.7);assert.equal(result.mesh.count,result.texture.groups.reduce((s,g)=>s+g.count,0));assert.equal(result.mesh.nVerts,result.mesh.uv.length/2);assert.ok(result.mesh.count<original.count)
})
test('unoriented mesh never reported as ready',()=>{assert.equal(cleanMesh(scene(),[]).error,'camera orientation ambiguous')})
test('contrast mask keeps central object and rejects indistinguishable scene',()=>{
 const w=96,h=96,p=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let q=(y*w+x)*4,v=x>25&&x<70&&y>20&&y<75?40:235;p[q]=p[q+1]=p[q+2]=v;p[q+3]=255}
 const m=autoMask(p,w,h);assert.ok(m.valid);assert.equal(m.mask[48*w+48],1);assert.equal(m.mask[0],0);
 p.fill(200);assert.equal(autoMask(p,w,h).valid,false)
})
function makeRig({feet=false,warp=false}={}){
 const pos=[],idx=[],uv=[],col=[];const vertex=(v,tag)=>{const i=pos.length/3;pos.push(...v);uv.push(0,0);col.push(tag,0,0);return i};
 function tri(a,b,c,tag){idx.push(vertex(a,tag),vertex(b,tag),vertex(c,tag))}
 function surface(a,b,c,d,steps,tag){const at=(u,v)=>a.map((x,k)=>x*(1-u)*(1-v)+b[k]*u*(1-v)+c[k]*u*v+d[k]*(1-u)*v);for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){const p=at(i/steps,j/steps),q=at((i+1)/steps,j/steps),r=at((i+1)/steps,(j+1)/steps),s=at(i/steps,(j+1)/steps);tri(p,q,r,tag);tri(p,r,s,tag)}}
 function box(x0,y0,z0,x1,y1,z1,steps,tag,bottomTag=tag){
  const A=[x0,y0,z0],B=[x1,y0,z0],C=[x1,y1,z0],D=[x0,y1,z0],E=[x0,y0,z1],F=[x1,y0,z1],G=[x1,y1,z1],H=[x0,y1,z1];
  for(const [a,b,c,d,t] of [[A,B,C,D,bottomTag],[E,F,G,H,tag],[A,B,F,E,tag],[B,C,G,F,tag],[C,D,H,G,tag],[D,A,E,H,tag]])surface(a,b,c,d,steps,t)
 }
 // Large support disk with a slightly rippled top and duplicated underside.
 // Neither one satisfies a strict all-points-on-one-side plane fit.
 const r=3,N=72,R=24;
 for(const base of warp?[0,-.045]:[0]){const pt=(j,i)=>{const a=i/N*2*Math.PI,t=j/R;return [r*t*Math.cos(a),r*t*Math.sin(a),base+(warp?.036*Math.sin(a*7+t*16)*t:0)]};for(let j=0;j<R;j++)for(let i=0;i<N;i++){const a=pt(j,i),b=pt(j+1,i),c=pt(j+1,i+1),d=pt(j,i+1);tri(a,b,c,20);if(j)tri(a,c,d,20)}}
 if(feet){box(-1,-.5,.38,1,.5,1.18,16,180);for(const x of [-.75,.5])for(const y of [-.375,.125])box(x,y,0,x+.25,y+.25,.38,4,190,200)}
 else box(-.65,-.65,0,.65,.65,1.35,16,180,200)
 return {pos:new Float32Array(pos),idx:new Uint32Array(idx),uv:new Float32Array(uv),col:new Uint8Array(col),count:idx.length/3,nVerts:pos.length/3,texture:{data:new Uint8Array(8),pages:[{offset:0,length:8}],groups:[{start:0,count:idx.length/3,page:0}]}}
}
const uprightCameras=()=>Array.from({length:12},()=>({R:[[1,0,0],[0,0,-1],[0,1,0]]}));
test('warped double-sided oversized support disk is removed without chopping the four feet',()=>{
 const original=makeRig({feet:true,warp:true}),result=cleanMesh(original,uprightCameras());
 assert.ok(result.mesh,result.error);assert.equal(result.stats.supportMode,'broad');
 assert.ok(result.stats.aspect>.45,JSON.stringify(result.stats));assert.ok(result.stats.planeShare>.6);
 const p=result.mesh.pos,c=result.mesh.col,feet=new Set();let ground=0;
 for(let i=0;i<result.mesh.nVerts;i++){if(c[i*3]===20)ground++;if(c[i*3]>=190&&p[i*3+2]<.10)feet.add((p[i*3]>0?1:0)+(p[i*3+1]>0?2:0))}
 assert.equal(feet.size,4,'all low contact feet survive');assert.ok(ground/result.mesh.nVerts<.05,'no residual support disk');
});
test('contact loop retains a closed object bottom while removing surrounding ground',()=>{
 const original=makeRig(),result=cleanMesh(original,uprightCameras());
 assert.ok(result.mesh,result.error);let baseFaces=0,groundExtent=0,objectExtent=0;
 for(let f=0;f<result.mesh.count;f++){const ids=[0,1,2].map(k=>result.mesh.idx[3*f+k]),tags=ids.map(i=>result.mesh.col[i*3]),extent=Math.max(...ids.map(i=>Math.max(Math.abs(result.mesh.pos[i*3]),Math.abs(result.mesh.pos[i*3+1]))));if(tags.every(t=>t===200))baseFaces++;if(tags.every(t=>t===20))groundExtent=Math.max(groundExtent,extent);else objectExtent=Math.max(objectExtent,extent)}
 assert.ok(baseFaces>100,'object bottom cap was not chopped');assert.ok(groundExtent<=objectExtent*1.10,'ground remains only within object contact footprint');
 assert.ok(result.stats.aspect>.90,JSON.stringify(result.stats));assert.ok(result.stats.retainedContactPlaneShare>0);
});
