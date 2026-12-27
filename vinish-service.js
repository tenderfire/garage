// Service adaptation exclusively for the licensed Vinish assets below.
// The original spring/damper geometry is separated at its real four corners.
// No synthetic spring is substituted for an existing part, and original meshes
// remain in their scene slots (hidden only after a successful complete split),
// so old paint/sticker paths and model node identities are not changed.
const coilModels=new Set([
 'boxy-off-roader','desert-performance-pickup','luxury-suv','flagship-luxury-saloon',
 'v12-grand-tourer','mid-engine-supercar','soft-top-4x4','expedition-truck',
 'rock-crawler','retro-city-car','hot-hatchback','muscle-coupe','electric-luxury-fastback'
]);
const airModels=new Set(['vip-luxury-van','ambulance-van']);
const leafModels=new Set(['flatbed-tow-truck','tipper-dump-truck','school-bus']);
export function isVinishPhysicalService(name){return coilModels.has(name)||airModels.has(name)||leafModels.has(name)}
export function isVinishHeavyLeaf(name){return leafModels.has(name)}
const keys=['FL','FR','RL','RR'];
function trianglesAtCorners(T,car,o,centers,byComponent=false){
 const keys=Object.keys(centers);
 if(!o?.isMesh||Array.isArray(o.material))return null;
 const geometry=o.geometry,p=geometry.attributes.position,index=geometry.index,parts=Object.fromEntries(keys.map(k=>[k,[]]));
 if(!p||((index?.count||p.count)%3))return null;
 const transform=car.matrixWorld.clone().invert().multiply(o.matrixWorld);
 const pos=i=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(transform);
 const classify=v=>keys.reduce((best,k)=>{
  let d=v.distanceToSquared(centers[k]); return !best||d<best.d?{k,d}:best;
 },null).k;
 if(byComponent){
  const v=Array.from({length:p.count},(_,i)=>pos(i)),parents=v.map((_,i)=>i),hash=new Map(),components=new Map(),triangles=[];
  const find=x=>parents[x]===x?x:parents[x]=find(parents[x]);
  const union=(a,b)=>{a=find(a);b=find(b);if(a!==b)parents[b]=a;};
  for(let i=0;i<v.length;i++){const key=v[i].toArray().map(x=>Math.round(x*1e4)).join(',');if(hash.has(key))union(i,hash.get(key));else hash.set(key,i);}
  for(let i=0;i<(index?.count||p.count);i+=3){const tri=[i,i+1,i+2].map(j=>index?index.getX(j):j);union(tri[0],tri[1]);union(tri[0],tri[2]);triangles.push(tri);}
  for(const tri of triangles){let k=find(tri[0]);if(!components.has(k))components.set(k,[]);components.get(k).push(...tri);}
  for(const ids of components.values()){const box=new T.Box3().setFromPoints(ids.map(i=>v[i])),center=box.getCenter(new T.Vector3());parts[classify(center)].push(...ids);}
 }else for(let i=0;i<(index?.count||p.count);i+=3){
  const tri=[i,i+1,i+2].map(j=>index?index.getX(j):j),v=tri.map(pos),part=v.map(classify);
  if(!part.every(k=>k===part[0]))return null; // never cut across a connected part
  parts[part[0]].push(...tri);
 }
 if(keys.some(k=>!parts[k].length))return null;
 const normal=new T.Matrix3().getNormalMatrix(transform);
 const result={};
 for(const k of keys){
  const used=[...new Set(parts[k])],remap=new Map(used.map((id,i)=>[id,i]));
  const g=new T.BufferGeometry();
  for(const [a,at] of Object.entries(geometry.attributes)){
   const data=new Float32Array(used.length*at.itemSize);
   for(let j=0;j<used.length;j++){
    const i=used[j],base=j*at.itemSize;
    if(a==='position'||a==='normal'||a==='tangent'){
     const v=new T.Vector3().fromBufferAttribute(at,i);
     if(a==='position')v.applyMatrix4(transform);else v.applyMatrix3(normal).normalize();
     data.set(v.toArray(),base);if(at.itemSize===4)data[base+3]=at.getW(i);
    }else for(let c=0;c<at.itemSize;c++)data[base+c]=at.getComponent(i,c);
   }
   g.setAttribute(a,new T.BufferAttribute(data,at.itemSize));
  }
  g.setIndex(parts[k].map(i=>remap.get(i)));g.computeBoundingBox();g.computeBoundingSphere();result[k]=g;
 }
 return result;
}
function meshPart(T,source,geometry,name,pivot){
 geometry.translate(-pivot.x,-pivot.y,-pivot.z);
 const m=new T.Mesh(geometry,source.material.clone());m.name=name;m.castShadow=source.castShadow;m.receiveShadow=source.receiveShadow;return m;
}
// All coordinates are derived from actual decoded model vertices; a failed
// complete partition leaves the source intact instead of exposing half a rig.
export function prepareVinishSuspension(T,car,name){
 if(car.getObjectByName('Service_Suspension_FL'))return false;
 if(airModels.has(name))return prepareVinishAir(T,car,name);
 if(name==='school-bus')return prepareVinishBusLeaves(T,car);
 if(leafModels.has(name))return prepareVinishLeaves(T,car,name);
 if(!coilModels.has(name))return false;
 car.updateWorldMatrix(true,true);
 const spring=car.getObjectByName(name==='rock-crawler'?'Vehicle_Spring_Red':'Vehicle_Spring'),shock=car.getObjectByName('Vehicle_Damper');
 const centers={};
 for(const k of keys){const w=car.getObjectByName('Wheel_'+k);if(!w)return false;centers[k]=car.worldToLocal(w.getWorldPosition(new T.Vector3()));}
 const a=trianglesAtCorners(T,car,spring,centers),b=trianglesAtCorners(T,car,shock,centers);
 if(!a||!b){for(const g of [...Object.values(a||{}),...Object.values(b||{})])g.dispose();return false;}
 // Actual components must be immediately inward of their matching wheel and
 // overlap the same physical strut envelope, with a meaningful vertical length.
 for(const k of keys){
  const sa=a[k].boundingBox,sb=b[k].boundingBox,w=centers[k],c=sb.getCenter(new T.Vector3()),d=sb.getSize(new T.Vector3());
  if(!sa.intersectsBox(sb)||Math.abs(c.z-w.z)>.30||Math.abs(c.x-w.x)>.50||Math.sign(c.x)!==Math.sign(w.x)||d.y<.20||d.y>1.0){
   for(const g of [...Object.values(a),...Object.values(b)])g.dispose();return false;
  }
 }
 for(const k of keys){
  const pivot=b[k].boundingBox.getCenter(new T.Vector3());pivot.y=b[k].boundingBox.min.y;
  const g=new T.Group();g.name='Service_Suspension_'+k;g.position.copy(pivot);car.add(g);
  const coil=new T.Group();coil.name='Service_Spring_'+k;coil.add(meshPart(T,spring,a[k],'Vinish_Spring_Graphite_'+k,pivot));
  const damper=new T.Group();damper.name='Service_Shock_'+k;damper.add(meshPart(T,shock,b[k],'Vinish_Shock_'+k,pivot));
  g.add(coil,damper);
 }
 spring.visible=false;shock.visible=false;car.updateWorldMatrix(true,true);
 return true;
}
// Original low-profile underbody and tubular frame contact points, sampled by
// the offline geometry audit. Raycast verifies the actual surface before use.
const liftContactSpecs={
 'vip-luxury-van':[.85,1.05,-.90,'Vehicle_Under'],
 'ambulance-van':[.85,1.15,-.95,'Ambulance_Van_Under'],
 'flatbed-tow-truck':[.40,1.32,-2.30,'Body_Chassis'],
 'tipper-dump-truck':[.40,1.68,-3.90,'Body_Chassis'],
 'school-bus':[.43,1.70,-4.02,'School_Bus_Chassis'],
 'v12-grand-tourer': [.65,.70,-.65,'Vehicle_Under'],
 'mid-engine-supercar': [.65,.65,-.65,'Vehicle_Under'],
 'muscle-coupe': [.65,.70,-.65,'Vehicle_Under'],
 'expedition-truck': [.64,.738,-1.458,'Vehicle_Under'],
 'rock-crawler': [.45,.60,-.45,'Vehicle_Tube_Black']
};
export function vinishLiftContacts(T,car,name){
 const pick=liftContactSpecs[name];if(!pick)return null;
 const [x,front,rear,node]=pick,target=car.getObjectByName(node);if(!target?.isMesh)return null;
 car.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(),result=[];
 for(const sign of [-1,1])for(const z of [front,rear]){
  // Probe exact model coordinates, not the visual bounding box.
  const p=new T.Vector3(sign*x,-.05,z);
  ray.set(car.localToWorld(p),new T.Vector3(0,1,0));ray.far=1.5;
  const h=ray.intersectObject(target,false)[0];if(!h)return null;
  const local=car.worldToLocal(h.point.clone());if(local.y<.09||local.y>(leafModels.has(name)?.90:.65))return null;result.push(local);
 }
 result.vinishLowProfile=result.some(p=>p.y<.14);result.vinishHeavy=leafModels.has(name);
 return result;
}
// The four stock components already fit the car. A longer spring is compressed
// at installation while the other corners are stock. As ride height changes,
// preserve the original upper seat and keep the lower mount aligned to its
// corresponding wheel, including when a larger tyre is installed.
export function fitVinishSuspension(rig,meta,ride){
 if(!rig)return;
 for(const p of rig.suspension){
  if(p.kind!=='strut')continue;
  const n=p.node,rest=n.userData.physicalRest,b=n.userData.physicalBounds;
  if(!rest||!b)continue;
  const arr=meta[p.key.startsWith('F')?'front':'rear']||[],m=arr.find(w=>Math.sign(w.pos.x)===(p.key.endsWith('L')?1:-1));if(!m)continue;
  const L=(b.max[1]-b.min[1])*rest.s[1];if(L<.01)continue;
  const delta=ride-((m.currentOffset??m.stockOffset)-m.stockOffset);
  n.scale.y=rest.s[1]*(1+Math.max(-L*.15,delta)/L);
  n.position.y=rest.p[1]+b.max[1]*(rest.s[1]-n.scale.y);
  n.updateMatrixWorld(true);
 }
}
// Measured cargo lanes. Load sizes are rectangular, not miniaturized copies
// of one oversized crate: shallow boots use small equipment cases.
// Stock hinge nodes are aliases, never renamed or reparented.
const cargoSpecs={
 // Original camper mattress has a measured free area ahead of its pillows;
 // loading through the raised hatch is clear in all 136 sampled poses.
 "classic-camper-van-vinish":{tail:"Service_Door_REAR",axis:"X",deg:84,liner:"Mesh_Body_19",floor:1.085,front:-1.05,rear:-1.52,z:-1.26,x:.24,scale:[.60,.58,.60],view:"serviceCamperCargo",pathY:1.22,outerZ:-2.95},
 // Ameer Studio Tesla: fitted liner and actual 65-degree rear lid. 98 exact swept cargo poses were clear.
 "tesla-model3-2018-open":{tail:"Service_Door_REAR",axis:"X",deg:65,liner:"Tesla_Luggage_Floor",floor:.486,front:-1.71,rear:-2.14,z:-1.96,x:.20,scale:[.52,.45,.52],view:"serviceBed",pathY:.716,outerZ:-2.86},
 'flatbed-tow-truck':{tail:'Vinish_Rear_Hinge',axis:'Z',deg:-90,liner:'Vinish_Truck_Locker_Floor',floor:.505,front:.05,rear:-.58,z:-.26,x:.88,scale:[.49,.48,.48],view:'serviceBusCargo',pathY:.55,sideAccess:true,sideSign:1,slotZ:[-.42,-.10],cartZ:-.26,sideTop:.86},
 'tipper-dump-truck':{tail:'Vinish_Truck_Locker_Door',axis:'Z',deg:90,liner:'Vinish_Truck_Locker_Floor',floor:.505,front:0,rear:-.97,z:-.485,x:-.80,scale:[.66,.48,.66],view:'serviceTruckCargoLeft',pathY:.55,sideAccess:true,sideSign:-1,slotZ:[-.72,-.27],cartZ:-.485,sideTop:.88},
 'ambulance-van':{tail:'Rear_Door_L',tail2:'Rear_Door',tailExtra:'Vinish_Ambulance_Locker_Door',axis:'Y',deg:-95,deg2:95,extraAxis:'X',extraDeg:-90,liner:'Vinish_Ambulance_Locker_Floor',floor:.66,front:-2.45,rear:-3.04,z:-2.75,x:.67,slotX:[-.77,-.57],scale:[.33,.50,.60],view:'serviceMedCargo',pathY:.70,medical:true,outerZ:-4.44},
 'school-bus':{tail:'Vinish_Bus_Locker_Door',axis:'Z',deg:-90,liner:'Vinish_Bus_Locker_Floor',floor:.43,front:-.49,rear:-1.66,z:-1.07,x:.93,scale:[.60,.45,.72],view:'serviceBusCargo',pathY:.46,sideAccess:true,slotZ:[-1.37,-.78],cartZ:-1.075},
 'rock-crawler':{tail:'Vinish_Crawler_Retention',axis:'X',deg:75,liner:'Vinish_Crawler_Floor',floor:1.62,front:-.85,rear:-1.42,z:-1.17,x:.19,scale:[.60,.55,.55],view:'serviceBed',pathY:1.98},
 'expedition-truck':{tail:'Vinish_Rear_Hinge',axis:'Y',deg:95,liner:'Vinish_Camper_Floor',floor:1.48,front:-2.70,rear:-3.32,z:-2.96,x:.14,scale:[.49,.62,.65],view:'serviceBed',pathY:1.82,laneX:.04},
 'mid-engine-supercar':{tail:'Bonnet',axis:'X',deg:-70,liner:'Vehicle_Bay',floor:.24,front:1.28,rear:1.76,z:1.51,x:.23,scale:[.60,.55,.65],view:'serviceFrunk',pathY:.70,frontAccess:true},
 'retro-city-car':{tail:'Vinish_Rear_Hinge',axis:'X',deg:90,liner:'Vinish_Luggage_Tub',floor:.535,front:-1.19,rear:-1.61,z:-1.40,x:.20,scale:[.60,.55,.49],view:'serviceBed',pathY:.82},
 'hot-hatchback':{tail:'Vinish_Rear_Hinge',axis:'X',deg:90,liner:'Vinish_Luggage_Tub',floor:.585,front:-1.23,rear:-1.83,z:-1.55,x:.21,scale:[.68,.64,.65],view:'serviceBed',pathY:.85},
 'muscle-coupe':{tail:'Vinish_Rear_Hinge',axis:'X',deg:75,liner:'Vinish_Luggage_Tub',floor:.63,front:-1.69,rear:-2.34,z:-2.05,x:.26,scale:[.77,.67,.67],view:'serviceBed',pathY:1.04},
 'boxy-off-roader':{tail:'Vinish_Rear_Hinge',axis:'Y',deg:90,liner:'Vehicle_Carpet',floor:.50,front:-1.22,rear:-2.06,z:-1.60,x:.25,scale:[.85,.85,.85],view:'serviceCargo',pathY:.94},
 'soft-top-4x4':{tail:'Vinish_Rear_Hinge',axis:'Y',deg:90,liner:'Vehicle_Carpet',floor:.542,front:-1.22,rear:-2.06,z:-1.60,x:.25,scale:[.85,.85,.85],view:'serviceCargo',pathY:.98},
 'desert-performance-pickup':{tail:'Rear_Tailgate',axis:'X',deg:-90,liner:'Vehicle_Bed_Liner',floor:.695,front:-2.27,rear:-2.98,z:-2.67,x:.27,scale:[.85,.85,.85],view:'serviceBed',pathY:1.25,openBed:true},
 'luxury-suv':{tail:'Rear_Tailgate',axis:'X',deg:90,liner:'Vehicle_Boot_Carpet',floor:.682,front:-2.41,rear:-2.63,z:-2.50,x:.22,scale:[.66,.65,.38],view:'serviceCargo',pathY:.84},
 'flagship-luxury-saloon':{tail:'Boot',axis:'X',deg:70,liner:'Vehicle_Boot_Carpet',floor:.472,front:-2.1,rear:-2.78,z:-2.44,x:.29,scale:[.90,.75,.80],view:'serviceBed',pathY:.87},
 'v12-grand-tourer':{tail:'Boot',axis:'X',deg:70,liner:'Vehicle_Boot_Carpet',floor:.422,front:-1.60,rear:-2.337,z:-1.96,x:.22,scale:[.72,.72,.72],view:'serviceBed',pathY:.95},
 'electric-luxury-fastback':{tail:'Boot',axis:'X',deg:95,liner:'Vehicle_Boot_Carpet',floor:.422,front:-1.85,rear:-2.269,z:-2.04,x:.20,scale:[.60,.60,.60],view:'serviceBed',pathY:1.05},
 'vip-luxury-van':{tail:'Rear_Door_L',tail2:'Rear_Door_R',axis:'Y',deg:-95,deg2:95,liner:'Vehicle_Floor',floor:.602,front:-2.54,rear:-2.85,z:-2.70,x:.32,scale:[.87,.78,.50],view:'serviceCargo',pathY:.73},
};
export function vinishCargoEnabled(name){return !!cargoSpecs[name]}
export function prepareVinishCargo(T,car,name,disposePart=null){
 const s=cargoSpecs[name];if(!s)return null;
 const door=car.getObjectByName(s.tail),door2=s.tail2&&car.getObjectByName(s.tail2),doorExtra=s.tailExtra&&car.getObjectByName(s.tailExtra),liner=car.getObjectByName(s.liner);
 if(!door||!liner||s.tail2&&!door2||s.tailExtra&&!doorExtra)return null;
 const slots=s.sideAccess?{cargoL:new T.Vector3(s.x,s.floor,s.slotZ[0]),cargoR:new T.Vector3(s.x,s.floor,s.slotZ[1])}:{cargoL:new T.Vector3(s.slotX?.[0]??s.x,s.floor,s.z),cargoR:new T.Vector3(s.slotX?.[1]??-s.x,s.floor,s.z)};
 // Each slot must be immediately above the actual named cargo floor, even if a
 // future model revision changes size. A source change fails closed.
 const ray=new T.Raycaster();car.updateWorldMatrix(true,true);
 for(const slot of Object.values(slots)){
  ray.set(car.localToWorld(slot.clone().add(new T.Vector3(0,.15,0))),new T.Vector3(0,-1,0));ray.far=.24;
  const h=ray.intersectObject(liner,true)[0];if(!h||Math.abs(car.worldToLocal(h.point.clone()).y-slot.y)>.055)return null;
 }
 door.userData.serviceAxis=s.axis;door.userData.serviceDeg=s.deg;
 if(door2){door2.userData.serviceAxis=s.axis;door2.userData.serviceDeg=s.deg2;}if(doorExtra){doorExtra.userData.serviceAxis=s.extraAxis;doorExtra.userData.serviceDeg=s.extraDeg;}
 car.userData.vinishFrontCargo=!!s.frontAccess;
 car.userData.vinishAccess={tail:s.tail,...s.tail2?{tail2:s.tail2}:{},...s.tailExtra?{tailExtra:s.tailExtra}:{}};
 const spec={van:true,openBed:!!s.openBed,view:s.view,frontAccess:!!s.frontAccess,sideAccess:!!s.sideAccess,sideSign:s.sideSign||1,cartZ:s.cartZ,medical:!!s.medical,loadScale:s.scale,slots,x:s.x+.32,front:s.front,rear:s.rear,floor:s.floor,objects:{},vinishRoute:true,clear(){for(const o of Object.values(this.objects)){if(disposePart)disposePart(o);else o.removeFromParent();}this.objects={};},
  // The actual cargo is raised outside the car, passed through the open
  // aperture along its lane, then lowered vertically onto the liner.
  route(slot){const p=this.slots[slot];if(s.sideAccess)return[new T.Vector3((s.sideSign||1)*1.75,s.pathY,p.z),new T.Vector3(p.x,s.pathY,p.z),p.clone()];const lane=s.laneX??p.x;return[new T.Vector3(lane,s.pathY,(s.outerZ??(s.rear+(s.frontAccess?.65:-.65)))),new T.Vector3(lane,s.pathY,p.z),...(s.laneX===undefined?[]:[new T.Vector3(p.x,s.pathY,p.z)]),p.clone()];},
  slotAt(local){if(s.sideAccess){if(local.z<s.rear-.04||local.z>s.front+.04||local.x*(s.sideSign||1)<.54||local.x*(s.sideSign||1)>1.49||local.y<s.floor-.04||local.y>(s.sideTop??.74))return null;return Math.abs(local.z-s.slotZ[0])<Math.abs(local.z-s.slotZ[1])?'cargoL':'cargoR';}if((s.frontAccess?(local.z>s.rear+.09||local.z<s.front):(local.z<s.rear-.09||local.z>s.front))||Math.abs(local.x)>this.x||local.y<s.floor-.075||local.y>s.floor+.48)return null;return s.slotX?Math.abs(local.x-s.slotX[0])<Math.abs(local.x-s.slotX[1])?'cargoL':'cargoR':local.x>=0?'cargoL':'cargoR';}
 };
 return spec;
}
function actualWheelCenters(T,car,names){const centers={};car.updateWorldMatrix(true,true);for(const key of names){const o=car.getObjectByName('Wheel_'+key);if(!o)return null;centers[key]=car.worldToLocal(o.getWorldPosition(new T.Vector3()));}return centers;}
function prepareVinishLeaves(T,car,name){const all=name==='tipper-dump-truck'?['FL','FR','F2L','F2R','RL','RR','R2L','R2R']:keys,centers=actualWheelCenters(T,car,all),spring=car.getObjectByName('Body_Spring'),shock=car.getObjectByName('Body_Damper');if(!centers)return false;
 const a=trianglesAtCorners(T,car,spring,centers,true),b=trianglesAtCorners(T,car,shock,centers,true);if(!a||!b)return false;
 for(const k of all){const p=a[k].boundingBox,c=p.getCenter(new T.Vector3()),d=p.getSize(new T.Vector3());if(Math.sign(c.x)!==Math.sign(centers[k].x)||Math.abs(c.z-centers[k].z)>.06||d.z<1.2||d.z>1.6||d.y<.1||d.y>.35)return false;}
 car.userData.vinishSuspensionKeys=all;
 for(const k of all){const pivot=a[k].boundingBox.getCenter(new T.Vector3());pivot.y=a[k].boundingBox.min.y;const full=new T.Group();full.name='Service_Suspension_'+k;full.position.copy(pivot);full.userData.vinishKind='leaf';car.add(full);
 const leaf=new T.Group();leaf.name='Service_Spring_'+k;leaf.userData.vinishLeaf=true;leaf.add(meshPart(T,spring,a[k],'Vinish_Leaf_Pack_'+k,pivot));const damper=new T.Group();damper.name='Service_Shock_'+k;damper.add(meshPart(T,shock,b[k],'Vinish_Shock_'+k,pivot));full.add(leaf,damper);}
 spring.visible=false;shock.visible=false;car.updateWorldMatrix(true,true);return true;
}
function airBellow(T,group,kind,height){const radius=.083,profile=kind==='heavy'?[[0,0],[.063,0],[.072,.009],[radius,.020],[radius,.036],[.065,.047],[radius,.064],[radius,.080],[.066,.093],[.057,.107],[0,.107]]:[[0,0],[.061,0],[.069,.01],[radius,.026],[radius,.074],[.070,.095],[.057,.107],[0,.107]];const pts=profile.map(([x,y])=>new T.Vector2(x,y*height/.107));const o=new T.Mesh(new T.LatheGeometry(pts,40),new T.MeshStandardMaterial({color:0x303335,roughness:.79,metalness:.06}));o.name='Air_Bellows_'+kind;o.position.y=.014;group.add(o);o.castShadow=o.receiveShadow=true;return o;}
function prepareVinishAir(T,car,name){const centers=actualWheelCenters(T,car,keys);if(!centers)return false;const prefix=name==='ambulance-van'?'Ambulance_Van_':'Vehicle_',shock=car.getObjectByName(prefix+'Damper'),axle=car.getObjectByName(prefix+'Axle'),under=car.getObjectByName(prefix+'Under');if(!shock||!axle||!under)return false;
 const parts=trianglesAtCorners(T,car,shock,centers,true);if(!parts)return false;const positions={};
 for(const k of keys){let c=centers[k],x=Math.sign(c.x)*.52,z=c.z,r=new T.Raycaster(car.localToWorld(new T.Vector3(x,1,z)),new T.Vector3(0,-1,0));const a=r.intersectObject(axle,false)[0];r.set(car.localToWorld(new T.Vector3(x,.48,z)),new T.Vector3(0,1,0));const b=r.intersectObject(under,false)[0];if(!a||!b)return false;const y=car.worldToLocal(a.point.clone()).y,h=car.worldToLocal(b.point.clone()).y-y;if(h<.12||h>.17)return false;positions[k]={pivot:new T.Vector3(x,y,z),height:h};}
 car.userData.vinishSuspensionKeys=keys;
 for(const k of keys){const {pivot,height}=positions[k],g=new T.Group();g.name='Service_Suspension_'+k;g.userData.vinishKind='air';g.position.copy(pivot);car.add(g);let spring=new T.Group();spring.name='Service_Spring_'+k;spring.userData.vinishAir=true;
  const base=new T.MeshStandardMaterial({color:0x555d5d,metalness:.62,roughness:.38});for(const y of [.007,height-.007]){const p=new T.Mesh(new T.CylinderGeometry(.091,.091,.014,32),base);p.name='Air_Suspension_Mount';p.position.y=y;p.castShadow=p.receiveShadow=true;spring.add(p);}
  const regular=airBellow(T,spring,'stock',height-.028),heavy=airBellow(T,spring,'heavy',height-.028);heavy.visible=false;g.add(spring);const damper=new T.Group();damper.name='Service_Shock_'+k;damper.add(meshPart(T,shock,parts[k],'Vinish_Shock_'+k,pivot));g.add(damper);}
 shock.visible=false;car.updateWorldMatrix(true,true);return true;
}
// The school-bus source supplies a ladder frame and rigid axles, but only rear
// dampers. Add correctly sprung axle mounts based on those real model members.
function prepareVinishBusLeaves(T,car){const centers=actualWheelCenters(T,car,keys),axle=car.getObjectByName('School_Bus_Axle'),frame=car.getObjectByName('School_Bus_Chassis'),source=car.getObjectByName('School_Bus_Damper');if(!centers||!axle||!frame||!source)return false;const rears={RL:centers.RL,RR:centers.RR},shocks=trianglesAtCorners(T,car,source,rears,true);if(!shocks)return false;const specs={};for(const k of keys){let x=Math.sign(centers[k].x)*.43,z=centers[k].z,r=new T.Raycaster(car.localToWorld(new T.Vector3(x,0,z)),new T.Vector3(0,1,0));let a=r.intersectObject(axle,false)[0];if(!a)return false;let y=car.worldToLocal(a.point.clone()).y,ends=[z-.66,z+.66].map(zz=>{r.set(car.localToWorld(new T.Vector3(x,0,zz)),new T.Vector3(0,1,0));return r.intersectObject(frame,false)[0]});if(ends.some(e=>!e))return false;let h=car.worldToLocal(ends[0].point.clone()).y-y-.036;if(h<0||h>.10)return false;specs[k]={x,z,y,h};}const metal=new T.MeshStandardMaterial({color:0x39464d,metalness:.65,roughness:.48}),bright=new T.MeshStandardMaterial({color:0x8e999b,metalness:.70,roughness:.39});
 const mesh=(g,geometry,mat,x=0,y=0,z=0)=>{let o=new T.Mesh(geometry,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;};const rod=(g,a,b,r,mat)=>{let d=b.clone().sub(a),o=mesh(g,new T.CylinderGeometry(r,r,d.length(),24),mat);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;};for(const k of keys){const {x,z,y,h}=specs[k],p=new T.Vector3(x,y-.07,z),full=new T.Group();full.name='Service_Suspension_'+k;full.userData.vinishKind='leaf';full.position.copy(p);car.add(full);const leaf=new T.Group();leaf.name='Service_Spring_'+k;leaf.userData.vinishLeaf=true;leaf.userData.vinishLeafUnderslung=true;full.add(leaf);
 const verts=[],ids=[];for(let j=0;j<4;j++){let L=1.30-j*.22,w=.079-j*.004,thick=.013;for(let i=0;i<=24;i++){let zz=(i/24-.5)*L,yy=.07-j*.014+h*(zz/.65)**2,base=verts.length/3;verts.push(-w/2,yy-thick,zz,w/2,yy-thick,zz,-w/2,yy,zz,w/2,yy,zz);if(i){let a=base-4,b=base;ids.push(a,b,a+1,a+1,b,b+1,a+2,a+3,b+2,a+3,b+3,b+2,a,a+2,b,a+2,b+2,b,a+1,b+1,a+3,a+3,b+1,b+3);}else ids.push(base,base+1,base+2,base+1,base+3,base+2);if(i===24)ids.push(base,base+2,base+1,base+1,base+2,base+3);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(ids);geo.computeVertexNormals();geo.computeBoundingBox();const pack=mesh(leaf,geo,metal);pack.name='Vinish_Leaf_Pack_'+k;
 for(const end of [-.65,.65]){const eye=mesh(leaf,new T.TorusGeometry(.025,.010,10,24),metal,0,.07+h,end);eye.rotation.y=Math.PI/2;const bracket=new T.Group();bracket.name='Vinish_Frame_Hanger_'+k;car.add(bracket);for(const xx of [x-.048,x+.048])mesh(bracket,new T.BoxGeometry(.012,.065,.09),bright,xx,y+h+.035,z+end);const pin=mesh(bracket,new T.CylinderGeometry(.010,.010,.112,16),bright,x,y+h,z+end);pin.rotation.z=Math.PI/2;}
 const damper=new T.Group();damper.name='Service_Shock_'+k;full.add(damper);if(k.startsWith('R'))damper.add(meshPart(T,source,shocks[k],'Vinish_Shock_'+k,p));else{const s=Math.sign(x),a=new T.Vector3(s*.14,.065,-.14),b=new T.Vector3(0,.27,-.32),mid=a.clone().lerp(b,.55);rod(damper,a,mid,.037,metal).name='Vinish_Shock_Body_'+k;rod(damper,mid,b,.021,bright).name='Vinish_Shock_Rod_'+k;}
 }source.visible=false;car.userData.vinishSuspensionKeys=keys;car.updateWorldMatrix(true,true);return true;}

// Side-mounted lockers are viewed from their own side. Turn the trolley so
// both actual objects face the player along the vehicle rather than overlap in
// depth; park it just ahead of the opening so it cannot hide the drop targets.
export function vinishSideCargoCartPose(T,bed,carBox){const neg=bed.sideSign<0;return {position:new T.Vector3(neg?carBox.min.x-.55:carBox.max.x+.55,0,bed.front+.72),rotation:-Math.PI/2,approach:new T.Vector3(0,0,1.45)};}

// Medical cases load into the left under-bench cabinet. Park behind the
// opened rear doors on that same side; start the transfer beyond their sweep.
export function vinishMedicalCargoCartPose(T,bed,carBox){return {position:new T.Vector3(carBox.min.x-.38,0,bed.route('cargoL')[0].z-.24),rotation:0,approach:new T.Vector3(0,0,-1.45)};}

// Lift the real case clear of the trolley shelf before moving sideways, then
// lower only in the open approach corridor. Reversing this path returns it to
// the trolley without crossing the shelf or an open vehicle door.
export function vinishCargoCartRoute(T,bed,slot,start){const route=bed.route(slot),outer=route[0],high=Math.max(start.y+.30,outer.y+.10);if(bed.medical)return [start.clone(),new T.Vector3(start.x,high,start.z),new T.Vector3(outer.x,high,start.z),new T.Vector3(outer.x,high,outer.z),...route];return [start.clone(),new T.Vector3(start.x,high,start.z),new T.Vector3(start.x,high,outer.z),new T.Vector3(start.x,outer.y,outer.z),...route];}
