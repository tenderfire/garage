import * as T from 'three';
const axis=new T.Vector3(1,0,0);
const bounds=o=>new T.Box3().setFromObject(o);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// Short, monotone circular-style fillets. Never overshoot a clearance
// waypoint: each quadratic arc lies within the triangle of the cut corner.
// Arc-length sampling prevents the tyre stopping at every intermediate point.
export function roundedTyrePath(points,radius=.20){
 const p=points.filter((q,i)=>i===0||q.distanceTo(points[i-1])>1e-6);
 if(!p.length)throw new Error('empty tyre path');
 const samples=[p[0].clone()],lengths=[0];
 const add=q=>{const d=q.distanceTo(samples.at(-1));if(d>1e-8){samples.push(q);lengths.push(lengths.at(-1)+d);}};
 for(let i=1;i<p.length-1;i++){
  const b=p[i],incoming=p[i-1].clone().sub(b),outgoing=p[i+1].clone().sub(b);
  const cut=Math.min(radius,incoming.length()*.33,outgoing.length()*.33);
  if(cut<.001||incoming.clone().normalize().dot(outgoing.clone().normalize())<-.999){add(b.clone());continue;}
  const a=b.clone().addScaledVector(incoming.normalize(),cut),c=b.clone().addScaledVector(outgoing.normalize(),cut);
  add(a);
  for(let j=1;j<=16;j++){const t=j/16,s=1-t;add(a.clone().multiplyScalar(s*s).addScaledVector(b,2*s*t).addScaledVector(c,t*t));}
 }
 if(p.length>1)add(p.at(-1).clone());
 const length=lengths.at(-1);
 return {length,pointAt(f,out=new T.Vector3()){
  if(length===0)return out.copy(samples[0]);
  const d=clamp(f,0,1)*length;
  let lo=0,hi=lengths.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(lengths[m]<=d)lo=m;else hi=m;}
  return out.lerpVectors(samples[lo],samples[hi],(d-lengths[lo])/(lengths[hi]-lengths[lo]));
 },samples,lengths};
}

// A tyre dolly stands *outboard* of the wheel, never under the sill.
// Two cradle rollers contact the curved lower tread above the floor; the gap
// between them lets a tyre touch the floor with the dolly still supporting
// its sides. A real scissor linkage raises the cradle and a telescoping
// cantilever moves it to/from the axle. No wheel is balanced in mid-air.
function tyreStand(parent,width,radius,side){
 const base=new T.Group(),table=new T.Group(),arms=[],casters=[],beams=[];
 const span=Math.max(.34,width*.56+.10),length=Math.max(.43,radius*1.32),zRoll=radius*.53,rollerR=Math.min(.035,radius*.07);
 const bridgeOffset=width*.5+.28;
 const paint=new T.MeshStandardMaterial({color:0xeaa22f,roughness:.38,metalness:.45}),steel=new T.MeshStandardMaterial({color:0x6a7d83,roughness:.42,metalness:.72}),dark=new T.MeshStandardMaterial({color:0x24343b,roughness:.58,metalness:.35}),silver=new T.MeshStandardMaterial({color:0xb9c7cd,roughness:.30,metalness:.72}),black=new T.MeshStandardMaterial({color:0x24292c,roughness:.88,metalness:.05});
 function mesh(group,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;group.add(o);return o;}
 const beam=(group,x,y,z,m,a,b,c)=>mesh(group,new T.BoxGeometry(x,y,z),m,a,b,c);
 const pin=(group,r,w,x,y,z,m=silver)=>{const o=mesh(group,new T.CylinderGeometry(r,r,w,12),m,x,y,z);o.rotation.z=Math.PI/2;return o;};
 base.name='Tyre support dolly';
 base.add(table);table.name='Adjustable twin-roller cradle';
 // Open frame leaves the inboard side of the wheel clear; the dolly is
 // counterweighted toward the mechanic. Round casters actually rotate.
 for(const x of [-span*.5,span*.5])beam(base,.045,.055,length,dark,x,.093,0);
 for(const z of [-length*.45,length*.45])beam(base,span,.052,.055,steel,0,.09,z);
 beam(base,span*.66,.075,length*.54,paint,side*.026,.107,0);
 for(const x of [-span*.45,span*.45])for(const z of [-length*.40,length*.40]){
  const swivel=new T.Group(),axle=new T.Group();swivel.position.set(x,.06,z);base.add(swivel);swivel.add(axle);
  const casterR=.05;
  pin(axle,casterR,.045,0,0,0,black);pin(axle,.024,.049,0,0,0,silver);
  for(const s of [-1,1])beam(swivel,.012,.066,.062,steel,s*.031,.026,0);
  casters.push({swivel,axle,r:casterR});
 }
 const rise=radius-Math.sqrt(Math.max(0,radius*radius-zRoll*zRoll));
 const rollerY=rise-rollerR;
 const rollerWidth=Math.max(.07,width*.58);
 // Flat guide rails are outboard, cradle is below the wheel, and actual
 // rollers (not a solid slab) touch it on its outer tread.
 for(const z of [-zRoll,zRoll]){
  const x=-side*bridgeOffset+side*width*.20;
  pin(table,rollerR,rollerWidth,x,rollerY,z,dark);
  for(const s of [-1,1])pin(table,rollerR*.45,.022,x+s*rollerWidth*.51,rollerY,z);
  const cantilever=beam(table,Math.abs(x)+.08,.018,.046,steel,x*.5,Math.max(.011,rollerY-.015),z);
  beams.push(cantilever);
 }
 beam(table,span,.026,.065,paint,0,Math.max(.014,rollerY-.018),0);
 const link=(x,sign)=>{
  const o=mesh(base,new T.BoxGeometry(.028,.034,1),paint,x,0,0);
  arms.push({o,x,sign});
 };
 for(const x of [-span*.32,span*.32]){link(x,-1);link(x,1);}
 for(const z of [-length*.29,length*.29])pin(base,.016,span*.72,0,.135,z);
 const mast=beam(base,.065,.08,.066,steel,0,.16,0);
 const rail=beam(table,.085,.045,.13,steel,0,0,0);
 let last=null,spin=0;
 parent.add(base);
 function pose(x,z,h){
  const next=new T.Vector3(x+side*bridgeOffset,0,z);
  if(last){const dx=next.x-last.x,dz=next.z-last.z,dist=Math.hypot(dx,dz);if(dist>1e-5){spin+=dist;const yaw=Math.atan2(dx,dz);for(const c of casters){c.swivel.rotation.y=yaw;c.axle.rotation.x=spin/c.r;}}}
  last=next; base.position.copy(next);
  table.position.y=Math.max(0,h);
  const y0=.125,y1=Math.max(.025,h+rollerY-.02),run=length*.54;
  for(const {o,x,sign} of arms){
   const a=new T.Vector3(x,y0,sign*run/2),b=new T.Vector3(x,y1,-sign*run/2),d=b.clone().sub(a);
   o.position.copy(a).lerp(b,.5);o.scale.z=d.length();o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());
  }
  mast.position.y=(y0+y1)*.5;mast.scale.y=Math.max(.1,Math.abs(y1-y0)/.08);
  rail.position.y=Math.max(.024,rollerY-.014);
 }
 return {pose,visible(value){base.visible=value;},dispose(){base.removeFromParent();base.traverse(o=>{if(o.isMesh)o.geometry.dispose();});for(const m of [paint,steel,dark,silver,black])m.dispose();}};
}

