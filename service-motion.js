// Length-parametrised, tangent-continuous transfer paths. Seats, hinge
// apertures and narrow extraction lanes remain exact. Only free-air corners
// may be filleted; caller supplies lock/round policy for the real mechanism.
export function servicePath(T,points,{radius=.18,round=()=>true}={}){
 const items=points.map((p,i)=>({p:p.clone(),i})).filter(({p},i)=>!i||p.distanceToSquared(points[i-1])>1e-9);
 const pts=items.map(v=>v.p);
 const segments=[];
 const add=(a,b,c=null)=>{
  if(a.distanceToSquared(b)<1e-10&&!c)return;
  const curve=c?new T.QuadraticBezierCurve3(a,c,b):new T.LineCurve3(a,b);
  curve.arcLengthDivisions=24;
  const length=curve.getLength();
  if(length>1e-7)segments.push({curve,length});
 };
 if(!pts.length)return {length:0,point:()=>new T.Vector3(),segments};
 let last=pts[0];
 for(let i=1;i<pts.length-1;i++){
  const a=pts[i-1],b=pts[i],c=pts[i+1],u=a.clone().sub(b),v=c.clone().sub(b);
  const d=Math.min(radius,u.length()*.33,v.length()*.33);
  const theta=u.clone().normalize().dot(v.clone().normalize());
  if(d<.004||theta<-.999||theta>.985||!round(b,items[i].i,d)){add(last,b);last=b;continue;}
  const entry=b.clone().addScaledVector(u.normalize(),d),exit=b.clone().addScaledVector(v.normalize(),d);
  add(last,entry);add(entry,exit,b);last=exit;
 }
 if(pts.length>1)add(last,pts.at(-1));
 const length=segments.reduce((s,x)=>s+x.length,0);
 return {length,segments,point(t){
  let d=Math.max(0,Math.min(1,t))*length;
  for(const {length:l,curve} of segments){if(d<=l)return curve.getPointAt(Math.max(0,Math.min(1,d/l)));d-=l;}
  return pts.at(-1).clone();
 }};
}
// Pose in the coordinate frame supplied by the caller (world or car-local).
// The path is sampled by travelled length; never globally lerp first/last.
// Keep orientation change in the explicitly approved free-air span.
export async function carryService(T,{points,anim,pose,radius=.18,round=()=>true,q0=null,q1=q0,rotate=[0,1],speed=550,min=200,max=2400}){
 const route=servicePath(T,points,{radius,round});
 const angle=q0&&q1?q0.angleTo(q1):0;
 if(route.length<.004&&angle<.01){pose(points.at(-1).clone(),q1,1,route.length);return route.length;}
 const ms=T.MathUtils.clamp(Math.max(route.length*speed,angle*180),min,max);
 await anim(ms,t=>{
  const u=rotate[1]>rotate[0]?T.MathUtils.clamp((t-rotate[0])/(rotate[1]-rotate[0]),0,1):+(t>=rotate[1]);
  const q=q0&&q1?new T.Quaternion().slerpQuaternions(q0,q1,u*u*(3-2*u)):q1;
  pose(route.point(t),q,t,route.length*t);
 });
 return route.length;
}
// Tight paths may have exact clearance stops. Break at locked corners rather
// than slicing through an engine bay or a roof, and blend each free leg.
export async function serviceCarryWaypoints(T,{points,anim,pose,round=()=>true,radius=.18,speed=550,min=170,max=2400}){
 if(points.length<2)return 0;
 let start=0,total=0;
 for(let i=1;i<points.length;i++){
  const locks=i===points.length-1||!round(points[i].p,i);
  if(!locks)continue;
  const group=points.slice(start,i+1);
  // Keep quaternion changes separately keyed to waypoints when requested.
  const src=group[0].q||null,dst=group.at(-1).q||src;
  const travelled=await carryService(T,{points:group.map(v=>v.p),anim,pose:(p,q,t,d)=>pose(p,q,t,total+d),radius,round:(p,j)=>round(p,start+j),q0:src,q1:dst,speed,min,max});
  total+=travelled;start=i;
 }
 return total;
}
