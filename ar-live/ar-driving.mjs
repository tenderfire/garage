import {prepareFutureTrackMotion} from '../future-work.js';
import * as T from '../assets/three/three.module.js';
import {Driver,wheelKinematics,dist,ScannedZone} from './ar-drive-math.mjs?v=44-ar-catalog';
import {prepareDiverseTrackMotion} from '../diverse-work-vehicles.js?v=50-transport';
import {prepareTrackMotion} from '../excavator.js?v=44-ar-catalog';
import {visibleBounds} from './assembled.mjs?v=44-ar-catalog';

const average=(a,f)=>a.reduce((sum,w)=>sum+f(w),0)/a.length;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function corners(b,origin){return [b.min.x,b.max.x].flatMap(x=>[b.min.z,b.max.z].map(z=>({x:x-origin.x,z:z-origin.z})));}

// Wheels are supplied by the actual assembled car (including replacements),
// never by a generic copy or arbitrary mesh name guessed in the AR scene.
export function drivingRig(root,records,maxSteerDegrees=33,{vehicleId='',bodyBounds=null,tow=null}={}){
 root.updateMatrixWorld(true);
 const bounds=bodyBounds||visibleBounds(root);
 if(bounds.isEmpty())return null;
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(size.z)||Math.max(size.x,size.z)<.001)return null;
 const wheels=[];
 for(const record of records||[]){
  if(!record.o||!Number.isFinite(record.radius)||record.radius<.0005)continue;
  const b=visibleBounds(record.o);if(b.isEmpty())continue;
  const p=record.o.getWorldPosition(new T.Vector3()),c=b.getCenter(new T.Vector3());
  // Honor the authored hub when coherent. For a model exported with origin
  // away from the wheel, use the actual centered tyre geometry instead.
  if(Math.abs(p.y-c.y)>record.radius*.16)p.y=c.y;
  if(Math.abs(p.z-c.z)>record.radius*.16)p.z=c.z;
  if(Math.abs(p.x-c.x)>Math.max(.002,record.radius*.6))p.x=c.x;
  wheels.push({...record,p});
 }
 const fs=wheels.filter(w=>w.axis==='front'),rs=wheels.filter(w=>w.axis==='rear');
 let kind='rigid',ref={x:center.x,z:center.z},L=Math.max(.018,size.z*.65),W=Math.max(.005,size.x*.70),speedFactor=1,trackMotion=null;
 let frontSteer=true,rearSteer=false;
 if(fs.length&&rs.length){
  const front=average(fs,w=>w.p.z),rear=average(rs,w=>w.p.z),cx=average(wheels,w=>w.p.x);
  if(front-rear>.003){
   kind=fs.length===1||rs.length===1?'single':fs.length>2||rs.length>2?'multi':'car';
   if(vehicleId==='forklift'){kind='rear-steer';frontSteer=false;rearSteer=true;ref={x:average(fs,w=>w.p.x),z:front};speedFactor=.65;}
   else if(vehicleId==='shaman-8x8'){kind='all-wheel';frontSteer=rearSteer=true;ref={x:cx,z:(front+rear)/2};speedFactor=.78;}
   else {ref={x:average(rs,w=>w.p.x),z:rear};if(/tractor|dump-truck/.test(vehicleId))speedFactor=.75;}
   L=Math.max(.006,...wheels.filter(w=>w.axis==='front'?frontSteer:rearSteer).map(w=>Math.abs(w.p.z-ref.z)));
   W=2*Math.max(0,...wheels.map(w=>Math.abs(w.p.x-ref.x)));
  }
 }
 if(vehicleId==='tracked-excavator'||vehicleId==='alpine-snowcat'||vehicleId==='tunnel-borer'){
  // Animate the original individual track shoes and genuine rollers with
  // different left/right travel; no rotation of the undercarriage meshes.
  trackMotion=vehicleId==='alpine-snowcat'?prepareDiverseTrackMotion(T,root,vehicleId):vehicleId==='tunnel-borer'?prepareFutureTrackMotion(T,root,vehicleId):prepareTrackMotion(T,root);
  if(trackMotion){
   kind='tracked';const [a,b]=trackMotion.centers;
   ref={x:(a.x+b.x)/2,z:(a.z+b.z)/2};W=Math.abs(a.x-b.x);L=Math.max(.005,W*.16);speedFactor=.65;
  }
 }
 // A fused, imported vehicle is still driveable as one rigid model. Its
 // nonexistent wheel joints are never synthesized; the UI explains that.
 if(kind==='rigid'){frontSteer=rearSteer=false;speedFactor=.75;}
 for(const w of wheels){
  const steer=new T.Group(),roll=new T.Group();
  steer.name='AR_Steer_'+w.o.name;roll.name='AR_Roll_'+w.o.name;
  root.add(steer);steer.position.copy(root.worldToLocal(w.p.clone()));steer.add(roll);
  root.updateMatrixWorld(true);roll.attach(w.o);
  w.steer=steer;w.roll=roll;w.steering=w.axis==='front'?frontSteer:rearSteer;
 }
 const zone=new ScannedZone();zone.centerOffset={...ref};
 zone.footprint=corners(bounds,ref).map(p=>({x:-p.x,z:-p.z}));
 let towPivot=null,cap=null;
 if(tow){
  const {hitch,axle}=tow,length=hitch.z-axle.z;
  if(length>.005&&Math.abs(axle.x-hitch.x)<length*.25){
   towPivot=new T.Group();towPivot.name='AR_Trailer_Hitch';root.add(towPivot);
   towPivot.position.copy(root.worldToLocal(hitch.clone()));root.updateMatrixWorld(true);towPivot.attach(tow.o);
   for(const w of tow.wheels)w.initialRoll=w.o.rotation.x;
   zone.trailer={hitchX:hitch.x-ref.x,hitchZ:hitch.z-ref.z,length,maxAngle:Math.PI*.27,corners:corners(tow.bounds,hitch)};
   cap=.68/Math.max(.01,length+Math.abs(zone.trailer.hitchZ));speedFactor*=.82;
  }
 }
 if(kind==='tracked')cap=Math.min(24,2/Math.max(.016,W));
 const driver=new Driver({wheelbase:L,track:W,radius:wheels[0]?.radius||.02,rearZ:ref.z,zone,maxSteerDegrees,maxCurvature:cap,speedFactor});
 driver.state.x=ref.x;
 if(towPivot){driver.state.trailerYaw=0;driver.state.trailerTravel=0;}
 const trackDistance=[0,0],trackScale=trackMotion?.mesh.getWorldScale(new T.Vector3()).z||1;
 const apply=(dt,tracked=true)=>{
  if(!tracked){driver.speed=0;return;}
  const prev=driver.state,{ds,k}=driver.step(dt),{x,z,yaw}=driver.state;
  root.position.set(x-(Math.cos(yaw)*ref.x+Math.sin(yaw)*ref.z),0,z-(-Math.sin(yaw)*ref.x+Math.cos(yaw)*ref.z));
  root.rotation.y=yaw;
  for(const w of wheels){
   const dx=w.p.x-ref.x,dz=w.p.z-ref.z,real=wheelKinematics(k,dx,dz,ds,w.radius);
   w.steer.rotation.y=w.steering?real.steer:0;
   // Fixed tandem axles have real longitudinal rolling with a small lateral
   // scrub; never make their tyres steer sideways to remove the scrub.
   const angle=w.steering?real.roll:ds*(1-k*dx)/w.radius;
   w.roll.rotation.x=(w.roll.rotation.x+angle)%(2*Math.PI);
  }
  if(trackMotion&&ds){
   trackMotion.centers.forEach((p,i)=>{trackDistance[i]+=ds*(1-k*(p.x-ref.x))/trackScale;});
   trackMotion.move(trackDistance);
  }
  if(towPivot){
   const angle=driver.state.trailerYaw||0,delta=wrap(angle-(prev.trailerYaw||0)),distance=(driver.state.trailerTravel||0)-(prev.trailerTravel||0);
   towPivot.rotation.y=wrap(angle-yaw);
   for(const w of tow.wheels)w.o.rotation.x=(w.o.rotation.x+(distance-delta*(w.p.x-tow.hitch.x))/w.radius)%(2*Math.PI);
  }
 };
 return {driver,wheels,zone,apply,kind,towPivot,trackMotion,dispose(){trackMotion?.dispose();}};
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
  function show(points,{clipped=false}={}){
    material.color.setHex(clipped?0xffbe55:0x9cffac);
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
 const fillMat=new T.MeshBasicMaterial({color:0x9cffac,side:T.DoubleSide,transparent:true,opacity:.08,depthWrite:false});
 const fill=new T.Mesh(new T.BufferGeometry(),fillMat);fill.name='AR_Scan_Area';fill.frustumCulled=false;fill.visible=false;group.add(fill);
 const pulseMat=new T.MeshBasicMaterial({color:0xb8ff9d,side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false});
 const pulse=new T.Mesh(new T.BufferGeometry(),pulseMat);pulse.name='AR_Scan_Growth';pulse.frustumCulled=false;pulse.visible=false;group.add(pulse);
 let last=-1,previous=[],pulseAt=-Infinity;
 function update(now=0,added=null){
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
  const area=[];
  for(let i=0;i<zone.boundary.length;i++){const a=zone.boundary[i],b=zone.boundary[(i+1)%zone.boundary.length];area.push(0,.001,0,a.x,.001,a.z,b.x,.001,b.z);}
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(area,3));fill.geometry.dispose();fill.geometry=fg;
  if(added&&previous.length){
   // The newly covered wedge is precisely the union of triangles from the
   // new exterior sample to visible old hull edges, not a physical plane map.
   const growth=[];
   for(let i=0;i<previous.length;i++){const a=previous[i],b=previous[(i+1)%previous.length];if((b.x-a.x)*(added.z-a.z)-(b.z-a.z)*(added.x-a.x)<-1e-8)growth.push(a.x,.002,a.z,b.x,.002,b.z,added.x,.002,added.z);}
   if(growth.length){const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(growth,3));pulse.geometry.dispose();pulse.geometry=pg;pulseAt=now;}
  }
  previous=zone.boundary.slice();
 }
 update();
 return {group,update,showScan(on,now){fill.visible=on;pulse.visible=on&&now-pulseAt<1200;pulseMat.opacity=pulse.visible?.38*Math.max(0,1-(now-pulseAt)/1200):0;}};
}
