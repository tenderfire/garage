// Named mounting points and measured liner establish an actual bed, not a floating inventory.
const types=['crate','gear','dualspare'];
function box(T,g,w,h,d,x,y,z,c){const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.7,metalness:.08}));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
function cyl(T,g,r,h,x,y,z,c,axis='y'){const o=new T.Mesh(new T.CylinderGeometry(r,r,h,18),new T.MeshStandardMaterial({color:c,roughness:.6,metalness:.35}));if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
function tire(T,g,r,w,x,y,z){const o=new T.Mesh(new T.TorusGeometry(r*.70,r*.30,12,32),new T.MeshStandardMaterial({color:0x262b2c,roughness:.95}));o.rotation.y=Math.PI/2;o.scale.z=w/(r*.60);o.position.set(x,y,z);g.add(o);cyl(T,g,r*.47,w*.68,x,y,z,0x939d9d,'x');for(let i=0;i<6;i++)cyl(T,g,r*.05,w*.73,x,y+Math.cos(i*Math.PI/3)*r*.31,z+Math.sin(i*Math.PI/3)*r*.31,0xc0c6c5,'x')}
export function disposeBedPart(g){g?.removeFromParent();g?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;for(const k of Object.keys(m))if(m[k]?.isTexture)m[k].dispose();m.dispose()}}})}
function cloneWheel(T,source){const g=source.clone(true);g.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();const copy=m=>{const c=m.clone();for(const k of Object.keys(c))if(c[k]?.isTexture)c[k]=c[k].clone();return c};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material)}});return g}
export function cargoObject(T,type,wheel=null,r=.39,w=.27){
 const g=new T.Group();
 if(type==='medical-white'||type==='medical-orange'){const light=type==='medical-white',body=light?0xe3e9e2:0xd68145,trim=light?0xbbc5c6:0x784c35,mark=light?0x3e927a:0xe9efe6;box(T,g,.48,.30,.45,0,.15,0,body);box(T,g,.50,.045,.47,0,.31,0,trim);for(let z of [-.22,.22])for(let x of [-.212,.212])box(T,g,.045,.295,.042,x,.15,z,trim);for(let x of [-.16,.16])box(T,g,.059,.055,.022,x,.23,-.241,trim);box(T,g,.12,.038,.06,0,.36,0,0x444c4d);box(T,g,.034,.125,.006,0,.16,-.228,mark);box(T,g,.12,.037,.006,0,.16,-.229,mark);return g;}
 if(type==='crate'){box(T,g,.48,.36,.48,0,.18,0,0x9b6941);for(let z of [-.249,.249])for(let x of [-.19,.19])box(T,g,.075,.36,.023,x,.18,z,0xc08b55);for(let y of [.04,.17,.30])for(let x of [-.25,.25])box(T,g,.024,.065,.46,x,y,0,0xae7c4c);for(let z of [-.145,.145])box(T,g,.48,.035,.075,0,.378,z,0xc79259);for(let x of [-.18,.18])for(let z of [-.25,.25])cyl(T,g,.014,.028,x,.12,z,0x65594d,'z');}
 if(type==='gear'){box(T,g,.51,.28,.46,0,.14,0,0x4d6353);box(T,g,.53,.065,.48,0,.305,0,0x77836a);for(let s of [-1,1]){box(T,g,.043,.31,.50,s*.18,.155,0,0x333d39);box(T,g,.080,.045,.02,s*.18,.25,-.253,0xaba7a0);}box(T,g,.16,.045,.07,0,.366,0,0x313e39);}
 if(type==='dualspare'){let spread=Math.max(.24,w*.62);for(let x of [-.48,.48])box(T,g,.11,.09,.75,x,.045,0,0x343e40);for(let z of [-.31,.31])box(T,g,1.0,.085,.10,0,.042,z,0x526061);for(let x of [-spread,spread]){if(wheel){let o=cloneWheel(T,wheel);o.position.set(x,r+.085,0);o.rotation.set(0,0,0);g.add(o);}else tire(T,g,r,w,x,r+.085,0);box(T,g,.08,.28,.08,x,.14,-.31,0x526061);box(T,g,.08,.28,.08,x,.14,.31,0x526061);box(T,g,.045,.05,.22,x,r*2+.09,0,0xc29d52);}}
 return g;
}
export function prepareBed(T,car,authoredBay=null){
 // Measured cargo floor and rear opening on an authored vehicle.
 if(authoredBay&&car.getObjectByName('Service_Door_REAR')){
  const {slots:coords,x,front,rear,floor,loadScale=1}=authoredBay;
  const slots=Object.fromEntries(Object.entries(coords).map(([k,p])=>[k,new T.Vector3(...p)]));
  if(slots.cargoL&&slots.cargoR&&[x,front,rear,floor].every(Number.isFinite)&&front>rear&&x>0){
   return {van:true,loadScale,slots,x,front,rear,floor,objects:{},slotAt(local){if(local.z<rear-.09||local.z>front||Math.abs(local.x)>x||local.y<floor-.08||local.y>floor+.6)return null;return local.x>=0?'cargoL':'cargoR';},clear(){for(const o of Object.values(this.objects))disposeBedPart(o);this.objects={}}};
  }
 }

 const uazSlots=['L','R'].map(k=>car.getObjectByName('UAZ_CargoSlot_'+k)),uazFront=car.getObjectByName('UAZ_CargoFront'),uazRear=car.getObjectByName('UAZ_CargoRear'),uazWidth=car.getObjectByName('UAZ_CargoWidth');
 if(uazSlots.every(Boolean)&&uazFront&&uazRear&&uazWidth&&car.getObjectByName('UAZ_CargoLiner')&&car.getObjectByName('Service_Door_REAR_L')&&car.getObjectByName('Service_Door_REAR_R')){
  car.updateWorldMatrix(true,true);const get=o=>car.worldToLocal(o.getWorldPosition(new T.Vector3())),slots={cargoL:get(uazSlots[0]),cargoR:get(uazSlots[1])},floor=slots.cargoL.y,front=get(uazFront).z,rear=get(uazRear).z,x=Math.abs(get(uazWidth).x);
  return {van:true,loadScale:.78,slots,x,front,rear,floor,objects:{},slotAt(local){if(local.z<rear-.09||local.z>front||Math.abs(local.x)>x||local.y<floor-.08||local.y>floor+.6)return null;return local.x>=0?'cargoL':'cargoR';},clear(){for(const o of Object.values(this.objects))disposeBedPart(o);this.objects={}}};
 }

 // The 3-door Niva has a compact rear bay behind its fixed bench: measured
 // carpet 0.678m, seat back z=-1.170m, rear threshold z=-1.755m. Two
 // scale-appropriate boxes, never a full-size pickup crate in this cabin.
 if(car.getObjectByName('Niva_RearBench')&&car.getObjectByName('Niva_Interior_interior_carpet')&&car.getObjectByName('Service_Door_REAR')){
  car.updateWorldMatrix(true,true);const floor=.678,front=-1.20,rear=-1.75,x=.51,mid=-1.475;
  const slots={cargoL:new T.Vector3(.22,floor,mid),cargoR:new T.Vector3(-.22,floor,mid)};
  return {van:true,loadScale:.66,slots,x,front,rear,floor,objects:{},slotAt(local){if(local.z<rear-.09||local.z>front||Math.abs(local.x)>x||local.y<floor-.08||local.y>floor+.6)return null;return local.x>=0?'cargoL':'cargoR';},clear(){for(const o of Object.values(this.objects))disposeBedPart(o);this.objects={}}};
 }

 // The original T6 has a real floor and rear cargo aperture. Reuse the bed
 // loading mechanism, but only two small cargo boxes inside the central floor.
 if(car.getObjectByName('Service_Door_SLIDE_R')&&car.getObjectByName('Service_Door_REAR_L')&&car.getObjectByName('Service_Door_REAR_R')&&car.getObjectByName('Body_Detail_garage_cargo_liner')){
  const floor=.577,front=.275,rear=-2.297,x=.622,mid=-1.82;
  return {van:true,slots:{cargoL:new T.Vector3(.30,floor,mid),cargoR:new T.Vector3(-.30,floor,mid)},x,front,rear,floor,objects:{},slotAt(local){if(local.z<rear-.09||local.z>front||Math.abs(local.x)>x||local.y<floor-.08||local.y>floor+.6)return null;return local.x>=0?'cargoL':'cargoR';},clear(){for(const o of Object.values(this.objects))disposeBedPart(o);this.objects={}}};
 }

 const nodes=['FL','FR','RL','RR'].map(k=>car.getObjectByName('Service_BedMount_'+k));if(nodes.some(n=>!n))return null;car.updateWorldMatrix(true,true);
 const p=nodes.map(n=>car.worldToLocal(n.getWorldPosition(new T.Vector3()))),x=Math.min(Math.abs(p[0].x),Math.abs(p[1].x)),front=Math.max(p[0].z,p[1].z),rear=Math.min(p[2].z,p[3].z),mid=(front+rear)/2;
 const ray=new T.Raycaster(car.localToWorld(new T.Vector3(0,5,mid)),new T.Vector3(0,-1,0)),hit=ray.intersectObject(car,true).find(h=>/bedliner/i.test(h.object.name));if(!hit)return null;const floor=car.worldToLocal(hit.point.clone()).y;
 // Hilux has wheel tubs from |X|≈.55; the previous centre .336 placed cargo through them.
 const hilux=car.getObjectByName('Body_Detail_garage_bedliner')&&car.getObjectByName('Rear_Solid_Axle'),side=hilux?Math.min(x*.41,.265):x*.41,slots={cargoL:new T.Vector3(side,floor,mid),cargoR:new T.Vector3(-side,floor,mid),cargoRack:new T.Vector3(0,floor,front-.45)};
 return {loadScale:hilux?.88:1,slots,x,front,rear,floor,objects:{},slotAt(local){if(local.z<rear-.09||local.z>front+.08||Math.abs(local.x)>x-.03||local.y<floor-.08||local.y>floor+.55)return null;return local.x>=0?'cargoL':'cargoR';},clear(){for(const o of Object.values(this.objects))disposeBedPart(o);this.objects={}}}
}
export const BED_CARGO_TYPES=types;
// A barn door swings rearward. Carry cargo behind its outermost tip before
// crossing laterally; the final straight lane then passes between both leaves.
export function bedTransferZ(T,car,rig){let z=rig.rear-.65;const doors=['Service_Door_REAR_L','Service_Door_REAR_R'].map(n=>car.getObjectByName(n));if(doors.every(Boolean)){car.updateWorldMatrix(true,true);for(const door of doors){const b=new T.Box3().setFromObject(door);for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const back of [b.min.z,b.max.z])z=Math.min(z,car.worldToLocal(new T.Vector3(x,y,back)).z-.36);}}return z;}

export function bedCargoRoute(T,car,rig,slot,start){
 const dst=rig.slots[slot];
 const back=bedTransferZ(T,car,rig);
 const throughY=dst.y+(rig.van?.06:.33);
 const approach=[new T.Vector3(dst.x,throughY,back),new T.Vector3(dst.x,throughY,dst.z),dst.clone()];
 if(!start)return approach;
 const lift=Math.max(start.y+.16,throughY);
 return [start.clone(),new T.Vector3(start.x,lift,start.z),
  new T.Vector3(start.x,lift,back),new T.Vector3(dst.x,lift,back),...approach];
}
