// Real moving pivots from the authored GLBs; reversible work cycles and tracks.
const actions={
 'formula-electric':{label:'Проверить подвижное антикрыло',view:'rear',duration:3500,names:['Work_AeroFlap'],part:'Work_AeroFlap'},
 'airport-tug':{label:'Поднять буксировочную серьгу',view:'rear',duration:4300,names:['Work_TowArm'],part:'Work_TowArm'},
 'parcel-trike':{label:'Выдвинуть полку с посылками',view:'rear',duration:5500,names:['Service_Door_REAR','Work_ParcelShelf'],part:'Work_ParcelShelf'},
 'alpine-snowcat':{label:'Проверить отвал и фрезу',view:'digFront',duration:6400,names:['Work_SnowBlade','Work_TillerArms','Work_TillerDrum'],part:'Work_SnowBlade'}
};
const clamp=x=>Math.max(0,Math.min(1,x)),sm=x=>x*x*(3-2*x);
const ramp=(p,a,b)=>sm(clamp((p-a)/(b-a))),cycle=(p,a,b,c,d)=>ramp(p,a,b)-ramp(p,c,d);
const X=1.24,Y=.446,Z=1.48,R=.385,L=2*Z,P=2*L+2*Math.PI*R;
function trackPose(distance){
 let d=((distance%P)+P)%P;
 if(d<L)return [Y-R,-Z+d,0];
 d-=L;if(d<Math.PI*R){const a=d/R;return [Y-R*Math.cos(a),Z+R*Math.sin(a),-a];}
 d-=Math.PI*R;if(d<L)return [Y+R,Z-d,-Math.PI];
 d-=L;const a=d/R;return [Y+R*Math.cos(a),-Z-R*Math.sin(a),-Math.PI-a];
}
function collect(car){const sides=[[],[]],rollers=[[],[]],batches=[[],[]];let sourceRoot=null;
 car.traverse(o=>{let m=/^TrackShoe_([RL])_\d+$/.exec(o.name);if(m){let i=m[1]==='L'?1:0;sides[i].push({o,d:Number(o.userData.trackDistance),p:o.position.clone(),q:o.quaternion.clone()});sourceRoot=o.parent;}
 m=/^TrackRoll_([RL])_\d+$/.exec(o.name);if(m)rollers[m[1]==='L'?1:0].push({o,q:o.quaternion.clone(),r:/_(0|296)$/.test(o.name)?R-.025:.29});
 if(o.isInstancedMesh&&Number.isInteger(o.userData.trackSide))batches[o.userData.trackSide].push(o);});
 if(!sourceRoot||sides.some(s=>s.length!==64||s.some(x=>!Number.isFinite(x.d))))return null;
 sides.forEach(arr=>arr.sort((a,b)=>a.o.name.localeCompare(b.o.name)));return {sides,rollers,batches,sourceRoot};
}
function syncBatches(T,car,{sides,batches}){car.updateWorldMatrix(true,true);const m=new T.Matrix4(),inv=new T.Matrix4();for(let i=0;i<2;i++)for(const mesh of batches[i]){inv.copy(mesh.matrixWorld).invert();sides[i].forEach(({o},j)=>{const src=o.children.find(x=>x.isMesh&&x.material.name===mesh.userData.trackMaterial);if(src){m.multiplyMatrices(inv,src.matrixWorld);mesh.setMatrixAt(j,m);}});mesh.instanceMatrix.needsUpdate=true;}}
export function batchSnowTracks(T,car){const set=collect(car);if(!set||set.batches.some(a=>a.length))return;
 for(let i=0;i<2;i++){const src=set.sides[i][0].o;for(const child of src.children.filter(o=>o.isMesh)){
  const batch=new T.InstancedMesh(child.geometry,child.material,64);batch.name='Track_Link_Batch_'+i+'_'+child.material.name;batch.userData.trackSide=i;batch.userData.trackMaterial=child.material.name;batch.castShadow=batch.receiveShadow=true;batch.frustumCulled=false;set.sourceRoot.add(batch);set.batches[i].push(batch);}
  for(const {o} of set.sides[i])for(const mesh of o.children)if(mesh.isMesh)mesh.visible=false;
 }syncBatches(T,car,set);
}
export function prepareDiverseTrackMotion(T,car,name){
 if(name!=='alpine-snowcat')return null;const set=collect(car);if(!set)return null;
 const {sides,rollers,sourceRoot}=set;const axis=new T.Vector3(1,0,0),q=new T.Quaternion();
 return {mesh:sourceRoot,centers:[-1,1].map(s=>sourceRoot.localToWorld(new T.Vector3(s*X,Y,0))),
 move(distances){for(let i=0;i<2;i++){for(const {o,d} of sides[i]){const [y,z,a]=trackPose(d-distances[i]);o.position.set(i?X:-X,y,z);o.quaternion.setFromAxisAngle(axis,a);}for(const {o,q:base,r} of rollers[i])o.quaternion.copy(base).multiply(q.setFromAxisAngle(axis,distances[i]/r));}syncBatches(T,car,set);},
 dispose(){for(let i=0;i<2;i++){for(const {o,p,q} of sides[i]){o.position.copy(p);o.quaternion.copy(q);}for(const {o,q} of rollers[i])o.quaternion.copy(q);}syncBatches(T,car,set);}};
}
export function prepareDiverseWorkVehicle(T,car,name,clips=[]){
 const spec=actions[name];if(!spec)return null;
 const joints=new Map(spec.names.map(n=>[n,car.getObjectByName(n)]));if([...joints.values()].some(o=>!o))return null;
 if(name==='alpine-snowcat')batchSnowTracks(T,car);
 const bases=new Map([...joints].map(([n,o])=>[n,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}]));
 const q=new T.Quaternion(),axisX=new T.Vector3(1,0,0),axisY=new T.Vector3(0,1,0);
 const rot=(n,a,deg)=>joints.get(n).quaternion.copy(bases.get(n).q).multiply(q.setFromAxisAngle(a,deg*Math.PI/180));
 const reset=()=>{for(const[n,o] of joints){const b=bases.get(n);o.position.copy(b.p);o.quaternion.copy(b.q);o.scale.copy(b.s);}};
 function restore(){reset();car.updateMatrixWorld(true);}
 function pose(p){p=clamp(p);reset();
  if(name==='formula-electric')rot('Work_AeroFlap',axisX,-24*cycle(p,.08,.36,.65,.95));
  if(name==='airport-tug')rot('Work_TowArm',axisX,-29*cycle(p,.07,.35,.64,.95));
  if(name==='parcel-trike'){
   rot('Service_Door_REAR',axisY,-102*cycle(p,.03,.23,.79,.98));
   joints.get('Work_ParcelShelf').position.z-=.49*cycle(p,.27,.46,.64,.77);
  }
  if(name==='alpine-snowcat'){
   rot('Work_SnowBlade',axisX,6.8*cycle(p,.05,.22,.80,.97));
   rot('Work_TillerArms',axisX,6*cycle(p,.12,.32,.72,.92));
   rot('Work_TillerDrum',axisX,720*ramp(p,.30,.72));
  }
  car.updateMatrixWorld(true);
 }
 return {...spec,part:joints.get(spec.part),joints,pose,restore,bounds:()=>new T.Box3().setFromObject(car)};
}
