// Actual GLBs: named dummy support failures, real chassis footprints and lift pose.
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import * as T from '../assets/three/three.module.js';
registerHooks({resolve(s,c,n){return s==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:n(s,c)}});
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');
const {MeshoptDecoder}=await import('../assets/three/meshopt_decoder.module.js');
const {liftContacts}=await import('../service.js');
const {vettedPajeroFrameContacts,hasVettedPajeroFrame,chassisJackPlan,makeChassisJacks}=await import('../jack-rig.js');
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),ray=new T.Raycaster();
const structural=/^Service_Underbody_Detail_underbody_(?:frame_charcoal|dark_steel|brushed_steel)$/;
let frames=0,points=0,maxGap=0;
for(const id of ['pajero-iv-studio','pajero-iv-2011-original','pajero-iv-2011-remastered','pajero-iv-adapted']){
 const b=readFileSync('assets/models/'+id+'.glb'),{scene:car}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');car.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(car),groups={front:[],rear:[]},meta={front:[],rear:[]};
 car.traverse(o=>{
  if(!/wheel_(fl|fr|rl|rr)$/i.test(o.name))return;
  const k=/wheel_(fl|fr)$/i.test(o.name)?'front':'rear',pos=car.worldToLocal(o.getWorldPosition(new T.Vector3())),s=new T.Box3().setFromObject(o).getSize(new T.Vector3());
  groups[k].push(o);meta[k].push({pos,r:Math.max(s.y,s.z)/2,width:s.x,currentX:pos.x});
 });
 const meshes=[];car.traverse(o=>{if(o.isMesh){meshes.push(o);for(const m of Array.isArray(o.material)?o.material:[o.material])m.side=T.DoubleSide;}});
 let cache=[];const refresh=()=>{cache=meshes.map(o=>[o,new T.Box3().setFromObject(o)]);};refresh();
 const probe=(x,z)=>{ray.set(new T.Vector3(x,-.10,z),new T.Vector3(0,1,0));ray.far=4;return ray.intersectObjects(cache.filter(([o,b])=>b.min.x<=x&&b.max.x>=x&&b.min.z<=z&&b.max.z>=z).map(([o])=>o),false)[0];};
 const prior=liftContacts(T,car,box,groups,meta,id);assert(prior?.length===4,id+' old contacts');
 const oldGap=prior.map(p=>{const h=probe(p.x,p.z);return h?h.point.y-p.y:Infinity});
 const adapted=id==='pajero-iv-adapted';assert(hasVettedPajeroFrame(id));
 if(adapted)assert(oldGap.every(d=>Math.abs(d)<.003),id+' previous stock sill contact');
 else assert(oldGap.every(d=>d>.05),id+' expected dummy contact defect');
 const initial=vettedPajeroFrameContacts(T,car,id);assert(initial?.frameVetted,id+' vetted chassis');
 for(const ratio of [1,adapted?1.29:1.07])for(const widthRatio of [1,adapted?1.40:1.20]){
  for(const w of Object.values(meta).flat()){w.currentR=w.r*ratio;w.currentWidth=w.width*widthRatio;w.currentX=w.pos.x+Math.sign(w.pos.x)*(w.currentWidth-w.width)/2;}
  const plan=chassisJackPlan(T,car,box,groups,meta,initial,id);assert(plan?.pads.length===4,id+' safe chassis plan');
  for(const professional of [false,true]){
   const rig=makeChassisJacks(T,plan,{professional});assert.equal(rig.links.length,2);
   for(const ride of [0,.075,.18])for(const lift of [0,.25,.5,.86]){
    car.position.y=ride+lift;car.updateMatrixWorld(true);refresh();rig.pose(1,lift,ride,1);frames++;
    for(const u of rig.units){
     assert(plan.clear(u.p.x,u.p.z),id+' tyre clearance');
     const pad=new T.Box3().setFromObject(u.pad);
     for(const dx of [-.22*.65/2,0,.22*.65/2])for(const dz of [-.20*.68/2,0,.20*.68/2]){
      const h=probe(u.p.x+dx,u.p.z+dz);assert(h&&(adapted?h.object.name==='Pajero_Body_Plastic_Trim':structural.test(h.object.name)),id+' pad must first contact vetted underside');
      const gap=h.point.y-pad.max.y;assert(gap>=-.002&&gap<.006,id+' gap '+gap);maxGap=Math.max(maxGap,Math.abs(gap));points++;
     }
    }
   }
   car.position.y=0;car.updateMatrixWorld(true);rig.dispose();
  }
 }
 console.log(id,'old pad gaps metres',oldGap.map(d=>+d.toFixed(4)),'new contacts',initial.map(p=>p.toArray()));
}
console.log('PASS',{frames,points,maxGap});
