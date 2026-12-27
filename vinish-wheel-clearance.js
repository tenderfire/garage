// Some Vinish vehicles have an originally continuous undertray plate across
// the four wheel wells. Dark stock tyres hid its edge; replacement tyres
// alone cannot remove that geometry. Cut only the measured undertray in
// affected models, without changing body panels, axles or suspension.
const affected = new Set(['luxury-suv','boxy-off-roader','desert-performance-pickup','soft-top-4x4','expedition-truck']);

function intersect(a,b,t){
 const values={};
 for(const k of Object.keys(a.values))values[k]=a.values[k].map((x,i)=>x+(b.values[k][i]-x)*t);
 return {point:a.point.clone().lerp(b.point,t),values};
}
// Subtract a convex rectangular wheel pocket by successively partitioning a
// polygon into the exterior of each face and the still-interior remainder.
// Attribute interpolation retains original UVs, colors and smooth normals.
function subtract(poly,box){
 if(!poly.length)return [];
 const axes=['x','y','z'];
 if(axes.some(k=>poly.every(v=>v.point[k]<box.min[k])||poly.every(v=>v.point[k]>box.max[k])))return [poly];
 let remainder=poly,kept=[];
 for(const axis of axes)for(const sign of [1,-1]){
  const border=sign===1?box.min[axis]:box.max[axis],distance=v=>sign*(v.point[axis]-border);
  if(!remainder.length)return kept;
  const ds=remainder.map(distance);
  if(ds.every(d=>d>=-1e-10))continue;
  if(ds.every(d=>d<=1e-10)){kept.push(remainder);return kept;}
  const incoming=[],outgoing=[];
  for(let i=0;i<remainder.length;i++){
   const j=(i+1)%remainder.length,a=remainder[i],b=remainder[j],da=ds[i],db=ds[j];
   if(da>=-1e-10)incoming.push(a);
   if(da<=1e-10)outgoing.push(a);
   if((da>1e-10&&db< -1e-10)||(da< -1e-10&&db>1e-10)){
    const c=intersect(a,b,da/(da-db));incoming.push(c);outgoing.push(c);
   }
  }
  if(outgoing.length>=3)kept.push(outgoing);
  remainder=incoming;
 }
 // Remaining interior has been cut; all emitted polygons lie outside.
 return kept;
}

export function carveVinishWheelWells(T,car,name,wheelMeta,maxRatio=1.08){
 if(!affected.has(name))return false;
 const source=car.getObjectByName('Vehicle_Under'),wheels=[...(wheelMeta?.front||[]),...(wheelMeta?.rear||[])];
 if(!source?.isMesh||wheels.length!==4||source.userData.wheelWellsCut)return false;
 car.updateWorldMatrix(true,true);
 const geo=source.geometry,attrs=geo.attributes,idx=geo.index,transform=car.matrixWorld.clone().invert().multiply(source.matrixWorld);
 const bounds=source.geometry.boundingBox||new T.Box3().setFromBufferAttribute(attrs.position);
 const inCar=bounds.clone().applyMatrix4(transform);
 const pockets=wheels.map(m=>{
  const side=Math.sign(m.pos.x),r=m.r*Math.max(1,maxRatio)+.05,inner=Math.abs(m.pos.x)-m.width*.5-.045;
  return new T.Box3(new T.Vector3(side<0?inCar.min.x-.01:inner,inCar.min.y-.01,m.pos.z-r),
   new T.Vector3(side<0?-inner:inCar.max.x+.01,Math.max(inCar.max.y+.01,m.pos.y+r),m.pos.z+r));
 });
 if(pockets.some(b=>b.isEmpty()))return false;
 const data=Object.fromEntries(Object.keys(attrs).map(k=>[k,[]]));
 let cut=0;
 const read=i=>({point:new T.Vector3().fromBufferAttribute(attrs.position,i).applyMatrix4(transform),values:Object.fromEntries(Object.entries(attrs).map(([k,a])=>[k,Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j))]))});
 const append=(a,b,c)=>{if(b.point.clone().sub(a.point).cross(c.point.clone().sub(a.point)).lengthSq()<1e-18)return;for(const v of [a,b,c])for(const key of Object.keys(attrs))data[key].push(...v.values[key]);};
 for(let i=0;i<(idx?.count||attrs.position.count);i+=3){
  const tri=[0,1,2].map(j=>read(idx?idx.getX(i+j):i+j));
  const box=new T.Box3().setFromPoints(tri.map(v=>v.point));
  const relevant=pockets.filter(b=>box.intersectsBox(b));
  if(!relevant.length){append(...tri);continue;}
  let polygons=[tri];
  for(const pocket of relevant)polygons=polygons.flatMap(p=>subtract(p,pocket));
  if(polygons.length!==1||polygons[0]!==tri)cut++;
  for(const poly of polygons)for(let j=1;j<poly.length-1;j++)append(poly[0],poly[j],poly[j+1]);
 }
 if(!cut||!data.position.length)return false;
 const fixed=new T.BufferGeometry();
 for(const [k,a] of Object.entries(attrs))fixed.setAttribute(k,new T.Float32BufferAttribute(data[k],a.itemSize));
 fixed.computeBoundingBox();fixed.computeBoundingSphere();
 source.geometry=fixed;source.userData.wheelWellsCut=true;geo.dispose();
 return true;
}
