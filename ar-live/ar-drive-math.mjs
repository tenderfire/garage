export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const LIMIT=3.10; // rear-axle coordinate envelope; not table-edge detection
export const inside=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.hypot(p.x,p.z)<=LIMIT;
export function wheelKinematics(k,x,z,ds,radius){
  const u=1-k*x,v=k*z;
  return {steer:Math.atan2(v,u),roll:ds*Math.hypot(u,v)/radius};
}
export function advance(p,ds,k){
  let a=p.yaw,b=a+k*ds;
  return {x:p.x+(Math.abs(k)<1e-8?Math.sin(a)*ds:(Math.cos(a)-Math.cos(b))/k),
          z:p.z+(Math.abs(k)<1e-8?Math.cos(a)*ds:(Math.sin(b)-Math.sin(a))/k),yaw:wrap(b)};
}
export class Driver {
  constructor({wheelbase,track,radius,rearZ=-.045,zone=null,maxSteerDegrees=33,maxCurvature=null,speedFactor=1}){
    this.zone=zone;this.L=wheelbase;this.W=track;this.radius=radius;
    const steer=clamp(Number.isFinite(maxSteerDegrees)?maxSteerDegrees:33,8,45)*Math.PI/180;
    this.maxK=Math.tan(steer)/(wheelbase+track/2*Math.tan(steer));
    if(Number.isFinite(maxCurvature)&&maxCurvature>0)this.maxK=Math.min(this.maxK,maxCurvature);
    this.speedFactor=clamp(speedFactor,.25,1.3);
    this.state={x:0,z:rearZ,yaw:0};this.speed=0;this.k=0;this.path=[];this.reason='';this.approx=false;
  }
  stop(reason=''){this.path=[];this.speed=0;this.k=0;this.reason=reason;}
  route(points){
    const plan=planIntent(this.state,points,this.maxK,this.zone);
    if(!plan.segments.length)return false;
    this.path=plan.segments.map(p=>({...p,remaining:Math.abs(p.ds)}));this.approx=plan.approx;this.endpointPartial=!!plan.goal&&dist(plan.end,plan.goal)>.025;this.lastRejection='';
    this.speed=0;this.reason='';return true;
  }
  step(dt){
    dt=clamp(dt,0,.045);
    const zero={ds:0,k:this.k};
    if(!this.path.length||!dt)return zero;
    const seg=this.path[0],desired=seg.k,delta=desired-this.k;
    // At a curvature discontinuity, stop and steer the actual front wheels;
    // no lateral sliding, teleporting or instant heading correction.
    if(Math.abs(delta)>1e-5){
      this.k+=clamp(delta,-22*dt,22*dt);
      if(Math.abs(desired-this.k)<1e-5)this.k=desired;
      return {ds:0,k:this.k};
    }
    const maxSpeed=.18*this.speedFactor/(1+.40*Math.abs(desired)),v=Math.min(maxSpeed,Math.sqrt(2*.30*seg.remaining));
    this.speed+=clamp(v-this.speed,-.30*dt,.25*dt);
    const amount=Math.min(seg.remaining,Math.max(.0001,this.speed*dt)),ds=Math.sign(seg.ds)*amount;
    const n=this.zone?this.zone.advanceSegment(this.state,ds,desired):advance(this.state,ds,desired);
    if(!n||(!this.zone&&!inside(n))){this.lastRejection=this.zone?.rejection||'outside';this.stop('limit');return {ds:0,k:0}}
    this.state=n;seg.remaining-=amount;
    if(seg.remaining<1e-7){this.path.shift();this.speed=0;if(!this.path.length)this.reason=this.endpointPartial?'partial':'done';}
    return {ds,k:desired};
  }
}

