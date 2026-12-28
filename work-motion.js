// Compound transfers keep the original clearance planes and axial contact.
// An arc-length curve distributes motion across the whole operation; there is
// no stop at an arbitrary waypoint. Curved segments meet straight contacts
// tangentially so a hand-carried object doesn't snap to a new heading.
export const transferEase=p=>p*p*p*(p*(6*p-15)+10);
const line=(T,path,a,b)=>{if(a.distanceToSquared(b)>1e-12)path.add(new T.LineCurve3(a.clone(),b.clone()));};
const cubic=(T,path,a,c,d,b)=>path.add(new T.CubicBezierCurve3(a.clone(),c.clone(),d.clone(),b.clone()));
export function axialTransfer(T,socket,edge,rest,guide=null){
 const path=new T.CurvePath(),d=edge.clone().sub(socket).normalize(),l=rest.distanceTo(edge);
 line(T,path,socket,edge);
 if(l>1e-6){
  const c=edge.clone().addScaledVector(d,Math.min(.18,l*.3));
  const g=guide?guide.clone():rest.clone().lerp(edge,.22).add(new T.Vector3(0,Math.min(.14,l*.22),0));
  cubic(T,path,edge,c,g,rest);
 }
 return path;
}
export function liftedTransfer(T,start,end,safeY,bulge=.12){
 const path=new T.CurvePath(),a=start.clone(),b=end.clone(),up=new T.Vector3(0,1,0);
 a.y=b.y=Math.max(safeY,start.y,end.y);
 line(T,path,start,a);
 if(a.distanceToSquared(b)>1e-12)cubic(T,path,a,a.clone().addScaledVector(up,bulge),b.clone().addScaledVector(up,bulge),b);
 line(T,path,b,end);
 return path;
}
export function equipmentTransfer(T,outer,edge,dest,roof){
 const path=new T.CurvePath();
 if(roof){
  // Remain above the measured obstacle plane until directly above the mount.
  const span=outer.distanceTo(edge),c=outer.clone().lerp(edge,.6);
  const d=edge.clone().add(new T.Vector3(0,Math.min(.20,span*.18),0));
  cubic(T,path,outer,c,d,edge);
  line(T,path,edge,dest);
 }else line(T,path,outer,dest);
 return path;
}
export function wheelWithdrawal(T,start,edge,rest){
 const path=new T.CurvePath(),pre=rest.clone(),ground=rest.clone().sub(edge);
 pre.z-=ground.z*.26;
 const a=edge.clone().addScaledVector(edge.clone().sub(start).normalize(),.12);
 const b=pre.clone();b.z-=ground.z*.20;
 line(T,path,start,edge);cubic(T,path,edge,a,b,pre);
 const airborne=path.getLength();
 line(T,path,pre,rest);
 return {path,airborne,groundStart:pre.z};
}
export function wheelInsertion(T,start,edge,dest){
 const path=new T.CurvePath(),outside=edge.clone().sub(dest).normalize();
 // Keep the tyre outside the hub's axial clearance until the center aligns.
 const c=start.clone().addScaledVector(outside,.10);
 c.y=Math.max(start.y,edge.y+.18);
 const d=edge.clone().addScaledVector(outside,.20);
 cubic(T,path,start,c,d,edge);line(T,path,edge,dest);
 return path;
}
