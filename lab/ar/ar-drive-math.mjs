export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const LIMIT=.45; // rear-axle coordinate envelope; not table-edge detection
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
  constructor({wheelbase,track,radius,rearZ=-.045}){
    this.L=wheelbase;this.W=track;this.radius=radius;this.maxK=Math.tan(33*Math.PI/180)/(wheelbase+track/2*Math.tan(33*Math.PI/180));
    this.state={x:0,z:rearZ,yaw:0};this.speed=0;this.k=0;this.path=[];this.index=1;this.reason='';this.progress=0;this.stall=0;
  }
  stop(reason=''){this.path=[];this.speed=0;this.k=0;this.reason=reason;}
  route(points){
    if(!points.length||points.some(p=>!inside(p)))return false;
    const clean=[{x:this.state.x,z:this.state.z}];
    for(const p of points)if(dist(p,clean.at(-1))>=.012)clean.push({...p});
    if(clean.length<2)return false;
    // Refine segments to avoid skipping drawn corners. Bound sample count and length.
    const path=[clean[0]];let total=0;
    for(let i=1;i<clean.length;i++){
      const a=clean[i-1],b=clean[i],d=dist(a,b);total+=d;
      if(total>2)return false;
      const n=Math.ceil(d/.016);
      for(let j=1;j<=n;j++)path.push({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n});
    }
    const a=path[1],s=this.state;
    const dot=(a.x-s.x)*Math.sin(s.yaw)+(a.z-s.z)*Math.cos(s.yaw);
    this.direction=dot<-.006?-1:1;
    this.path=path;this.index=1;this.speed=0;this.k=0;this.reason='';this.stall=0;this.progress=0;this.lastNearIndex=0;
    return true;
  }
  step(dt){
    dt=clamp(dt,0,.045);
    const zero={ds:0,k:this.k};
    if(!this.path.length||!dt)return zero;
    const s=this.state,end=this.path.at(-1),goalDist=dist(s,end);
    // Find a local monotonically advancing nearest point; never jump across a loop.
    let nearest=this.index-1,near=dist(s,this.path[nearest]);
    for(let i=nearest+1;i<Math.min(this.path.length,this.index+9);i++){
      const d=dist(s,this.path[i]);if(d<near){nearest=i;near=d;}
    }
    this.index=Math.max(this.index,nearest+1);
    const atEnd=this.index>=this.path.length-1;
    if(atEnd&&goalDist<.019){this.stop('done');return {ds:0,k:0}}
    if(nearest>this.lastNearIndex){this.lastNearIndex=nearest;this.stall=0;}
    else this.stall+=dt;
    if(this.stall>1.8||near>.105){this.stop('curve');return {ds:0,k:0}}
    let target=this.path[Math.min(this.index,this.path.length-1)];
    for(let i=this.index;i<this.path.length;i++){
      target=this.path[i];if(dist(s,target)>=.08)break;
    }
    const dx=target.x-s.x,dz=target.z-s.z;
    const lateral=dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw);
    const forward=dx*Math.sin(s.yaw)+dz*Math.cos(s.yaw);
    // If target is now behind the chosen travel direction, stop rather than spin in circles.
    if(forward*this.direction<-.025&&dist(s,target)<.12){this.stop('curve');return {ds:0,k:0}}
    const wanted=clamp(2*lateral/Math.max(.0008,dx*dx+dz*dz),-this.maxK,this.maxK);
    // Rate-limited steering and speed changes. World metres per second at toy scale.
    this.k+=clamp(wanted-this.k,-23*dt,23*dt);
    const remaining=goalDist+(atEnd?0:.08);
    const v=Math.min(.18,.18/(1+.40*Math.abs(this.k)),Math.sqrt(2*.28*Math.max(0,remaining-.013)));
    this.speed+=clamp(v-this.speed,-.30*dt,.25*dt);
    const ds=this.direction*this.speed*dt,n=advance(s,ds,this.k);
    if(!inside(n)){this.stop('limit');return {ds:0,k:0}}
    this.state=n;return {ds,k:this.k};
  }
}
