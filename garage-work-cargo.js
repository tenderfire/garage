// Reuse the audited real worksite rigs in the garage itself. Cargo is attached
// to the actual operating bed, follows its joints, and is delivered physically.
import {makeGravel,makeRampProfile,placeCarOnRamp,makeCable,tireSpin} from './mission-work.js?v=53-natural';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},seq=(x,a,b)=>clamp((x-a)/(b-a));
const v=(T,x,y,z)=>new T.Vector3(x,y,z);
export function garageWorkLoadKind(name){return name==='tipper-dump-truck'?'gravel':name==='flatbed-tow-truck'?'crawler':null;}
export async function createGarageWorkCargo(T,name,ctx,restored=false){if(name==='tipper-dump-truck')return createDump(T,ctx,restored);if(name==='flatbed-tow-truck')return createTow(T,ctx,restored);return null;}
function createDump(T,ctx,restored){const {root,car,rig,anim,draw,setFrame,view,load,dispose}=ctx,bed=rig.joints.get('Bed');if(!bed)throw Error('Missing dump bed');const gravel=makeGravel(T,root,110),{rocks,rand,obj}=gravel;let loader=null,mixer=null,bayPlatform=null,loaded=false;const platformY=.37;
 function support(r){const pos=obj.geometry.attributes.position,q=new T.Quaternion().setFromEuler(r.spin),p=new T.Vector3();let lo=Infinity,hi=-Infinity;for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i).multiply(r.s).applyQuaternion(q);lo=Math.min(lo,p.y);hi=Math.max(hi,p.y);}return {down:-lo,up:hi};}
 function seatStones(destination,base){for(let i=0;i<rocks.length;i++){const r=rocks[i],b=support(r),lower=i>=55?rocks[i-55]:null;r[destination].y=base+b.down+(lower?support(lower).down+support(lower).up:0);}}
 // Same irregular stones in the starting pile, scoop, truck and dumped heap.
 for(let i=0;i<rocks.length;i++){const r=rocks[i],col=i%11,row=Math.floor(i/11),u=(col-5)/5,w=(row%5-2)/2,layer=Math.floor(row/5),lower=layer?rocks[i-55]:null;
  r.initial.set(2.40+w*.43+(rand()-.5)*.045,r.s.y+(lower?lower.s.y*1.93:0),-.80+u*.88+(rand()-.5)*.05);
  r.bucket.set(u*.80+(rand()-.5)*.035,-.215+layer*.13+r.s.y,w*.225+.49+(rand()-.5)*.05);
  r.bed.set((row%5-2)*.24+(rand()-.5)*.035,.166+r.s.y+(lower?lower.s.y*1.93:0),2.55+u*1.0+(rand()-.5)*.035);
  r.ground.set(w*.60+(rand()-.5)*.045,.005+r.s.y+(lower?lower.s.y*1.93:0),-5.10+u*.88+(rand()-.5)*.045);
 }
 seatStones('initial',platformY+.004);seatStones('bed',.166);seatStones('ground',.004);
 for(const r of rocks)r.restSpin=r.spin.clone();
 const toRoot=p=>root.worldToLocal(p.clone());
 const bedTurn=new T.Quaternion(),rootTurn=new T.Quaternion(),stoneTurn=new T.Quaternion();
 function carryBed(){
  root.getWorldQuaternion(rootTurn).invert();bed.getWorldQuaternion(bedTurn).premultiply(rootTurn);
  for(const r of rocks){
   r.position.copy(toRoot(bed.localToWorld(r.bed.clone())));
   r.spin.setFromQuaternion(stoneTurn.setFromEuler(r.restSpin).premultiply(bedTurn));
  }
  gravel.update();
 }
 function lockBed(){
  bed.add(obj);obj.position.set(0,0,0);obj.quaternion.identity();obj.scale.setScalar(1);
  for(const r of rocks){r.position.copy(r.bed);r.spin.copy(r.restSpin);}
  gravel.update();obj.computeBoundingBox();loaded=true;
 }
 function releaseBed(){root.add(obj);obj.position.set(0,0,0);obj.quaternion.identity();obj.scale.setScalar(1);carryBed();}
 function clearLoader(){if(bayPlatform){bayPlatform.removeFromParent();dispose(bayPlatform);bayPlatform=null;}if(mixer){mixer.stopAllAction();if(loader)mixer.uncacheRoot(loader);mixer=null;}if(loader){loader.removeFromParent();dispose(loader);loader=null;}}
 function makeBay(){const g=new T.Group();g.name='Raised aggregate loading bay';root.add(g);let base=new T.MeshStandardMaterial({color:0x555d5d,metalness:.4,roughness:.7}),edge=new T.MeshStandardMaterial({color:0xc2a462,metalness:.15,roughness:.72});const box=(w,h,d,x,y,z,m)=>{let o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;};box(5.86,platformY,3.18,4.71,platformY/2,-.8,base);for(const z of [-2.32,.72])box(5.86,.018,.065,4.71,platformY+.009,z,edge);for(let x=1.84;x<7.60;x+=.32)box(.025,.008,2.95,x,platformY+.004,-.8,base);const shape=new T.Shape();shape.moveTo(7.64,0);shape.lineTo(7.64,platformY);shape.lineTo(8.42,0);shape.closePath();let ramp=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:3.18,bevelEnabled:false}),base);ramp.position.z=-2.39;ramp.castShadow=ramp.receiveShadow=true;g.add(ramp);return g;}
 const frameLoad=new T.Box3(v(T,-1.55,0,-4.22),v(T,8.48,4.0,4.1));
 if(restored)lockBed();else{for(const r of rocks)r.position.copy(r.initial);gravel.update();obj.visible=false;}
 return {get loaded(){return loaded;},bounds:()=>{obj.computeBoundingBox();return new T.Box3().setFromObject(car)},async load(){if(loaded)return true;let asset;try{asset=await load('loader-tractor');loader=asset.scene;loader.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});root.add(loader);loader.rotation.y=-Math.PI/2;loader.position.set(5.65,platformY,-.8);bayPlatform=makeBay();const bucket=loader.getObjectByName('Bucket'),stockLoad=loader.getObjectByName('Bucket_Load'),clip=asset.animations.find(a=>a.name==='Scoop and Tip');if(!bucket||!clip)throw Error('Loader bucket missing');mixer=new T.AnimationMixer(loader);const act=mixer.clipAction(clip).setLoop(T.LoopOnce,1);act.clampWhenFinished=true;act.play();const spin=tireSpin(T,loader),sourceSoil=[];loader.traverse(o=>{if(/^Falling_Soil_/i.test(o.name))sourceSoil.push(o);});function pose(p){mixer.setTime(p*clip.duration);if(stockLoad)stockLoad.visible=false;for(const o of sourceSoil)o.visible=false;loader.updateMatrixWorld(true);}function carryBucket(){for(const r of rocks)r.position.copy(toRoot(bucket.localToWorld(r.bucket.clone())));gravel.update();}root.add(obj);obj.visible=true;obj.position.set(0,0,0);obj.quaternion.identity();for(const r of rocks){r.position.copy(r.initial);r.spin.copy(r.restSpin);}gravel.update();pose(0);setFrame(frameLoad);await view('side');
  await anim(1700,(eased,p)=>{
   loader.position.x=5.65-.15*eased;spin(.15*eased);pose(.25*eased);
   for(let i=0;i<rocks.length;i++){
    const r=rocks[i],t=smooth(seq(p,.17+(i%11)*.016,.71+(i%11)*.015)),lip=v(T,r.bucket.x,-.31+r.s.y,.98);
    r.position.copy(t<.42?r.initial.clone().lerp(toRoot(bucket.localToWorld(lip)),smooth(t/.42)):toRoot(bucket.localToWorld(lip.lerp(r.bucket,smooth((t-.42)/.58)))));
    r.position.y+=Math.sin(t*Math.PI)*.018;
   }
   gravel.update();draw();
  });
  await anim(1300,p=>{pose(.25+.25*p);carryBucket();draw();});
  await anim(1150,p=>{loader.position.x=5.50-1.35*p;spin(.15+1.35*p);pose(.50);carryBucket();draw();});
  const tip=p=>pose(.50+.055*smooth(seq(p,0,.62)));
  const drops=rocks.map((r,i)=>{
   const start=.15+(i%11)*.018,leave=start+.14,finish=leave+.40,lip=v(T,r.bucket.x,-.31+r.s.y,1.13);
   tip(leave);
   return {start,leave,finish,lip,from:toRoot(bucket.localToWorld(lip.clone())),to:toRoot(bed.localToWorld(r.bed.clone()))};
  });
  tip(0);
  await anim(1500,(_,p)=>{
   tip(p);
   for(let i=0;i<rocks.length;i++){
    const r=rocks[i],{start,leave,finish,lip,from,to}=drops[i];
    if(p<leave){
     r.position.copy(toRoot(bucket.localToWorld(r.bucket.clone().lerp(lip,smooth(seq(p,start,leave))))));
    }else{
     const t=seq(p,leave,finish);
     r.position.lerpVectors(from,to,t);r.position.y=from.y+(to.y-from.y)*t*t;
     r.spin.z=r.restSpin.z+Math.sin(Math.PI*t)*1.3;
    }
   }
   gravel.update();draw();
  });
  lockBed();
  // Raise the empty lip before retreating; lower only away from the truck.
  await anim(500,p=>{pose(.555-.055*p);draw();});
  await anim(950,p=>{loader.position.x=4.15+1.50*p;spin(1.50-1.50*p);pose(.50);draw();});
  await anim(850,p=>{pose(.50*(1-p));draw();});
  const materials=new Map();
  for(const g of [loader,bayPlatform])g.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=false;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    materials.set(m,m.opacity);m.transparent=true;m.depthWrite=false;
   }
  });
  await anim(360,p=>{for(const [m,opacity] of materials)m.opacity=opacity*(1-p);draw();});
  clearLoader();setFrame(null);await view('side');draw();return true;
 }catch(e){clearLoader();setFrame(null);throw e;}},
 async unload(){
  if(!loaded)return false;
  releaseBed();setFrame(new T.Box3(v(T,-1.6,0,-6.2),v(T,1.6,4.2,4.1)));await view('side');
  await anim(1150,(_,p)=>{rig.pose(.5*p);carryBed();draw();});
  const launches=rocks.map((r,i)=>{
   const start=(i%19)*.012,edge=v(T,r.bed.x*.91,.166+r.s.y,-.26);
   return {start,edge,from:toRoot(bed.localToWorld(edge.clone())),turn:r.spin.clone()};
  });
  await anim(1900,(_,p)=>{
   for(let i=0;i<rocks.length;i++){
    const r=rocks[i],{start,edge,from,turn}=launches[i],slideEnd=start+.42,end=slideEnd+.32;
    if(p<slideEnd){
     const t=seq(p,start,slideEnd);
     r.position.copy(toRoot(bed.localToWorld(r.bed.clone().lerp(edge,t*t))));r.spin.copy(turn);
    }else{
     const t=seq(p,slideEnd,end);
     r.position.lerpVectors(from,r.ground,t);r.position.y=from.y+(r.ground.y-from.y)*t*t;
     r.spin.copy(turn).x+=Math.PI*2*t;
     r.spin.x+=(r.restSpin.x-turn.x)*t;r.spin.y+=(r.restSpin.y-turn.y)*t;r.spin.z+=(r.restSpin.z-turn.z)*t;
    }
   }
   gravel.update();draw();
  });
  obj.computeBoundingBox();
  await anim(1000,(_,p)=>{rig.pose(.5+.5*p);draw();});
  rig.restore();loaded=false;draw();return true;
 },
 dispose(){clearLoader();obj.removeFromParent();obj.geometry.dispose();obj.material.dispose();}};
}
async function createTow(T,ctx,restored){
 const {root,car,rig,anim,draw,setFrame,view,load,dispose}=ctx,bed=rig.joints.get('Bed');
 if(!bed)throw Error('Missing tilt bed');
 let crawler=null,loaded=false,cable=null,spinCrawler=null;
 const stockCable=car.getObjectByName('Bed_Cable'),stockVisible=stockCable?.visible;
 const scale=.81,r=.5405*scale,ax={front:1.375*scale,rear:-1.375*scale},margin=3.4,parkedZ=margin-9.60;
 const start=()=>bed.localToWorld(v(T,0,.32,4.30));
 const hookRest=()=>bed.localToWorld(v(T,0,.18,.10));
 const towPoint=()=>crawler.localToWorld(v(T,0,.805,2.27));
 const deckZ=()=>bed.localToWorld(v(T,0,.106,2.25)).z;
 const frame=new T.Box3(v(T,-1.9,0,-8.25),v(T,1.9,4.0,7.40));
 function rampProfile(){
  const samples=[.61,.69,.77,.85,.93].map(x=>makeRampProfile(T,bed,x,car.position.z));
  return {rollingCenter:(z,r)=>Math.max(...samples.map(p=>p.rollingCenter(z,r)))};
 }
 async function ensure(){
  if(crawler)return;
  const asset=await load('rock-crawler');crawler=asset.scene;
  crawler.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  crawler.position.set(0,0,parkedZ);crawler.scale.setScalar(scale);root.add(crawler);
  spinCrawler=tireSpin(T,crawler);if(stockCable)stockCable.visible=false;
  cable=makeCable(T,root);renderCable(false);attachCable();
 }
 function renderCable(attached){
  root.updateMatrixWorld(true);
  cable.render(start(),attached?towPoint():hookRest(),attached?.007:.055);
 }
 function attachCable(){bed.attach(cable.group);}
 function detachCable(attached){
  root.add(cable.group);cable.group.position.set(0,0,0);
  cable.group.quaternion.identity();cable.group.scale.setScalar(1);
  renderCable(attached);
 }
 async function moveTruck(z){
  const from=car.position.z,spin=tireSpin(T,car);
  await anim(870,p=>{car.position.z=from+(z-from)*p;spin(car.position.z-from);car.updateMatrixWorld(true);draw();});
 }
 async function moveBed(from,to,attached,duration){
  await anim(duration,(_,p)=>{rig.pose(from+(to-from)*p);renderCable(attached);draw();});
 }
 async function moveHook(attached){
  const from=attached?hookRest():towPoint(),to=attached?towPoint():hookRest();
  await anim(750,p=>{
   const h=from.clone().lerp(to,p);h.y+=.10*Math.sin(Math.PI*p);
   const slack=attached?.055-.048*p:.007+.048*p;
   cable.render(start(),h,slack);draw();
  });
 }
 async function rollCrawler(to,duration){
  const from=crawler.position.z,profile=rampProfile();
  await anim(duration,p=>{
   const z=from+(to-from)*p;
   placeCarOnRamp(T,crawler,z,profile,ax,r);spinCrawler(z-parkedZ);
   renderCable(true);draw();
  });
 }
 if(restored){
  await ensure();detachCable(false);rig.pose(.56);
  placeCarOnRamp(T,crawler,deckZ(),rampProfile(),ax,r);
  spinCrawler(crawler.position.z+margin-parkedZ);
  bed.attach(crawler);rig.restore();renderCable(true);attachCable();loaded=true;
 }
 return {
  get loaded(){return loaded;},
  bounds:()=>new T.Box3().setFromObject(car),
  async load(){
   if(loaded)return true;
   await ensure();setFrame(frame);await view('rear');await moveTruck(margin);detachCable(false);
   await moveBed(0,.56,false,1700);await moveHook(true);await rollCrawler(deckZ(),3100);
   bed.attach(crawler);await moveBed(.56,1,true,1750);
   rig.restore();renderCable(true);attachCable();await moveTruck(0);
   loaded=true;setFrame(null);await view('rear');draw();return true;
  },
  async unload(){
   if(!loaded)return false;
   setFrame(frame);await view('rear');await moveTruck(margin);detachCable(true);
   await moveBed(0,.56,true,1750);root.attach(crawler);
   await rollCrawler(parkedZ,3000);await moveHook(false);await moveBed(.56,1,false,1650);
   rig.restore();renderCable(false);attachCable();await moveTruck(0);
   loaded=false;setFrame(new T.Box3().setFromObject(car,true).union(new T.Box3().setFromObject(crawler,true)));
   await view('rear');draw();return true;
  },
  dispose(){
   if(crawler){crawler.removeFromParent();dispose(crawler);crawler=null;}
   if(cable){cable.group.removeFromParent();dispose(cable.group);cable=null;}
   if(stockCable)stockCable.visible=stockVisible;
  }
 };
}
