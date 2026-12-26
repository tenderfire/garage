import * as T from '../assets/three/three.module.js';
import {Driver,wheelKinematics,inside,dist,TARGET_LIMIT,ScannedZone} from './ar-drive-math.mjs?v=24-zone';

export function drivingRig(root,records){
  root.updateMatrixWorld(true);
  if(!Array.isArray(records)||records.filter(w=>w.axis==='front').length!==2||records.filter(w=>w.axis==='rear').length!==2)return null;
  const wheels=records.map(w=>({...w,p:w.o.getWorldPosition(new T.Vector3())}));
  const fs=wheels.filter(w=>w.axis==='front'),rs=wheels.filter(w=>w.axis==='rear');
  const rear=(rs[0].p.z+rs[1].p.z)/2,front=(fs[0].p.z+fs[1].p.z)/2;
  const L=front-rear,W=Math.abs(fs[0].p.x-fs[1].p.x);
  // Only coherent two-axle geometry gets car steering; never guess tracks/three-wheel or trailer physics.
  if(!(L>.035&&W>.020&&L<.19&&W<.17)||Math.abs(fs[0].p.z-fs[1].p.z)>.008||Math.abs(rs[0].p.z-rs[1].p.z)>.008||wheels.some(w=>!(w.radius>.004&&w.radius<.055)))return null;
  const centerX=(rs[0].p.x+rs[1].p.x)/2;
  if(Math.abs(centerX)>.012)return null;
  for(const w of wheels){
    const original=w.o,parent=original.parent;
    // move steering/rolling to a globally aligned pivot in normalized model units;
    // attach preserves wheel mesh world transform even for authored non-identity rotations.
    const steer=new T.Group(),roll=new T.Group();
    steer.name='AR_Steer_'+w.axis+'_'+(w.p.x>centerX?'L':'R');roll.name='AR_Roll_'+w.axis+'_'+(w.p.x>centerX?'L':'R');
    root.add(steer);steer.position.copy(root.worldToLocal(w.p.clone()));steer.add(roll);
    root.updateMatrixWorld(true);roll.attach(original);
    w.steer=steer;w.roll=roll;
  }
  const zone=new ScannedZone();
  const driver=new Driver({wheelbase:L,track:W,radius:wheels[0].radius,rearZ:rear,zone});
  driver.state.x=centerX;
  const apply=(dt,tracked=true)=>{
    if(!tracked){driver.speed=0;return;}
    const {ds,k}=driver.step(dt);
    const {x,z,yaw}=driver.state;
    root.position.set(x-(Math.cos(yaw)*centerX+Math.sin(yaw)*rear),0,z-(-Math.sin(yaw)*centerX+Math.cos(yaw)*rear));
    root.rotation.y=yaw;
    for(const w of wheels){
      const real=wheelKinematics(k,w.p.x-centerX,w.p.z-rear,ds,w.radius);
      w.steer.rotation.y=w.axis==='front'?real.steer:0;
      w.roll.rotation.x=(w.roll.rotation.x+real.roll)%(2*Math.PI);
    }
  };
  return {driver,wheels,zone,apply};
}
// Client coordinates -> current camera ray -> anchor-local floor. No new hit-test/anchor.
export function screenToGround(clientX,clientY,rect,view,anchorMatrix,{capture=false}={}){
  if(!view||!anchorMatrix||!rect.width||!rect.height)return null;
  let x=(clientX-rect.left)/rect.width*2-1,y=1-(clientY-rect.top)/rect.height*2;
  if(Math.abs(x)>1||Math.abs(y)>1){if(!capture)return null;x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));}
  const invP=new T.Matrix4().fromArray(view.projectionMatrix).invert();
  const camera=new T.Matrix4().fromArray(view.transform.matrix);
  const invAnchor=new T.Matrix4().fromArray(anchorMatrix).invert();
  const transform=invAnchor.multiply(camera);
  const a=new T.Vector3(x,y,-1).applyMatrix4(invP).applyMatrix4(transform);
  const b=new T.Vector3(x,y,.5).applyMatrix4(invP).applyMatrix4(transform);
  const ray=b.sub(a).normalize();
  if(Math.abs(ray.y)<.06)return null;
  const t=-a.y/ray.y;if(!Number.isFinite(t)||t<=0||t>30)return null;
  const p={x:a.x+ray.x*t,z:a.z+ray.z*t};return p;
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

// Visible virtual boundary, never presented as detected physical table edges.
export function driveZone(zone){
 const group=new T.Group();group.name='AR_Drive_Zone';group.visible=false;
 const material=new T.MeshBasicMaterial({color:0xf8e4ae,side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false});
 const mesh=new T.Mesh(new T.BufferGeometry(),material);mesh.frustumCulled=false;group.add(mesh);
 const dots=new T.Group();group.add(dots);
 const sampleGeo=new T.CircleGeometry(.022,20),sampleMat=new T.MeshBasicMaterial({color:0x9cffac,side:T.DoubleSide,transparent:true,opacity:.88,depthWrite:false});
 let last=-1;
 function update(){
  if(last===zone.revision)return;last=zone.revision;
  const positions=[];
  for(let i=0;i<zone.boundary.length;i++){
   const a=zone.boundary[i],b=zone.boundary[(i+1)%zone.boundary.length],d=dist(a,b),n=Math.max(1,Math.ceil(d/.12));
   const u=(b.z-a.z)*.008/d,v=-(b.x-a.x)*.008/d;
   for(let j=0;j<n;j++){
    const t=j/n,end=Math.min(1,t+.78/n),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,X=a.x+(b.x-a.x)*end,Z=a.z+(b.z-a.z)*end;
    const A=[x+u,.003,z+v],B=[x-u,.003,z-v],C=[X-u,.003,Z-v],D=[X+u,.003,Z+v];
    positions.push(...A,...B,...C,...A,...C,...D);
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  mesh.geometry.dispose();mesh.geometry=geo;
  for(let i=dots.children.length;i<zone.samples.length;i++){
   const p=zone.samples[i],dot=new T.Mesh(sampleGeo,sampleMat);dot.rotation.x=-Math.PI/2;dot.position.set(p.x,.006,p.z);dots.add(dot);
  }
 }
 update();
 return {group,update,showSamples(on){dots.visible=on;}};
}
