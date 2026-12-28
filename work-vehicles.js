import {prepareFutureCivilWorkVehicle} from './future-civil-work.js?v=53-natural';
import {prepareFutureWorkVehicle} from './future-work.js';
import {prepareFutureSpecialWork} from './future-special-work.js?v=53-natural';
import {prepareSpecialWorkVehicle} from './special-work-vehicles.js?v=53-natural';
import {prepareFantasyWorkVehicle} from './fantasy-work.js?v=50-transport';
import {prepareDiverseWorkVehicle} from './diverse-work-vehicles.js?v=50-transport';
// Articulated work vehicles by Vinish.Dev (CC BY 4.0).
// The original pivots are preserved. No fake external equipment or cloned vehicle parts.
export const WORK_VEHICLES=Object.freeze({
 'tipper-dump-truck':{label:'Поднять кузов',view:'side',duration:5200},
 'flatbed-tow-truck':{label:'Опустить платформу',view:'rear',duration:5700},
 'school-bus':{label:'Открыть двери',view:'side',duration:4500},
 'ambulance-van':{label:'Выдвинуть носилки',view:'rear',duration:5500},
 'classic-camper-van-vinish':{label:'Разложить кемпер',view:'side',duration:11200}
});
const smooth=x=>x*x*(3-2*x);
const ramp=(p,a,b)=>smooth(Math.max(0,Math.min(1,(p-a)/(b-a))));
const cycle=(p,a,b,c,d)=>ramp(p,a,b)-ramp(p,c,d);
export function prepareWorkVehicle(T,car,name,clips=[]){
 const spec=WORK_VEHICLES[name];if(!spec)return prepareSpecialWorkVehicle(T,car,name,clips)||prepareFantasyWorkVehicle(T,car,name,clips)||prepareDiverseWorkVehicle(T,car,name,clips)||prepareFutureWorkVehicle(T,car,name,clips)||prepareFutureSpecialWork(T,car,name,clips)||prepareFutureCivilWorkVehicle(T,car,name,clips)||null;
 if(name==="classic-camper-van-vinish"){
  const setup=clips.find(a=>a.name==='Set Up Camp'),pack=clips.find(a=>a.name==='Pack Up Camp');
  const part=car.getObjectByName('Roof_Lid'),joints=new Map(['Roof_Cloth','Roof_Lid','Awning_Cloth','Awning_Bar','Awning_Leg_A','Awning_Leg_B'].map(n=>[n,car.getObjectByName(n)]));
  if(!setup||!pack||!part||[...joints.values()].some(o=>!o))return null;
  const nodes=[...joints.values(),...['Service_Door_RL','Service_Door_RR','Awning_Foot_A','Awning_Foot_B'].map(n=>car.getObjectByName(n))];
  if(nodes.some(o=>!o))return null;
  const rest=nodes.map(o=>[o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]);
  const mixer=new T.AnimationMixer(car),opening=mixer.clipAction(setup),closing=mixer.clipAction(pack);
  for(const a of [opening,closing]){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;}
  const restore=()=>{mixer.stopAllAction();for(const [o,p,q,s] of rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);}car.updateMatrixWorld(true);};
  const pose=p=>{restore();p=Math.max(0,Math.min(1,p));let a,t;if(p<.44){a=opening;t=p/.44*setup.duration;}else if(p<.56){a=opening;t=setup.duration;}else{a=closing;t=(p-.56)/.44*pack.duration;}a.reset().play();a.time=Math.min(a.getClip().duration,t);mixer.update(0);car.updateMatrixWorld(true);};
  return {...spec,part,joints,pose,restore,bounds:()=>new T.Box3().setFromObject(car)};
 }
 const names={
  'tipper-dump-truck':['Bed','Tailgate','Ram','Ram_Stage_1','Ram_Stage_2','Ram_Stage_3'],
  'flatbed-tow-truck':['Bed_Tilt','Bed','Under_Lift'],
  'school-bus':['Door_a','Door_b','Stop_Arm','Crossing_Arm'],
  'ambulance-van':['Rear_Door_L','Rear_Door','Stretcher']
 }[name];
 const joints=new Map(names.map(n=>[n,car.getObjectByName(n)]));if([...joints.values()].some(o=>!o))return null;
 const base=new Map([...joints].map(([n,o])=>[n,{p:o.position.clone(),q:o.quaternion.clone()}]));
 const rotation=(n,axis,deg)=>{const o=joints.get(n),q=base.get(n).q;o.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(...axis).normalize(),deg*Math.PI/180))};
 const slide=(n,x,y,z)=>joints.get(n).position.copy(base.get(n).p).add(new T.Vector3(x,y,z));
 const reset=()=>{for(const [n,o] of joints.entries()){o.position.copy(base.get(n).p);o.quaternion.copy(base.get(n).q)}car.updateMatrixWorld(true);};
 let ramAttachment=null,ramTopY=1.32,ramScaleY=1;
 if(name==='tipper-dump-truck'){
  // Original front-mounted cylinder penetrated the bed on lifting.
  // Mount a compact underbody ram against the actual 4.40m crossmember.
  // Ray audit of source bed: underside of that crossmember y=.040;
  // cargo floor is y=.166. Pin center y=.015 is below the section.
  // Chassis steel top at z=1.42 is y=.842. Base clevis sits on it.
  const ram=joints.get('Ram'),bed=joints.get('Bed'),at=new T.Vector3(0,.015,4.40);
  ramAttachment=at;const baseP=new T.Vector3(0,.92,1.42);
  ram.position.copy(baseP);base.get('Ram').p.copy(baseP);
  const target=ram.parent.worldToLocal(bed.localToWorld(at.clone())),delta=target.sub(baseP);
  // Measured telescoping stock tip center 1.32m from base; fit fully
  // retracted assembly within the chassis-to-crossmember distance.
  ramScaleY=delta.length()/1.32;ram.scale.set(.62,ramScaleY,.62);
  ramTopY=1.32*ramScaleY;
  // Original geometric nodes retained; add two compact, physically
  // attached steel clevises, pins along X, with cheeks clear of the piston.
  const steel=new T.MeshStandardMaterial({color:0x454a4b,metalness:.76,roughness:.48});
  const pinMat=new T.MeshStandardMaterial({color:0x8c9395,metalness:.85,roughness:.38});
  const bracket=(parent,pos,up)=>{
   const g=new T.Group();g.name='Garage_Ram_Clevis';g.position.copy(pos);parent.add(g);
   for(const x of [-.088,.088]){const cheek=new T.Mesh(new T.BoxGeometry(.035,.13,.14),steel);cheek.position.set(x,up*.036,0);g.add(cheek);}
   const foot=new T.Mesh(new T.BoxGeometry(.22,.025,.17),steel);foot.position.y=up*.079;g.add(foot);
   const pin=new T.Mesh(new T.CylinderGeometry(.035,.035,.23,18),pinMat);pin.rotation.z=Math.PI/2;g.add(pin);
  };
  bracket(ram.parent,baseP,-1);bracket(bed,at,1);
 }
 function solveRam(){
  car.updateMatrixWorld(true);
  const ram=joints.get('Ram'),end=joints.get('Bed').localToWorld(ramAttachment.clone());
  const target=ram.parent.worldToLocal(end),delta=target.sub(ram.position);
  ram.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
  const extension=Math.max(0,(delta.length()-ramTopY)/(3*ramScaleY));
  for(let n of ['Ram_Stage_1','Ram_Stage_2','Ram_Stage_3'])slide(n,0,extension,0);
 }
 function restore(){reset();if(name==='tipper-dump-truck')solveRam();car.updateMatrixWorld(true);}
 restore();
 function pose(p){
  p=Math.max(0,Math.min(1,p));reset();
  if(name==='tipper-dump-truck'){
   const f=cycle(p,.04,.32,.72,.98),g=cycle(p,.18,.38,.63,.94);
   rotation('Bed',[1,0,0],-28*f);rotation('Tailgate',[1,0,0],42*g);
   solveRam();
  }else if(name==='flatbed-tow-truck'){
   const s=cycle(p,.04,.26,.78,.98),t=cycle(p,.26,.50,.61,.78);
   // Original bed translates before tilting; only tilt when slide complete.
   // Measured rear lip reaches ground at 14.5° without sinking below.
   slide('Bed',0,0,-3.3*s);rotation('Bed_Tilt',[1,0,0],-14.5*t);
  }else if(name==='school-bus'){
   const d=cycle(p,.12,.32,.68,.88),a=cycle(p,.02,.15,.86,.98);
   // These paired inward-turning leaves reproduce a genuine two-panel bus
   // door (not hinged car doors); side panels swing into the entry stairwell.
   rotation('Door_a',[0,1,0],-80*d);rotation('Door_b',[0,1,0],80*d);
   rotation('Stop_Arm',[0,1,0],-88*a);rotation('Crossing_Arm',[0,1,0],-62*a);
  }else if(name==='ambulance-van'){
   const d=cycle(p,.04,.25,.78,.98),s=cycle(p,.28,.50,.64,.78);
   // Rear doors genuinely open outward. Extend only to the point where
   // the original trolley frame is still supported by the cargo floor.
   rotation('Rear_Door_L',[0,1,0],-88*d);rotation('Rear_Door',[0,1,0],88*d);
   slide('Stretcher',0,0,-.55*s);
  }
  car.updateMatrixWorld(true);
 }
 const part=joints.get({'tipper-dump-truck':'Bed','flatbed-tow-truck':'Bed_Tilt','school-bus':'Door_a','ambulance-van':'Stretcher'}[name]);
 return {...spec,part,joints,pose,restore,bounds:()=>new T.Box3().setFromObject(car)};
}
