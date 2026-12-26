import {RetakeView,requireConsistentViews} from './quality.mjs';
// Orthographic multi-view silhouette visual hull. Eight equally spaced side
// views, fixed scale, horizontal optical axis, toy rotating around a vertical
// axis. This is intentionally a coarse visual hull, not photogrammetry.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function bounds(mask,w,h){
 let x0=w,y0=h,x1=-1,y1=-1,count=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x]){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);count++;}
 return {x0,y0,x1,y1,count,w:x1-x0+1,h:y1-y0+1};
}
function distance(mask,w,h,inside){
 const d=new Float32Array(w*h),inf=w+h;
 for(let i=0;i<d.length;i++)d[i]=!!mask[i]===inside?0:inf;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,v=d[i];if(x)v=Math.min(v,d[i-1]+1);if(y){v=Math.min(v,d[i-w]+1);if(x)v=Math.min(v,d[i-w-1]+1.414);if(x<w-1)v=Math.min(v,d[i-w+1]+1.414);}d[i]=v;}
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){let i=y*w+x,v=d[i];if(x<w-1)v=Math.min(v,d[i+1]+1);if(y<h-1){v=Math.min(v,d[i+w]+1);if(x)v=Math.min(v,d[i+w-1]+1.414);if(x<w-1)v=Math.min(v,d[i+w+1]+1.414);}d[i]=v;}
 return d;
}
function sdf(mask,w,h){
 const a=distance(mask,w,h,true),b=distance(mask,w,h,false);
 return Float32Array.from(a,(x,i)=>mask[i]?b[i]-.5:.5-x);
}
function bilinear(a,w,h,x,y){
 if(x<0||y<0||x>w-1||y>h-1)return -Math.max(1,Math.abs(x-clamp(x,0,w-1)),Math.abs(y-clamp(y,0,h-1)));
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,I=Math.min(w-1,i+1),J=Math.min(h-1,j+1);
 return (a[j*w+i]*(1-u)+a[j*w+I]*u)*(1-v)+(a[J*w+i]*(1-u)+a[J*w+I]*u)*v;
}
export function normalizeViews(views){
 if(views.length!==8)throw Error('Нужны восемь фотографий по кругу.');
 const data=views.map((v,i)=>{
  if(v.mask.length!==v.w*v.h||v.rgba.length!==v.w*v.h*4)throw Error('Неверные данные фотографии.');
  const b=bounds(v.mask,v.w,v.h);
  if(b.count<.012*v.w*v.h||b.count>.82*v.w*v.h||b.x0<2||b.y0<2||b.x1>=v.w-2||b.y1>=v.h-2)throw new RetakeView(i,'Ракурс '+(i+1)+': выдели игрушку целиком, не касаясь краёв кадра. Остальные ракурсы на месте.');
  const theta=i*Math.PI/4;return {...v,b,theta,cos:Math.cos(theta),sin:Math.sin(theta)};
 });
 requireConsistentViews(data);
 for(const v of data)v.field=sdf(v.mask,v.w,v.h);
 // Align opposing pairs by their combined silhouette support. Equal physical
 // pixel scales are essential; use one common robust scale, never independently
 // stretch silhouettes to identical widths.
 const heights=data.map(v=>v.b.h).sort((a,b)=>a-b),height=(heights[3]+heights[4])/2;
 if(heights[0]<height*.68||heights[7]>height*1.35)throw Error('Размер игрушки на фото слишком различается. Держи телефон на одном месте.');
 const scale=Math.max(...data.map(v=>v.b.w),height),heightWorld=height/scale;
 for(let i=0;i<4;i++){
  const a=data[i],b=data[i+4],ma=(a.b.x0+a.b.x1)/2,mb=(b.b.x0+b.b.x1)/2;
  // With the turntable center at the frame center, opposite asymmetric
  // silhouettes should mirror. Center the paired support after approximate
  // camera centering; keep all shared physical dimensions.
  const skew=(ma-a.w/2-(mb-b.w/2))/2;
  a.cx=ma-skew;b.cx=mb+skew;
  // align bottom, but preserve per-view scale and top constraints
  a.cy=a.b.y1+.5;b.cy=b.b.y1+.5;
 }
 return {views:data,scale,heightWorld};
}
const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
export function buildHull(input,{resolution=54,progress=()=>{}}={}){
 const {views,scale,heightWorld}=normalizeViews(input);
 const n=clamp(Math.round(resolution),28,68),step=1.36/n,lo=-.68,lowY=-step*2,ny=Math.ceil((heightWorld+step*4)/step),W=n+1,H=ny+1;
 const values=new Float32Array(W*W*H),idx=(x,y,z)=>(y*W+z)*W+x;
 function projection(v,p){return [v.cx+(v.cos*p[0]-v.sin*p[2])*scale,v.cy-p[1]*scale]}
 function field(p){let m=Infinity;for(const v of views){const [x,y]=projection(v,p);m=Math.min(m,bilinear(v.field,v.w,v.h,x,y));}return Math.min(m+1.6,p[1]*scale+.5,(heightWorld+.07-p[1])*scale);}
 for(let y=0;y<H;y++){for(let z=0;z<W;z++)for(let x=0;x<W;x++)values[idx(x,y,z)]=field([lo+x*step,lowY+y*step,lo+z*step]);progress(Math.round(5+35*y/ny));}
 let positions=[],normals=[],colors=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],triangles=0,volume=0;
 function grad(p){const e=step*.4,g=[];for(let i=0;i<3;i++){let a=[...p],b=[...p];a[i]+=e;b[i]-=e;g[i]=(field(b)-field(a))/(2*e);}let d=Math.hypot(...g)||1;return g.map(x=>x/d);}
 function color(p,normal){let sum=[0,0,0],weights=0;for(const v of views){
  const facing=normal[0]*v.sin+normal[2]*v.cos;
  const [x,y]=projection(v,p),xx=Math.round(x),yy=Math.round(y);
  if(xx<0||xx>=v.w||yy<0||yy>=v.h)continue;
  // Use only foreground pixels. At a silhouette edge pick nearest inside
  // pixel to avoid bleeding the background into the reconstructed surface.
  let best=v.mask[yy*v.w+xx]?(yy*v.w+xx)*4:-1,dd=best>=0?0:99;if(best<0)for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){let X=xx+i,Y=yy+j,d=i*i+j*j;if(X>=0&&X<v.w&&Y>=0&&Y<v.h&&v.mask[Y*v.w+X]&&d<dd){best=(Y*v.w+X)*4;dd=d;}}
  if(best<0)continue;const w=Math.pow(Math.max(.04,facing),4)/(1+dd*.5);weights+=w;
  for(let k=0;k<3;k++){const srgb=v.rgba[best+k]/255,lin=srgb<=.04045?srgb/12.92:((srgb+.055)/1.055)**2.4;sum[k]+=lin*w;}
 }
 return weights?sum.map(x=>x/weights):[.28,.30,.32];}
 const vertexCache=new Map();
 function vertex(p){const key=p.map(x=>Math.round(x/step*1e5)).join(':');let v=vertexCache.get(key);if(!v){const normal=grad(p);v={p,n:normal,color:color(p,normal)};vertexCache.set(key,v);}return v;}
 function triangle(a,b,c){if(++triangles>280000)throw Error('Модель слишком сложная.');const A=vertex(a),B=vertex(b),C=vertex(c),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);const face=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 if(Math.hypot(...face)<1e-10){triangles--;return}
 const ordered=face.reduce((s,x,i)=>s+x*(A.n[i]+B.n[i]+C.n[i]),0)<0?[A,C,B]:[A,B,C];
 for(const {p,n,color} of ordered){positions.push(...p);normals.push(...n);colors.push(...color);for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}}
 }
 function cross(a,b){const t=clamp(a.v/(a.v-b.v),0,1);return a.p.map((x,i)=>x+(b.p[i]-x)*t);}
 for(let y=0;y<ny;y++){
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
   const ps=corners.map(([dx,dy,dz])=>({p:[lo+(x+dx)*step,lowY+(y+dy)*step,lo+(z+dz)*step],v:values[idx(x+dx,y+dy,z+dz)]}));
   const count=ps.filter(p=>p.v>0).length;if(count===8){volume+=step**3;continue;}if(!count)continue;volume+=step**3*count/8;
   for(const t of tets){const pos=t.map(i=>ps[i]).filter(p=>p.v>0),neg=t.map(i=>ps[i]).filter(p=>p.v<=0);
    if(pos.length===1)triangle(...neg.map(b=>cross(pos[0],b)));
    else if(pos.length===3)triangle(...pos.map(a=>cross(a,neg[0])));
    else if(pos.length===2){const [a,b]=pos,[c,d]=neg,A=cross(a,c),B=cross(a,d),C=cross(b,c),D=cross(b,d);triangle(A,B,C);triangle(B,D,C);}
   }
  }progress(Math.round(40+59*(y+1)/ny));
 }
 if(triangles<80||volume<.0004)throw Error('Силуэты не совпали. Проверь углы, маски и одинаковый размер игрушки.');
 const center=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
 for(let i=0;i<positions.length;i+=3)for(let k=0;k<3;k++)positions[i+k]-=center[k];
 progress(100);
 return {positions:new Float32Array(positions),normals:new Float32Array(normals),colors:new Float32Array(colors),stats:{triangles,volume,dimensions:max.map((x,i)=>x-min[i]),resolution:n,views:8}};
}
