import {readFileSync,readdirSync} from 'node:fs';import {registerHooks} from 'node:module';import * as T from '../assets/three/three.module.js';
registerHooks({resolve(specifier,context,next){return specifier==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:next(specifier,context)}});
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');const {MeshoptDecoder}=await import('../assets/three/meshopt_decoder.module.js');const {liftContacts}=await import('../service.js');const {vinishLiftContacts}=await import('../vinish-service.js');
const {chassisJackPlan,makeChassisJacks}=await import('../jack-rig.js');
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),fmt=v=>v.toArray().map(x=>Math.round(x*100)/100);
let good=0,bad=[],no=[],poses=0,maxError=0,atlas=[],links=0;
for(const f of readdirSync('assets/models').filter(f=>f.endsWith('.glb')&&f!=='tractor-backhoe.glb')){
  const name=f.slice(0,-4),b=readFileSync('assets/models/'+f),{scene:car}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');car.updateMatrixWorld(true);
  const c=new T.Box3().setFromObject(car),g={front:[],rear:[]},meta={front:[],rear:[]};
  car.traverse(o=>{if(!/wheel_(fl|fr|rl|rr|f|[fr][2-9][lr])$/i.test(o.name))return;let p=o.parent;while(p&&p!==car){if(/wheel_(fl|fr|rl|rr|f|[fr][2-9][lr])$/i.test(p.name))return;p=p.parent;}const k=/wheel_(fl|fr|f|f[2-9][lr])$/i.test(o.name)?'front':'rear',pos=car.worldToLocal(o.getWorldPosition(new T.Vector3())),bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3());g[k].push(o);meta[k].push({pos,r:Math.max(sz.y,sz.z)/2,width:Math.max(sz.x,.12)})});
  if(meta.front.length+meta.rear.length<2){no.push(name);continue;}
  const pads=vinishLiftContacts(T,car,name)||liftContacts(T,car,c,g,meta,name),plan=chassisJackPlan(T,car,c,g,meta,pads);
  if(!plan){bad.push(name+':'+(meta.front.length+meta.rear.length));continue;}
  const rig=makeChassisJacks(T,plan);links+=rig.links.length;const h=.5;
  for(const lift of [0,.125,.25,.375,.5])for(const ride of [0,.05,.20]){
   for(const f of lift===0?[0,.25,.5,.75,1]:[1]){
    rig.pose(1,lift,ride,f);for(const u of rig.units){const bb=new T.Box3().setFromObject(u.g),pb=new T.Box3().setFromObject(u.pad);
     if(f===1)maxError=Math.max(maxError,Math.abs(pb.max.y-(u.p.y+ride+lift)));
     if(Math.abs(bb.min.y)>1e-5||!plan.clear(u.p.x,u.p.z))throw Error(name+' unexpected ground or tyre overlap');
    }poses++;
   }
  }
  if(name.includes('atlas'))atlas=plan.pads.map(fmt);good++;
}
console.log(JSON.stringify({good,bad,no,poses,maxError,atlas,links})); if(bad.length||maxError>.002||!atlas.length||good<52)process.exitCode=1;