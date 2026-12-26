// Some Vinish models split the upper half of the door-mounted mirrors into
// material-batched root meshes. The lower halves already follow the doors.
// Audit exact connected components and reparent only the detached islands.
const specs={
 'mid-engine-supercar':{doors:['Front_Door','Door_L'],meshes:['Vehicle_Mirror','Vehicle_Carbon'],x:.79,y:[.78,1.02],z:[.48,.70]},
 'v12-grand-tourer':{doors:['Front_Door','Door_L'],meshes:['Vehicle_Mirror','Vehicle_Piano','Vehicle_Lamp_Amber','Vehicle_Paint_Copper_body'],x:.82,y:[.88,1.09],z:[.30,.53]},
 'flagship-luxury-saloon':{doors:['Front_Door','Door_FL'],meshes:['Vehicle_Chrome','Vehicle_Lamp_Amber','Vehicle_Mirror','Vehicle_Paint_Silver_Pearl'],x:.91,y:[1.07,1.28],z:[.70,.96]},
 'luxury-suv':{doors:['Door_FR','Door_FL'],meshes:['Vehicle_Lamp_Amber','Vehicle_Mirror','Vehicle_Piano','Vehicle_Paint_Obsidian_body'],x:.93,y:[1.05,1.26],z:[.49,.78]},
 'electric-luxury-fastback':{doors:['Front_Door','Door_FL'],meshes:['Vehicle_Lamp_Amber','Vehicle_Mirror','Vehicle_Piano'],x:.83,y:[.93,1.10],z:[.53,.76]}
};
function subset(T,g,triangles){
 const out=new T.BufferGeometry(),remap=new Map(),vertices=[],indices=[];
 for(const a of triangles){if(!remap.has(a)){remap.set(a,vertices.length);vertices.push(a);}indices.push(remap.get(a));}
 for(const [name,attr] of Object.entries(g.attributes)){
  const source=attr.isInterleavedBufferAttribute?attr.data.array:attr.array,arr=new source.constructor(vertices.length*attr.itemSize);
  for(let i=0;i<vertices.length;i++){const j=vertices[i],off=attr.isInterleavedBufferAttribute?j*attr.data.stride+attr.offset:j*attr.itemSize;for(let k=0;k<attr.itemSize;k++)arr[i*attr.itemSize+k]=source[off+k];}
  out.setAttribute(name,new T.BufferAttribute(arr,attr.itemSize,attr.normalized));
 }
 out.setIndex(new T.BufferAttribute(vertices.length>65535?new Uint32Array(indices):new Uint16Array(indices),1));out.computeBoundingBox();out.computeBoundingSphere();return out;
}
export function attachDoorMirrorFragments(T,car,name){
 const spec=specs[name];if(!spec||!car||car.userData.mirrorsAssigned)return [];
 const doors=spec.doors.map(n=>car.getObjectByName(n));if(doors.some(d=>!d))return [];
 car.userData.mirrorsAssigned=true;car.updateWorldMatrix(true,true);
 const report=[],sources=[];
 car.traverse(o=>{if(o.isMesh&&spec.meshes.includes(o.name)&&!Array.isArray(o.material)&&!Object.keys(o.geometry.morphAttributes||{}).length)sources.push(o)});
 for(const o of sources){
  const g=o.geometry,pos=g.attributes.position,idx=g.index,n=idx?idx.count:pos.count,vertices=[],p=Int32Array.from({length:pos.count},(_,i)=>i),byPoint=new Map();
  const find=i=>{while(p[i]!==i){p[i]=p[p[i]];i=p[i]}return i},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)p[b]=a};
  const v=new T.Vector3(),inverse=car.matrixWorld.clone().invert();
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).applyMatrix4(inverse);vertices.push(v.clone());
   const key=v.toArray().map(x=>Math.round(x*10000)).join(',');if(byPoint.has(key))join(i,byPoint.get(key));else byPoint.set(key,i);
  }
  for(let j=0;j<n;j+=3){const a=idx?idx.getX(j):j,b=idx?idx.getX(j+1):j+1,c=idx?idx.getX(j+2):j+2;join(a,b);join(a,c);}
  const bb=new Map();for(let i=0;i<pos.count;i++){const k=find(i);if(!bb.has(k))bb.set(k,new T.Box3());bb.get(k).expandByPoint(vertices[i]);}
  const owner=new Map();for(const [k,b] of bb){const side=b.min.x>spec.x?1:b.max.x< -spec.x?0:-1;if(side<0||b.min.y<spec.y[0]||b.max.y>spec.y[1]||b.min.z<spec.z[0]||b.max.z>spec.z[1])continue;owner.set(k,side);}
  if(!owner.size)continue;
  const tris=[[],[],[]];for(let j=0;j<n;j+=3){const a=idx?idx.getX(j):j,b=idx?idx.getX(j+1):j+1,c=idx?idx.getX(j+2):j+2;tris[owner.get(find(a))??2].push(a,b,c);}
  if(!tris[0].length&&!tris[1].length)continue;
  for(let s=0;s<2;s++)if(tris[s].length){const part=o.clone(false);part.geometry=subset(T,g,tris[s]);part.name=o.name+'__mirror_'+(s?'L':'R');part.userData={...o.userData,doorAccessory:true,mirrorMounted:true};o.parent.add(part);part.updateWorldMatrix(true,false);doors[s].attach(part);report.push({mesh:o.name,door:doors[s].name,triangles:tris[s].length/3});}
  if(tris[2].length){o.geometry=subset(T,g,tris[2]);}else{o.removeFromParent();}
  // Original geometry is no longer referenced by the retained pieces.
  g.dispose();
 }
 return report;
}
