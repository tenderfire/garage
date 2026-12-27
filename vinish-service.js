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
const leafModels=new Set(['flatbed-tow-truck','tipper-dump-truck']);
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
 const door=car.getObjectByName(s.tail),door2=s.tail2&&car.getObjectByName(s.tail2),liner=car.getObjectByName(s.liner);
 if(!door||!liner||s.tail2&&!door2)return null;
 const slots={cargoL:new T.Vector3(s.x,s.floor,s.z),cargoR:new T.Vector3(-s.x,s.floor,s.z)};
 // Each slot must be immediately above the actual named cargo floor, even if a
 // future model revision changes size. A source change fails closed.
 const ray=new T.Raycaster();car.updateWorldMatrix(true,true);
 for(const slot of Object.values(slots)){
  ray.set(car.localToWorld(slot.clone().add(new T.Vector3(0,.15,0))),new T.Vector3(0,-1,0));ray.far=.24;
  const h=ray.intersectObject(liner,true)[0];if(!h||Math.abs(car.worldToLocal(h.point.clone()).y-slot.y)>.055)return null;
 }
 door.userData.serviceAxis=s.axis;door.userData.serviceDeg=s.deg;
 if(door2){door2.userData.serviceAxis=s.axis;door2.userData.serviceDeg=s.deg2;}
 car.userData.vinishFrontCargo=!!s.frontAccess;
 car.userData.vinishAccess={tail:s.tail,...s.tail2?{tail2:s.tail2}:{}};
 const spec={van:true,openBed:!!s.openBed,view:s.view,frontAccess:!!s.frontAccess,loadScale:s.scale,slots,x:s.x+.32,front:s.front,rear:s.rear,floor:s.floor,objects:{},vinishRoute:true,clear(){for(const o of Object.values(this.objects)){if(disposePart)disposePart(o);else o.removeFromParent();}this.objects={};},
  // The actual cargo is raised outside the car, passed through the open
  // aperture along its lane, then lowered vertically onto the liner.
  route(slot){const p=this.slots[slot];return[new T.Vector3(p.x,s.pathY,s.rear+(s.frontAccess?.65:-.65)),new T.Vector3(p.x,s.pathY,p.z),p.clone()];},
  slotAt(local){if((s.frontAccess?(local.z>s.rear+.09||local.z<s.front):(local.z<s.rear-.09||local.z>s.front))||Math.abs(local.x)>this.x||local.y<s.floor-.075||local.y>s.floor+.48)return null;return local.x>=0?'cargoL':'cargoR';}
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
