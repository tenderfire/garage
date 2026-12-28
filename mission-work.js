// Physical worksite stories for a pre-reader; no abstract menu or scoreboard.
// Source vehicles are the existing Vinish.Dev assets under CC BY 4.0.
// Geometry and trajectories are in actual metres (+Z is vehicle forward).
import {prepareWorkVehicle} from './work-vehicles.js?v=50-transport';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const seq=(p,a,b)=>clamp((p-a)/(b-a));
function mat(T,c,r=.88,m=.05){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:m})}
function mesh(T,group,geo,m,p=[0,0,0]){let o=new T.Mesh(geo,m);o.position.set(...p);o.castShadow=true;o.receiveShadow=true;group.add(o);return o}
function box(T,g,w,h,d,m,p){return mesh(T,g,new T.BoxGeometry(w,h,d),m,p)}
function cone(T,g,x,z,y=0){let a=new T.Group();a.position.set(x,y,z);g.add(a);box(T,a,.48,.08,.48,mat(T,0x44484a),[0,.04,0]);mesh(T,a,new T.CylinderGeometry(.065,.19,.54,20),mat(T,0xe8892f),[0,.31,0]);mesh(T,a,new T.CylinderGeometry(.115,.145,.12,20),mat(T,0xfffcf4),[0,.36,0]);return a}
function shadow(T,g,x,z,w,d,y=0){
 let c=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:0x454239,transparent:true,opacity:.11,depthWrite:false}));c.position.set(x,y+.003,z);c.rotation.x=-Math.PI/2;g.add(c);return c;
}
export function tireSpin(T,model){
 const list=[];model.traverse(o=>{if(/(?:^|_)wheel_(?:fl|fr|rl|rr|[fr][2-9][lr])$/i.test(o.name)){
  const b=new T.Box3().setFromObject(o,true),r=(b.max.y-b.min.y)/2/Math.max(.00001,model.scale.x);
  if(r>.1){const axis=new T.Vector3(1,0,0).applyQuaternion(o.getWorldQuaternion(new T.Quaternion())).applyQuaternion(model.getWorldQuaternion(new T.Quaternion()).invert()),sign=Math.sign(axis.x)||1;list.push({o,base:o.quaternion.clone(),r,sign});}
 }});return distance=>{for(let {o,base,r,sign}of list)o.quaternion.copy(base).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),distance*sign/(r*model.scale.x)))};
}
function seeded(seed=8123){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
// Lightweight metre-scale ground material: fine mineral grain + broad value
// variation from a tiled procedural texture, never an image overlay.
function groundTexture(T,w,d){
 const size=128,rnd=seeded(31415),data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const wave=Math.sin(x*Math.PI*4/size)*Math.cos(y*Math.PI*6/size),
   wave2=Math.sin((x+y)*Math.PI*6/size),grain=rnd();
  const q=Math.max(183,Math.min(255,Math.round(235+wave*6+wave2*5+(grain-.5)*24-(grain<.055?20:0))));
  let i=4*(y*size+x);data[i]=data[i+1]=data[i+2]=q;data[i+3]=255;
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(w/3.5,d/3.5);
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
function stonyGround(T,g,w,d,p,shade){
 const rnd=seeded(901),geo=new T.PlaneGeometry(w,d,22,22),pos=geo.attributes.position;
 const colors=[];for(let i=0;i<pos.count;i++){
  pos.setZ(i,(rnd()-.5)*.021);let q=.94+.046*Math.sin(pos.getX(i)*.27+pos.getY(i)*.15)+rnd()*.018;colors.push(q,q,q);
 }geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const material=mat(T,shade,1);material.map=groundTexture(T,w,d);material.vertexColors=true;
 let m=mesh(T,g,geo,material,p);m.rotation.x=-Math.PI/2;m.castShadow=false;return m;
}
function berm(T,g,x,z,w,d,h,c){
 const rings=4,steps=17,rnd=seeded(Math.round(1000+x*113+z*479)),pts=[],cols=[],idx=[],base=new T.Color(c);
 for(let j=0;j<=rings;j++)for(let i=0;i<steps;i++){
  const a=i/steps*Math.PI*2,t=j/rings,noise=.9+rnd()*.2,rr=Math.max(.045,1-t);
  pts.push(Math.cos(a)*w*.5*rr*noise,(t===0?-.03:h*Math.pow(t,.85)*(1+(rnd()-.5)*.09)),Math.sin(a)*d*.5*rr*noise);
  const q=.88+rnd()*.16;cols.push(base.r*q,base.g*q,base.b*q);
 }
 for(let j=0;j<rings;j++)for(let i=0;i<steps;i++){let a=j*steps+i,b=j*steps+(i+1)%steps,c=a+steps,d=b+steps;idx.push(a,b,c,b,d,c)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals();
 const material=mat(T,0xffffff,1);material.vertexColors=true;material.side=T.DoubleSide;return mesh(T,g,geo,material,[x,0,z]);
}
function dryPatch(T,g,x,z,w,d,opacity=.15,y=.005){
 const rnd=seeded(Math.round(3000+x*479+z*927)),vertices=[0,0,0],idx=[];
 for(let i=0;i<26;i++){const a=i/26*2*Math.PI,k=.83+rnd()*.28;vertices.push(Math.cos(a)*w*.5*k,0,Math.sin(a)*d*.5*k);idx.push(0,1+i,1+(i+1)%26);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(idx);geo.computeVertexNormals();const m=new T.MeshBasicMaterial({color:0x665845,side:T.DoubleSide,transparent:true,opacity,depthWrite:false});const o=mesh(T,g,geo,m,[x,y,z]);o.castShadow=false;return o;
}
function tree(T,g,x,z,h,color){
 const stem=mat(T,0x776853),leaf=mat(T,color,1);
 mesh(T,g,new T.CylinderGeometry(.13,.19,h*.53,7),stem,[x,h*.265,z]);
 for(let j=0;j<3;j++)mesh(T,g,new T.ConeGeometry(h*(.28-j*.055),h*.46,9),leaf,[x,h*(.50+j*.19),z]);
}
function sceneQuarry(T,ctx){
 const g=new T.Group();g.name='Outdoor gravel yard';ctx.stage.add(g);
 ctx.scene.background=new T.Color(0xdce9e8);ctx.scene.fog=new T.Fog(0xdce9e8,38,86);
 stonyGround(T,g,100,94,[3,-.03,-1],0xb8a68b);
 // Real raised loading dock. The loader wheels stand at 0.75m; the dump truck
 // is on the adjacent lower lane, allowing the original 2.4m-high bucket to clear the body lip.
 const dockMat=mat(T,0x857867,.99),wallMat=mat(T,0x9b9686,.96);
 box(T,g,5.4,.75,7.65,dockMat,[0,.375,-5.175]);
 stonyGround(T,g,5.4,7.65,[0,.765,-5.175],0xbda891);
 // Retaining blocks, joint lines and bevels read as a built loading bay.
 for(let ix=0;ix<9;ix++)box(T,g,.58,.72,.24,wallMat,[-2.4+ix*.60,.36,-1.39]);
 for(let z=-8.9;z<-1.65;z+=.72){box(T,g,.22,.74,.68,wallMat,[-2.69,.37,z]);box(T,g,.22,.74,.68,wallMat,[2.69,.37,z]);}
 // Gentle ramp down from platform behind tractor, no open floating floor.
 const sh=new T.Shape();sh.moveTo(-12.4,0);sh.lineTo(-9,.75);sh.lineTo(-9,0);sh.closePath();let ramp=mesh(T,g,new T.ExtrudeGeometry(sh,{depth:5.4,bevelEnabled:false}),dockMat,[-2.7,0,0]);ramp.rotation.y=-Math.PI/2;ramp.position.x=2.7;
 // Muted terrain and safety cones on the outskirts; neither intersects the moving vehicles.
 for(let [x,z,r,h] of [[-12,7,4,1.3],[12,7,5,1.45],[-10,-10,3,1.18],[9,-11,4,1.40],[-24,-18,8,2.4],[24,-17,9,3.8],[-21,18,8,2.6],[25,20,11,3.25]])berm(T,g,x,z,r*1.6,r,h,0x94866c);
 // The working area has compacted darker tire paths and irregular mineral patches.
 for(let z of [-.61,1.51])for(let x=-10;x<14;x+=1.38)dryPatch(T,g,x,z,1.75,.37,.11,.015);
 for(let x of [-.94,.94])for(let z=-8.0;z< -1.85;z+=.84)dryPatch(T,g,x,z,.38,1.15,.095,.786);
 for(let [x,z,w,d] of [[-5,-3,2.5,2.1],[4,-5,2.7,2.4],[-6,5,4,2.4],[8,-4.3,3.6,2.4],[14,2,2.7,3.2],[-8,-10,3,2.7]])dryPatch(T,g,x,z,w,d,.065,.016);
 for(let [x,z] of [[-2.95,-1.35],[2.95,-1.35],[-5,2.1],[5,2.5],[10.5,2.3]])cone(T,g,x,z);
 const stripe=mat(T,0xd1c2a4,1);for(let x=-8;x<12;x+=2)box(T,g,1.13,.006,.09,stripe,[x,.005,2.35]);return g;
}
function sceneTow(T,ctx){
 const g=new T.Group;ctx.stage.add(g);g.name='Roadside repair bay';ctx.scene.background=new T.Color(0xdbe7ec);ctx.scene.fog=new T.Fog(0xdbe7ec,42,90);
 stonyGround(T,g,72,78,[0,-.018,-3.5],0x8b908a);
 const side=mat(T,0xb4bcae);for(let x of [-3.65,3.65])box(T,g,.22,.012,21,side,[x,.004,-3.7]);
 const marking=mat(T,0xf5ebce);for(let x of [-1.6,1.6])for(let z=-14;z<5;z+=2.6)box(T,g,.07,.009,1.5,marking,[x,.008,z]);
 const curb=mat(T,0xc0bfb4);for(let x of [-4.3,4.3])for(let z=-15;z<7;z+=.9)box(T,g,.46,.17,.85,curb,[x,.08,z]);
 for(let x of [-19.9,19.9])stonyGround(T,g,31,76,[x,.004,-3.5],0x819671);
 const plant=mat(T,0x8caa7a);for(let x of [-6.0,6.0])box(T,g,2.9,.04,30,plant,[x,.015,-3]);
 for(let [x,z,h,c] of [[-10,-12,3,0x667f63],[-13,-5,4,0x68865b],[-11,4,3.4,0x718c64],[-15,11,3.9,0x607a62],[11,-16,3.6,0x68845b],[13,-6.8,4,0x748e62],[11,2,3.6,0x698360],[16,8,4.2,0x647d5a]])tree(T,g,x,z,h,c);
 for(let [x,z] of [[-2.6,-10.7],[2.6,-10.7],[-2.4,-5.6],[2.4,-5.6]])cone(T,g,x,z);
 return g;
}
function irregularRock(T,rnd){
 let geo=new T.IcosahedronGeometry(1,1),a=geo.attributes.position;
 // Same coordinate -> same jitter (indexed or duplicate seam coordinates).
 for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=.86+.19*Math.sin(13*x+7*y+19*z);a.setXYZ(i,x*k,y*k,z*k);}geo.computeVertexNormals();return geo;
}
export function makeGravel(T,g,count=110){
 const random=seeded(731),geo=irregularRock(T,random),m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true}),obj=new T.InstancedMesh(geo,m,count);obj.name='Loose crushed stones';obj.castShadow=true;obj.receiveShadow=true;obj.frustumCulled=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);g.add(obj);
 const rocks=[],dummy=new T.Object3D(),colors=[0x8b8370,0x9b9282,0x6f6b61,0xafaa98,0x857e72,0xb7af98],turn=new T.Quaternion();
 const rand=()=>random();
 for(let i=0;i<count;i++){
  const radius=.07+rand()*.067,spin=new T.Euler(rand()*3,rand()*3,rand()*3),s=new T.Vector3(radius*(.8+rand()*.4),radius*(.68+rand()*.3),radius*(.8+rand()*.5));
  rocks.push({radius,s,spin,position:new T.Vector3(),initial:new T.Vector3(),bucket:new T.Vector3(),bed:new T.Vector3(),ground:new T.Vector3()});
  obj.setColorAt(i,new T.Color(colors[i%colors.length]));
 }
 function update(){for(let i=0;i<rocks.length;i++){const r=rocks[i];dummy.position.copy(r.position);dummy.rotation.copy(r.spin);dummy.scale.copy(r.s);dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix)}obj.instanceMatrix.needsUpdate=true;obj.computeBoundingSphere();}
 return {rocks,obj,update,rand};
}
function vec(T,x,y,z){return new T.Vector3(x,y,z)}
function turnWheels(spin,from,to,p){spin((to-from)*p)}
function cue(ctx,object,gesture='tap',to=null){ctx.cue?.({object,gesture,...(to?{to}:{} )})}
function guard(ctx,fn){return (...args)=>{if(ctx.busy)return;return fn(...args)}}
function stage(ctx,i,total){ctx.step(i,total)}
function play(ctx,kind='done'){ctx.sound?.(kind)}
function isHit(pointer,v,r=45){return pointer?.near?.(v,r)}
function sampleY(T,obj,x,z){const r=new T.Raycaster(vec(T,x,8,z),vec(T,0,-1,0));const h=r.intersectObject(obj,true)[0];return h?h.point.y:0}
function clearTargets(ctx){ctx.targets([])}
// Quarry: load real gravel, roll truck into position, tip bucket into body,
// then drive to a new unloading spot and tip the entire loaded body.
export async function createWorkMission(T,ctx){
 if(ctx.variant==='tow')return createTowMission(T,ctx);
 const backdrop=sceneQuarry(T,ctx);
 const [loaderAsset,truckAsset]=await Promise.all([ctx.loadModel('loader-tractor'),ctx.loadModel('tipper-dump-truck')]);
 const tractor=loaderAsset.scene,truck=truckAsset.scene;ctx.stage.add(tractor,truck);
 tractor.name='Quarry loader tractor';truck.name='Quarry dump truck';
 tractor.position.set(0,.75,-6.10); truck.rotation.y=Math.PI/2;truck.position.set(-6.40,0,.45);
 const rig=prepareWorkVehicle(T,truck,'tipper-dump-truck'),bed=rig.joints.get('Bed'),bucket=tractor.getObjectByName('Bucket'),arm=tractor.getObjectByName('Loader'),stockLoad=tractor.getObjectByName('Bucket_Load');
 const clip=loaderAsset.animations.find(a=>a.name==='Scoop and Tip');if(!rig||!bucket||!arm||!clip)throw Error('Missing worksite rig');
 const mixer=new T.AnimationMixer(tractor),act=mixer.clipAction(clip).setLoop(T.LoopOnce,1);act.clampWhenFinished=true;act.play();
 const forwardAxle=vec(T,1,0,0),scoopAngle=new T.Quaternion(),loaderRotation=arm.quaternion.clone();
 const setLoader=(p,lower=0)=>{
  // The mixer can reuse the previous sample while its clock is held still.
  arm.quaternion.copy(loaderRotation);
  mixer.setTime(p*clip.duration);
  loaderRotation.copy(arm.quaternion);
  arm.quaternion.multiply(scoopAngle.setFromAxisAngle(forwardAxle,.043*lower));
  if(stockLoad)stockLoad.visible=false;
  tractor.updateMatrixWorld(true);
 };
 setLoader(0,1);const spinTractor=tireSpin(T,tractor),spinTruck=tireSpin(T,truck);
 const gravel=makeGravel(T,ctx.stage,110),{rocks,rand}=gravel;
 const lipStart=bucket.localToWorld(vec(T,0,-.36,1.14)).z;
 // A heap wholly on the upper gravel bed and directly in the scoop path.
 // Use the same individual rocks at source, in bucket, in truck, and finally on the ground.
 for(let i=0;i<rocks.length;i++){
  const r=rocks[i],col=i%11,row=Math.floor(i/11),u=(col-5)/5,v=(row%5-2)/2,layer=Math.floor(row/5);
  const lower=layer?rocks[i-55]:null;
  r.initial.set(u*.82+(rand()-.5)*.035,.75+r.s.y+(lower?lower.s.y*1.93:0),-1.87+v*.32+(rand()-.5)*.035);
  r.position.copy(r.initial);
  // Stock load bounds in bucket space: x ±1.02, y -.23...+.284, z .14... .82.
  r.bucket.set(u*.80+(rand()-.5)*.035,-.215+layer*.13+r.s.y,v*.225+.49+(rand()-.5)*.05);
  // Truck cargo floor measured y=.166 in Bed-local coords.
  r.bed.set((row%5-2)*.22+(rand()-.5)*.035,.166+r.s.y+(lower?lower.s.y*1.93:0),2.55+u*.88+(rand()-.5)*.035);
  // Actual heap beneath open rear, laid out with no overlap into tyres/chassis.
  r.ground.set(2.40+u*.88+(rand()-.5)*.03,.005+r.s.y+(lower?lower.s.y*1.93:0),.45+v*.47+(rand()-.5)*.03);
 }
 gravel.update();
 const focus=(cfg)=>ctx.view({padding:1.10,duration:450,...cfg});
 const overview=()=>focus({center:[0,1.55,-4.1],size:[4.9,3.7,6.6],angle:2.55,elevation:.47,portraitCenter:[0,1.65,-4.1],portraitSize:[4.6,3.9,6.4],portraitAngle:2.55,portraitElevation:.47});
 // All positions use actual wheel contacts; tractor travels only on plateau and truck on road.
 function carryInBucket(){for(let r of rocks)r.position.copy(bucket.localToWorld(r.bucket.clone()));gravel.update();}
 function carryInBed(){for(let r of rocks)r.position.copy(bed.localToWorld(r.bed.clone()));gravel.update();}
 const scoop=guard(ctx,async()=>{
  ctx.busy=true;clearTargets(ctx);play(ctx,'click');
  await ctx.anim(2900,p=>{
   const distance=.80*smooth(seq(p,0,.80)),raise=smooth(seq(p,.82,1));
   tractor.position.z=-6.10+distance;spinTractor(distance);setLoader(.25*raise,1-raise);
   const travelled=distance+.19*smooth(seq(p,.73,.92));
   for(const r of rocks){
    const contact=r.initial.z-lipStart-.06;
    const t=seq(travelled,contact,contact+.23);
    const lip=new T.Vector3(r.bucket.x,-.36+r.s.y,1.14);
    if(t<.35)r.position.copy(r.initial).lerp(bucket.localToWorld(lip),smooth(t/.35));
    else r.position.copy(bucket.localToWorld(lip.lerp(r.bucket,smooth((t-.35)/.65))));
   }gravel.update();
  });
  await ctx.anim(1100,p=>{setLoader(.25+.25*smooth(p));carryInBucket()});
  await ctx.anim(1200,p=>{tractor.position.z=-5.30+1.40*smooth(p);spinTractor(.80+1.40*smooth(p));setLoader(.50);carryInBucket()});
  play(ctx,'done');ctx.busy=false;stage(ctx,1,4);
  await focus({center:[-2.8,1.9,-1.7],size:[12.6,4.2,6.5],angle:.2,elevation:.47,portraitAngle:1.0,portraitCenter:[-2.6,1.85,-.9],portraitSize:[11.0,3.9,4.2]});
  ctx.targets([{object:truck,onTap:alignTruck,radius:55}]);
 });
 const alignTruck=guard(ctx,async()=>{
  ctx.busy=true;clearTargets(ctx);play(ctx,'click');
  await ctx.anim(2950,p=>{truck.position.x=-6.40+7.15*smooth(p);spinTruck(7.15*smooth(p));truck.updateMatrixWorld(true);carryInBucket()});
  play(ctx,'done');stage(ctx,2,4);
  await focus({center:[0,2.05,-1.33],size:[6.5,4.2,5.5],angle:.64,elevation:.43,portraitCenter:[0,2.1,-.95],portraitSize:[4.6,3.8,5.0],portraitAngle:.53,portraitElevation:.5});
  ctx.busy=false;ctx.targets([{object:bucket,onTap:tipBucket,radius:56},{object:bed,onTap:tipBucket,radius:35}]);
 });
 const tipBucket=guard(ctx,async()=>{
  ctx.busy=true;clearTargets(ctx);play(ctx,'click');
  const tip=p=>setLoader(.50+.20*smooth(seq(p,0,.73)));
  const lip=r=>new T.Vector3(r.bucket.x,-.31+r.s.y,1.13);
  const release=rocks.map((r,i)=>{
   tip(.47+(i%13)*.010);
   return bucket.localToWorld(lip(r));
  });
  tip(0);
  await ctx.anim(2350,p=>{
   tip(p);truck.updateMatrixWorld(true);
   for(let i=0;i<rocks.length;i++){
    const r=rocks[i],start=.25+(i%13)*.010,leave=start+.22,finish=leave+.31;
    const dest=bed.localToWorld(r.bed.clone());
    if(p<leave){const t=smooth(seq(p,start,leave));r.position.copy(bucket.localToWorld(r.bucket.clone().lerp(lip(r),t)));continue}
    const t=clamp((p-leave)/(finish-leave));
    // Rock slides along the original steel bucket to the mouth, then leaves
    // from its moving lip and falls in a continuous ballistic trajectory.
    r.position.copy(release[i]).lerp(dest,t);r.position.y=release[i].y+(dest.y-release[i].y)*t*t;
    r.position.y=Math.max(dest.y,r.position.y);r.spin.z+=.035*(1-t);
   }gravel.update();
  });carryInBed();
  // Move loaded truck away from the loading bay before lowering the empty bucket.
  await focus({center:[3.7,1.55,-.7],size:[13.0,3.9,6.5],angle:.32,elevation:.37,portraitCenter:[4.3,1.75,.45],portraitSize:[10.3,4.0,3.4],portraitAngle:1.05});
  await ctx.anim(2650,p=>{truck.position.x=.75+7.40*smooth(p);spinTruck(7.15+7.40*smooth(p));truck.updateMatrixWorld(true);carryInBed()});
  setLoader(.70);
  await ctx.anim(900,p=>{setLoader(.70+.30*smooth(p));carryInBed()});
  play(ctx,'done');stage(ctx,3,4);ctx.busy=false;
  await focus({center:[7.2,1.9,.45],size:[9.6,5.1,3.5],angle:.93,elevation:.50,portraitCenter:[6.65,2.2,.45],portraitSize:[10.0,4.8,3.6],portraitAngle:1.2,portraitElevation:.35});
  ctx.targets([{object:bed,onTap:unloadTruck,radius:55},{object:truck,onTap:unloadTruck,radius:40}]);
 });
 const unloadTruck=guard(ctx,async()=>{
  ctx.busy=true;clearTargets(ctx);play(ctx,'click');
  // Raise and open real tailgate; gravel remains on the body while pivot translates.
  await ctx.anim(1300,p=>{rig.pose(.5*smooth(p));carryInBed()});
  const exit=vec(T,0,.20,-.26);
  await ctx.anim(1950,p=>{
   const bq=bed.getWorldQuaternion(new T.Quaternion());truck.updateMatrixWorld(true);
   for(let i=0;i<rocks.length;i++){
    const r=rocks[i],start=(i%19)*.012,slideEnd=start+.42,end=slideEnd+.32;
    if(p<start){r.position.copy(bed.localToWorld(r.bed.clone()));continue}
    const e=exit.clone();e.x=r.bed.x*.91;e.y=.166+r.s.y;
    if(p<slideEnd){
     const t=smooth(seq(p,start,slideEnd)),local=r.bed.clone().lerp(e,t);
     r.position.copy(bed.localToWorld(local));r.spin.x+=.025;
    }else{
     const launch=bed.localToWorld(e),t=seq(p,slideEnd,end);
     r.position.copy(launch).lerp(r.ground,t);
     r.position.y=launch.y+(r.ground.y-launch.y)*t*t;
     r.position.y=Math.max(r.ground.y,r.position.y);r.spin.x+=.032*(1-t);
    }
   }gravel.update();
  });
  for(let r of rocks)r.position.copy(r.ground);gravel.update();
  await ctx.anim(1150,p=>rig.pose(.5+.5*smooth(p)));rig.restore();
  play(ctx,'done');ctx.busy=false;ctx.complete();
 });
 stage(ctx,0,4);await overview();
 ctx.targets([{object:bucket,onTap:scoop,radius:50},{object:gravel.obj,onTap:scoop,radius:44}]);cue(ctx,bucket);
 return {dispose(){mixer.stopAllAction();mixer.uncacheRoot(tractor)}};
}