function roll(wheel,origin,q,radius){
 const angle=(wheel.position.z-origin.z)/radius;
 wheel.quaternion.copy(q).premultiply(new T.Quaternion().setFromAxisAngle(axis,angle));
}

// Pure geometric waypoints are also used by the fleet clearance check. The
// axle release/seating is axial and straight, with an extra rounding reserve
// beyond the entire stock body envelope. Vertical/Z movement starts only
// after the inner tread has cleared the vehicle.
export function tyreLane({hub,start,size,side,bottom,outer,parkingZ}){
 const half=size.x*.5,body=Number.isFinite(outer)?outer:side*hub.x+half;
 const edge=hub.clone();
 edge.x=side*Math.max(side*hub.x+Math.max(.50,size.x+.18),body+half+.37);
 const floor=edge.clone();floor.y=bottom;
 if(parkingZ!==undefined){
  const park=floor.clone();park.z=parkingZ;
  const dir=Math.sign(parkingZ-hub.z),d=Math.abs(parkingZ-hub.z);
  const touchdown=floor.clone();touchdown.z+=dir*Math.min(.39,d*.54);
  return {edge,floor,touchdown,park};
 }
 const lane=start.clone();
 lane.x=side*Math.max(side*start.x+size.x+.16,side*edge.x);
 if(Math.abs(start.y-bottom)<.04)lane.x=start.x;
 const low=lane.clone();low.y=bottom+.025;
 const foot=edge.clone();foot.y=bottom+.075;
 return {edge,floor,lane,low,foot};
}

