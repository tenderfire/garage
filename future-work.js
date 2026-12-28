// Independent moving pivots and complete track drive, no whole-model animation.
import {futureVehicles} from './future-vehicles.js';
const specs={
 'tunnel-borer':{label:'Выдвинуть бур и собрать пробу породы',view:'front',duration:6500,names:['Work_DrillSlide','Work_DrillHead']},
 'field-robot-lab':{label:'Проверить руку с захватом',view:'rear',duration:6500,names:['Work_LabYaw','Work_LabShoulder','Work_LabElbow','Work_LabWrist','Work_Jaw_L','Work_Jaw_R']},
 'cargo-shuttle':{label:'Опустить и поднять грузовой лифт',view:'rear',duration:6800,names:['Work_LiftGate','Service_Door_REAR']}
};
const clamp=x=>Math.max(0,Math.min(1,x)),sm=x=>x*x*(3-2*x);
const ramp=(p,a,b)=>sm(clamp((p-a)/(b-a))),cycle=(p,a,b,c,d)=>ramp(p,a,b)-ramp(p,c,d);
export function prepareFutureWorkVehicle(T,car,name){
 const spec=specs[name];if(!spec)return null;
 const joints=new Map(spec.names.map(n=>[n,car.getObjectByName(n)]));if([...joints.values()].some(o=>!o))return null;
 const rest=new Map([...joints].map(([n,o])=>[n,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}]));
 const axes={x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1)},q=new T.Quaternion();
 function rot(n,a,deg){joints.get(n).quaternion.copy(rest.get(n).q).multiply(q.setFromAxisAngle(axes[a],deg*Math.PI/180));}
 function restore(){for(const[n,o] of joints){const b=rest.get(n);o.position.copy(b.p);o.quaternion.copy(b.q);o.scale.copy(b.s);}car.updateMatrixWorld(true);}
 function pose(p){p=clamp(p);restore();
  if(name==='tunnel-borer'){joints.get('Work_DrillSlide').position.z+=.48*cycle(p,.04,.29,.74,.98);rot('Work_DrillHead','z',1440*ramp(p,.26,.76));}
  else if(name==='field-robot-lab'){const a=cycle(p,.04,.27,.68,.98);rot('Work_LabYaw','y',42*a);rot('Work_LabShoulder','x',-23*a);rot('Work_LabElbow','x',-34*a);rot('Work_LabWrist','x',30*a);const j=cycle(p,.30,.45,.58,.72);rot('Work_Jaw_L','z',-28*j);rot('Work_Jaw_R','z',28*j);}
  else {rot('Service_Door_REAR','x',-90*cycle(p,.03,.22,.79,.98));joints.get('Work_LiftGate').position.y-=1.07*cycle(p,.26,.46,.58,.77);}
  car.updateMatrixWorld(true);
 }
 if(name==='tunnel-borer')batchFutureTracks(T,car);
 return {...spec,part:joints.get(spec.names[0]),joints,pose,restore,bounds:()=>new T.Box3().setFromObject(car)};
}
const X=1.13,Y=.50,Z=1.48,R=.44,L=2*Z,P=2*L+2*Math.PI*R;
function trackPose(distance){let d=((distance%P)+P)%P;if(d<L)return [Y-R,-Z+d,0];d-=L;if(d<Math.PI*R){const a=d/R;return [Y-R*Math.cos(a),Z+R*Math.sin(a),-a];}d-=Math.PI*R;if(d<L)return [Y+R,Z-d,-Math.PI];d-=L;const a=d/R;return [Y+R*Math.cos(a),-Z-R*Math.sin(a),-Math.PI-a];}
function collect(car){const sides=[[],[]],rollers=[[],[]],batches=[[],[]];let sourceRoot=null;
 car.traverse(o=>{let m=/^TrackShoe_([RL])_\d+$/.exec(o.name);if(m){let i=m[1]==='L'?1:0;sides[i].push({o,d:Number(o.userData.trackDistance),p:o.position.clone(),q:o.quaternion.clone()});sourceRoot=o.parent;}
 m=/^TrackRoll_([RL])_(\d+)$/.exec(o.name);if(m)rollers[m[1]==='L'?1:0].push({o,q:o.quaternion.clone(),r:[0,6].includes(+m[2])?R-.055:.32});
 if(o.isInstancedMesh&&Number.isInteger(o.userData.futureTrackSide))batches[o.userData.futureTrackSide].push(o);});
 if(!sourceRoot||sides.some(s=>s.length!==64||s.some(x=>!Number.isFinite(x.d))))return null;
 sides.forEach(arr=>arr.sort((a,b)=>a.o.name.localeCompare(b.o.name)));return {sides,rollers,batches,sourceRoot};
}
function sync(T,car,{sides,batches}){car.updateWorldMatrix(true,true);const m=new T.Matrix4(),inv=new T.Matrix4();for(let i=0;i<2;i++)for(const mesh of batches[i]){inv.copy(mesh.matrixWorld).invert();sides[i].forEach(({o},j)=>{const src=o.children.find(x=>x.isMesh&&x.material.name===mesh.userData.trackMaterial);if(src){m.multiplyMatrices(inv,src.matrixWorld);mesh.setMatrixAt(j,m);}});mesh.instanceMatrix.needsUpdate=true;}}
export function batchFutureTracks(T,car){const set=collect(car);if(!set||set.batches.some(a=>a.length))return;
 for(let i=0;i<2;i++){const src=set.sides[i][0].o;for(const child of src.children.filter(o=>o.isMesh)){
 const batch=new T.InstancedMesh(child.geometry,child.material,64);batch.name='FutureTrack_Link_Batch_'+i+'_'+child.material.name;batch.userData.futureTrackSide=i;batch.userData.trackMaterial=child.material.name;batch.castShadow=batch.receiveShadow=true;batch.frustumCulled=false;set.sourceRoot.add(batch);set.batches[i].push(batch);}
 for(const {o} of set.sides[i])for(const mesh of o.children)if(mesh.isMesh)mesh.visible=false;
 }sync(T,car,set);
}
export function prepareFutureTrackMotion(T,car,name){if(name!=='tunnel-borer')return null;const set=collect(car);if(!set)return null;
 const {sides,rollers,sourceRoot}=set;const axis=new T.Vector3(1,0,0),q=new T.Quaternion();
 return {mesh:sourceRoot,centers:[-1,1].map(s=>sourceRoot.localToWorld(new T.Vector3(s*X,Y,0))),
 move(distances){for(let i=0;i<2;i++){for(const{o,d}of sides[i]){const [y,z,a]=trackPose(d-distances[i]);o.position.set(i?X:-X,y,z);o.quaternion.setFromAxisAngle(axis,a);}for(const{o,q:base,r}of rollers[i])o.quaternion.copy(base).multiply(q.setFromAxisAngle(axis,distances[i]/r));}sync(T,car,set);},
 dispose(){for(let i=0;i<2;i++){for(const{o,p,q}of sides[i]){o.position.copy(p);o.quaternion.copy(q);}for(const{o,q}of rollers[i])o.quaternion.copy(q);}sync(T,car,set);}};
}
export const futureExtraLabels={'drill-sampler':'Контейнер проб породы','lab-instrument-pod':'Лабораторный сканер','shuttle-cargo-rack':'Экспедиционный контейнер'};
export const futureExtraZones=Object.fromEntries(Object.keys(futureExtraLabels).map(k=>[k,'roof']));
export function makeFutureExtra(T,id,t){const p=futureVehicles[id]?.extraMounts?.[t];if(!p)return null;
 const g=new T.Group();g.name='Future_'+t;g.position.set(...p);g.userData.extra=t;
 const dark=new T.MeshStandardMaterial({color:0x233d48,metalness:.4,roughness:.37}),metal=new T.MeshStandardMaterial({color:0xabc4ca,metalness:.6,roughness:.3}),accent=new T.MeshStandardMaterial({color:t==='drill-sampler'?0xffa02e:t==='lab-instrument-pod'?0x38aac9:0x2da992,roughness:.31,metalness:.25});
 const add=(geo,m,p,rot)=>{const o=new T.Mesh(geo,m);o.position.set(...p);if(rot)o.rotation.set(...rot);o.castShadow=o.receiveShadow=true;g.add(o);return o;};
 const box=(w,h,d,m,p)=>add(new T.BoxGeometry(w,h,d,2,2,2),m,p);
 for(const x of [-.11,.11])box(.075,.04,.23,dark,[x,.025,0]);
 box(.32,.045,.30,metal,[0,.068,0]);
 if(t==='lab-instrument-pod'){add(new T.CylinderGeometry(.13,.15,.22,32),dark,[0,.20,0]);add(new T.CylinderGeometry(.125,.125,.043,32),accent,[0,.33,0]);box(.22,.10,.045,metal,[0,.20,.14]);for(const x of [-.064,.064])add(new T.CylinderGeometry(.035,.035,.025,24),accent,[x,.2,.17],[Math.PI/2,0,0]);}else{box(.28,.225,.25,accent,[0,.205,0]);box(.30,.055,.27,dark,[0,.34,0]);for(const x of [-.105,.105])box(.030,.23,.265,metal,[x,.204,0]);}
 return g;
}
