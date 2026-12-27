// Fast centred-object foreground separation for contrasting backgrounds.
// Deliberately rejects low-confidence frames; no human image or network access.
const dist=(a,b)=>{let x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];return x*x+y*y+z*z}
function quant(p){return [p[0]>>4,p[1]>>4,p[2]>>4].join(',')}
function palette(points,max){const hist=new Map();for(const p of points){const k=quant(p),v=hist.get(k)||[0,0,0,0];v[0]+=p[0];v[1]+=p[1];v[2]+=p[2];v[3]++;hist.set(k,v)}return [...hist.values()].sort((a,b)=>b[3]-a[3]).slice(0,max).map(([a,b,c,n])=>[a/n,b/n,c/n]);}
function nearest(p,colors){let v=1e9;for(const c of colors)v=Math.min(v,dist(p,c));return v}
function morphology(src,w,h,dilate,r=1){const out=new Uint8Array(src.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=dilate?0:1;outer:for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(i*i+j*j>r*r)continue;const X=x+i,Y=y+j,a=X>=0&&X<w&&Y>=0&&Y<h?src[Y*w+X]:0;if(dilate&&a){v=1;break outer}if(!dilate&&!a){v=0;break outer}}out[y*w+x]=v}return out}
function centeredComponent(src,w,h){const seen=new Uint8Array(src.length),q=new Int32Array(src.length);let best=null,bestScore=0;for(let i=0;i<src.length;i++){if(!src[i]||seen[i])continue;let head=0,n=1,centerHits=0,cx=0,cy=0;seen[i]=1;q[0]=i;while(head<n){const p=q[head++],x=p%w,y=(p/w)|0;cx+=x;cy+=y;if(Math.abs(x-w*.5)<w*.19&&Math.abs(y-h*.5)<h*.23)centerHits++;for(const j of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(j>=0&&src[j]&&!seen[j]){seen[j]=1;q[n++]=j}}if(n<src.length*.01||centerHits<Math.min(n*.15,src.length*.012))continue;const centrality=Math.hypot((cx/n-w/2)/w,(cy/n-h/2)/h),score=n*(centerHits/n+.15)/(1+centrality*3);if(score>bestScore){bestScore=score;best=q.slice(0,n)}}const out=new Uint8Array(src.length);if(best)for(const p of best)out[p]=1;return out}
function fillSmallHoles(src,w,h){const seen=new Uint8Array(src.length),q=new Int32Array(src.length);for(let i=0;i<src.length;i++){if(src[i]||seen[i])continue;let head=0,n=1,edge=false;seen[i]=1;q[0]=i;while(head<n){const p=q[head++],x=p%w,y=(p/w)|0;if(!x||!y||x===w-1||y===h-1)edge=true;for(const j of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(j>=0&&!src[j]&&!seen[j]){seen[j]=1;q[n++]=j}}if(!edge&&n<src.length*.035)for(let k=0;k<n;k++)src[q[k]]=1}return src}
export function autoMask(rgba,w,h){
 const pix=[],border=[],center=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,p=[rgba[i],rgba[i+1],rgba[i+2]];pix.push(p);if(x<w*.12||x>w*.88||y<h*.10||y>h*.90)border.push(p);if(Math.abs(x-w*.5)<w*.20&&Math.abs(y-h*.43)<h*.22)center.push(p)}
 const bg=palette(border,18),fg0=palette(center,20),fg=fg0.filter(c=>nearest(c,bg)>20*20)
 if(fg.length<1)return {mask:new Uint8Array(w*h),valid:false,reason:'no contrast'}
 const raw=new Uint8Array(w*h);
 for(let i=0;i<pix.length;i++){const p=pix[i],a=nearest(p,fg),b=nearest(p,bg);raw[i]=+(b>18*18&&a<Math.min(b*.8,76*76))}
 const closed=morphology(morphology(raw,w,h,true,2),w,h,false,2),component=fillSmallHoles(centeredComponent(closed,w,h),w,h);
 const grown=morphology(component,w,h,true,2)
 let n=0,x0=w,y0=h,x1=-1,y1=-1,contrast=0,core=0;
 for(let i=0;i<grown.length;i++)if(grown[i]){const x=i%w,y=(i/w)|0;n++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);if(component[i]){contrast+=Math.sqrt(nearest(pix[i],bg));core++}}
 const area=n/(w*h),meanContrast=contrast/Math.max(1,core),touches=[x0<=1,y0<=1,x1>=w-2,y1>=h-2].filter(Boolean).length;
 const valid=area>=.035&&area<=.72&&touches<=1&&meanContrast>=24&&x1-x0>w*.12&&y1-y0>h*.12;
 return {mask:valid?grown:new Uint8Array(w*h),valid,area,meanContrast,touches,box:[x0,y0,x1,y1],reason:valid?'ok':'uncertain outline'}
}
