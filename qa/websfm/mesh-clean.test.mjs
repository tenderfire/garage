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
