// Perceptual surface recolouring for the dedicated image worker.
// No ML or semantic panel assumptions; the source foreground is a separate mask.
(function(){
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const linear=new Float32Array(256);for(let i=0;i<256;i++){const c=i/255;linear[i]=c<=.04045?c/12.92:((c+.055)/1.055)**2.4}
 const srgb=v=>Math.round(255*clamp(v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055));
 function toLab(r,g,b){
  r=linear[r];g=linear[g];b=linear[b];
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
 }
 function toLinear(L,a,b){
  const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
  return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
 }
 function gamut(L,C,hx,hy){
  let rgb=toLinear(L,C*hx,C*hy);
  const valid=x=>x.every(v=>v>=-.00001&&v<=1.00001);
  if(!valid(rgb)){let lo=0,hi=C;for(let i=0;i<10;i++){let c=(lo+hi)/2,r=toLinear(L,c*hx,c*hy);if(valid(r)){lo=c;rgb=r}else hi=c;}rgb=toLinear(L,lo*hx,lo*hy);}
  return rgb.map(srgb);
 }
 function prepare(src){
  const n=src.length/4,L=new Float32Array(n),A=new Float32Array(n),B=new Float32Array(n),C=new Float32Array(n);
  for(let i=0,j=0;i<n;i++,j+=4){const q=toLab(src[j],src[j+1],src[j+2]);L[i]=q[0];A[i]=q[1];B[i]=q[2];C[i]=Math.hypot(q[1],q[2]);}
  return {L,A,B,C};
 }
 const median=a=>{a.sort((x,y)=>x-y);return a[(a.length*.50)|0]??0};
 function seedAt(lab,w,h,fg,hasFG,p){
  const ls=[],as=[],bs=[];for(let y=Math.max(0,p.y-2);y<=Math.min(h-1,p.y+2);y++)for(let x=Math.max(0,p.x-2);x<=Math.min(w-1,p.x+2);x++){
   const k=y*w+x;if(hasFG&&fg[k]<96)continue;ls.push(lab.L[k]);as.push(lab.A[k]);bs.push(lab.B[k]);
  }if(!ls.length)return null;
  const L=median(ls),a=median(as),b=median(bs),C=Math.hypot(a,b);return {L,a,b,C};
 }
 function sameHue(lab,k,seed,loose=false){
  const C=lab.C[k],L=lab.L[k];
  if(seed.C<.055)return C<Math.max(.055,seed.C+.027)&&Math.abs(L-seed.L)<(loose?.30:.20);
  if(C<Math.max(.027,seed.C*.22))return false;
  return (lab.A[k]*seed.a+lab.B[k]*seed.b)/Math.max(.000001,C*seed.C)>(loose?.71:.82)&&Math.abs(L-seed.L)<(loose?.42:.34);
 }
 // Median of nearby source pixels matching the selected paint family. Reference
 // is based on the original photo, not on previous output, so strokes are stable.
 function reference(lab,w,h,fg,hasFG,p,seed,region=null){
  const l=[],c=[];
  if(region){for(let i=0;i<region.length;i+=Math.max(1,Math.floor(region.length/4000))){const k=region[i];l.push(lab.L[k]);c.push(lab.C[k])}}
  else{const r=Math.max(10,Math.round(Math.min(w,h)*.085)),step=Math.max(1,Math.floor(r/22));for(let y=Math.max(0,p.y-r);y<=Math.min(h-1,p.y+r);y+=step)for(let x=Math.max(0,p.x-r);x<=Math.min(w-1,p.x+r);x+=step){
   let k=y*w+x;if(hasFG&&fg[k]<96||!sameHue(lab,k,seed,true))continue;l.push(lab.L[k]);c.push(lab.C[k]);
  }}
  return {L:l.length?median(l):seed.L,C:c.length?median(c):seed.C,seed};
 }
 // Seed-grown *single connected* painted region inside a verified foreground.
 // Ambiguous neutral/glass/metal pixels are deliberately brush-only.
 function panelRegion(lab,w,h,fg,hasFG,p,seed){
  if(!hasFG||!seed||seed.C<.055)return null;
  const n=w*h,start=p.y*w+p.x;if(fg[start]<100)return null;
  const seen=new Uint8Array(n),q=new Int32Array(n);let head=0,tail=1;q[0]=start;seen[start]=1;
  while(head<tail){
   const k=q[head++],x=k%w,y=(k/w)|0;
   const visit=j=>{if(seen[j]||fg[j]<100)return;seen[j]=1;if(!sameHue(lab,j,seed))return;q[tail++]=j;};
   if(x>0)visit(k-1);if(x<w-1)visit(k+1);if(y>0)visit(k-w);if(y<h-1)visit(k+w);
  }
  if(tail<Math.max(80,n*.002)||tail>n*.65)return null;
  // Grow into darker shades of the same paint through locally smooth
  // neighbours. This avoids an obvious cutoff at the shadowed sill/bumper
  // while keeping sharp material boundaries (glass, tyres and chrome).
  const core=q.slice(0,tail),inside=new Uint8Array(n);for(const k of core)inside[k]=1;
  head=0;tail=core.length;q.set(core);
  while(head<tail){
   const k=q[head++],x=k%w,y=(k/w)|0;
   const visit=j=>{if(inside[j]||fg[j]<100)return;
    const C=lab.C[j],L=lab.L[j],align=(lab.A[j]*seed.a+lab.B[j]*seed.b)/Math.max(.000001,C*seed.C);
    if(C<Math.max(.019,seed.C*.14)||align<.73||Math.abs(L-seed.L)>.53)return;
    if(Math.hypot(L-lab.L[k],lab.A[j]-lab.A[k],lab.B[j]-lab.B[k])>.125)return;
    inside[j]=1;q[tail++]=j;
   };
   if(x>0)visit(k-1);if(x<w-1)visit(k+1);if(y>0)visit(k-w);if(y<h-1)visit(k+w);
  }
  const indices=q.slice(0,tail);
  // Include light specular spots enclosed by the connected same-paint region,
  // but do not flood separate glass or tyres. Small enclosed holes only.
  const visited=new Uint8Array(n);
  for(let j=0;j<indices.length;j++){const k=indices[j],x=k%w,y=(k/w)|0;for(const h0 of [x>0?k-1:-1,x<w-1?k+1:-1,y>0?k-w:-1,y<h-1?k+w:-1]){
   if(h0<0||inside[h0]||visited[h0]||fg[h0]<100||lab.L[h0]<seed.L+.065)continue;
   let a=0,b=1;q[0]=h0;visited[h0]=1;let bounded=true;
   while(a<b&&b<=Math.min(260,tail*.035)){const z=q[a++],xx=z%w,yy=(z/w)|0;for(const t of [xx>0?z-1:-1,xx<w-1?z+1:-1,yy>0?z-w:-1,yy<h-1?z+w:-1]){if(t<0||fg[t]<100){bounded=false;continue}if(inside[t])continue;if(lab.L[t]<seed.L+.065){bounded=false;continue}if(!visited[t]){visited[t]=1;q[b++]=t}}}
   if(bounded&&a===b&&b<=Math.min(260,tail*.035))for(let t=0;t<b;t++)inside[q[t]]=1;
  }}
  return {indices,inside};
 }
 function target(hex){
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),[L,a,b]=toLab(...rgb),C=Math.hypot(a,b);
  return {L,C,hx:C?a/C:0,hy:C?b/C:0};
 }
 // Full source-mask distribution, stable for each target; no sampling of
 // progressively edited output. The upper tail alone is a specular cue.
 function bodyReference(lab,mask,seed){
  const values=[],cs=[],step=Math.max(1,Math.floor(mask.length/24000));
  for(let i=0;i<mask.length;i+=step)if(mask[i]>=190){values.push(lab.L[i]);cs.push(lab.C[i]);}
  if(!values.length)return seed?{L:seed.L,C:seed.C,high:Math.min(.97,seed.L+.16),low:Math.max(.05,seed.L-.16)}:null;
  values.sort((a,b)=>a-b);cs.sort((a,b)=>a-b);
  const at=q=>values[Math.floor((values.length-1)*q)];
  return {L:at(.5),C:cs[Math.floor((cs.length-1)*.5)],high:at(.91),low:at(.08)};
 }
 function makeLUT(ref,t){
  const data=new Uint8Array(512*32*3);
  for(let li=0;li<512;li++)for(let ci=0;ci<32;ci++){
   const L=li/511,C=ci/31*.38,delta=L-ref.L;
   const positive=delta>=0,sourceRange=positive?Math.max(.10,.995-ref.L):Math.max(.10,ref.L-.015);
   const targetRange=positive?Math.max(.006,.995-t.L):Math.max(.006,t.L-.015);
   const u=clamp(Math.abs(delta)/sourceRange),power=clamp(.78*sourceRange/targetRange,.65,4.2);
   let light=clamp(t.L+(positive?1:-1)*targetRange*(1-(1-u)**power),.015,.995);
   // Neutral silver or white is not automatically specular. Only unusually
   // bright source highlights above the body distribution lose saturation.
   const neutralSpec=1-smooth(Math.max(.015,ref.C*.3),Math.max(.045,ref.C*.75),C);
   const highGate=Math.max(.87,(ref.high??ref.L+.12)+.025);
   const spec=smooth(Math.max(.07,(ref.high??ref.L+.12)-ref.L+.02),Math.max(.18,(ref.high??ref.L+.12)-ref.L+.12),delta)*smooth(Math.min(.96,highGate),.995,L)*neutralSpec;
   if(spec>0)light=light*(1-spec*.40)+Math.max(light,L)*spec*.40;
   const shadow=smooth(.025,.19,light),highlight=1-smooth(.86,.99,light);
   let chroma=t.C*shadow*(.45+.55*highlight)*(1-.72*spec);
   const rgb=gamut(light,chroma,t.hx,t.hy),i=(li*32+ci)*3;data.set(rgb,i);
  }return data;
 }
 function lookup(lab,i,lut){return (Math.round(clamp(lab.L[i])*511)*32+Math.round(clamp(lab.C[i]/.38)*31))*3}
 function mix(a,b,t){return srgb(linear[a]*(1-t)+linear[b]*t)}
 self.SurfaceColor={prepare,seedAt,reference,panelRegion,target,bodyReference,makeLUT,lookup,mix};
})();
