import * as T from 'three';
const axis=new T.Vector3(1,0,0);
const bounds=o=>new T.Box3().setFromObject(o);

// A low, wheeled scissor stand keeps the tyre supported up to the hub.
function tyreStand(parent,width,radius){
 const base=new T.Group(),table=new T.Group(),bars=[];
 const length=Math.max(.40,radius*1.14), span=Math.max(width+.09,.3);
 function beam(group,x,y,z,paint,a,b,c){
  const mesh=new T.Mesh(new T.BoxGeometry(x,y,z),new T.MeshStandardMaterial({color:paint,roughness:.48,metalness:.22}));
  mesh.position.set(a,b,c);mesh.castShadow=true;group.add(mesh);return mesh;
 }
 base.add(table);
 beam(base,span,.055,length,0x354849,0,.063,0);
 beam(table,span,.046,length,0xed9e22,0,-.023,0);
 for(const side of [-1,1]){
  beam(table,span,.035,.05,0x324549,0,.014,side*length*.44);
  for(const sign of [-1,1]){
   const caster=beam(base,.054,.06,.085,0x202c2e,side*(span*.5-.035),.03,sign*length*.34);
   const arm=beam(base,.026,.032,1,0xf2a525,caster.position.x+sign*.012,0,0);
   bars.push({arm,sign});
  }
 }
 parent.add(base);
 return {
  pose(x,z,h){
   base.position.set(x,0,z);table.position.y=Math.max(.14,h);
   const rise=table.position.y-.12,run=length*.8;
   for(const {arm,sign} of bars){
    arm.position.y=.08+rise/2;arm.scale.z=Math.hypot(run,rise);
    arm.rotation.x=sign*Math.atan2(rise,run);
   }
  },
  dispose(){
   base.removeFromParent();
   base.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }
 };
}

function roll(wheel,origin,q,radius){
 const angle=(wheel.position.z-origin.z)/radius;
 wheel.quaternion.copy(q).premultiply(new T.Quaternion().setFromAxisAngle(axis,angle));
}

// Wheel is a free copy under the stationary workshop root. A dragged part
// already arrived at the hub, so it only needs its final seating movement.
export async function transferTyre({wheel,hub,side,parkingZ,dragged,anim}){
 const start=wheel.position.clone(),box=bounds(wheel),size=box.getSize(new T.Vector3());
 const radius=size.y/2,bottom=start.y-box.min.y,reach=Math.max(.50,size.x+.18);
 const edge=hub.clone();edge.x+=side*reach;
 const stand=tyreStand(wheel.parent,size.x,radius);
 const foot=edge.clone();foot.y=bottom+.14;
 const move=async (to,ms)=>{
  const from=wheel.position.clone();
  if(from.distanceTo(to)<.001)return;
  await anim(ms,p=>{
   wheel.position.lerpVectors(from,to,p);
   const {x,y,z}=wheel.position;stand.pose(x,z,y-bottom);
  });
 };
 try{
  if(parkingZ!==undefined){
   await anim(190,p=>stand.pose(edge.x,edge.z,.14+(hub.y-bottom-.14)*p));
   await move(edge,285);
   await move(foot,320);
   const q=wheel.quaternion.clone();
   await anim(365,p=>{
    wheel.position.z=foot.z+(parkingZ-foot.z)*p;
    wheel.position.y=bottom+.14*(1-Math.min(1,p*2));
    roll(wheel,foot,q,radius);
   });
  }else if(!dragged){
   const lane=start.clone();lane.y=foot.y;
   lane.x=side*Math.max(side*start.x+size.x+.16,side*edge.x);
   if(Math.abs(start.y-bottom)<.04){
    // Reusing the removed wheel: roll back to the stand along the floor.
    lane.x=start.x;
   }
   await move(lane,225);
   const q=wheel.quaternion.clone();
   await anim(380,p=>{
    // Finish rolling in the clear lane before crossing towards the axle.
    wheel.position.copy(lane);
    wheel.position.z=lane.z+(foot.z-lane.z)*p;
    const {x,y,z}=wheel.position;stand.pose(x,z,y-bottom);
    roll(wheel,lane,q,radius);
   });
   await move(foot,220);
   await move(edge,320);
   await move(hub,280);
  }else await move(hub,220);
  if(parkingZ===undefined)await anim(190,p=>stand.pose(hub.x+side*reach*p,hub.z,.14+(hub.y-bottom-.14)*(1-p)));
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
