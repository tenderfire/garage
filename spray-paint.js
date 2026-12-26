// Surface-local spray paint. Each dab is clipped against the picked material's
// original triangles; original UVs are retained for mixed-material paint masks.
// All dabs of one surface share a single transparent drawcall and dynamic buffer.
export const MAX_SPRAY_DABS=1600;
export function cleanSpray(dabs){
 if(!Array.isArray(dabs))return [];
 return dabs.filter(d=>d&&typeof d.n==='string'&&d.n.length<=180&&Array.isArray(d.p)&&d.p.length<=24&&d.p.every(i=>Number.isInteger(i)&&i>=0&&i<4096)&&Number.isInteger(d.i)&&d.i>=0&&d.i<64&&Array.isArray(d.m)&&d.m.length===16&&d.m.every(x=>Number.isFinite(x)&&Math.abs(x)<10000)&&/^#[0-9a-f]{6}$/i.test(d.c)).slice(-MAX_SPRAY_DABS);
}
export function createSurfaceSpray(T){
 const grids=new WeakMap(),layers=new Map(),dirty=new Set(),DEPTH=.40;
 const clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
 function path(root,mesh){let p=[];for(let o=mesh;o!==root;o=o.parent){if(!o?.parent)return null;p.unshift(o.parent.children.indexOf(o));}return p}
 function atPath(root,p){let o=root;for(let i of p)o=o?.children[i];return o}
 function getGrid(geo){
  let g=grids.get(geo);if(g)return g;
  const pos=geo.attributes.position,normal=geo.attributes.normal,uv=geo.attributes.uv,idx=geo.index,count=Math.floor((idx?idx.count:pos.count)/3);
  geo.computeBoundingBox();const b=geo.boundingBox,sz=b.getSize(new T.Vector3()),N=14,step=sz.clone().divideScalar(N);step.x=Math.max(step.x,1e-5);step.y=Math.max(step.y,1e-5);step.z=Math.max(step.z,1e-5);
  const cell=p=>[clamp(Math.floor((p.x-b.min.x)/step.x),0,N-1),clamp(Math.floor((p.y-b.min.y)/step.y),0,N-1),clamp(Math.floor((p.z-b.min.z)/step.z),0,N-1)];
  const cells=new Map(),a=new T.Vector3(),v=new T.Vector3(),lo=new T.Vector3(),hi=new T.Vector3(),mats=new Uint8Array(count);
  for(const block of geo.groups)for(let f=Math.max(0,Math.floor(block.start/3));f<Math.min(count,Math.ceil((block.start+block.count)/3));f++)mats[f]=block.materialIndex||0;
  const vertex=(f,i)=>idx?idx.getX(f*3+i):f*3+i,key=(x,y,z)=>x+N*(y+N*z);
  for(let f=0;f<count;f++){
   a.fromBufferAttribute(pos,vertex(f,0));lo.copy(a);hi.copy(a);
   for(let j=1;j<3;j++){v.fromBufferAttribute(pos,vertex(f,j));lo.min(v);hi.max(v)}
   let l=cell(lo),h=cell(hi);
   for(let x=l[0];x<=h[0];x++)for(let y=l[1];y<=h[1];y++)for(let z=l[2];z<=h[2];z++){let k=key(x,y,z),arr=cells.get(k);if(!arr){arr=[];cells.set(k,arr)}arr.push(f)}
  }
  g={pos,normal,uv,vertex,mats,query(lo,hi){let l=cell(lo),h=cell(hi),out=new Set();for(let x=l[0];x<=h[0];x++)for(let y=l[1];y<=h[1];y++)for(let z=l[2];z<=h[2];z++){for(let f of cells.get(key(x,y,z))||[])out.add(f)}return out}};grids.set(geo,g);return g;
 }
 function projectedTriangles(mesh,r){
  const inv=new T.Matrix4().fromArray(r.m);if(Math.abs(inv.determinant())<1e-14)return null;
  const toBrush=inv.clone().invert(),nmat=new T.Matrix3().getNormalMatrix(toBrush),grid=getGrid(mesh.geometry),lo=new T.Vector3(Infinity,Infinity,Infinity),hi=new T.Vector3(-Infinity,-Infinity,-Infinity);
  for(let x of [-1,1])for(let y of [-1,1])for(let z of [-DEPTH,DEPTH]){let p=new T.Vector3(x,y,z).applyMatrix4(inv);lo.min(p);hi.max(p)}
  const out=[],c=new T.Color(r.c);
  const lerp=(a,b,t)=>({b:a.b.clone().lerp(b.b,t),p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t),u:a.u.clone().lerp(b.u,t)});
  function clip(poly,k,sign,d){let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],da=sign*a.b.getComponent(k)-d,db=sign*b.b.getComponent(k)-d,ain=da<=1e-6,bin=db<=1e-6;if(ain)out.push(a);if(ain!==bin)out.push(lerp(a,b,da/(da-db)));}return out}
  for(let f of grid.query(lo,hi)){
   if(Array.isArray(mesh.material)&&grid.mats[f]!==r.i)continue;
   let p=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(grid.pos,grid.vertex(f,j))),pnormal=new T.Vector3().subVectors(p[1],p[0]).cross(new T.Vector3().subVectors(p[2],p[0])).normalize();
   if(grid.normal){pnormal.set(0,0,0);for(let j of [0,1,2])pnormal.add(new T.Vector3().fromBufferAttribute(grid.normal,grid.vertex(f,j)));pnormal.normalize()}
   if(pnormal.clone().applyNormalMatrix(nmat).z<.16)continue;
   let poly=p.map((v,j)=>({p:v,b:v.clone().applyMatrix4(toBrush),n:grid.normal?new T.Vector3().fromBufferAttribute(grid.normal,grid.vertex(f,j)):pnormal.clone(),u:grid.uv?new T.Vector2().fromBufferAttribute(grid.uv,grid.vertex(f,j)):new T.Vector2()}));
   if([0,1,2].some(k=>{let v=poly.map(a=>a.b.getComponent(k)),d=k===2?DEPTH:1;return Math.min(...v)>d||Math.max(...v)<-d}))continue;
   for(let k=0;k<3&&poly.length;k++)for(let sign of [-1,1]){poly=clip(poly,k,sign,k===2?DEPTH:1);if(poly.length<3)break}
   if(poly.length<3)continue;
   for(let j=1;j+1<poly.length;j++)for(let v of [poly[0],poly[j],poly[j+1]])out.push(v.p.x,v.p.y,v.p.z,v.n.x,v.n.y,v.n.z,v.u.x,v.u.y,v.b.x,v.b.y,c.r,c.g,c.b);
  }
  return out.length?out:null;
 }
 function maskTexture(d){
  if(!d?.mask)return null;
  let bytes=new Uint8Array(d.w*d.h*4);for(let i=0;i<d.mask.length;i++){bytes[4*i]=bytes[4*i+1]=bytes[4*i+2]=255;bytes[4*i+3]=Math.round(255*clamp((d.mask[i]-.30)/.45,0,1))}
  let t=new T.DataTexture(bytes,d.w,d.h,T.RGBAFormat);t.flipY=d.tex?.flipY??false;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=d.tex?.wrapS??T.ClampToEdgeWrapping;t.wrapT=d.tex?.wrapT??T.ClampToEdgeWrapping;
  if(d.tex){t.offset.copy(d.tex.offset);t.repeat.copy(d.tex.repeat);t.center.copy(d.tex.center);t.rotation=d.tex.rotation;t.matrixAutoUpdate=d.tex.matrixAutoUpdate;t.matrix.copy(d.tex.matrix)}
  t.needsUpdate=true;return t;
 }
 function layerFor(mesh,i,d){
  let byMat=layers.get(mesh);if(!byMat){byMat=new Map();layers.set(mesh,byMat)}
  let layer=byMat.get(i);if(layer)return layer;
  let map=maskTexture(d),base=Array.isArray(mesh.material)?mesh.material[i]:mesh.material;
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,transparent:true,depthWrite:false,alphaTest:.025,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,roughness:Math.max(.32,base.roughness??.53),metalness:Math.min(.24,base.metalness??.08)});
  mat.customProgramCacheKey=()=> 'garage-mesh-spray-01';
  mat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 sprayUV; varying vec2 vSprayUV;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSprayUV=sprayUV;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSprayUV;').replace('#include <alphamap_fragment>','#include <alphamap_fragment>\nfloat brushD=length(vSprayUV); float brushGrain=fract(sin(dot(floor(vSprayUV*95.0),vec2(12.9898,78.233)))*43758.5453); diffuseColor.a*=0.98*(1.0-smoothstep(0.65+0.07*brushGrain,0.99,brushD));');
  };
  const geometry=new T.BufferGeometry(),o=new T.Mesh(geometry,mat);o.name='LocalSprayPaint';o.userData.sprayOverlay=true;o.raycast=()=>{};o.frustumCulled=false;o.renderOrder=-1;o.receiveShadow=true;mesh.add(o);
  layer={o,geometry,mat,map,count:0,cap:0,attrs:null};byMat.set(i,layer);return layer;
 }
 const specs=[['position',3],['normal',3],['uv',2],['sprayUV',2],['color',3]];
 function append(layer,raw){
  let end=layer.count+raw.length/13;
  if(end>layer.cap){
   const cap=Math.max(512,Math.ceil(1.7*layer.cap),end),prev=layer.attrs;
   // Replace/dispose old buffer storage only on growth.
   let geo=new T.BufferGeometry(),attrs={};
   for(let [name,size] of specs){let arr=new Float32Array(cap*size);if(prev)arr.set(prev[name].array.subarray(0,layer.count*size));let attr=new T.BufferAttribute(arr,size).setUsage(T.DynamicDrawUsage);geo.setAttribute(name,attr);attrs[name]=attr;}
   layer.geometry.dispose();layer.o.geometry=layer.geometry=geo;layer.attrs=attrs;layer.cap=cap;
  }
  const start=layer.count;
  for(let j=0;j<raw.length;j+=13){let v=start+j/13,k=j;for(let [name,size] of specs){let arr=layer.attrs[name].array;for(let i=0;i<size;i++)arr[v*size+i]=raw[k++]}}
  layer.count=end;layer.geometry.setDrawRange(0,end);for(let [name,size] of specs){let a=layer.attrs[name];a.addUpdateRange(start*size,(end-start)*size);a.needsUpdate=true}dirty.add(layer);
 }
 function apply(mesh,r,d){let raw=projectedTriangles(mesh,r);if(!raw)return false;append(layerFor(mesh,r.i,d),raw);return true;}
 function record(root,hit,radius,color){
  let mesh=hit.object,p=path(root,mesh);if(!p||!hit.face)return null;
  let n=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(mesh.matrixWorld)),up=Math.abs(n.y)>.86?new T.Vector3(0,0,-1):new T.Vector3(0,1,0),proj=new T.Matrix4().lookAt(hit.point.clone().add(n),hit.point,up);
  proj.setPosition(hit.point);proj.scale(new T.Vector3(radius,radius,radius));
  let local=new T.Matrix4().copy(mesh.matrixWorld).invert().multiply(proj);
  return {n:mesh.name||'',p,i:hit.face.materialIndex||0,m:local.toArray().map(x=>+x.toFixed(5)),c:color};
 }
 // Remap only failed old strokes onto the nearest same-surface outward triangle.
 // The cached mesh grid bounds the cost even on high-resolution replacement bodies.
 function reproject(mesh,r,maxDistance=.20){
  const grid=getGrid(mesh.geometry),origin=new T.Vector3(r.m[12],r.m[13],r.m[14]),n=new T.Vector3(r.m[8],r.m[9],r.m[10]).normalize(),lo=origin.clone().addScalar(-maxDistance),hi=origin.clone().addScalar(maxDistance),v=[new T.Vector3(),new T.Vector3(),new T.Vector3()],a=new T.Vector3(),b=new T.Vector3(),normal=new T.Vector3(),triangle=new T.Triangle(),closest=new T.Vector3();let best=maxDistance*maxDistance,point=null;
  for(const f of grid.query(lo,hi)){if(Array.isArray(mesh.material)&&grid.mats[f]!==r.i)continue;for(let j=0;j<3;j++)v[j].fromBufferAttribute(grid.pos,grid.vertex(f,j));normal.crossVectors(a.subVectors(v[1],v[0]),b.subVectors(v[2],v[0]));if(normal.lengthSq()<1e-14||normal.normalize().dot(n)<.50)continue;triangle.set(...v);triangle.closestPointToPoint(origin,closest);let d=closest.distanceToSquared(origin);if(d<best){best=d;point=closest.clone();}}
  if(!point)return null;const m=r.m.slice();m.splice(12,3,...point.toArray());return {...r,m};
 }
 function find(root,d){let o=atPath(root,d.p);if(o?.isMesh&&o.name===d.n&&!o.userData.sprayOverlay)return o;return d.n?root.getObjectByName(d.n):null}
 function clear(){for(let byMat of layers.values())for(let l of byMat.values()){l.o.removeFromParent();l.geometry.dispose();l.mat.dispose();l.map?.dispose()}layers.clear();dirty.clear()}
 return {record,apply,find,reproject,clear,layerCount:()=>layers.size};
}
