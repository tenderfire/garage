// Local, conservative positive paint-material selection. This is not a semantic
// car-part network. It uses the MagicTouch object mask, a body sample, connected
// material evidence, and separate lower-hull / dark-component protection.
(function(){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const quant=(a,q)=>{a.sort((x,y)=>x-y);return a[Math.floor((a.length-1)*q)]||0};
 const dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
 function pick(lab,w,h,fg,p){
  let x=clamp(Math.round(p.x*(w-1)),0,w-1),y=clamp(Math.round(p.y*(h-1)),0,h-1);
  let ll=[],aa=[],bb=[];for(let yy=Math.max(0,y-3);yy<=Math.min(h-1,y+3);yy++)for(let xx=Math.max(0,x-3);xx<=Math.min(w-1,x+3);xx++){
   let k=yy*w+xx;if(fg[k]<150)continue;ll.push(lab.L[k]);aa.push(lab.A[k]);bb.push(lab.B[k]);
  }if(!ll.length)return null;let L=quant(ll,.5),a=quant(aa,.5),b=quant(bb,.5);return {x,y,L,a,b,C:Math.hypot(a,b)};
 }
 function components(bits,w,h,visit){
  const n=bits.length,seen=new Uint8Array(n),q=new Int32Array(n);
  for(let i=0;i<n;i++){if(!bits[i]||seen[i])continue;let head=0,tail=1;q[0]=i;seen[i]=1;let minX=w,maxX=0,minY=h,maxY=0;
   while(head<tail){const k=q[head++],x=k%w,y=(k/w)|0;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    const add=z=>{if(bits[z]&&!seen[z]){q[tail++]=z;seen[z]=1}};if(x>0)add(k-1);if(x<w-1)add(k+1);if(y>0)add(k-w);if(y<h-1)add(k+w);
   }visit(q.subarray(0,tail),{minX,maxX,minY,maxY});
  }
 }
 function hullFill(points,w,h,dst){
  if(points.length<4)return;
  const pts=Array.from(points,k=>[k%w,(k/w)|0]);pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],hi=[];for(const p of pts){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p)}
  for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(hi.length>1&&cross(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p)}
  const poly=lo.slice(0,-1).concat(hi.slice(0,-1));if(poly.length<3)return;
  let minY=h,maxY=0;for(const p of poly){minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);}
  for(let y=minY;y<=maxY;y++){let xs=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))}xs.sort((a,b)=>a-b);for(let z=0;z+1<xs.length;z+=2)for(let x=Math.ceil(xs[z]);x<=Math.floor(xs[z+1]);x++)dst[y*w+x]=1}
 }
 function closing(bits,w,h,r=1){
  const d=new Uint8Array(bits.length),out=new Uint8Array(bits.length);
  for(let i=0;i<bits.length;i++)if(bits[i]){const x=i%w,y=(i/w)|0;for(let yy=Math.max(0,y-r);yy<=Math.min(h-1,y+r);yy++)for(let xx=Math.max(0,x-r);xx<=Math.min(w-1,x+r);xx++)d[yy*w+xx]=1}
  for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){let all=1;for(let yy=y-r;yy<=y+r&&all;yy++)for(let xx=x-r;xx<=x+r;xx++)if(!d[yy*w+xx]){all=0;break}out[y*w+x]=all}
  return out;
 }
 function build(lab,w,h,fg,p,forceLocal=false){
  const seed=pick(lab,w,h,fg,p),n=w*h,body=new Uint8Array(n),guard=new Uint8Array(n);
  if(!seed)return {body,guard,seed:null,stats:{coverage:0}};
  // Reduce to 400 pixel longest side for material connectivity. Average Lab in
  // each cell makes JPEG artifacts/metallic grain less likely to fragment paint.
  const scale=Math.min(1,400/Math.max(w,h)),sw=Math.max(1,Math.round(w*scale)),sh=Math.max(1,Math.round(h*scale)),sn=sw*sh;
  const F=new Uint8Array(sn),L=new Float32Array(sn),A=new Float32Array(sn),B=new Float32Array(sn),C=new Float32Array(sn);
  let x0=sw,y0=sh,x1=0,y1=0,obj=0;
  for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
   const k=y*sw+x;let count=0,fcount=0,lv=0,av=0,bv=0;const ya=Math.floor(y*h/sh),yb=Math.max(ya+1,Math.floor((y+1)*h/sh)),xa=Math.floor(x*w/sw),xb=Math.max(xa+1,Math.floor((x+1)*w/sw));
   for(let yy=ya;yy<yb;yy++)for(let xx=xa;xx<xb;xx++){let i=yy*w+xx;count++;if(fg[i]<120)continue;fcount++;lv+=lab.L[i];av+=lab.A[i];bv+=lab.B[i]}
   if(fcount<count*.6)continue;F[k]=1;obj++;L[k]=lv/fcount;A[k]=av/fcount;B[k]=bv/fcount;C[k]=Math.hypot(A[k],B[k]);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  if(obj<80)return {body,guard,seed,stats:{coverage:0}};
  const bw=x1-x0+1,bh=y1-y0+1,px=clamp(Math.floor(seed.x*sw/w),0,sw-1),py=clamp(Math.floor(seed.y*sh/h),0,sh-1);
  const protect=new Uint8Array(sn),dark=new Uint8Array(sn),core=new Uint8Array(sn),weak=new Uint8Array(sn);
  const neutral=seed.C<.057,low=seed.L<.48,ambiguous=neutral&&(low||forceLocal);
  const glassCandidates=[],glassShapes=[];
  const bottom=new Int32Array(sw);bottom.fill(-1);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(F[y*sw+x])bottom[x]=y;
  const wheelThreshold=Math.max(.12,Math.min(.38,seed.L*(low?.62:.77)));
  const darkThreshold=Math.max(.13,Math.min(.43,seed.L-(low?.12:.17)));
  for(let k=0;k<sn;k++){
   if(!F[k])continue;const y=(k/sw)|0;
   // Strong dark surfaces, especially lower wheel rings and the glass area.
   if((L[k]<darkThreshold&&C[k]<(neutral?.055:Math.max(.022,Math.min(.045,seed.C*.28))))||(y>y0+bh*.47&&L[k]<wheelThreshold&&C[k]<.06))dark[k]=1;
  }
  // Large coherent dark areas are protected and their enclosed bright islands
  // (wheel hubs / reflected sky in windows) are protected too.
  components(closing(dark,sw,sh,1),sw,sh,(q,b)=>{
   if(q.length<Math.max(7,obj*.0008))return;
   const cw=b.maxX-b.minX+1,ch=b.maxY-b.minY+1;
   let lower=b.maxY>y0+bh*.68,upper=b.minY<y0+bh*.61;
   if(!lower&&!upper)return;
   for(const k of q)protect[k]=1;
   // A window's dark glass and brighter sky/reflection are often adjacent.
   // Complete the convex outline of bounded upper glass candidates, rather
   // than leaving a silver reflection as an isolated unprotected island.
   if(neutral&&!ambiguous&&b.minY<y0+bh*.55&&b.maxY<y0+bh*.75&&cw<bw*.78&&cw>bw*.035&&ch<bh*.64&&ch>bh*.11&&cw/ch<4.2&&q.length>Math.max(14,obj*.003)){
    let mx=0,my=0;for(const k of q){mx+=k%sw;my+=(k/sw)|0}mx/=q.length;my/=q.length;
    let best=q[0],distance=Infinity;for(const k of q){const d=(k%sw-mx)**2+(((k/sw)|0)-my)**2;if(d<distance){distance=d;best=k}}
    glassCandidates.push({x:best%sw,y:(best/sw)|0,score:q.length});
   }
   if(neutral&&!ambiguous&&upper&&b.maxY<y0+bh*.75&&cw<bw*.78&&ch<bh*.64&&q.length<obj*.34){
    hullFill(q,sw,sh,protect);
    if(ch>bh*.07&&cw/ch<2.5&&q.length>obj*.0015)glassShapes.push({q:Int32Array.from(q),b});
   }
   // Fill holes inside a component bounding box, limited to its actual exterior.
   if(cw<2||ch<2)return;const localW=cw+2,localH=ch+2,local=new Uint8Array(localW*localH);for(const k of q)local[(((k/sw)|0)-b.minY+1)*localW+(k%sw-b.minX+1)]=1;
   const seen=new Uint8Array(local.length),queue=new Int32Array(local.length);let head=0,tail=1;queue[0]=0;seen[0]=1;
   while(head<tail){let z=queue[head++],x=z%localW,y=(z/localW)|0;const add=i=>{if(!local[i]&&!seen[i]){seen[i]=1;queue[tail++]=i}};if(x>0)add(z-1);if(x+1<localW)add(z+1);if(y>0)add(z-localW);if(y+1<localH)add(z+localW)}
   for(let yy=1;yy<=ch;yy++)for(let xx=1;xx<=cw;xx++)if(!seen[yy*localW+xx])protect[(b.minY+yy-1)*sw+b.minX+xx-1]=1;
  });
  // Bright reflections can split one sloped windshield into two dark
  // components. Merge nearby, vertically-overlapping upper-glass candidates
  // only within a single window-sized bounding box. This deliberately leaves
  // a narrow pillar unpainted rather than painting part of its glazing.
  if(neutral&&!ambiguous)for(let i=0;i<glassShapes.length;i++)for(let j=i+1;j<glassShapes.length;j++){
   const a=glassShapes[i],b=glassShapes[j],aa=a.b,bb=b.b,overlap=Math.min(aa.maxY,bb.maxY)-Math.max(aa.minY,bb.minY);
   const maxHeight=Math.max(aa.maxY-aa.minY+1,bb.maxY-bb.minY+1),gap=Math.max(0,Math.max(aa.minX,bb.minX)-Math.min(aa.maxX,bb.maxX));
   const width=Math.max(aa.maxX,bb.maxX)-Math.min(aa.minX,bb.minX)+1,height=Math.max(aa.maxY,bb.maxY)-Math.min(aa.minY,bb.minY)+1;
   if(overlap>maxHeight*.16&&gap<bw*.035&&width<bw*.38&&height<bh*.65){const q=new Int32Array(a.q.length+b.q.length);q.set(a.q);q.set(b.q,a.q.length);hullFill(q,sw,sh,protect);}
  }
  // Bottom-hull protrusions are wheel candidates even when centre/spokes have
  // the same brightness as silver body. Require dark material evidence before
  // applying an ellipse. In top-down/vertical photos the color gate remains.
  if(bw>bh*1.15){
   const prom=new Float32Array(sw),win=Math.max(5,Math.round(bw*.16));
   for(let x=x0;x<=x1;x++){if(bottom[x]<0)continue;let left=[],right=[];for(let j=Math.max(x0,x-win);j<x;j++)if(bottom[j]>=0)left.push(bottom[j]);for(let j=x+1;j<=Math.min(x1,x+win);j++)if(bottom[j]>=0)right.push(bottom[j]);if(left.length>3&&right.length>3)prom[x]=bottom[x]-Math.max(quant(left,.20),quant(right,.20))}
   const peaks=[];let minGap=Math.max(5,bw*.10);
   for(let x=x0+2;x<x1-2;x++)if(prom[x]>=bh*.09&&prom[x]>=prom[x-1]&&prom[x]>=prom[x+1])peaks.push(x);
   peaks.sort((a,b)=>prom[b]-prom[a]);const selected=[];
   for(const x of peaks){if(selected.some(q=>Math.abs(q-x)<minGap)||selected.length>=3)continue;
    let r=Math.round(clamp(prom[x]*1.45,bh*.10,bh*.29)),cy=bottom[x]-r,rx=Math.round(r*.88),count=0,darkCount=0;
    for(let yy=Math.max(y0,cy-r);yy<=Math.min(y1,cy+r);yy++)for(let xx=Math.max(x0,x-rx);xx<=Math.min(x1,x+rx);xx++)if(((xx-x)/rx)**2+((yy-cy)/r)**2<=1&&F[yy*sw+xx]){count++;if(dark[yy*sw+xx])darkCount++}
    if(count<12||darkCount/count<(ambiguous?.08:.20))continue;selected.push(x);
    for(let yy=Math.max(y0,cy-r-1);yy<=Math.min(y1,cy+r+1);yy++)for(let xx=Math.max(x0,x-rx-1);xx<=Math.min(x1,x+rx+1);xx++)if(((xx-x)/(rx+1))**2+((yy-cy)/(r+1))**2<=1)protect[yy*sw+xx]=1;
   }
  }
  // On genuinely dark monochrome photos, the material evidence can be
  // indistinguishable from dark glass and tyres. Limit automatic selection to
  // the touched body panel, bounded by local strong edges, rather than falsely
  // declaring the entire object paintable. A new body tap may add another panel.
  const gradient=new Float32Array(sn);
  if(ambiguous)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const k=y*sw+x;if(!F[k])continue;let g=0;for(const z of [x>0?k-1:k,x<sw-1?k+1:k,y>0?k-sw:k,y<sh-1?k+sw:k])if(F[z])g=Math.max(g,Math.hypot(L[z]-L[k],A[z]-A[k],B[z]-B[k]));
   gradient[k]=g;
   if(y>y0+bh*.79||(y>y0+bh*.61&&(x<x0+bw*.32||x>x0+bw*.68)))protect[k]=1;
  }
  // Only pixels plausibly matching the original paint sample may be painted.
  // Source hue stays fixed; neutral body selection uses luminance and chroma
  // distance more strictly, without interpreting a window reflection as paint.
  for(let k=0;k<sn;k++){
   if(!F[k]||protect[k])continue;
   const dl=L[k]-seed.L,dc=dist(A[k],B[k],seed.a,seed.b),align=(A[k]*seed.a+B[k]*seed.b)/Math.max(1e-5,C[k]*seed.C);
   if(neutral){
    if(ambiguous){const x=k%sw,y=(k/sw)|0,near=((x-px)/Math.max(10,bw*.21))**2+((y-py)/Math.max(7,bh*.20))**2<1;core[k]=+(near&&dc<.026&&Math.abs(dl)<.065&&gradient[k]<.036);weak[k]=+(near&&dc<.040&&Math.abs(dl)<.10&&gradient[k]<.053);}
    else{core[k]=+(dc<.038&&dl>-.19&&dl<.31);weak[k]=+(dc<.048&&dl>-.23&&dl<.41);}}
   else{core[k]=+(align>.85&&C[k]>Math.max(.033,seed.C*.34)&&dl>-.32&&dl<.32);weak[k]=+(align>.75&&C[k]>Math.max(.019,seed.C*.17)&&dl>-.46&&dl<.39)}
  }
  // Requiring source-connected or major coherent non-neutral paint components
  // rejects isolated similar-coloured wheel centres and reflections.
  const chosen=new Uint8Array(sn),regions=[];
  components(ambiguous?core:closing(core,sw,sh,1),sw,sh,(q,b)=>{
   let nearest=Infinity;for(const k of q)nearest=Math.min(nearest,Math.hypot(k%sw-px,((k/sw)|0)-py));
   regions.push({q:Int32Array.from(q),nearest,b});
  });
  regions.sort((a,b)=>a.nearest-b.nearest||b.q.length-a.q.length);
  const primary=regions.find(r=>r.q.length>=Math.max(8,obj*.0015)&&r.nearest<=Math.max(3,Math.min(bw,bh)*.07));
  if(!primary)return {body,guard,seed,stats:{coverage:0,reason:'uncertain-body'}};
  const add=region=>{for(const k of region.q)if(!protect[k]&&F[k])chosen[k]=1};
  add(primary);
  if(!neutral)for(const r of regions){if(r===primary||r.q.length<Math.max(30,obj*.022))continue;let sumC=0,sumAlign=0;for(const k of r.q){sumC+=C[k];sumAlign+=(A[k]*seed.a+B[k]*seed.b)/Math.max(1e-5,C[k]*seed.C)};if(sumC/r.q.length<seed.C*.60||sumAlign/r.q.length<.91)continue;add(r)}
  // Grow locally into compatible shadow/highlight gradients. Sharp image
  // material boundaries stop propagation. Never cross hard protected regions.
  const q=new Int32Array(sn);let head=0,tail=0;for(let i=0;i<sn;i++)if(chosen[i])q[tail++]=i;
  while(head<tail){let k=q[head++],x=k%sw,y=(k/sw)|0;const add=z=>{if(chosen[z]||!weak[z]||protect[z]||!F[z])return;if(Math.hypot(L[z]-L[k],A[z]-A[k],B[z]-B[k])>(ambiguous?.032:neutral?.075:.11))return;chosen[z]=1;q[tail++]=z};if(x>0)add(k-1);if(x<sw-1)add(k+1);if(y>0)add(k-sw);if(y<sh-1)add(k+sw);}
  // Small specular islands surrounded by paint, never fill large glazing.
  const holes=new Uint8Array(sn);for(let i=0;i<sn;i++)holes[i]=+(F[i]&&!chosen[i]&&!protect[i]);
  components(holes,sw,sh,(q,b)=>{
   if(q.length>Math.min(obj*.004,110)||q.length<1)return;let bounded=true;
   for(const k of q){let x=k%sw,y=(k/sw)|0;if(x===0||x===sw-1||y===0||y===sh-1||L[k]<seed.L-.06||protect[k]){bounded=false;break}
    for(const z of [k-1,k+1,k-sw,k+sw])if(!holes[z]&&!chosen[z]){bounded=false;break}
   }if(bounded)for(const k of q)chosen[k]=1;
  });
  // Conservative hard guard dilation and body edge erosion at model scale.
  const pad=new Uint8Array(sn);
  for(let k=0;k<sn;k++)if(protect[k]){const x=k%sw,y=(k/sw)|0;for(let yy=Math.max(0,y-1);yy<=Math.min(sh-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(sw-1,x+1);xx++)pad[yy*sw+xx]=1}
  let count=0,protectedCount=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=y*w+x,z=Math.min(sh-1,Math.floor(y*sh/h))*sw+Math.min(sw-1,Math.floor(x*sw/w));
   if(!fg[k])continue;
   if(pad[z]){guard[k]=255;protectedCount++;continue}
   if(!chosen[z]||fg[k]<150)continue;
   // hard reject mismatched high-resolution samples too (dark borders and
   // tiny trim edges can vanish when the low-res cell is averaged).
   const dl=lab.L[k]-seed.L,dc=dist(lab.A[k],lab.B[k],seed.a,seed.b),align=(lab.A[k]*seed.a+lab.B[k]*seed.b)/Math.max(1e-5,lab.C[k]*seed.C);
   if(neutral?(dc>.064||dl<-(low?.17:.25)||dl>(low?.25:.43)):(align<.55&&lab.C[k]>.040||dl<-.48))continue;
   const zx=z%sw,zy=(z/sw)|0,edge=zx===0||zx===sw-1||zy===0||zy===sh-1||!chosen[z-1]||!chosen[z+1]||!chosen[z-sw]||!chosen[z+sw];
   body[k]=edge?Math.min(fg[k],150):fg[k];count++;
  }
  const negativePoints=[];
  if(neutral&&!ambiguous&&count){
   const push=(x,y)=>{if(Math.hypot(x-px,y-py)<bh*.085||negativePoints.some(q=>Math.hypot(q.x*sw-x,q.y*sh-y)<bh*.07))return;negativePoints.push({x:x/Math.max(1,sw-1),y:y/Math.max(1,sh-1)})};
   glassCandidates.sort((a,b)=>b.score-a.score);for(const q of glassCandidates.slice(0,4))push(q.x,q.y);
   // The centre glazing can be joined to another dark component by a
   // tiny trim line; provide one additional interior upper-body exclusion
   // point if the dark material exists around the expected cabin zone.
   {let best=-1,bestD=Infinity;const tx=x0+bw*.48,ty=y0+bh*.43;
    for(let y=Math.round(y0+bh*.24);y<=Math.round(y0+bh*.57);y++)for(let x=Math.round(x0+bw*.30);x<=Math.round(x0+bw*.68);x++){const k=y*sw+x;if(!F[k]||!dark[k])continue;let d=(x-tx)**2+(y-ty)**2;if(d<bestD){bestD=d;best=k;}}
    if(best>=0)push(best%sw,(best/sw)|0);
   }
   // Choose lower dark pixels at each visible wheel-side position, avoiding
   // the background and user body seed. These are negative prompts, never
   // a substitute for the hard per-pixel guard.
   for(const frac of [.24,.80]){
    let best=-1,bestD=Infinity;const tx=x0+bw*frac,ty=y0+bh*.86;
    for(let y=Math.round(y0+bh*.65);y<=y1;y++)for(let x=x0;x<=x1;x++){let k=y*sw+x;if(!F[k]||!dark[k])continue;let d=(x-tx)**2+(y-ty)**2;if(d<bestD){bestD=d;best=k;}}
    if(best>=0)push(best%sw,(best/sw)|0);
   }
  }
  return {body,guard,seed,negativePoints,stats:{coverage:count/n,bodyPixels:count,protectedPixels:protectedCount,neutral,ambiguous,negativePoints}};
 }
 self.BodyMask={build,pick};
})();
