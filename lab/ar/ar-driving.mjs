import * as T from './vendor/three/three.module.min.js';
import {Driver,wheelKinematics,inside,dist} from './ar-drive-math.mjs';

export function drivingRig(root){
  root.updateMatrixWorld(true);
  const names=['fl','fr','rl','rr'], wheels=names.map(n=>{
    const mesh=root.getObjectByName('pajero_wheel_'+n);
    let realMesh=false;mesh?.traverse(o=>{if(o.isMesh)realMesh=true;});
    if(!mesh||!realMesh)throw new Error('Missing genuine wheel '+n);
    const p=mesh.getWorldPosition(new T.Vector3()),box=new T.Box3().setFromObject(mesh);
    const size=box.getSize(new T.Vector3()),radius=(size.y+size.z)/4;
    const parent=mesh.parent,steer=new T.Group(),roll=new T.Group();
    steer.name='AR_Steer_'+n;roll.name='AR_Roll_'+n;
    steer.position.copy(mesh.position);parent.add(steer);steer.add(roll);roll.add(mesh);mesh.position.set(0,0,0);
    return {n,p,radius,steer,roll};
  });
  const rear=(wheels[2].p.z+wheels[3].p.z)/2,front=(wheels[0].p.z+wheels[1].p.z)/2;
  const L=front-rear,W=Math.abs(wheels[0].p.x-wheels[1].p.x);
  const driver=new Driver({wheelbase:L,track:W,radius:wheels[0].radius,rearZ:rear});
  const apply=(dt,tracked=true)=>{
    if(!tracked){driver.speed=0;return;}
    const {ds,k}=driver.step(dt);
    const {x,z,yaw}=driver.state;
    root.position.set(x-Math.sin(yaw)*rear,0,z-Math.cos(yaw)*rear);
    root.rotation.y=yaw;
    for(const w of wheels){
      const real=wheelKinematics(k,w.p.x,w.p.z-rear,ds,w.radius);
      w.steer.rotation.y=w.n.startsWith('f')?real.steer:0;
      w.roll.rotation.x=(w.roll.rotation.x+real.roll)%(2*Math.PI);
    }
  };
  return {driver,wheels,apply};
}

// Client coordinates -> current camera ray -> anchor-local floor. No new hit-test/anchor.
export function screenToGround(clientX,clientY,rect,view,anchorMatrix){
  if(!view||!anchorMatrix||!rect.width||!rect.height)return null;
  const x=(clientX-rect.left)/rect.width*2-1,y=1-(clientY-rect.top)/rect.height*2;
  if(Math.abs(x)>1||Math.abs(y)>1)return null;
  const invP=new T.Matrix4().fromArray(view.projectionMatrix).invert();
  const camera=new T.Matrix4().fromArray(view.transform.matrix);
  const invAnchor=new T.Matrix4().fromArray(anchorMatrix).invert();
  const transform=invAnchor.multiply(camera);
  const a=new T.Vector3(x,y,-1).applyMatrix4(invP).applyMatrix4(transform);
  const b=new T.Vector3(x,y,.5).applyMatrix4(invP).applyMatrix4(transform);
  const ray=b.sub(a).normalize();
  if(Math.abs(ray.y)<.06)return null;
  const t=-a.y/ray.y;if(t<=0||t>3)return null;
  const p={x:a.x+ray.x*t,z:a.z+ray.z*t};return inside(p)?p:null;
}
export function routeMark(){
  const group=new T.Group();group.name='AR_Route_Mark';group.visible=false;
  const material=new T.MeshBasicMaterial({color:0x9cffac,side:T.DoubleSide,depthWrite:false,transparent:true,opacity:.93});
  const mesh=new T.Mesh(new T.BufferGeometry(),material);mesh.frustumCulled=false;group.add(mesh);
  const dot=new T.Mesh(new T.CircleGeometry(.019,24),material);dot.rotation.x=-Math.PI/2;group.add(dot);
  function show(points){
    group.visible=!!points.length;if(!points.length)return;
    const coords=[];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],d=dist(a,b);if(d<1e-5)continue;
      const u=(b.z-a.z)*.006/d,v=-(b.x-a.x)*.006/d;
      const A=[a.x+u,.004,a.z+v],B=[a.x-u,.004,a.z-v],C=[b.x-u,.004,b.z-v],D=[b.x+u,.004,b.z+v];
      coords.push(...A,...B,...C,...A,...C,...D);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    mesh.geometry.dispose();mesh.geometry=geo;
    const p=points.at(-1);dot.position.set(p.x,.006,p.z);
  }
  return {group,show};
}
