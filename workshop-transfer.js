// A constant-distance-parametrised, tangent-continuous workshop movement path.
// Round only explicitly clear waypoints; seating/extraction endpoints stay
// exact. No Catmull-Rom overshoot beyond the polyline's safe corridor.
export function roundedTransfer(points,radius=.12){
 const p=[];
 for(const v of points)if(!p.length||v.distanceTo(p.at(-1))>1e-6)p.push(v.clone());
 if(!p.length)throw Error('Empty transfer path');
 if(p.length===1)return {length:0,at:()=>p[0].clone(),stops:[0]};
 const samples=[p[0].clone()],keys=[0],append=v=>{if(v.distanceTo(samples.at(-1))>1e-8)samples.push(v)};
 for(let i=1;i<p.length-1;i++){
   const a=p[i-1],b=p[i],c=p[i+1],inLen=a.distanceTo(b),outLen=b.distanceTo(c);
   const u=a.clone().sub(b).normalize(),v=c.clone().sub(b).normalize();
   const configured=Array.isArray(radius)?radius[i]??0:radius;
   const cut=Math.max(0,Math.min(configured,inLen*.26,outLen*.26));
   // Straight, repeated and 180° reversals should not generate an arc.
   if(cut<1e-5||Math.abs(u.dot(v))>.999){append(b.clone());keys.push(samples.length-1);continue}
   const enter=b.clone().addScaledVector(u,cut),exit=b.clone().addScaledVector(v,cut);
   append(enter);
   // Quadratic corner is confined to convex hull of enter, corner, exit.
   for(let j=1;j<=16;j++){
    const t=j/16,s=1-t;
    append(enter.clone().multiplyScalar(s*s).addScaledVector(b,2*s*t).addScaledVector(exit,t*t));
    if(j===8)keys.push(samples.length-1);
   }
 }
 append(p.at(-1).clone());keys.push(samples.length-1);
 const d=[0];
 for(let i=1;i<samples.length;i++)d[i]=d[i-1]+samples[i-1].distanceTo(samples[i]);
 const length=d.at(-1),stops=keys.map(i=>d[i]/length);
 return {length,stops,at(progress){
   const target=Math.max(0,Math.min(1,progress))*length;
   if(target===0)return p[0].clone();
   if(target>=length)return p.at(-1).clone();
   let lo=0,hi=d.length-1;
   while(hi-lo>1){const mid=(hi+lo)>>1;if(d[mid]<target)lo=mid;else hi=mid;}
   return samples[lo].clone().lerp(samples[hi],(target-d[lo])/(d[hi]-d[lo]||1));
 }};
}
// Reuse smoothstep for orientation around physically necessary pose changes,
// not a fresh stop at every translational corner.
export function poseAlong(stops,progress){
 let i=0;while(i+1<stops.length-1&&stops[i+1]<progress)i++;
 let t=Math.max(0,Math.min(1,(progress-stops[i])/(stops[i+1]-stops[i]||1)));
 return {i,t:t*t*(3-2*t)};
}