// Route target boundary; a small margin to the rear-axle safety limit allows steering.
export const TARGET_LIMIT=.75;
export const MAX_ROUTE=10;
export function clipTarget(p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return null;
  const r=Math.hypot(p.x,p.z);
  return r>TARGET_LIMIT?{x:p.x*TARGET_LIMIT/r,z:p.z*TARGET_LIMIT/r,clipped:true}:{x:p.x,z:p.z,clipped:false};
}
export class RouteDraft{
  constructor(start,zone=null){this.zone=zone;this.start={x:start.x,z:start.z};this.points=[];this.length=0;this.clipped=false;this.full=false;}
  add(raw,{final=false}={}){
    const p=this.zone?this.zone.clip(raw):clipTarget(raw);if(!p)return 'surface';
    this.clipped=p.clipped;
    const prev=this.points.at(-1)||this.start,d=dist(p,prev),spacing=final?.006:.018;
    if(d<spacing&&this.points.length)return p.clipped?'edge':'ok';
    if(this.length+d>MAX_ROUTE||this.points.length>=384){
      const left=MAX_ROUTE-this.length;
      if(left>.008&&d>0&&this.points.length<384){this.points.push({x:prev.x+(p.x-prev.x)*left/d,z:prev.z+(p.z-prev.z)*left/d});this.length=MAX_ROUTE;}
      this.full=true;return 'full';
    }
    this.length+=d;this.points.push({x:p.x,z:p.z});
    return p.clipped?'edge':'ok';
  }
}
const tau=2*Math.PI,mod=a=>(a%tau+tau)%tau;
// The guaranteed inscribed circle of the original 64-sided play zone.
// Scanning only expands its convex hull, so this inner fast path stays exact.
const BASE_INRADIUS=TARGET_LIMIT*Math.cos(Math.PI/64);
// Tangent connector for a point tapped beside/behind the car. All sampled points
// fit the same drive envelope. Choose shortest forward/reverse path without rotation in place.
export function pointConnector(s,goal,maxK,zone=null){
  const allowed=p=>zone?zone.contains(p,.025):inside(p);
  if(!allowed(goal)||dist(s,goal)<.008)return [];
  const R=1.38/maxK,candidates=[];
  for(const direction of [1,-1]){
    const h=s.yaw+(direction<0?Math.PI:0);
    const fx=Math.sin(h),fz=Math.cos(h),dx=goal.x-s.x,dz=goal.z-s.z;
    if(Math.abs(dx*fz-dz*fx)<.004&&dx*fx+dz*fz>0)candidates.push({points:[goal],distance:dist(s,goal)+(direction<0?.03:0)});
    for(const turn of [-1,1]){
      const cx=s.x+turn*R*fz,cz=s.z-turn*R*fx;
      const vx=goal.x-cx,vz=goal.z-cz,d=Math.hypot(vx,vz);
      if(d<R+.001)continue;
      const ux=vx/d,uz=vz/d,c=R/d,q=Math.sqrt(1-c*c);
      for(const side of [-1,1]){
        const tx=cx+R*(ux*c-uz*q*side),tz=cz+R*(uz*c+ux*q*side);
        const th0=Math.atan2(s.z-cz,s.x-cx),th=Math.atan2(tz-cz,tx-cx);
        const along=mod(turn*(th0-th));
        if(along>Math.PI*1.35)continue;
        if((goal.x-tx)*turn*Math.sin(th)+(goal.z-tz)*(-turn)*Math.cos(th)<0)continue;
        const points=[];const count=Math.max(1,Math.ceil(along*R/.018));
        for(let i=1;i<=count;i++){const a=th0-turn*along*i/count;points.push({x:cx+R*Math.cos(a),z:cz+R*Math.sin(a)});}
        points.push(goal);
        if(points.every(allowed))candidates.push({points,distance:along*R+Math.hypot(goal.x-tx,goal.z-tz)+(direction<0?.03:0)});
      }
    }
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  return candidates[0]?.points||[];
}

const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
function hull(points){
 const sorted=[...points].sort((a,b)=>a.x-b.x||a.z-b.z),a=[],b=[];
 for(const p of sorted){while(a.length>=2&&cross(a.at(-2),a.at(-1),p)<=1e-8)a.pop();a.push(p);}
 for(const p of [...sorted].reverse()){while(b.length>=2&&cross(b.at(-2),b.at(-1),p)<=1e-8)b.pop();b.push(p);}
 a.pop();b.pop();return [...a,...b];
}
export class ScannedZone{
 constructor(){
  this.base=Array.from({length:64},(_,i)=>({x:TARGET_LIMIT*Math.cos(i*tau/64),z:TARGET_LIMIT*Math.sin(i*tau/64)}));
  this.samples=[];this.boundary=hull(this.base);this.revision=0;this.centerOffset={x:0,z:0};this.footprint=[];this.trailer=null;this.refreshEdges();
 }
 refreshEdges(){
  this.edges=this.boundary.map((a,i)=>{const b=this.boundary[(i+1)%this.boundary.length],d=dist(a,b),x=-(b.z-a.z)/d,z=(b.x-a.x)/d;return {x,z,c:x*a.x+z*a.z};});
 }
 contains(p,margin=0){
  if(!inside(p))return false;
  const r=BASE_INRADIUS+margin-1e-8;
  if(r>0&&p.x*p.x+p.z*p.z<=r*r)return true;
  return this.edges.every(e=>e.x*p.x+e.z*p.z>=e.c-margin-1e-8);
 }
 center(p,offset=this.centerOffset){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return {x:p.x-c*offset.x-s*offset.z,z:p.z+s*offset.x-c*offset.z};
 }
 allowsSegment(start,ds,k){return !!this.advanceSegment(start,ds,k);}
 advanceSegment(start,ds,k,{planning=false}={}){
  this.rejection='';
  const end=advance(start,ds,k),off=this.centerOffset;
  // Convex halfspaces: exact extrema of each circular arc, including the
  // rendered car center (which is offset from the kinematic rear axle).
  // Straight motion is convex and only needs the endpoints.
  const offsets=[{x:0,z:0},off,...this.footprint];
  const a=start.yaw,b=a+k*ds,lo=Math.min(a,b),span=Math.abs(b-a);
  for(const o of offsets){
   if(!this.contains(this.center(start,o))||!this.contains(this.center(end,o))){this.rejection='body';return null;}
   if(Math.abs(k)<1e-8)continue;
   const cx=start.x+Math.cos(a)/k,cz=start.z-Math.sin(a)/k;
   // The whole footprint point's circular sweep fits in the guaranteed
   // inscribed circle: no edge-by-edge trigonometry is needed.
   if(Math.hypot(cx,cz)+Math.hypot(1/k+o.x,o.z)<=BASE_INRADIUS-1e-8)continue;
   for(const e of this.edges){
    const c=e.x*cx+e.z*cz,A=-e.x/k-e.x*o.x-e.z*o.z,B=e.z/k-e.x*o.z+e.z*o.x;
    const minAngle=Math.atan2(B,A)+Math.PI;
    if(mod(minAngle-lo)<=span+1e-10&&c-Math.hypot(A,B)<e.c-1e-8){this.rejection='body arc';return null;}
   }
  }
  if(!this.trailer)return end;
  // The actual hitch has velocity along AND across the towing vehicle.
  // With the trailer's axle constrained to roll along its own heading, the
  // no-slip differential equation is exact. Fourth-order integration keeps
  // candidate planning and variable render-frame steps in agreement even
  // during unstable reversing, where midpoint error can grow rapidly.
  const spec=this.trailer,steps=Math.max(1,Math.ceil(Math.abs(ds)/Math.min(.004,spec.length*.055))),h=ds/steps;
  let theta=start.trailerYaw??start.yaw,travel=start.trailerTravel||0;
  const hitch=p=>this.center(p,{x:-spec.hitchX,z:-spec.hitchZ});
  const u=1-k*spec.hitchX,v=k*spec.hitchZ;
  const rate=(heading,angle)=>{
   const delta=heading-angle,s=Math.sin(delta),c=Math.cos(delta);
   return {angle:(u*s+v*c)/spec.length,distance:u*c-v*s};
  };
  // Preserve a small real safety reserve during planning; the final frame
  // loop may use a different numerical partition. Existing near-edge poses
  // may drive back inward rather than becoming trapped by the reserve.
  const initialAngle=Math.abs(wrap(theta-start.yaw));
  const angleLimit=planning?Math.min(spec.maxAngle,Math.max(spec.maxAngle-.04,initialAngle+.0001)):spec.maxAngle;
  const initialHitch=hitch(start),initialC=Math.cos(theta),initialS=Math.sin(theta);
  const margin=planning&&spec.corners.every(p=>this.contains({x:initialHitch.x+initialC*p.x+initialS*p.z,z:initialHitch.z-initialS*p.x+initialC*p.z},-.0015))?-.0015:0;
  for(let i=0;i<steps;i++){
   const yaw=start.yaw+k*h*i,midYaw=yaw+k*h/2,endYaw=yaw+k*h;
   const a=rate(yaw,theta),b=rate(midYaw,theta+h*a.angle/2),c=rate(midYaw,theta+h*b.angle/2),d=rate(endYaw,theta+h*c.angle);
   theta=wrap(theta+h*(a.angle+2*b.angle+2*c.angle+d.angle)/6);
   travel+=h*(a.distance+2*b.distance+2*c.distance+d.distance)/6;
   const next=advance(start,h*(i+1),k),j=hitch(next),angle=Math.abs(wrap(theta-next.yaw));
   if(angle>angleLimit+1e-10){this.rejection='trailer articulation';return null;}
   const C=Math.cos(theta),S=Math.sin(theta);
   for(const p of spec.corners)if(!this.contains({x:j.x+C*p.x+S*p.z,z:j.z-S*p.x+C*p.z},margin)){this.rejection='trailer boundary';return null;}
  }
  return {...end,trailerYaw:theta,trailerTravel:travel};
 }
 clip(p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return null;
  if(this.contains(p))return {x:p.x,z:p.z,clipped:false};
  let t=1;
  for(let i=0;i<this.boundary.length;i++){
   const a=this.boundary[i],b=this.boundary[(i+1)%this.boundary.length];
   const edge={x:b.x-a.x,z:b.z-a.z},den=edge.x*p.z-edge.z*p.x;
   if(den<0)t=Math.min(t,cross(a,b,{x:0,z:0})/-den);
  }
  t=clamp(t,0,1);
  return {x:p.x*t,z:p.z*t,clipped:true};
 }
 observe(p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.hypot(p.x,p.z)>3||this.samples.length>=100)return false;
  if(this.samples.some(q=>dist(p,q)<.12))return false;
  this.samples.push({x:p.x,z:p.z});this.boundary=hull([...this.base,...this.samples]);this.refreshEdges();this.revision++;
  return true;
 }
}

