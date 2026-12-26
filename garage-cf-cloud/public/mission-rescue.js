// The workshop rescue job uses the original (public, CC BY) retro-city-car
// and its real tire/rim/lamp triangles. The model is loaded independently of
// the player's garage recipe and the manipulations stay inside the mission.
export async function createRescueMission(T,ctx){
 const asset=await ctx.loadModel('retro-city-car');
 const car=asset.scene;car.name='RescueRetro';ctx.stage.add(car);
 await ctx.useWorkshop();
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const mat=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const metal=mat(0xb7c0c6,.82,.22),dark=mat(0x28363b,.06,.73),rubber=mat(0x191d20,.01,.9),yellow=mat(0xe4a72d,.26,.42),orange=mat(0xda672e,.29,.43),green=mat(0x58996f,.32,.5),cream=mat(0xf4eddb,.05,.59);
 const mesh=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o;};
 const block=(w,h,d,m,x=0,y=0,z=0)=>{const o=mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return o;};
 const cyl=(r1,r2,h,m,x=0,y=0,z=0,n=24)=>{const o=mesh(new T.CylinderGeometry(r1,r2,h,n),m);o.position.set(x,y,z);return o;};
 const sphere=(r,m,x=0,y=0,z=0)=>{const o=mesh(new T.SphereGeometry(r,20,12),m);o.position.set(x,y,z);return o;};
 const pipe=(a,b,r,m)=>{const d=b.clone().sub(a);let o=cyl(r,r,d.length(),m);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;};
 const torus=(r,t,m,x=0,y=0,z=0)=>{let o=mesh(new T.TorusGeometry(r,t,10,40),m);o.position.set(x,y,z);return o;};
 const ease=t=>t*t*(3-2*t);
 function attrValue(a,i,j){if(j===0)return a.getX(i);if(j===1)return a.getY(i);if(j===2)return a.getZ(i);return a.getW(i);}
 function floatCopyAttribute(a){let arr=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)arr[i*a.itemSize+j]=attrValue(a,i,j);return new T.BufferAttribute(arr,a.itemSize);}
 car.updateMatrixWorld(true);
 // Standalone suspension pose: each stock wheel retains the original upright
 // orientation and ground contact. Lower sidewall vertices deform progressively,
 // rim and brake are never scaled; the car's body leans into the flat only.
 const wheelNames=['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'];
 const wheelRecords=wheelNames.map(n=>{
  const o=car.getObjectByName(n);if(!o)throw Error('Missing stock wheel '+n);
  return {o,p:o.getWorldPosition(V(0,0,0)),q:o.getWorldQuaternion(new T.Quaternion())};
 });
 const targetWheel=wheelRecords[1].o;
 const deform=[];
 targetWheel.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return;
  const m=Array.isArray(o.material)?o.material[0]:o.material;
  if(!/^(Tyre|Tread_Car|Tyre_White)$/.test(m?.name||''))return;
  o.geometry=o.geometry.clone();
  const a=floatCopyAttribute(o.geometry.attributes.position);o.geometry.setAttribute('position',a);
  deform.push({o,a,base:a.array.slice(),radius:Math.max(...Array.from({length:a.count},(_,i)=>Math.hypot(a.getY(i),a.getZ(i))))});
 });
 if(!deform.length)throw Error('Original tire primitives were not found');
 const valve=new T.Group();valve.name='RescueValve';
 valve.position.set(.079,.113,-.143);
 const valveStem=cyl(.012,.017,.041,rubber,.018,0,0);valveStem.rotation.z=-Math.PI/2;
 const valveTip=cyl(.010,.010,.018,metal,.046,0,0);valveTip.rotation.z=-Math.PI/2;
 valve.add(valveStem,valveTip);targetWheel.add(valve);
 const valveSeat=()=>valve.localToWorld(V(.05,0,0));
 let flat=1;
 function poseFlat(f,normal=false){
  flat=f;
  // 68mm collapse is substantial at a 290mm wheel radius, without rim/road overlap.
  car.rotation.set(.018*f,0,.028*f);car.position.y=-.022*f;
  car.updateMatrixWorld(true);
  for(const rec of wheelRecords){
   const w=rec.p.clone();if(rec.o===targetWheel)w.y-=.068*f;
   rec.o.position.copy(car.worldToLocal(w));
   rec.o.quaternion.copy(car.quaternion.clone().invert().multiply(rec.q));
  }
  for(const {o,a,base,radius} of deform){
   // Compress the lower sidewall only; match stock ground tangent and bulge
   // slightly above contact. Coordinate deformation tapers smoothly upward.
   // Preserve the inner bead and white sidewall ring near the rigid rim.
   for(let i=0;i<a.count;i++){
    const x=base[3*i],y=base[3*i+1],z=base[3*i+2],rad=Math.hypot(y,z);
    const bottom=Math.max(0,Math.min(1,(-y-.038)/Math.max(.03,radius-.038)));
    const tire=Math.max(0,Math.min(1,(rad-.205)/Math.max(.015,radius-.205)));
    const dy=.068*f*bottom*bottom*tire;
    const bulge=1+.14*f*bottom*tire*Math.sin(Math.PI*bottom);
    a.setXYZ(i,x*bulge,y+dy,z);
   }
   a.needsUpdate=true;o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();if(normal)o.geometry.computeVertexNormals();
  }
  car.updateMatrixWorld(true);
 }
 poseFlat(1,true);
 // Native headlight parts share meshes across the left and right headlights.
 // Partition the actual triangles, not a cosmetic overlay. Preserve UVs,
 // normals and material; all coordinates are rebased to the lamp center.
 const lampMeshNames=['Vehicle_Lens','Vehicle_Lamp_Chrome','Vehicle_LED','Vehicle_Bulb','Vehicle_Projector'];
 const lampCenter=V(-.515,.574,1.5825);
 function piece(o,side,center,main=true){
  const g=o.geometry,pa=g.attributes.position,ids=g.index,arr={};
  if(!pa)return null;
  const inv=car.matrixWorld.clone().invert(),tr=inv.multiply(o.matrixWorld);
  const n=ids?ids.count:pa.count,idx=i=>ids?ids.getX(i):i;
  const wanted=Object.keys(g.attributes).filter(k=>['position','normal','uv','uv1','uv2','color','tangent'].includes(k));
  for(let k of wanted)arr[k]=[];
  const normalMatrix=new T.Matrix3().getNormalMatrix(tr);
  for(let i=0;i<n;i+=3){
   const ii=[idx(i),idx(i+1),idx(i+2)],vs=ii.map(j=>new T.Vector3().fromBufferAttribute(pa,j).applyMatrix4(tr));
   if(side*(vs[0].x+vs[1].x+vs[2].x)<=0)continue;
   // Separate the main headlight from the lower independent fog lamp.
   if(((vs[0].y+vs[1].y+vs[2].y)/3>=.52)!==main)continue;
   for(let q=0;q<3;q++){
    for(let k of wanted){
     const a=g.attributes[k],id=ii[q];
     if(k==='position'){let v=vs[q].clone().sub(center);arr[k].push(v.x,v.y,v.z);}
     else if(k==='normal'){let v=new T.Vector3().fromBufferAttribute(a,id).applyMatrix3(normalMatrix).normalize();arr[k].push(v.x,v.y,v.z);}
     else for(let j=0;j<a.itemSize;j++)arr[k].push(attrValue(a,id,j));
    }
   }
  }
  if(!arr.position.length)return null;
  const geo=new T.BufferGeometry();
  for(let k of wanted)geo.setAttribute(k,new T.Float32BufferAttribute(arr[k],g.attributes[k].itemSize));
  geo.computeBoundingBox();geo.computeBoundingSphere();
  const m=o.material.clone();const o2=mesh(geo,m);o2.name=o.name+'_'+(side<0?'left':'right');return o2;
 }
 const oldLamp=new T.Group(),goodLamp=new T.Group(),newLamp=new T.Group();oldLamp.name='BrokenHeadlight';goodLamp.name='WorkingHeadlight';newLamp.name='ReplacementHeadlight';
 oldLamp.position.copy(lampCenter);goodLamp.position.copy(V(-lampCenter.x,lampCenter.y,lampCenter.z));
 const source=[];
 for(const n of lampMeshNames){
  const node=car.getObjectByName(n);if(!node)throw Error('Missing stock headlight '+n);
  node.traverse(o=>{if(o.isMesh&&o.geometry)source.push(o);});
 }
 for(const o of source){
  const L=piece(o,-1,lampCenter),R=piece(o,1,goodLamp.position);
  if(L){oldLamp.add(L);const p=L.clone();p.geometry=L.geometry.clone();p.material=L.material.clone();newLamp.add(p);}
  if(R)goodLamp.add(R);
  for(const side of [-1,1]){const fog=piece(o,side,V(0,0,0),false);if(fog)car.add(fog);}
  o.visible=false;
 }
 if(oldLamp.children.length<3||goodLamp.children.length<3||newLamp.children.length<3)throw Error('Headlamp split failed');
 car.add(oldLamp,goodLamp);ctx.stage.add(newLamp);
 function setLamp(group,on,broken=false){
  group.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   const m=o.material,n=m.name||'';
   if(/^(LED|Bulb|Projector)$/.test(n)){
    if(m.emissive)m.emissive.set(on?0xffefb5:0x000000);
    m.emissiveIntensity=on?3.5:0;
   }
   if(n==='Lens'){
    // A smoky, visibly failed lens on the original broken headlight only.
    if(broken){m.color?.setHex(0x39464d);m.transparent=true;m.opacity=.65;m.roughness=.3;}
    else {m.color?.setHex(0xeef8ff);m.transparent=true;m.opacity=.16;m.roughness=.05;}
   }
  });
 }
 setLamp(oldLamp,false,true);setLamp(goodLamp,false);setLamp(newLamp,false);
 newLamp.visible=false;
 // A floor pump with real base, piston sliding into its barrel, pressure dial,
 // flexible hose and quick-release chuck. Colour and scale match workshop tools.
 const pump=new T.Group();pump.name='FloorPump';pump.position.set(-1.42,.006,2.07);pump.visible=false;ctx.stage.add(pump);
 const base=block(.35,.035,.25,dark,0,.02,0);pump.add(base);
 for(const x of [-.135,.135])pump.add(block(.09,.018,.21,rubber,x,.046,0));
 pump.add(cyl(.064,.061,.55,yellow,0,.32,0));pump.add(cyl(.082,.073,.06,dark,0,.08,0));pump.add(cyl(.069,.069,.048,dark,0,.595,0));
 pump.add(cyl(.047,.048,.045,metal,0,.624,0));
 const handle=new T.Group();handle.name='PumpHandle';handle.position.y=.99;pump.add(handle);
 // Telescoping rod is fixed to the handle and enters the barrel on each press.
 const piston=cyl(.018,.018,.40,metal,0,-.20,0);handle.add(piston);
 handle.add(cyl(.038,.038,.34,dark,0,0,0));handle.children[1].rotation.x=Math.PI/2;
 for(const z of [-.17,.17]){const grip=cyl(.048,.048,.115,rubber,0,0,z);grip.rotation.x=Math.PI/2;handle.add(grip);}
 handle.add(cyl(.029,.029,.065,metal,0,-.055,0));
 // Analogue dial projects outward toward the viewer rather than facing sky.
 const dial=new T.Group();dial.position.set(-.074,.34,.0);dial.rotation.y=-Math.PI/2;pump.add(dial);
 const dialBody=cyl(.078,.081,.035,dark);dialBody.rotation.x=Math.PI/2;dial.add(dialBody);
 const dialFace=cyl(.069,.069,.010,cream,0,0,.020);dialFace.rotation.x=Math.PI/2;dial.add(dialFace);
 for(let i=0;i<=6;i++){let a=Math.PI*.20+i*Math.PI*.265;let tick=block(.006,.014,.003,dark,Math.sin(a)*.053,Math.cos(a)*.053,.028);tick.rotation.z=-a;dial.add(tick);}
 const needle=new T.Group();needle.position.z=.031;const needleArm=block(.008,.045,.004,orange,0,.020,0);needle.add(needleArm,sphere(.008,dark));dial.add(needle);needle.rotation.z=-2.08;
 const pumpOutlet=pump.localToWorld(V(-.033,.115,.045));
 const nozzle=new T.Group();nozzle.name='HoseChuck';nozzle.visible=false;
 nozzle.add(cyl(.034,.033,.075,green,0,0,0));nozzle.children[0].rotation.z=Math.PI/2;
 const metalTip=cyl(.024,.024,.048,metal,.037,0,0);metalTip.rotation.z=Math.PI/2;nozzle.add(metalTip);
 const ring=torus(.024,.007,dark,.061,0,0);ring.rotation.y=Math.PI/2;nozzle.add(ring);
 nozzle.add(block(.023,.055,.05,orange,-.018,.040,0));
 ctx.stage.add(nozzle);
 const holder=V(-1.53,.39,2.01);nozzle.position.copy(holder);
 let hose=mesh(new T.TubeGeometry(new T.CatmullRomCurve3([pumpOutlet.clone(),holder.clone()]),30,.016,8,false),rubber);
 ctx.stage.add(hose);hose.visible=false;
 function hosePose(end){
  let start=pump.localToWorld(V(-.045,.12,.064));
  const mid=start.clone().lerp(end,.42);
  // Lowest segment remains above the floor; final section rises smoothly.
  const path=new T.CatmullRomCurve3([start,start.clone().add(V(-.09,-.03,.04)),V(mid.x-.05,.045,mid.z+.04),end.clone().add(V(-.12,-.06,.02)),end.clone().add(V(-.046,0,0))]);
  const geo=new T.TubeGeometry(path,34,.016,9,false);
  hose.geometry.dispose();hose.geometry=geo;
  nozzle.position.copy(end);nozzle.rotation.set(0,0,0);
 }
 function valveConnection(){return valveSeat().add(V(-.055,0,0));}
 // Low padded trolley for the two real headlamp assemblies. It does not cover
 // any part of the vehicle or share the workspace with the tire repair.
 const cart=new T.Group();cart.name='LampTrolley';cart.position.set(-1.42,.005,1.83);cart.visible=false;
 ctx.stage.add(cart);
 cart.add(block(.60,.065,.75,green,0,.47,0),block(.54,.025,.69,rubber,0,.515,0),block(.54,.035,.62,dark,0,.13,0));
 for(const x of [-.235,.235])for(const z of [-.285,.285]){
  cart.add(pipe(V(x,.10,z),V(x,.46,z),.025,metal));
  let caster=cyl(.05,.05,.045,dark,x,.057,z);caster.rotation.z=Math.PI/2;cart.add(caster);
  cart.add(pipe(V(x,.065,z),V(x,.13,z),.02,metal));
 }
 // Soft rubber lamp cradles on the trolley; the pieces sit on them, never float.
 for(let z of [-.18,.18]){cart.add(block(.38,.035,.29,dark,0,.54,z));for(const x of [-.17,.17])cart.add(block(.025,.035,.26,rubber,x,.56,z));}
 const stockCenter=()=>car.localToWorld(lampCenter.clone());
 const oldRest=V(-1.42,.6123,1.64),newRest=V(-1.42,.6123,2.01);
 // Recessed backing only behind the actual lamp assembly (hidden when fitted).
 const socket=new T.Group();socket.name='HeadlampSocket';socket.position.copy(lampCenter);
 const socketBack=cyl(.121,.121,.026,dark,0,0,-.10);socketBack.rotation.x=Math.PI/2;socketBack.scale.set(1,.93,1);socket.add(socketBack);
 const socketRing=torus(.121,.012,rubber,0,0,-.061);socketRing.scale.y=1.04;socket.add(socketRing);
 socket.visible=false;car.add(socket);
 // Warm illumination on the floor, produced only while testing: real emissive
 // lamp materials plus low-cost, textured geometry for visible beams.
 const lightPools=[];
 function makePool(side){
  const points=[[-.12,0],[.12,0],[.38,1.48],[-.38,1.48]];
  const g=new T.BufferGeometry();
  let pos=[],uv=[];
  for(let i of [0,1,2,0,2,3]){const p=points[i];pos.push(p[0],.014,p[1]);uv.push(i===1||i===2?1:0,i>=2?1:0);}
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  // Shader-only alpha avoids bitmap and shadow/texture load; beam fades in/out.
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{power:{value:0}},vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUV;uniform float power;void main(){float edge=smoothstep(0.0,0.25,vUV.x)*(1.0-smoothstep(0.75,1.0,vUV.x));float fade=smoothstep(0.0,.12,vUV.y)*(1.0-smoothstep(.35,1.0,vUV.y));gl_FragColor=vec4(1.,.88,.47,edge*fade*.22*power);}'});
  const o=new T.Mesh(g,m);o.position.set(side*.515,0,1.72);ctx.stage.add(o);lightPools.push(o);return o;
 }
 let poolL=makePool(-1),poolR=makePool(1);
 const setBeam=(o,v)=>o.material.uniforms.power.value=v;
 // Stage choreography. These are camera volumes and physical click/drag
 // targets, not replacement HUD buttons. Taps are accepted as an accessible
 // alternative to dragging a small item across the floor.
 let step=0,stroke=0,dragNozzle=false,nozzleSelected=false,newSelected=false,dragLamp=false;
 const setStep=n=>{step=n;ctx.step(n,6);};
 const viewFull=()=>ctx.view({center:[-.10,.80,.08],size:[2.13,1.69,3.8],angle:.22,elevation:.17,padding:1.04,duration:500,portraitAngle:.55,portraitElevation:.30});
 const viewPump=()=>ctx.view({center:[-1.11,.54,1.53],size:[1.18,1.14,1.89],angle:.13,elevation:.21,padding:1.08,duration:520,portraitCenter:[-1.09,.53,1.53],portraitAngle:.32,portraitSize:[1.17,1.18,1.89],portraitElevation:.27});
 const viewLamp=()=>ctx.view({center:[-.55,.66,1.75],size:[2.49,1.48,1.14],angle:1.16,elevation:.25,padding:1.08,duration:620,portraitCenter:[-.55,.66,1.70],portraitAngle:1.04,portraitSize:[2.49,1.47,1.38],portraitElevation:.38});
 async function locked(action){if(ctx.busy)return;ctx.busy=true;try{await action();}finally{ctx.busy=false;}}
 async function moveObj(o,to,ms=380){let from=o.position.clone();await ctx.anim(ms,p=>{o.position.copy(from).lerp(to,ease(p));});}
 async function moveChuck(to,ms=360){let from=nozzle.position.clone();await ctx.anim(ms,p=>hosePose(from.clone().lerp(to,ease(p))));}
 function near(pointer,p,r=76){return pointer?.near?.(p,r)||false;}
 function showPumpTargets(){
  ctx.targets([
   {object:nozzle,radius:55,onTap:()=>{nozzleSelected=true;ctx.sound('click');},
    onDragStart:()=>{dragNozzle=true;nozzleSelected=true;},
    onDrag:p=>{if(!dragNozzle)return;let v=p.screenPointAt(holder);if(v){v.y=Math.max(.07,Math.min(1.22,v.y));v.x=Math.min(-.84,Math.max(-2.15,v.x));hosePose(v);}},
    onDrop:p=>{dragNozzle=false;if(near(p,valveSeat(),90)){attachPump();}else locked(async()=>{await moveChuck(holder);nozzleSelected=false;});}},
   {object:valve,radius:60,onTap:()=>attachPump()},
   {object:targetWheel,radius:28,onTap:()=>attachPump()},
   {object:pump,radius:35,onTap:()=>{nozzleSelected=true;ctx.sound('click');}}
  ]);
 }
 async function diagnoseWheel(){
  if(step!==0||ctx.busy)return;
  await locked(async()=>{
   ctx.sound('click');ctx.targets([]);
   pump.visible=true;nozzle.visible=true;hose.visible=true;hosePose(holder);
   // Tools simply enter the view by a small physical slide from the floor bay.
   const end=pump.position.clone();pump.position.z+=.45;hosePose(holder.clone().add(V(0,0,.45)));
   await Promise.all([viewPump(),ctx.anim(520,p=>{pump.position.copy(end).add(V(0,0,.45*(1-ease(p))));hosePose(holder.clone().add(V(0,0,.45*(1-ease(p)))));})]);
   setStep(1);showPumpTargets();
   ctx.cue?.({object:nozzle,gesture:'drag'}); // shows how to move the chuck, no answer arrow
  });
 }
 async function attachPump(){
  if(step!==1||ctx.busy)return;
  await locked(async()=>{
   ctx.targets([]);await moveChuck(valveConnection(),360);ctx.sound('done');
   setStep(2);
   ctx.targets([{object:handle,radius:65,onTap:pumpStroke},{object:pump,radius:26,onTap:pumpStroke}]);
   ctx.cue?.({object:handle,gesture:'tap'});
  });
 }
 async function pumpStroke(){
  if(step!==2||ctx.busy)return;
  await locked(async()=>{
   const before=flat;stroke++;const after=Math.max(0,1-stroke/4);
   ctx.sound('click');await ctx.anim(520,p=>{
    const f=p<.48?ease(p/.48):1-ease((p-.48)/.52);
    handle.position.y=.99-.32*f;
    poseFlat(before+(after-before)*ease(Math.min(1,p/.58)),p===1);
    needle.rotation.z=-2.08+2.10*((stroke-1+Math.min(1,p/.58))/4);
    hosePose(valveConnection());
   });
   poseFlat(after,true);handle.position.y=.99;hosePose(valveConnection());
   if(stroke<4){ctx.sound('done');return;}
   ctx.targets([]);ctx.sound('done');
   await moveChuck(holder,280);
   const from=pump.position.clone();
   // Roll the tool to its parking area (not through the car) as the lamp trolley
   // enters from a different location. Hide it only after it has left the view.
   await ctx.anim(420,p=>{pump.position.copy(from).add(V(-.62*ease(p),0,.46*ease(p)));hosePose(holder.clone().add(V(-.62*ease(p),0,.46*ease(p))));});
   pump.visible=nozzle.visible=hose.visible=false;
   await startLamp();
  });
 }
 async function startLamp(){
  setStep(3);cart.visible=true;newLamp.visible=true;newLamp.position.copy(newRest);
  const end=cart.position.clone(),lampEnd=newLamp.position.clone();cart.position.x-=.55;newLamp.position.x-=.55;
  setLamp(goodLamp,true);setBeam(poolR,1);
  await Promise.all([viewLamp(),ctx.anim(450,p=>{cart.position.copy(end).add(V(-.55*(1-ease(p)),0,0));newLamp.position.copy(lampEnd).add(V(-.55*(1-ease(p)),0,0));})]);
  ctx.targets([{object:oldLamp,radius:64,onTap:removeLamp},{object:goodLamp,radius:32,onTap:()=>{ctx.sound('click');}}]);
 }
 async function removeLamp(){
  if(step!==3||ctx.busy)return;
  await locked(async()=>{
   ctx.targets([]);setBeam(poolR,0);setLamp(goodLamp,false);
   ctx.sound('click');ctx.stage.attach(oldLamp);socket.visible=true;
   // Pull the old assembly straight forward out of its socket first; then
   // carry it around the front left corner onto the padded trolley. No passage
   // through bodywork and no floating part at rest.
   const p0=oldLamp.position.clone(),pull=p0.clone().add(V(0,.035,.29));
   await moveObj(oldLamp,pull,340);
   const arc=new T.QuadraticBezierCurve3(pull,V(-1.08,.94,2.04),oldRest);
   await ctx.anim(520,p=>{oldLamp.position.copy(arc.getPoint(ease(p)));});
   setStep(4);ctx.sound('done');showReplacementTargets();
   ctx.cue?.({object:newLamp,gesture:'drag'});
  });
 }
 function showReplacementTargets(){
  ctx.targets([
   {object:newLamp,radius:70,onTap:()=>{newSelected=true;ctx.sound('click');},
    onDragStart:()=>{newSelected=true;dragLamp=true;},
    onDrag:p=>{if(!dragLamp)return;const v=p.screenPointAt(newRest);if(v){v.y=Math.max(.43,Math.min(1.3,v.y));v.x=Math.max(-2,Math.min(-.38,v.x));v.z=Math.max(1.7,v.z);newLamp.position.copy(v);}},
    onDrop:p=>{dragLamp=false;if(near(p,stockCenter(),92)){installLamp();}else locked(async()=>{await moveObj(newLamp,newRest,360);newSelected=false;});}},
   {object:socket,radius:80,onTap:()=>installLamp()}
  ]);
 }
 async function installLamp(){
  if(step!==4||ctx.busy)return;
  await locked(async()=>{
   ctx.targets([]);ctx.sound('click');
   const dest=stockCenter(),pull=dest.clone().add(V(0,.015,.29));
   const a=newLamp.position.clone(),curve=new T.QuadraticBezierCurve3(a,V(-.97,.86,2.11),pull);
   await ctx.anim(540,p=>{newLamp.position.copy(curve.getPoint(ease(p)));});
   await moveObj(newLamp,dest,360);car.attach(newLamp);newLamp.position.copy(lampCenter);
   socket.visible=false;setLamp(newLamp,false);setStep(5);ctx.sound('done');
   ctx.targets([{object:newLamp,radius:72,onTap:testLights},{object:goodLamp,radius:60,onTap:testLights}]);
  });
 }
 async function testLights(){
  if(step!==5||ctx.busy)return;
  await locked(async()=>{
   ctx.targets([]);setLamp(newLamp,true);setLamp(goodLamp,true);
   await ctx.anim(270,p=>{setBeam(poolL,ease(p));setBeam(poolR,ease(p));});ctx.sound('done');
   // Full restored car hero shot; child can see both lit headlamps and rounded
   // tire. Leave the old part on the trolley as physical evidence of the repair.
   await ctx.view({center:[-.12,.62,.40],size:[2.65,1.45,4.0],angle:.92,elevation:.23,padding:1.07,duration:630,portraitCenter:[-.12,.62,.40],portraitSize:[2.65,1.45,4.0],portraitAngle:1.13,portraitElevation:.32});
   await ctx.anim(360,()=>{});ctx.complete();
  });
 }
 setStep(0);await viewFull();
 ctx.targets([{object:targetWheel,radius:72,onTap:diagnoseWheel},...wheelRecords.filter(r=>r.o!==targetWheel).map(r=>({object:r.o,radius:20,onTap:()=>ctx.sound('click')}))]);
 return {dispose(){/* stage owner disposes scene objects and independently loaded GLB */}};
}
