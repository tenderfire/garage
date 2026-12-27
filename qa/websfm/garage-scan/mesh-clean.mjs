const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);return n>1e-8?mul(a,1/n):null};
export function cameraUp(cameras){const ups=cameras.map(c=>c.R?.[1]&&unit(mul([...c.R[1]],-1))).filter(Boolean);if(ups.length<3)return null;const sum=ups.reduce(add,[0,0,0]),confidence=Math.hypot(...sum)/ups.length;return confidence>.25?{up:unit(sum),confidence}:null}
export function cleanMesh(m,cameras){
 const orientation=cameraUp(cameras);if(!orientation)return {error:'camera orientation ambiguous'};
 let up=orientation.up;const p=m.pos,idx=m.idx,n=m.count??idx.length/3,vertex=i=>[p[3*i],p[3*i+1],p[3*i+2]],h=i=>dot(vertex(i),up);
 let lo=Infinity,hi=-Infinity,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<p.length/3;i++){const v=vertex(i),z=dot(v,up);lo=Math.min(lo,z);hi=Math.max(hi,z);for(let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k])}}
 const scale=Math.hypot(...sub(max,min));if(!(scale>1e-6&&hi-lo>scale*.03))return {error:'flat or degenerate mesh'};
 // Dominant planar support: area-weighted deterministic RANSAC candidates.
 const faces=[];let total=0;
 for(let f=0;f<n;f++){const a=vertex(idx[f*3]),b=vertex(idx[f*3+1]),c=vertex(idx[f*3+2]),normal=cross(sub(b,a),sub(c,a)),area=Math.hypot(...normal)/2;let nn=unit(normal);if(nn&&dot(nn,up)<0)nn=mul(nn,-1);const mid=mul(add(add(a,b),c),1/3);faces.push({area,nn,mid});total+=area}
 const band=Math.max(scale*.012,1e-8),candidates=faces.filter(f=>f.nn&&dot(f.nn,up)>.86&&dot(f.mid,up)<lo+(hi-lo)*.48).sort((a,b)=>b.area-a.area).slice(0,100);
 let best=null,score=0;
 for(const f of candidates){const off=dot(f.mid,f.nn);let area=0,above=0,below=0;
  for(const g of faces){if(!g.nn)continue;const d=dot(g.mid,f.nn)-off;if(Math.abs(d)<band&&Math.abs(dot(g.nn,f.nn))>.91)area+=g.area;else if(d>0)above+=g.area;else below+=g.area}
  if(above>below*2&&area>score){best={normal:f.nn,offset:off};score=area}
 }
 const hasPlane=!!best&&score/total>.12;
 if(hasPlane)up=best.normal;
 const plane=best?.offset??0,keep=new Uint8Array(n);let planeArea=0;
 for(let i=0;i<n;i++){const f=faces[i];f.zs=[0,1,2].map(k=>dot(vertex(idx[i*3+k]),up));f.zmid=f.zs.reduce((s,v)=>s+v,0)/3;f.flat=f.nn?Math.abs(dot(f.nn,up)):0;
  const near=hasPlane&&Math.abs(f.zmid-plane)<band&&f.flat>.72&&Math.max(...f.zs)-Math.min(...f.zs)<band*2,below=hasPlane&&Math.max(...f.zs)<plane-band;
  if(near||below){planeArea+=f.area;continue}if(f.area>0)keep[i]=1;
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
  remainArea+=faces[f].area;if(hasPlane&&Math.abs(faces[f].zmid-plane)<band&&faces[f].flat>.72)nearRemaining+=faces[f].area;
 }
 const nx=maxX-minX,ny=maxY-minY,nz=maxZ-minZ,aspect=nz/Math.max(nx,ny);
 if(newIdx.length<300||!(aspect>.10)||nearRemaining>remainArea*.12)return {error:'uncertain object geometry',aspect,planeShare:planeArea/total,residualPlaneShare:nearRemaining/remainArea}
 // Normalize scale strictly for viewer; no claim real physical dimensions.
 const s=1.6/Math.max(nx,ny,nz);for(let i=0;i<newPos.length;i+=3){newPos[i]*=s;newPos[i+1]*=s;newPos[i+2]=(newPos[i+2]-minZ)*s}
 const mesh={nVerts:newPos.length/3,count:newIdx.length/3,pos:new Float32Array(newPos),idx:new Uint32Array(newIdx),uv:new Float32Array(newUv),...(m.col?{col:new m.col.constructor(newCol)}:{})}
 const texture={data:m.texture.data.slice(),pages:m.texture.pages.map(p=>({...p})),groups:outGroups}
 return {mesh,texture,stats:{orientation:orientation.confidence,initialTriangles:n,triangles:mesh.count,supportPlane:hasPlane,planeShare:planeArea/total,residualPlaneShare:nearRemaining/remainArea,componentShare:largest.area/remain,aspect}}
}
