// A decal is a thin, connected patch of the clicked outward-facing surface.
// Never project a box through both sheets of a body panel.
import {DecalGeometry} from './assets/three/DecalGeometry.js';
const rejectMaterial=/glass|window|windshield|frit|rack|trim|rubber|tire|rim|seat|interior|headliner|skin|carpet/i;
export function surfaceDecal(T,mesh,point,normal,size){
 const source=mesh.geometry,positions=source?.attributes?.position,normals=source?.attributes?.normal,idx=source?.index;
 if(!positions||size<=0)return null;
 mesh.updateWorldMatrix(true,false);const n=normal.clone().normalize(),up=Math.abs(n.y)>.80?new T.Vector3(0,0,-1):new T.Vector3(0,1,0);
 const projectRot=new T.Matrix4().lookAt(point.clone().add(n),point,up),e=new T.Euler().setFromRotationMatrix(projectRot);
 const projector=new T.Matrix4().makeRotationFromEuler(e).setPosition(point),inv=projector.clone().invert();
 const orientationSign=mesh.matrixWorld.determinant()<0?-1:1,half=size/2,behind=T.MathUtils.clamp(size*.12,.028,.075),ahead=T.MathUtils.clamp(size*.025,.006,.016);
 const tris=[],tri=new T.Triangle(),v=[new T.Vector3(),new T.Vector3(),new T.Vector3()],world=v.map(()=>new T.Vector3()),pr=v.map(()=>new T.Vector3()),fn=new T.Vector3(),closest=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
 const q=1e5,key=p=>Math.round(p.x*q)+','+Math.round(p.y*q)+','+Math.round(p.z*q),edges=new Map();
 let seed=null,min=Infinity;
 const count=idx?idx.count:positions.count,groups=source.groups;
 for(let i=0;i+2<count;i+=3){
  let group=groups.length?groups.find(g=>i>=g.start&&i<g.start+g.count):null,mi=group?.materialIndex||0,mat=Array.isArray(mesh.material)?mesh.material[mi]:mesh.material;
  if(!mat||rejectMaterial.test(mat.name||''))continue;
  const ids=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);
  for(let j=0;j<3;j++){v[j].fromBufferAttribute(positions,ids[j]);world[j].copy(v[j]).applyMatrix4(mesh.matrixWorld);pr[j].copy(world[j]).applyMatrix4(inv);}
  // Geometric winding (not smoothed vertex normals) rejects the inner/reverse face.
  fn.crossVectors(a.subVectors(world[1],world[0]),b.subVectors(world[2],world[0])).multiplyScalar(orientationSign);if(fn.lengthSq()<1e-14||fn.normalize().dot(n)<.30)continue;
  if(pr.every(p=>p.x<-half)||pr.every(p=>p.x>half)||pr.every(p=>p.y<-half)||pr.every(p=>p.y>half)||pr.every(p=>p.z<-behind)||pr.every(p=>p.z>ahead))continue;
  tri.set(...world);tri.closestPointToPoint(point,closest);let d=closest.distanceToSquared(point);
  const rec={ids,keys:v.map(key),normal:fn.clone(),index:tris.length,material:mi};tris.push(rec);
  if(d<min){min=d;seed=rec;}
 }
 // Stored recipes use car-relative coordinates on the original closed surface.
 // Do not jump to a different shell if the target geometry has changed.
 if(!seed||min>Math.pow(Math.max(.012,size*.04),2))return null;
 for(const t of tris){for(let j=0;j<3;j++){let p=t.keys[j],q=t.keys[(j+1)%3],edge=p<q?p+';'+q:q+';'+p;if(!edges.has(edge))edges.set(edge,[]);edges.get(edge).push(t);}}
 const selected=new Set([seed.index]),queue=[seed];for(let i=0;i<queue.length;i++){const t=queue[i];for(let j=0;j<3;j++){let p=t.keys[j],q=t.keys[(j+1)%3],edge=p<q?p+';'+q:q+';'+p;for(const next of edges.get(edge)||[]){if(selected.has(next.index)||next.material!==seed.material||t.normal.dot(next.normal)<.50)continue;selected.add(next.index);queue.push(next);}}}
 const vv=[],nn=[],vtx=new T.Vector3(),norm=new T.Vector3();
 for(const t of queue)for(const id of t.ids){vtx.fromBufferAttribute(positions,id);vv.push(vtx.x,vtx.y,vtx.z);if(normals){norm.fromBufferAttribute(normals,id);nn.push(norm.x,norm.y,norm.z);} }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vv,3));if(nn.length)geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));else geo.computeVertexNormals();
 const patch=new T.Mesh(geo,mesh.material);patch.matrixWorld.copy(mesh.matrixWorld);
 // Shift the projector into the limited asymmetric surface slab; x/y UV stay identical.
 const center=point.clone().addScaledVector(n,(ahead-behind)/2);
 const decal=new DecalGeometry(patch,center,e,new T.Vector3(size,size,ahead+behind));geo.dispose();
 if(!decal.attributes.position.count){decal.dispose();return null;}
 // Store in the actual mesh frame, so the sticker rides a hinged or sliding door.
 decal.applyMatrix4(mesh.matrixWorld.clone().invert());return decal;
}

// A changed body shape may move an old saved sticker a few centimetres.
// Search only the same named paint mesh, with the original outward orientation
// and bounded distance. Stored recipe coordinates remain untouched.
export function reprojectSurfacePoint(T,mesh,point,normal,maxDistance=.20){
 mesh.updateWorldMatrix(true,false);const n=normal.clone().normalize(),ray=new T.Raycaster(point.clone().addScaledVector(n,maxDistance),n.clone().negate(),0,maxDistance*2);
 for(const h of ray.intersectObject(mesh,false)){if(!h.face||h.point.distanceTo(point)>maxDistance)continue;const q=h.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(mesh.matrixWorld));if(q.dot(n)>.50)return {point:h.point.clone(),normal:q};}
 const geo=mesh.geometry,pos=geo?.attributes?.position,idx=geo?.index;if(!pos)return null;const p=[new T.Vector3(),new T.Vector3(),new T.Vector3()],a=new T.Vector3(),b=new T.Vector3(),fn=new T.Vector3(),triangle=new T.Triangle(),closest=new T.Vector3();let best=maxDistance*maxDistance,result=null;
 const sign=mesh.matrixWorld.determinant()<0?-1:1;
 for(let i=0,c=idx?idx.count:pos.count;i+2<c;i+=3){for(let j=0;j<3;j++)p[j].fromBufferAttribute(pos,idx?idx.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld);
  if(p.every(v=>v.x<point.x-maxDistance)||p.every(v=>v.x>point.x+maxDistance)||p.every(v=>v.y<point.y-maxDistance)||p.every(v=>v.y>point.y+maxDistance)||p.every(v=>v.z<point.z-maxDistance)||p.every(v=>v.z>point.z+maxDistance))continue;
  fn.crossVectors(a.subVectors(p[1],p[0]),b.subVectors(p[2],p[0])).multiplyScalar(sign);if(fn.lengthSq()<1e-14||fn.normalize().dot(n)<.50)continue;triangle.set(...p);triangle.closestPointToPoint(point,closest);const d=closest.distanceToSquared(point);if(d<best){best=d;result={point:closest.clone(),normal:fn.clone()}}}
 return result;
}