// Wheel is an actual copy under the stationary workshop root. The same dolly
// supports an entire curved transfer; a removed tyre rolls on its tread only
// after touching the floor. No axis-aligned stop-and-go jumps between phases.
export async function transferTyre({wheel,hub,side,parkingZ,dragged,anim,outer,rack,releaseRack}){
 const start=wheel.position.clone(),box=bounds(wheel),size=box.getSize(new T.Vector3());
 const radius=Math.max(.035,size.y/2),bottom=start.y-box.min.y;
 const {edge,touchdown,park,lane,low,foot}=tyreLane({hub,start,size,side,bottom,outer,parkingZ});
 const stand=tyreStand(wheel.parent,size.x,radius,side);
 const pose=(p,h=p.y-bottom)=>stand.pose(p.x,p.z,h);
 const motion=async(points,rollOnFloor=false,round=.20,min=170,max=1250,followStand=true)=>{
  const path=roundedTyrePath(points,round);
  if(path.length<.001)return;
  const start=wheel.position.clone(),q0=wheel.quaternion.clone(),v=new T.Vector3(),ms=clamp(path.length*670,min,max);
  await anim(ms,p=>{
   path.pointAt(p,v);wheel.position.copy(v);
   if(rollOnFloor)roll(wheel,start,q0,radius);
   else if(followStand)pose(v);
  });
 };
 const driveStand=async(a,b,ha,hb,ms=340)=>{
  const p=new T.Vector3();
  await anim(ms,t=>{p.lerpVectors(a,b,t);stand.pose(p.x,p.z,ha+(hb-ha)*t);});
 };
 try{
  if(parkingZ!==undefined){
   // Approach with the cradle lowered, then contact the tyre before the
   // axial extraction. Turn down and aft only in the reserved outer lane.
   pose(edge,0);await driveStand(edge,hub,0,hub.y-bottom,330);
   await motion([start,edge,touchdown],false,.20,420,1500);
   const out=touchdown.clone().add(new T.Vector3(side*(size.x+.20),0,0));
   await driveStand(touchdown,out,0,0,210);stand.visible(false);
   await motion([touchdown,park],true,0,210,620);
  }else if(!dragged){
   const onFloor=Math.abs(start.y-bottom)<.04;
   if(onFloor){
    const outward=start.clone().add(new T.Vector3(side*(size.x+.16),0,0));
    pose(outward,0);await driveStand(outward,start,0,0,260);
    // Keep the old tyre carried rather than sliding sideways on the floor.
    const liftStart=start.clone();liftStart.y=bottom+.075;
    await motion([start,liftStart,foot,edge,hub],false,.16,560,1700);
   }else{
    // Exit the actual stock cradle along its axle first, then move along the
    // outside aisle. The dolly waits just beyond the shelf, not through it.
    const receiving=lane.clone();receiving.y=start.y;
    // Extract beyond the actual outer rail before the rack rolls away. Only
    // then cross the aisle, never through a shelf or an adjacent tyre.
    if(rack&&!rack.isEmpty())receiving.x=side*Math.max(side*receiving.x,(side<0?-rack.min.x:rack.max.x)+(side<0?box.max.x-start.x:start.x-box.min.x)+.28);
    pose(receiving,start.y-bottom);await motion([start,receiving],false,0,210,520,false);
    if(releaseRack)await releaseRack();
    const approach=edge.clone();approach.x+=side*.22;
    approach.y=hub.y;approach.z=hub.z;
    const lowApproach=approach.clone();lowApproach.y=bottom+.075;
    const receivingLow=receiving.clone();receivingLow.y=low.y;
    await motion([receiving,receivingLow,lowApproach,approach,edge,hub],false,.18,550,2000);
   }
   const out=edge.clone();
   await driveStand(hub,out,hub.y-bottom,0,290);
  }else {
   stand.visible(false);await motion([start,hub],false,0,160,520);
  }
  // Do not accumulate roundoff or leave a gap at the hub.
  wheel.position.copy(parkingZ===undefined?hub:park);
 }finally{stand.dispose();}
}

// Keep both shelves fixed. Only the tyres change when browsing.
export async function swapTyres(rack,next,anim,dispose){
 const old=[...rack.tools].filter(([key])=>key.startsWith('wheel:'));
 function fade(objects){
  const materials=new Map();
  for(const [,o] of objects)o.traverse(mesh=>{
   if(!mesh.isMesh)return;
   for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
    if(materials.has(m))continue;
    materials.set(m,[m.opacity,m.transparent,m.depthWrite]);
    m.transparent=true;m.depthWrite=false;
   }
  });
  return value=>{
   for(const [m,[opacity,transparent,depth]] of materials){
    m.opacity=value*opacity;
    if(value===1){m.transparent=transparent;m.depthWrite=depth;}
   }
  };
 }
 const out=fade(old);
 await anim(95,p=>out(1-p));
 for(const [key,o] of old){rack.tools.delete(key);dispose(o);}
 rack.stock(next);
 const incoming=fade(next);
 incoming(0);
 await anim(105,incoming);
}

// Clear the viewport before disposing of the cart or a replaced tyre.
export function exitDistance(group,dir,camera){
 const {min,max}=bounds(group),p=new T.Vector3();
 for(let d=1;d<=14;d+=.25){
  let left=Infinity,right=-Infinity;
  for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
   p.set(x,y,z+dir*d).project(camera);
   left=Math.min(left,p.x);right=Math.max(right,p.x);
  }
  if(left>1||right< -1)return d;
 }
 return 4;
}

export async function rollAway(wheel,dir,camera,anim){
 const start=wheel.position.clone(),q=wheel.quaternion.clone();
 const radius=bounds(wheel).getSize(new T.Vector3()).y/2;
 const distance=dir*exitDistance(wheel,dir,camera);
 await anim(490,p=>{
  wheel.position.z=start.z+distance*p;
  roll(wheel,start,q,radius);
 });
}