// Tow: solve contact of four actual tires against ray-sampled steel bed geometry.
// No levitating/deforming car: wheel centers follow the surface and chassis pitches.
export function makeRampProfile(T,bed,x=.72,originZ=0){
 const z0=-8.5+originZ,z1=-1.60+originZ,step=.0225,heights=[];
 const ray=new T.Raycaster();
 const objs=[];bed.traverse(o=>{if(o.isMesh&&/Bed_(Steel|Chequer|Gap|Chassis)$/.test(o.name))objs.push(o)});
 for(let z=z0;z<=z1;z+=step){
  ray.set(vec(T,x,5,z),vec(T,0,-1,0));const h=ray.intersectObjects(objs,false)[0];
  heights.push(h?Math.max(0,h.point.y):0);
 }
 function floor(z){
  const k=(z-z0)/step;if(k<0)return 0;if(k>=heights.length-1)return heights.at(-1);
  const a=Math.floor(k),f=k-a;return heights[a]*(1-f)+heights[a+1]*f;
 }
 function rollingCenter(z,radius){
  // Circle against the upper envelope of the sampled deck profile.
  let highest=radius;for(let i=0;i<=30;i++){const d=(i/30*2-1)*radius;
   highest=Math.max(highest,floor(z+d)+Math.sqrt(Math.max(0,radius*radius-d*d)));
  }return highest;
 }
 return {floor,rollingCenter};
}
export function placeCarOnRamp(T,car,z,profile,axleZ,radius){
 // axleZ in vehicle world-scaled length, radius in world-scaled units.
 let a=0,centerY=0;
 for(let i=0;i<9;i++){
  const c=Math.cos(a),s=Math.sin(a);
  const zF=z+s*radius+c*axleZ.front,zR=z+s*radius+c*axleZ.rear;
  const hF=profile.rollingCenter(zF,radius),hR=profile.rollingCenter(zR,radius);
  a=-Math.asin(Math.max(-.95,Math.min(.95,(hF-hR)/(axleZ.front-axleZ.rear))));
  centerY=Math.max(hF-Math.cos(a)*radius+Math.sin(a)*axleZ.front,hR-Math.cos(a)*radius+Math.sin(a)*axleZ.rear);
 }
 car.position.set(0,centerY,z);car.rotation.x=a;car.updateMatrixWorld(true);
 return {pitch:a,y:centerY};
}
function lineSegment(T,g,m,a,b,r=.016){
 const o=mesh(T,g,new T.CylinderGeometry(r,r,1,10),m,[0,0,0]);
 const d=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(vec(T,0,1,0),d.normalize());o.scale.y=a.distanceTo(b);return o
}
export function makeCable(T,g){
 const m=mat(T,0x4d5659,.46,.8),group=new T.Group();g.add(group);
 const pieces=Array.from({length:15},()=>mesh(T,group,new T.CylinderGeometry(.024,.024,1,10),m));
 const hook=new T.Group();hook.name='Winch cable hook';group.add(hook);
 const galvanized=mat(T,0x9fa7a7,.35,.85),red=mat(T,0xca5142,.48,.6);
 const sh=mesh(T,hook,new T.TorusGeometry(.105,.031,10,24,Math.PI*1.62),red);sh.rotation.y=Math.PI*.5;sh.rotation.z=.45;
 let stem=mesh(T,hook,new T.CylinderGeometry(.04,.04,.16,12),galvanized,[0,.08,0]);stem.rotation.x=Math.PI*.5;
 mesh(T,hook,new T.TorusGeometry(.046,.016,8,18),galvanized,[0,0,-.14]).rotation.y=Math.PI*.5;
 function render(start,end,sag=.02){
  // Visible continuous line, slightly sagging only while slack. Each piece
  // ends exactly where the next begins, not an unattached decorative cable.
  function point(t){const p=start.clone().lerp(end,t);p.y-=sag*Math.sin(Math.PI*t);return p}
  for(let i=0;i<pieces.length;i++){
   const a=point(i/pieces.length),b=point((i+1)/pieces.length),o=pieces[i],d=b.clone().sub(a);
   o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(vec(T,0,1,0),d.clone().normalize());o.scale.y=Math.max(.001,d.length()+.005);
  }
  hook.position.copy(end);hook.rotation.x=0;hook.rotation.y=0;
 }
 return {hook,group,render};
}
export async function createTowMission(T,ctx){
 sceneTow(T,ctx);
 const [asset,brokenAsset]=await Promise.all([ctx.loadModel('flatbed-tow-truck'),ctx.loadModel('rock-crawler')]);
 const truck=asset.scene,car=brokenAsset.scene;ctx.stage.add(truck,car);car.scale.setScalar(.81);car.position.set(0,0,-9.6);car.name='Disabled rock crawler';
 const rig=prepareWorkVehicle(T,truck,'flatbed-tow-truck'),bed=rig.joints.get('Bed'),spinCar=tireSpin(T,car);
 if(!rig||!bed)throw Error('Missing tow rig');
 const stockCable=truck.getObjectByName('Bed_Cable');if(stockCable)stockCable.visible=false;
 const cable=makeCable(T,ctx.stage);const winch=truck.getObjectByName('Bed_Crane_Dark')||bed;
 const start=()=>bed.localToWorld(vec(T,0,.32,4.30));
 const restingHook=()=>bed.localToWorld(vec(T,0,.18,.10));
 // Raised red towing shackle on the actual crawler nose, scaled with model.
 const towPoint=()=>car.localToWorld(vec(T,0,.805,2.27));
 let attached=false,openProfile=null,grip=null,sag=.035;
 function renderHook(position,amount=sag){sag=amount;cable.render(start(),position,sag);}
 function cableRest(){renderHook(restingHook(),.055)}
 cableRest();
 const focus=cfg=>ctx.view({padding:1.10,duration:450,...cfg});
 const whole=()=>focus({center:[0,1.45,-4.5],size:[3.9,3.3,15.2],angle:.12,elevation:.35,portraitAngle:.95,portraitSize:[3.6,3.8,15.0],portraitCenter:[0,1.4,-4.8],portraitElevation:.55});
 const hookView=()=>focus({center:[0,.95,-7.0],size:[3.7,2.8,5.6],angle:.25,elevation:.42,portraitCenter:[0,.95,-7.2],portraitSize:[3.0,2.8,4.9],portraitAngle:.58,portraitElevation:.45});
 async function lower(){
  ctx.busy=true;clearTargets(ctx);play(ctx,'click');
  await ctx.anim(2350,p=>{rig.pose(.56*smooth(p));cableRest()});
  truck.updateMatrixWorld(true);
  openProfile=makeRampProfile(T,bed,.71);
  stage(ctx,1,3);await hookView();ctx.busy=false;
  ctx.targets([{object:cable.hook,onTap:attachTap,onDragStart:beginDrag,onDrag:dragHook,onDrop:dropHook,radius:55},{object:car,onTap:attachTap,radius:50}]);
  cue(ctx,cable.hook,'drag',towPoint());
 }
 function beginDrag(pointer){
  const origin=cable.hook.position.clone();
  grip={origin,offset:origin.clone().sub(pointer.screenPointAt(origin))};play(ctx,'click');
 }
 function dragHook(pointer){
  if(ctx.busy||!grip)return;
  const h=pointer.screenPointAt(grip.origin).add(grip.offset);
  h.x=Math.max(-.50,Math.min(.50,h.x));h.z=Math.max(-8.1,Math.min(-6.0,h.z));
  h.y=Math.max(openProfile.floor(h.z)+.065,Math.min(1,h.y));
  renderHook(h,.035);
 }
 function dropHook(pointer){
  if(!grip||ctx.busy)return;grip=null;
  const dest=towPoint();
  if(!pointer.cancelled&&(isHit(pointer,dest,75)||cable.hook.position.distanceTo(dest)<.58))attachFrom(cable.hook.position.clone());
  else resetHook(cable.hook.position.clone());
 }
 async function resetHook(from){
  ctx.busy=true;
  const fromSag=sag;
  await ctx.anim(320,p=>{
   const t=smooth(p),h=from.clone().lerp(restingHook(),t);
   h.y=Math.max(h.y,openProfile.floor(h.z)+.065);
   renderHook(h,fromSag+(.055-fromSag)*t);
  });
  ctx.busy=false;
 }
 function attachTap(){if(!ctx.busy)attachFrom(cable.hook.position.clone())}
 async function attachFrom(from){
  ctx.busy=true;clearTargets(ctx);play(ctx,'click');
  const fromSag=sag,dest=towPoint();
  await ctx.anim(800,p=>{
   const t=smooth(p),h=from.clone().lerp(dest,t);
   h.y=Math.max(h.y,openProfile.floor(h.z)+.065);renderHook(h,fromSag+(.008-fromSag)*t);
  });
  attached=true;play(ctx,'done');stage(ctx,2,3);
  await focus({center:[0,1.35,-4.9],size:[3.4,3.4,12.0],angle:.08,elevation:.38,portraitAngle:.82,portraitCenter:[0,1.55,-5.1],portraitSize:[3.5,3.8,12.0]});
  ctx.busy=false;ctx.targets([{object:winch,onTap:loadCar,radius:50},{object:cable.hook,onTap:loadCar,radius:40},{object:car,onTap:loadCar,radius:48}]);
 }
 async function loadCar(){
  if(!attached||ctx.busy)return;ctx.busy=true;clearTargets(ctx);play(ctx,'click');
  const scale=car.scale.x,r=.5405*scale,ax={front:1.375*scale,rear:-1.375*scale};
  const b=bed.localToWorld(vec(T,0,.106,2.25)),finalZ=b.z;
  // The disabled car is hauled by the actual winch. Both axles remain supported
  // throughout transition from flat ground to the sloping deck.
  const from=car.position.z;
  await ctx.anim(4200,p=>{
   const z=from+(finalZ-from)*smooth(p);
   placeCarOnRamp(T,car,z,openProfile,ax,r);spinCar(z-from);cable.render(start(),towPoint(),.007);
  });
  // Once all four tires are on the steel, car follows the bed's original pivot.
  // Attaching preserves the exact pose and wheel contacts, no position jump.
  bed.attach(car);bed.updateMatrixWorld(true);
  await ctx.anim(2450,p=>{rig.pose(.56+(1-.56)*smooth(p));truck.updateMatrixWorld(true);cable.render(start(),towPoint(),.005)});
  rig.restore();truck.updateMatrixWorld(true);cable.render(start(),towPoint(),.005);
  await focus({center:[0,1.6,-.1],size:[3.1,3.8,8.0],angle:.13,elevation:.37,portraitAngle:.78,portraitCenter:[0,1.8,-.4],portraitSize:[3.1,3.7,8.0]});
  play(ctx,'done');ctx.busy=false;ctx.complete();
 }
 stage(ctx,0,3);await whole();
 ctx.targets([{object:bed,onTap:guard(ctx,lower),radius:55},{object:truck,onTap:guard(ctx,lower),radius:48}]);cue(ctx,bed);
 return {};
}
