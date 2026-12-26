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
  constructor({wheelbase,track,radius,rearZ=-.045,zone=null}){
    this.zone=zone;this.L=wheelbase;this.W=track;this.radius=radius;
    this.maxK=Math.tan(33*Math.PI/180)/(wheelbase+track/2*Math.tan(33*Math.PI/180));
    this.state={x:0,z:rearZ,yaw:0};this.speed=0;this.k=0;this.path=[];this.reason='';this.approx=false;
  }
  stop(reason=''){this.path=[];this.speed=0;this.k=0;this.reason=reason;}
  route(points){
    const plan=planIntent(this.state,points,this.maxK,this.zone);
    if(!plan.segments.length)return false;
    this.path=plan.segments.map(p=>({...p,remaining:Math.abs(p.ds)}));this.approx=plan.approx;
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
    const maxSpeed=.18/(1+.40*Math.abs(desired)),v=Math.min(maxSpeed,Math.sqrt(2*.30*seg.remaining));
    this.speed+=clamp(v-this.speed,-.30*dt,.25*dt);
    const amount=Math.min(seg.remaining,Math.max(.0001,this.speed*dt)),ds=Math.sign(seg.ds)*amount;
    const n=advance(this.state,ds,desired);
    if(!(this.zone?this.zone.contains(n,.05):inside(n))){this.stop('limit');return {ds:0,k:0}}
    this.state=n;seg.remaining-=amount;
    if(seg.remaining<1e-7){this.path.shift();this.speed=0;if(!this.path.length)this.reason=this.approx?'partial':'done';}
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
  this.samples=[];this.boundary=hull(this.base);this.revision=0;
 }
 contains(p,margin=0){
  if(!inside(p))return false;
  return this.boundary.every((a,i)=>{const b=this.boundary[(i+1)%this.boundary.length];return cross(a,b,p)>=-margin*dist(a,b)-1e-8;});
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
  this.samples.push({x:p.x,z:p.z});this.boundary=hull([...this.base,...this.samples]);this.revision++;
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
  const n=Math.max(1,Math.ceil(Math.abs(seg.ds)/.014));
  for(let i=0;i<n;i++){state=advance(state,seg.ds/n,seg.k);if(!allowed(zone,state))return null;}
  length+=Math.abs(seg.ds);
 }
 return {state,length};
}
function directLeg(s,goal,maxK,zone){
 const R=1.16/maxK,list=[];
 const add=segs=>{
  segs=segs.filter(q=>Math.abs(q.ds)>.001);if(!segs.length)return;
  const sim=simulate(s,segs,zone);if(!sim||dist(sim.state,goal)>.012)return;
  list.push({...sim,segs,cost:sim.length+(segs[0].ds<0?.035:0)+segs.length*.025});
 };
 for(const direction of [1,-1]){
   const h=s.yaw+(direction<0?Math.PI:0),fx=Math.sin(h),fz=Math.cos(h),dx=goal.x-s.x,dz=goal.z-s.z;
   if(Math.abs(dx*fz-dz*fx)<.008&&dx*fx+dz*fz>0)add([{ds:direction*dist(s,goal),k:0}]);
   for(const turn of [-1,1]){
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
 for(const direction of [-1,1])for(const amount of [.12,.22,.35,.48])for(const k of [0,maxK*.84,-maxK*.84]){
  const seg={ds:direction*amount,k},sim=simulate(s,[seg],zone);if(!sim)continue;
  const tail=directLeg(sim.state,goal,maxK,zone);if(!tail)continue;
  const cost=amount+tail.cost+.12+(Math.sign(seg.ds)!==Math.sign(tail.segs[0].ds)?.03:0);
  if(!best||cost<best.cost)best={state:tail.state,segs:[seg,...tail.segs],length:amount+tail.length,cost};
 }
 return best;
}
export function planIntent(start,points,maxK,zone=null){
 const clipped=points.map(p=>zone?zone.clip(p):clipTarget(p)).filter(Boolean);
 const goals=waypoints(start,clipped);let state={...start},segments=[],approx=false,total=0;
 for(const goal of goals){
  if(dist(state,goal)<.020)continue;
  let p=leg(state,goal,maxK,zone),target=goal;
  if(!p){
   // Try a nearby reachable target, then a prefix toward the requested point.
   const candidates=[];
   for(const r of [.045,.09,.16])for(let i=0;i<8;i++){const a=i*tau/8;const g=zone?zone.clip({x:goal.x+r*Math.cos(a),z:goal.z+r*Math.sin(a)}):clipTarget({x:goal.x+r*Math.cos(a),z:goal.z+r*Math.sin(a)});if(g)candidates.push(g);}
   for(const f of [.9,.75,.55])candidates.push({x:state.x+(goal.x-state.x)*f,z:state.z+(goal.z-state.z)*f});
   for(const g of candidates){if(dist(state,g)<.035)continue;const candidate=leg(state,g,maxK,zone);if(candidate){p=candidate;target=g;approx=true;break;}}
  }
  if(!p){approx=true;continue;}
  if(total+p.length>MAX_ROUTE+3){approx=true;break;}
  segments.push(...p.segs);state=p.state;total+=p.length;if(dist(target,goal)>.025)approx=true;
 }
 return {segments,approx,end:state};
}
