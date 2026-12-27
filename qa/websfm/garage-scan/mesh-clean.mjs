const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);return n>1e-8?mul(a,1/n):null};
export function cameraUp(cameras){const ups=cameras.map(c=>c.R?.[1]&&unit(mul([...c.R[1]],-1))).filter(Boolean);if(ups.length<3)return null;const sum=ups.reduce(add,[0,0,0]),confidence=Math.hypot(...sum)/ups.length;return confidence>.25?{up:unit(sum),confidence}:null}
export function cleanMesh(m,cameras){
 const orientation=cameraUp(cameras);if(!orientation)return {error:'camera orientation ambiguous'};
 let up=orientation.up;const p=m.pos,idx=m.idx,n=m.count??idx.length/3,vertex=i=>[p[3*i],p[3*i+1],p[3*i+2]],h=i=>dot(vertex(i),up);
 let lo=Infinity,hi=-Infinity,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<p.length/3;i++){const v=vertex(i),z=dot(v,up);lo=Math.min(lo,z);hi=Math.max(hi,z);for(let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k])}}
 const scale=Math.hypot(...sub(max,min));if(!(scale>1e-6&&hi-lo>scale*.03))return {error:'flat or degenerate mesh'};
 // Estimate support using both planarity and an oversized horizontal footprint.
 // A triangulated support can have an uneven top, noisy underside or a warped
 // rim, so requiring all nonplanar area to lie on one side misses those disks.
 const faces=[];let total=0;
 for(let f=0;f<n;f++){const a=vertex(idx[f*3]),b=vertex(idx[f*3+1]),c=vertex(idx[f*3+2]),normal=cross(sub(b,a),sub(c,a)),area=Math.hypot(...normal)/2;let nn=unit(normal);if(nn&&dot(nn,up)<0)nn=mul(nn,-1);const mid=mul(add(add(a,b),c),1/3);faces.push({area,nn,mid});total+=area}
 const band=Math.max(scale*.012,1e-8),candidates=faces.filter(f=>f.nn&&dot(f.nn,up)>.72&&dot(f.mid,up)<lo+(hi-lo)*.52).sort((a,b)=>b.area-a.area).slice(0,100).map(f=>({normal:f.nn,offset:dot(f.mid,f.nn)}));
 // Include the camera-up height modes: on a noisy surface no one facet need
 // have the correct normal. A binned area mode is robust to this geometry.
 const modes=new Map();for(const f of faces)if(f.nn&&dot(f.nn,up)>.70&&dot(f.mid,up)<lo+(hi-lo)*.52){const q=Math.round(dot(f.mid,up)/band);modes.set(q,(modes.get(q)||0)+f.area)}
 for(const [q] of [...modes].sort((a,b)=>b[1]-a[1]).slice(0,8))candidates.push({normal:up,offset:q*band})
 const projected=(normal)=>{const helper=Math.abs(normal[0])<.9?[1,0,0]:[0,1,0],x=unit(sub(helper,mul(normal,dot(helper,normal)))),y=cross(normal,x);return {x,y}}
 const quantile=(samples,q)=>{samples.sort((a,b)=>a[0]-b[0]);const sum=samples.reduce((n,x)=>n+x[1],0);let n=0;for(const [v,w] of samples){n+=w;if(n>=sum*q)return v}return samples.at(-1)?.[0]??0}
 const bounds2=(items,axes,q=.015)=>[axes.x,axes.y].map(axis=>{const values=items.map(f=>[dot(f.mid,axis),f.area]);return [quantile(values,q),quantile(values,1-q)]})
 const spans=b=>b.map(x=>Math.max(1e-8,x[1]-x[0]));
 const scores=[];
 for(const c of candidates){let area=0,above=0,below=0,rangeHi=-Infinity;
  for(const g of faces){if(!g.nn)continue;const d=dot(g.mid,c.normal)-c.offset;rangeHi=Math.max(rangeHi,d);if(Math.abs(d)<band*1.5&&Math.abs(dot(g.nn,c.normal))>.80)area+=g.area;else if(d>0)above+=g.area;else below+=g.area}
  if(area/total>.075&&above>total*.045&&rangeHi>band*3)scores.push({...c,area,above,below,rangeHi})
 }
 scores.sort((a,b)=>b.area-a.area);
 let best=null,standard=null,broad=null;
 for(const c of scores.slice(0,20)){
  const ax=projected(c.normal),surface=[],elevated=[],cut=Math.max(band*2.7,c.rangeHi*.19);
  for(const f of faces){if(!f.nn)continue;const d=dot(f.mid,c.normal)-c.offset;if(Math.abs(d)<band*1.5&&Math.abs(dot(f.nn,c.normal))>.80)surface.push(f);if(d>cut)elevated.push(f)}
  if(surface.length<8||elevated.length<8)continue;
  const sb=bounds2(surface,ax),eb=bounds2(elevated,ax),ss=spans(sb),es=spans(eb),ratios=ss.map((v,i)=>v/es[i]),ratio=ratios[0]*ratios[1];
  const info={...c,axes:ax,core:eb,ratio,ratios,cut,mode:'standard'};
  if(!standard&&c.area/total>.12&&c.above>c.below*2)standard=info;
  if(ratio>1.9&&Math.max(...ratios)>1.45&&Math.min(...ratios)>1.10&&c.area>c.above*.35){
   info.mode='broad';if(!broad||c.area>broad.area)broad=info
  }
 }
 best=broad||standard;
 const hasPlane=!!best;if(hasPlane)up=best.normal;
 const plane=best?.offset??0,keep=new Uint8Array(n);let planeArea=0,contactArea=0;
 // Contact map retains genuine bottom caps, feet or tires rather than
 // indiscriminately chopping every triangle on the support plane. Rasterize
 // near-ground non-horizontal surfaces, slightly dilate, then fill only
 // enclosed contact loops. Empty gaps between separate feet remain empty.
 let contact=null,footprint=null;
 if(hasPlane){
  const axes=best.axes,sp=spans(best.core),pad=Math.max(band*2,Math.min(...sp)*.09,best.rangeHi*.10);
  footprint=best.core.map(([a,b])=>[a-pad,b+pad]);const inside=(v)=>[dot(v,axes.x),dot(v,axes.y)].every((x,i)=>x>=footprint[i][0]&&x<=footprint[i][1]);
  const w=72,h=72,dx=(footprint[0][1]-footprint[0][0])/w,dy=(footprint[1][1]-footprint[1][0])/h,grid=new Uint8Array(w*h),coords=v=>[Math.floor((dot(v,axes.x)-footprint[0][0])/dx),Math.floor((dot(v,axes.y)-footprint[1][0])/dy)],mark=v=>{const [x,y]=coords(v);if(x>=0&&x<w&&y>=0&&y<h)grid[y*w+x]=1};
  for(let f=0;f<n;f++){
   const face=faces[f],vs=[0,1,2].map(k=>vertex(idx[f*3+k])),ds=vs.map(v=>dot(v,up)-plane),flat=face.nn?Math.abs(dot(face.nn,up)):0;
   if(flat>.68||Math.max(...ds)<-band||Math.min(...ds)>band*1.8||Math.max(...ds)-Math.min(...ds)<band*.30)continue;
   for(let j=0;j<3;j++){const v=vs[j],q=vs[(j+1)%3];if(!inside(v)&&!inside(q))continue;const a=coords(v),b=coords(q),steps=Math.min(160,2+Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])*1.5));for(let i=0;i<=steps;i++){const t=i/steps,z=ds[j]*(1-t)+ds[(j+1)%3]*t;if(z>=-band*1.3&&z<=band*2.0)mark(add(mul(v,1-t),mul(q,t)))}}
   if(Math.abs(dot(face.mid,up)-plane)<band*1.3)mark(face.mid)
  }
  const expanded=grid.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(grid[y*w+x])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)expanded[(y+dy)*w+x+dx]=1;
  const outside=new Uint8Array(w*h),queue=[];const visit=(x,y)=>{if(x<0||y<0||x>=w||y>=h)return;const i=y*w+x;if(expanded[i]||outside[i])return;outside[i]=1;queue.push(i)};
  for(let x=0;x<w;x++){visit(x,0);visit(x,h-1)}for(let y=0;y<h;y++){visit(0,y);visit(w-1,y)}
  for(let i=0;i<queue.length;i++){const x=queue[i]%w,y=Math.floor(queue[i]/w);visit(x-1,y);visit(x+1,y);visit(x,y-1);visit(x,y+1)}
  contact=v=>{const [x,y]=coords(v);return x>=0&&y>=0&&x<w&&y<h&&!outside[y*w+x]};
 }
 for(let i=0;i<n;i++){const f=faces[i],vs=[0,1,2].map(k=>vertex(idx[i*3+k]));f.zs=vs.map(v=>dot(v,up));f.zmid=f.zs.reduce((s,v)=>s+v,0)/3;f.flat=f.nn?Math.abs(dot(f.nn,up)):0;
  let remove=false;
  if(hasPlane){const d=f.zs.map(z=>z-plane),low=Math.max(...d)<best.cut,near=Math.abs(f.zmid-plane)<band*1.4&&f.flat>.72&&Math.max(...d)-Math.min(...d)<band*3,below=Math.max(...d)<-band;
   const inFoot=v=>[dot(v,best.axes.x),dot(v,best.axes.y)].every((x,j)=>x>=footprint[j][0]&&x<=footprint[j][1]);
   const protectedContact=near&&contact(f.mid)&&vs.every(contact);
   // Remove outside slab/rim and all unsupported planar faces. Do not remove
   // rising surfaces (leg, wheel sidewall) at or above the contact level.
   remove=below||(near&&!protectedContact)||(best.mode==='broad'&&low&&!inFoot(f.mid));
   if(protectedContact&&!remove){f.protectedContact=true;contactArea+=f.area}
  }
  if(remove){planeArea+=f.area;continue}if(f.area>0)keep[i]=1;
 }
 // UV seams duplicate positions. Weld those only for component decisions.
 const weld=new Map(),vertices=new Int32Array(p.length/3),eps=Math.max(scale*1e-5,1e-9);let vn=0;
 for(let i=0;i<vertices.length;i++){const k=vertex(i).map(x=>Math.round(x/eps)).join(',');if(!weld.has(k))weld.set(k,vn++);vertices[i]=weld.get(k)}
 const parent=Int32Array.from({length:vn},(_,i)=>i),root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i},join=(a,b)=>{a=root(a);b=root(b);if(a!==b)parent[b]=a};
 for(let f=0;f<n;f++)if(keep[f]){const a=vertices[idx[f*3]];join(a,vertices[idx[f*3+1]]);join(a,vertices[idx[f*3+2]])}
 const groups=new Map();let remain=0;
 for(let f=0;f<n;f++)if(keep[f]){const r=root(vertices[idx[f*3]]),g=groups.get(r)||{area:0,faces:[]};g.area+=faces[f].area;g.faces.push(f);groups.set(r,g);remain+=faces[f].area}
 const ranked=[...groups.values()].sort((a,b)=>b.area-a.area),largest=ranked[0];
 if(!largest||largest.faces.length<100||largest.area/remain<.62)return {error:'no coherent foreground component',orientation:orientation.confidence,planeShare:planeArea/total,componentShare:largest?.area/remain??0};
 // Keep dominant connected object plus small connected components only if they are
 // physically close and vertically overlap it (e.g. wheels, not stray islands).
 const box={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};for(const f of largest.faces)for(let k=0;k<3;k++){const v=vertex(idx[f*3+k]);for(let a=0;a<3;a++){box.min[a]=Math.min(box.min[a],v[a]);box.max[a]=Math.max(box.max[a],v[a])}}
 const diag=Math.hypot(...sub(box.max,box.min));const accepted=new Set(largest.faces);
 for(const g of ranked.slice(1)){if(g.area/largest.area<.012)continue;let c=[0,0,0],count=0;for(const f of g.faces)for(let k=0;k<3;k++){c=add(c,vertex(idx[f*3+k]));count++}c=mul(c,1/count);if(c.every((x,k)=>x>=box.min[k]-diag*.05&&x<=box.max[k]+diag*.05))for(const f of g.faces)accepted.add(f)}
 const newPos=[],newUv=[],newCol=[],newIdx=[],mapped=new Map(),outGroups=[];
 // Convert to Z-up before WebSfM's GLB exporter maps Z-up -> glTF Y-up.
 const center=mul(add(box.min,box.max),.5),helper=Math.abs(up[0])<.9?[1,0,0]:[0,1,0],xAxis=unit(sub(helper,mul(up,dot(helper,up)))),yAxis=cross(up,xAxis);
 let groupIdx=0,minZ=Infinity,maxZ=-Infinity,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,nearRemaining=0,remainArea=0;
 const sourceGroups=m.texture?.groups??[];
 for(let f=0;f<n;f++)if(accepted.has(f)){
  while(groupIdx+1<sourceGroups.length&&f>=sourceGroups[groupIdx].start+sourceGroups[groupIdx].count)groupIdx++;
  const page=sourceGroups[groupIdx]?.page??0,prev=outGroups.at(-1),start=newIdx.length/3;if(prev?.page===page)prev.count++;else outGroups.push({page,start,count:1});
  for(let k=0;k<3;k++){const i=idx[f*3+k];if(!mapped.has(i)){const v=sub(vertex(i),center),X=dot(v,xAxis),Y=dot(v,yAxis),Z=dot(v,up);mapped.set(i,newPos.length/3);newPos.push(X,Y,Z);newUv.push(m.uv[2*i],m.uv[2*i+1]);if(m.col)newCol.push(...m.col.subarray(i*3,i*3+3));minZ=Math.min(minZ,Z);maxZ=Math.max(maxZ,Z);minX=Math.min(minX,X);maxX=Math.max(maxX,X);minY=Math.min(minY,Y);maxY=Math.max(maxY,Y)}newIdx.push(mapped.get(i))}
  remainArea+=faces[f].area;if(hasPlane&&!faces[f].protectedContact&&Math.abs(faces[f].zmid-plane)<band*1.4&&faces[f].flat>.72)nearRemaining+=faces[f].area;
 }
 const nx=maxX-minX,ny=maxY-minY,nz=maxZ-minZ,aspect=nz/Math.max(nx,ny);
 // A remaining broad skirt is a quality failure even when no stable plane was
 // fitted. Compare the lower envelope to elevated geometry in the final mesh.
 const finalFaces=[];for(const f of accepted)if(faces[f].area>0)finalFaces.push(faces[f]);
 const axes={x:xAxis,y:yAxis},heights=finalFaces.map(f=>[dot(f.mid,up),f.area]),floor=quantile(heights,.02),ceiling=quantile(heights,.98),height=ceiling-floor;
 const upper=finalFaces.filter(f=>dot(f.mid,up)>floor+height*.27),lower=finalFaces.filter(f=>dot(f.mid,up)<floor+height*.18);
 let residualSkirtRatio=1,lowerShare=0;
 if(upper.length>8&&lower.length>8&&height>band){const u=spans(bounds2(upper,axes)),l=spans(bounds2(lower,axes)),r=l.map((v,i)=>v/u[i]);lowerShare=lower.reduce((a,f)=>a+f.area,0)/remainArea;residualSkirtRatio=r[0]*r[1];if(residualSkirtRatio>2.8&&Math.min(...r)>1.12&&lowerShare>.28)return {error:'oversized support remains',aspect,residualSkirtRatio,lowerShare,planeShare:planeArea/total}}
 
 if(newIdx.length<300||!(aspect>.10)||nearRemaining>remainArea*.12)return {error:'uncertain object geometry',aspect,planeShare:planeArea/total,residualPlaneShare:nearRemaining/remainArea}
 // Normalize scale strictly for viewer; no claim real physical dimensions.
 const s=1.6/Math.max(nx,ny,nz);for(let i=0;i<newPos.length;i+=3){newPos[i]*=s;newPos[i+1]*=s;newPos[i+2]=(newPos[i+2]-minZ)*s}
 const mesh={nVerts:newPos.length/3,count:newIdx.length/3,pos:new Float32Array(newPos),idx:new Uint32Array(newIdx),uv:new Float32Array(newUv),...(m.col?{col:new m.col.constructor(newCol)}:{})}
 const texture={data:m.texture.data.slice(),pages:m.texture.pages.map(p=>({...p})),groups:outGroups}
 return {mesh,texture,stats:{orientation:orientation.confidence,initialTriangles:n,triangles:mesh.count,supportPlane:hasPlane,supportMode:best?.mode??null,supportFootprintRatio:best?.ratio??null,planeShare:planeArea/total,retainedContactPlaneShare:contactArea/total,residualPlaneShare:nearRemaining/remainArea,residualSkirtRatio,lowerShare,componentShare:largest.area/remain,aspect}}
}