function distanceToSegment(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(dx*dx+dz*dz,1e-12),0,1);
 return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
}
function waypoints(start,points){
 const all=[start];for(const p of points)if(dist(p,all.at(-1))>.022)all.push(p);
 if(all.length<2)return [];
 const keep=new Set([0,all.length-1]);
 function simplify(i,j){
  let best=.065,k=-1;for(let n=i+1;n<j;n++){const e=distanceToSegment(all[n],all[i],all[j]);if(e>best){best=e;k=n;}}
  if(k>=0){keep.add(k);simplify(i,k);simplify(k,j);}
 }
 simplify(0,all.length-1);
 let list=[...keep].sort((a,b)=>a-b).slice(1).map(i=>all[i]);
 // Dense, short scribbles become broad intent rather than dozens of stops.
 list=list.filter((p,i)=>i===list.length-1||dist(p,i?list[i-1]:start)>.10);
 if(list.length>10){const old=list;list=Array.from({length:10},(_,i)=>old[Math.round((i+1)*old.length/10)-1]);}
 return list;
}
const allowed=(zone,p)=>zone?zone.contains(p,.022):inside(p);
function simulate(s,segments,zone){
 let state={...s},length=0;
 for(const seg of segments){
  if(zone){const next=zone.advanceSegment(state,seg.ds,seg.k,{planning:true});if(!next)return null;state=next;}
  else{const n=Math.max(1,Math.ceil(Math.abs(seg.ds)/.014));
   for(let i=0;i<n;i++){state=advance(state,seg.ds/n,seg.k);if(!allowed(zone,state))return null;}
  }
  length+=Math.abs(seg.ds);
 }
 return {state,length};
}
function directLeg(s,goal,maxK,zone){
 const radii=(zone?.trailer?[1.005,1.16,1.45,1.85,2.3]:[1.16]).map(f=>f/maxK),list=[];
 const add=segs=>{
  segs=segs.filter(q=>Math.abs(q.ds)>.001);if(!segs.length)return;
  const reverse=segs.reduce((sum,q)=>sum+(q.ds<0?-q.ds:0),0),cost=segs.reduce((sum,q)=>sum+Math.abs(q.ds),0)+(segs[0].ds<0?.035:0)+segs.length*.025+(zone?.trailer?reverse*.48:0);
  if(list.some(p=>p.cost<=cost))return;
  const sim=simulate(s,segs,zone);if(!sim||dist(sim.state,goal)>.012)return;
  list.push({...sim,segs,cost});
 };
 for(const direction of [1,-1]){
   const h=s.yaw+(direction<0?Math.PI:0),fx=Math.sin(h),fz=Math.cos(h),dx=goal.x-s.x,dz=goal.z-s.z;
   if(Math.abs(dx*fz-dz*fx)<.008&&dx*fx+dz*fz>0)add([{ds:direction*dist(s,goal),k:0}]);
   for(const R of radii)for(const turn of [-1,1]){
    const cx=s.x+turn*R*fz,cz=s.z-turn*R*fx,vx=goal.x-cx,vz=goal.z-cz,d=Math.hypot(vx,vz);
    if(d<R+.0001)continue;
    const ux=vx/d,uz=vz/d,c=R/d,q=Math.sqrt(1-c*c);
    for(const side of [-1,1]){
     const tx=cx+R*(ux*c-uz*q*side),tz=cz+R*(uz*c+ux*q*side),a=Math.atan2(s.z-cz,s.x-cx),b=Math.atan2(tz-cz,tx-cx),arc=mod(turn*(a-b));
     if(arc>Math.PI*1.65)continue;
     if((goal.x-tx)*turn*Math.sin(b)+(goal.z-tz)*(-turn)*Math.cos(b)<-1e-8)continue;
     add([{ds:direction*R*arc,k:turn*direction/R},{ds:direction*Math.hypot(goal.x-tx,goal.z-tz),k:0}]);
    }
   }
 }
 list.sort((a,b)=>a.cost-b.cost);return list[0];
}
function leg(s,goal,maxK,zone){
 let best=directLeg(s,goal,maxK,zone),d=dist(s,goal);
 if(best&&best.length<d*2.7+.12)return best;
 // A near-side waypoint is often inside a minimum-radius circle. Back/forward
 // first (with or without steering), then use a feasible tangent approach.
 const short=zone?.trailer?zone.trailer.length:0;
 const amounts=short?[...new Set([.12,.22,.35,.48,short*.55,short,short*1.65])].sort((a,b)=>a-b):[.12,.22,.35,.48];
 const curves=short?[0,maxK*.42,-maxK*.42,maxK*.84,-maxK*.84]:[0,maxK*.84,-maxK*.84];
 for(const direction of [-1,1])for(const amount of amounts)for(const k of curves){
  const seg={ds:direction*amount,k},sim=simulate(s,[seg],zone);if(!sim)continue;
  if(best&&amount+dist(sim.state,goal)+.12>best.cost)continue;
  const tail=directLeg(sim.state,goal,maxK,zone);if(!tail)continue;
  const cost=amount+tail.cost+.12+(Math.sign(seg.ds)!==Math.sign(tail.segs[0].ds)?.03:0)+(zone?.trailer&&seg.ds<0?amount*.48:0);
  if(!best||cost<best.cost)best={state:tail.state,segs:[seg,...tail.segs],length:amount+tail.length,cost};
 }
 return best;
}
export function planIntent(start,points,maxK,zone=null){
 const clipped=points.map(p=>zone?zone.clip(p):clipTarget(p)).filter(Boolean);
 const goals=waypoints(start,clipped);let state={...start},segments=[],approx=false,total=0;const checkpoints=[{state,count:0,total:0}];
 for(const goal of goals){
  if(dist(state,goal)<.020)continue;
  let p=leg(state,goal,maxK,zone),target=goal;
  // A rear-axle target exactly on the outer edge could require a needless
  // U-turn merely to keep the body center inside. Try a short inset target
  // and prefer it if the actual vehicle arrives closer/faster.
  const inset=zone?Math.max(Math.hypot(zone.centerOffset.x,zone.centerOffset.z),...zone.footprint.map(p=>Math.hypot(p.x,p.z)))+.004:0;
  if(inset>.005&&zone.edges.some(e=>e.x*goal.x+e.z*goal.z-e.c<inset)){
   const r=Math.hypot(goal.x,goal.z);
   if(r>inset){
    const g={x:goal.x*(1-inset/r),z:goal.z*(1-inset/r)};
    const near=leg(state,g,maxK,zone);
    const cost=q=>q.length+3*dist(zone.center(q.state),goal);
    if(near&&(!p||cost(near)+.025<cost(p))){p=near;target=g;}
   }
  }
  if(!p){
   // Try a nearby reachable target, then a prefix toward the requested point.
   const candidates=[];
   for(const r of [.045,.09,.16])for(let i=0;i<8;i++){const a=i*tau/8;const g=zone?zone.clip({x:goal.x+r*Math.cos(a),z:goal.z+r*Math.sin(a)}):clipTarget({x:goal.x+r*Math.cos(a),z:goal.z+r*Math.sin(a)});if(g)candidates.push(g);}
   for(const f of [.9,.75,.55])candidates.push({x:state.x+(goal.x-state.x)*f,z:state.z+(goal.z-state.z)*f});
   for(const g of candidates){if(dist(state,g)<.035)continue;const candidate=leg(state,g,maxK,zone);if(candidate){p=candidate;target=g;approx=true;break;}}
  }
  if(!p){approx=true;continue;}
  if(total+p.length>MAX_ROUTE+3){approx=true;break;}
  segments.push(...p.segs);state=p.state;total+=p.length;checkpoints.push({state,count:segments.length,total,goal});if(dist(target,goal)>.025)approx=true;
 }
 // The endpoint is a strong signal of the child's intent. If a long
 // scribble used the budget, drop only as many intermediate turns as needed
 // to reach it, instead of stopping far from the released finger.
 const final=goals.at(-1);
 if(final&&dist(state,final)>.025){
  const tailPoint=checkpoints.at(-1),earlier=[...checkpoints.slice(0,-1)].reverse();
  // If the final temporary target was an approximation, first try dialing
  // the exact destination from the previous completed keypoint. Avoid an
  // unnecessary long loop through that temporary point when possible.
  const candidates=tailPoint.goal===final?[...earlier,tailPoint]:[tailPoint,...earlier];
  for(const cp of candidates){
   const tail=leg(cp.state,final,maxK,zone);
   if(tail&&cp.total+tail.length<=MAX_ROUTE+3){
    segments=[...segments.slice(0,cp.count),...tail.segs];state=tail.state;approx=true;break;
   }
  }
 }
 return {segments,approx,end:state,goal:final};
}
