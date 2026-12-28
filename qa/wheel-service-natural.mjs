// Geometry-driven tests of the production tyre transfer for every public
// wheel-bearing GLB. Run in an isolated checkout with Node 24+.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../assets/three/three.module.js';
registerHooks({resolve(specifier,context,next){return specifier==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:next(specifier,context);}});
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');
const {transferTyre,roundedTyrePath,tyreLane}=await import('../wheel-motion.js');
import {MeshoptDecoder} from '../assets/three/meshopt_decoder.module.js';
import {newVehicles} from '../vehicles-v12.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const raw=readFileSync('game.js','utf8').match(/const names=\[([^;]+)\];/)[1];
const ids=[...new Set([...raw.matchAll(/'([^']+)'/g)].map(m=>m[1]).concat(Object.keys(newVehicles)))];
const b=o=>new T.Box3().setFromObject(o,true);
let operations=0,frames=0,models=0,tracked=0,wheelCount=0,worstFloor=0,worstGap=Infinity;
const rows=[];
function checkPoint(a,b){assert(a.distanceTo(b)<1e-5);}
const path=roundedTyrePath([new T.Vector3(0,0,0),new T.Vector3(1,0,0),new T.Vector3(1,1,1)],.2);
assert(path.samples.some(p=>p.x>.8&&p.x<1&&p.y>0),'no curved blend');
checkPoint(path.pointAt(0),new T.Vector3(0,0,0));checkPoint(path.pointAt(1),new T.Vector3(1,1,1));
for(const id of ids){
 const bytes=readFileSync('assets/models/'+id+'.glb'),{scene:car}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 car.updateMatrixWorld(true);
 const all=b(car),nodes=[];car.traverse(o=>{if(/wheel_(fl|fr|rl|rr|f|[fr][2-9][lr])$/i.test(o.name))nodes.push(o)});
 const wheels=nodes.filter(o=>{for(let p=o.parent;p;p=p.parent)if(nodes.includes(p))return false;return true;});
 if(!wheels.length){tracked++;rows.push({id,tracked:true});continue;}
 models++;let count=0;const scene=new T.Group();scene.add(car);
 for(const original of wheels){
  const hub=original.getWorldPosition(new T.Vector3()),q=original.getWorldQuaternion(new T.Quaternion()),scale=original.getWorldScale(new T.Vector3());
  const raw=b(original),size=raw.getSize(new T.Vector3()),bottom=hub.y-raw.min.y;
  const side=Math.sign(hub.x)||-1,outer=side<0?-all.min.x:all.max.x;
  const clone=original.clone(true);scene.add(clone);clone.position.copy(hub);clone.quaternion.copy(q);clone.scale.copy(scale);
  for(const lift of [.36,.84]){
   const target=hub.clone().add(new T.Vector3(0,lift,0));clone.position.copy(target);clone.quaternion.copy(q);clone.updateMatrixWorld(true);
   const dir=/wheel_f/i.test(original.name)?1:-1,parkZ=hub.z+dir*Math.max(.76,size.z*.8);
   let phase='out';
   const anim=async(ms,cb)=>{
    assert(ms>0&&ms<3000);
    for(let i=0;i<=24;i++){
     const t=i/24;cb(t*t*(3-2*t));frames++;const p=clone.position;
     assert([p.x,p.y,p.z].every(Number.isFinite),id+' invalid pose');
     if(i%6!==0)continue;
     const wb=b(clone);worstFloor=Math.min(worstFloor,wb.min.y);
     // Box pivots can be displaced from tread centre; floor rotation of the
     // tread is allowed a few millimetres of irregularity.
     assert(wb.min.y>=-.055,id+' tyre below floor '+wb.min.y);
     if(phase==='out'&&(Math.abs(p.y-target.y)>.04||Math.abs(p.z-target.z)>.04)){
      const gap=(side<0?-wb.max.x:wb.min.x)-outer;worstGap=Math.min(worstGap,gap);
      assert(gap>=-.035,id+' left clear lane '+gap);
     }
    }
   };
   await transferTyre({wheel:clone,hub:target,side,outer,parkingZ:parkZ,anim});
   assert(Math.abs(clone.position.z-parkZ)<1e-5,id+' park endpoint');
   assert(Math.abs(clone.position.y-bottom)<.056,id+' park floor');
   assert(!scene.getObjectByName('Tyre support dolly'),id+' leaked support');
   operations++;
   phase='return';await transferTyre({wheel:clone,hub:target,side,outer,anim});
   checkPoint(clone.position,target);operations++;assert(!scene.getObjectByName('Tyre support dolly'));
   // Representative stock shelf pose on the measured outside of this car.
   const stock=target.clone();stock.x=side*(outer+size.x*.5+.82);stock.y=bottom+.14;stock.z=parkZ;
   clone.position.copy(stock);clone.quaternion.copy(q);
   phase='stock';const rack=new T.Box3(stock.clone().add(new T.Vector3(-.36,-1,-1)),stock.clone().add(new T.Vector3(.36,1,1)));let rackCleared=false;await transferTyre({wheel:clone,hub:target,side,outer,rack,releaseRack:async()=>{const wb=b(clone),gap=side<0?rack.min.x-wb.max.x:wb.min.x-rack.max.x;assert(gap>=.26,id+' stock rack clearance '+gap);rackCleared=true;},anim});assert(rackCleared,id+' rack did not withdraw');
   checkPoint(clone.position,target);operations++;assert(!scene.getObjectByName('Tyre support dolly'));
   count+=3;
  }
  clone.removeFromParent();wheelCount++;
 }
 rows.push({id,wheels:wheels.length,cases:count});
 console.log('TYRE_MODEL',JSON.stringify(rows.at(-1)));
}
assert.equal(ids.length,55);assert.equal(models+tracked,55);assert(wheelCount>=190);assert(operations>=1140);
console.log('NATURAL_TYRE_FLEET_PASS',JSON.stringify({models,tracked,wheelCount,operations,frames,worstFloor,worstGap,rows}));
