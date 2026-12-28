import {wheelWithdrawal,wheelInsertion,liftedTransfer,transferEase} from './work-motion.js?v=53-natural';
// Public expedition mission. All scene geometry, mounts, and item dimensions are original,
// measured from the public CC BY Luxury Seven-Seat SUV already included in the garage.
// Every tangible object is independently operable; no permanent edits to a saved car.
export async function createExpeditionMission(T,ctx){
 const stage=ctx.stage, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), smooth=p=>p*p*(3-2*p),clamp=(p,a=0,b=1)=>Math.max(a,Math.min(b,p));
 const mat=(c,r=.58,m=.12)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const metal=mat(0x46545b,.36,.78),dark=mat(0x253034,.65,.3),steel=mat(0x929e9d,.35,.72),yellow=mat(0xe9a635,.43,.18),rubber=mat(0x242829,.94,.02),wood=mat(0xb79261,.84,.03);
 const mesh=(g,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o};
 const box=(g,w,h,d,m,x=0,y=0,z=0)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(g,r1,r2,h,m,x=0,y=0,z=0,n=24)=>mesh(g,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);
 function span(g,a,b,width,m){let delta=b.clone().sub(a),o=box(g,width,delta.length(),width,m);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return o}
 function rod(g,r,m){return cyl(g,r,r,1,m)}
 function poseRod(o,a,b){let d=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
 function rounded(g,w,h,d,r,m,x=0,y=0,z=0){
  // Rounded cloth and hard-shell objects have true volumetric corner radii.
  const sh=new T.Shape(),a=-w/2,b=-h/2,rr=Math.min(r,w*.23,h*.3,d*.2);
  sh.moveTo(a+rr,b);sh.lineTo(w/2-rr,b);sh.quadraticCurveTo(w/2,b,w/2,b+rr);sh.lineTo(w/2,h/2-rr);sh.quadraticCurveTo(w/2,h/2,w/2-rr,h/2);sh.lineTo(a+rr,h/2);sh.quadraticCurveTo(a,h/2,a,h/2-rr);sh.lineTo(a,b+rr);sh.quadraticCurveTo(a,b,a+rr,b);
  const ge=new T.ExtrudeGeometry(sh,{steps:1,depth:Math.max(.001,d-rr*2),bevelEnabled:true,bevelSegments:3,bevelThickness:rr,bevelSize:rr*.34,curveSegments:7});ge.translate(0,0,-(d-rr*2)/2);
  return mesh(g,ge,m,x,y,z)
 }
 const asset=await ctx.loadModel('luxury-suv'),car=asset.scene;car.name='Expedition SUV';stage.add(car);
 car.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 ctx.useWorkshop();
 const bounds=new T.Box3().setFromObject(car), stockR=.390, wheelWidth=.3004;
 const axles=[{id:'rear',names:['Wheel_RR','Wheel_RL'],z:-1.7,x:.85},{id:'front',names:['Wheel_FR','Wheel_FL'],z:1.47,x:.845}];
 const pairs=[];
 // Put the actual 3D mud tyres on floor racks, not a 2D choice menu. Only the next
 // axle pair is brought forward when the current one is fitted.
 const newR=.405, fitWidth=wheelWidth/1.18;
 function makeWheel(){const w=ctx.makeWheel(newR,fitWidth,'mud');w.name='Mud terrain wheel';w.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return w}
 function hub(ax,q){
  const g=new T.Group();g.name='Exposed disc brake';g.position.set(q*ax.x,stockR,ax.z);
  const rotor=cyl(g,.182,.182,.052,steel);rotor.rotation.z=Math.PI/2;
  const disk=cyl(g,.115,.115,.06,metal,q*.033);disk.rotation.z=Math.PI/2;
  const cap=cyl(g,.053,.053,.070,steel,q*.07);cap.rotation.z=Math.PI/2;
  for(let i=0;i<5;i++){let a=2*Math.PI*i/5;let b=cyl(g,.013,.013,.038,steel,q*.090,Math.cos(a)*.075,Math.sin(a)*.075,8);b.rotation.z=Math.PI/2;}
  rounded(g,.075,.092,.125,.012,dark,q*.03,.125,-.072);
  g.visible=false;car.add(g);return g;
 }
 for(let ax of axles){
  const originals=ax.names.map(n=>car.getObjectByName(n));if(originals.some(x=>!x))throw Error('Missing published wheel nodes');
  const hubs=[hub(ax,-1),hub(ax,1)],wheels=[makeWheel(),makeWheel()];
  let nearParking=V(-1.85,newR,ax.z+(ax.id==='rear'?-.83:.83)),farParking=V(1.85,newR,ax.z+(ax.id==='rear'?-.83:.83));
  wheels.forEach((w,i)=>{stage.add(w);w.position.copy(i?farParking:nearParking);w.visible=true});
  pairs.push({ax,originals,hubs,wheels,parking:[nearParking,farParking],removed:false,fitted:false});
 }
 // Opposed scissor jacks support the SUV across its width. The near crank
 // operates the pair, and both pads move with the sills.
 const jack=new T.Group();jack.name='Scissor jack';stage.add(jack);jack.position.set(-.84,0,0);
 box(jack,.47,.045,.30,dark,0,.027,0);box(jack,.33,.02,.28,steel,0,.056,0);
 const jackArms=Array.from({length:8},()=>box(jack,.047,1,.047,yellow)),jackScrew=rod(jack,.014,steel);
 const jackTop=box(jack,.27,.055,.20,dark,0,.15,0),jackPad=box(jack,.21,.022,.15,rubber,0,.18,0);const crank=new T.Group();jack.add(crank);
 poseRod(rod(crank,.017,steel),V(-.12,.10,0),V(-.43,.10,0));span(crank,V(-.43,.10,0),V(-.43,.10,.08),.035,yellow);cyl(crank,.028,.028,.10,yellow,-.43,.10,.115).rotation.x=Math.PI/2;
 const jackPinA=cyl(jack,.021,.021,.11,steel),jackPinB=cyl(jack,.021,.021,.11,steel);
 const farJack=jack.clone();farJack.position.x=.84;farJack.rotation.y=Math.PI;stage.add(farJack);
 function jackPose(h){let a=.072,b=h-.06,mid=(a+b)/2,half=Math.sqrt(Math.max(.003,.205**2-((b-a)/2)**2));let i=0;
  for(let z of [-.08,.08])for(let q of [-1,1]){for(let [x1,y1,x2,y2] of [[0,a,q*half,mid],[q*half,mid,0,b]])poseRod(jackArms[i++],V(x1,y1,z),V(x2,y2,z))}
  poseRod(jackScrew,V(-half,mid,0),V(half,mid,0));jackTop.position.y=h-.036;jackPad.position.y=h-.011;
  for(let [pin,x] of [[jackPinA,-half],[jackPinB,half]]){pin.position.set(x,mid,0);pin.rotation.x=Math.PI/2}
  jack.children.forEach((part,index)=>{
   const other=farJack.children[index];other.position.copy(part.position);other.quaternion.copy(part.quaternion);other.scale.copy(part.scale);
  });
 }
 jackPose(.17);
 // A small wheel cradle gives each tyre a physical resting place.
 function cradle(pos){const g=new T.Group();g.position.set(pos.x,0,pos.z);stage.add(g);for(let z of [-.28,.28])box(g,.46,.045,.13,dark,0,.024,z);for(let z of [-.18,.18]){let b=box(g,.43,.07,.07,metal,0,.044,z);b.rotation.x=Math.sign(z)*.7;}return g}
 const cradles=pairs.flatMap(p=>p.parking.map(cradle));cradles.forEach(o=>o.visible=true);
 const total=11;let iStep=0,current=0;ctx.step(0,total);
 const actualRadius=new T.Box3().setFromObject(pairs[0].wheels[0]).getSize(V()).y/2, finalLift=Math.max(0,actualRadius-stockR);
 for(const p of pairs){p.parking.forEach(v=>v.y=actualRadius);p.wheels.forEach((w,i)=>w.position.copy(p.parking[i]));}
 const act=(fn)=>async(...args)=>{if(ctx.busy)return;ctx.busy=true;try{await fn(...args)}finally{ctx.busy=false}};
 function step(n){iStep=n;ctx.step(n,total);ctx.sound('done')}
 const carView=(dur=500,finished=false)=>ctx.view({center:[-.24,1.06,0],size:[3.5,2.5,5.55],angle:-.05,elevation:.22,padding:1.08,duration:dur,portraitAngle:finished?.18:.02,portraitCenter:finished?[-.50,1.10,0]:[-.92,.74,0],portraitSize:finished?[3.4,2.7,5.7]:[1.95,1.65,2.6],portraitElevation:finished?.22:.18});
 // Portrait framing is local to each axle: do not inherit the jack view's z=0 center.
 const wheelView=(p,dur=430)=>ctx.view({center:[-1.03,.86,p.ax.z],size:[2.15,1.8,2.6],angle:0,elevation:.18,padding:1.14,duration:dur,portraitAngle:.10,portraitCenter:[-1.43,.80,p.ax.z+(p.ax.id==='rear'?-.66:.66)],portraitSize:[2.45,1.85,3.22],portraitElevation:.22});
 function wheelTargets(){
  let p=pairs[current];ctx.targets([{object:p.originals[0],onTap:act(()=>remove(p)),radius:44}]);ctx.cue?.({object:p.originals[0],gesture:'tap'})
 }
 const raise=act(async()=>{
  ctx.sound('click');await ctx.anim(950,p=>{
   const contact=smooth(clamp(p/.24)),lift=.23*smooth(clamp((p-.24)/.76));
   car.position.y=lift;jackPose(.17+.10*contact+lift);
  });
  step(1); await wheelView(pairs[0]);wheelTargets();
 });
 async function remove(p){
  ctx.targets([]);ctx.sound('click');p.hubs.forEach(o=>o.visible=true);
  const starts=p.originals.map(w=>w.getWorldPosition(V())),park=p.parking.map((v,i)=>V(v.x+(i? .39:-.39),stockR,v.z+(p.ax.id==='rear'?-.72:.72)));
  p.originals.forEach(w=>stage.attach(w));
  const facing=p.originals.map(w=>w.quaternion.clone());
  const paths=starts.map((a,j)=>wheelWithdrawal(T,a,a.clone().add(V(j?.53:-.53,0,0)),park[j]));
  await ctx.anim(1400,t=>{
   const u=transferEase(t);
   for(let j=0;j<2;j++){
    const w=p.originals[j],r=paths[j];w.position.copy(r.path.getPoint(u));
    const distance=u*r.path.getLength()>=r.airborne?w.position.z-r.groundStart:0;
    w.quaternion.setFromAxisAngle(V(1,0,0),distance/stockR).multiply(facing[j]);
   }
  });
  p.removed=true;cradles[current*2].visible=cradles[current*2+1].visible=true;p.wheels.forEach(w=>w.visible=true);
  // Wheels are already resting at true radius on their cradles. A child can pick
  // one up and slide it onto the exposed hub. A tap performs the same physical move.
  step(current===0?2:4);
  const w=p.wheels[0],origin=p.parking[0].clone();
  let grab;
  ctx.targets([{object:w,radius:42,onTap:act(()=>install(p)),onDragStart:pointer=>{grab=pointer.screenPointAt(origin);ctx.sound('click')},onDrag:pointer=>{
   if(ctx.busy||!grab)return;
   const v=pointer.screenPointAt(origin).sub(grab);
   w.position.set(origin.x,clamp(origin.y+v.y,actualRadius,1.22),clamp(origin.z+v.z,p.ax.z-1.28,p.ax.z+1.28));
  },onDrop:pointer=>{const target=p.hubs[0].getWorldPosition(V());if(pointer.near(target,Math.max(58,ctx.width?ctx.width*.12:58)))act(()=>install(p))();else act(async()=>{let a=w.position.clone();await ctx.anim(260,f=>w.position.copy(a).lerp(origin,smooth(f)))})()}}]);
  ctx.cue?.({object:w,gesture:'drag'}); 
 }
 async function install(p){
  ctx.targets([]);const starts=p.wheels.map(w=>w.position.clone()),ends=p.hubs.map(h=>h.getWorldPosition(V()));
  const paths=starts.map((start,j)=>wheelInsertion(T,start,ends[j].clone().add(V(j?.56:-.56,0,0)),ends[j]));
  await ctx.anim(1080,t=>{const u=transferEase(t);p.wheels.forEach((w,j)=>w.position.copy(paths[j].getPoint(u)))});
  p.wheels.forEach(w=>car.attach(w));p.hubs.forEach(o=>o.visible=false);p.fitted=true;
  step(current===0?3:5);
  if(current===0){current=1;await wheelView(pairs[current]);wheelTargets()}
  else{await carView();ctx.targets([{object:jack,onTap:lower,radius:48}]);ctx.cue?.({object:jack,gesture:'tap'});}
 }
 const lower=act(async()=>{
  ctx.targets([]);await ctx.anim(650,p=>{p=smooth(p);car.position.y=.23+(finalLift-.23)*p;jackPose(.50+(.27+finalLift-.50)*p)});
  await ctx.anim(560,p=>{
   jackPose(.27+finalLift-(.27+finalLift-.17)*smooth(clamp(p/.42)));
   jack.position.x=-.84-.83*smooth(clamp((p-.42)/.58));
   farJack.position.x=-jack.position.x;
  });
  // Move the serviced parts off the active area (they remain grounded).
  // The old parts stay in their grounded parking area. The luggage cart rolls
  // toward the roof in the next view rather than popping up over the car.
  makeCargoStage();step(6);await cargoView();await ctx.anim(520,p=>{
   const distance=1.22*smooth(p);table.position.x=-2.88+distance;rollTable(table,distance);
   for(const a of cargoItems)a.o.position.x=table.position.x;
  });ctx.targets([{object:roof.lid,onTap:openLid,radius:42}]);ctx.cue?.({object:roof.lid,gesture:'tap'});
 });
 // Roof box ----------------------------------------------------------------
 let roof,table,cargoItems=[],packed=new Set(),hatchRig,platform,bedTable;
 const stations=[[-1.065,.003,.121,.121,.121],[-1.045,.108,.073,.118,.207],[-1.005,.217,.037,.119,.267],[-.945,.301,.014,.120,.315],[-.86,.354,0,.122,.355],[-.72,.389,0,.126,.391],[-.51,.407,0,.128,.415],[-.31,.415,0,.129,.420],[-.08,.415,0,.129,.414],[.18,.409,0,.127,.393],[.40,.389,0,.125,.357],[.60,.347,.002,.122,.315],[.78,.290,.018,.118,.272],[.91,.222,.045,.112,.230],[.985,.163,.068,.106,.194],[1.035,.088,.085,.104,.160],[1.065,.003,.103,.103,.103]];
 function sample(z){let i=0;while(i<stations.length-2&&z>stations[i+1][0])i++;let a=stations[i],b=stations[i+1],p=(z-a[0])/(b[0]-a[0]);return a.map((v,j)=>v+(b[j]-v)*p)}
 // Two true open shells, each with a separate inner skin and edge thickness.
 // There is no invisible face spanning the luggage aperture.
 function openBox(){
  const g=new T.Group();g.name='Openable expedition roof box';g.position.set(0,1.91,-.875);car.add(g);
  const baseMat=mat(0x151d22,.65,.08),lidMat=mat(0x34434b,.38,.16);baseMat.side=lidMat.side=T.DoubleSide;
  const inner=mat(0x354149,.90,.04);inner.side=T.DoubleSide;const gasket=mat(0x10161b,.88,.02);
  const N=32,Z=Array.from(new Set(stations.map(a=>a[0]).concat(Array.from({length:61},(_,i)=>-1.065+2.13*i/60)))).sort((a,b)=>a-b);
  function shell(parent,isLid){
   let v=[],ix=[],stride=N+1,rows=Z.length;
   for(let layer=0;layer<2;layer++)for(let z of Z){const [_,w,b,seam,high]=sample(z);for(let j=0;j<=N;j++){
    const u=j/N*Math.PI,side=Math.cos(u),sn=Math.sin(u),fade=Math.min(1,w/.15),th=.012*fade;
    const sx=(w-(layer?th:0))*Math.sign(side)*Math.pow(Math.abs(side),.78);
    const y=isLid?seam+.006*fade+(high-seam-.006*fade)*Math.pow(sn,.72)-(layer?th*sn:0):seam-(seam-b)*Math.pow(sn,.56)+(layer?th*sn:0);
    v.push(sx,y,z);
   }}
   const layerN=rows*stride;
   for(let a=0;a<2;a++)for(let i=0;i<rows-1;i++)for(let j=0;j<N;j++){let o=a*layerN+i*stride+j,n=o+stride;ix.push(o,o+1,n,o+1,n+1,n)}
   for(let i=0;i<rows-1;i++)for(let j of [0,N]){let a=i*stride+j,b=(i+1)*stride+j;ix.push(a,b,a+layerN,a+layerN,b,b+layerN)}
   for(let i of [0,rows-1])for(let j=0;j<N;j++){let a=i*stride+j;ix.push(a,a+1,a+layerN,a+layerN,a+1,a+1+layerN)}
   const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(v,3));ge.setIndex(ix);ge.computeVertexNormals();
   // Outside and inside share physically continuous colored ABS shell.
   let o=mesh(parent,ge,isLid?lidMat:baseMat);o.material.side=T.DoubleSide;return o
  }
  let tray=new T.Group();tray.name='Lower tray';g.add(tray);shell(tray,false);
  // Continuous compressible seal prevents the cargo colour showing through the closed seam.
  for(const side of [-1,1]){const verts=[],indices=[];for(let z of Z){const [_,w,b,seam]=sample(z),fade=Math.min(1,w/.15);verts.push(side*Math.max(0,w-.006*fade),seam-.007*fade,z,side*Math.max(0,w-.006*fade),seam+.007*fade,z)}for(let i=0;i<Z.length-1;i++){let k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2)}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();let seal=gasket.clone();seal.side=T.DoubleSide;mesh(tray,geo,seal)}
  // Ribbed load floor actually supporting luggage in the broad middle.
  for(let z of [-.70,-.47,-.24,0,.23,.46,.66]){let w=sample(z)[1]*.90;box(tray,w*1.6,.010,.035,inner,0,.025,z)}
  const pivot=new T.Group();pivot.name='Longitudinal lid hinge';pivot.position.set(.387,.123,0);g.add(pivot);
  const lid=new T.Group();lid.name='Hinged roof box lid';lid.position.copy(pivot.position).multiplyScalar(-1);pivot.add(lid);shell(lid,true);
  for(let z of [-.52,.48]){
   box(tray,.055,.045,.10,metal,.36,.111,z);box(lid,.052,.04,.10,metal,.375,.145,z);let p=cyl(g,.009,.009,.115,steel,.385,.124,z);p.rotation.x=Math.PI/2;
  }
  for(let z of [-.6,.45]){let o=box(tray,.026,.057,.05,gasket,-.405,.111,z);box(o,.015,.025,.032,steel,-.016,0,0)}
  // Crossbars and feet exactly follow the previously ray-measured luxury SUV roof.
  const corners=[[1.788,1.792,1.764,1.767],[1.796,1.773,1.780,1.761]];
  for(let [i,z] of [-.725,.725].entries()){
   box(g,1.12,.046,.09,dark,0,-.023,z);
   for(let q of [-1,1]){
    let x=q*.51,ys=corners[i].map(y=>y-1.91),hi=Math.max(...ys)+.024;
    const v=[],px=[x-q*.03,x-q*.03,x+q*.03,x+q*.03],pz=[z-.04,z+.04,z-.04,z+.04];
    for(let k=0;k<4;k++)v.push(px[k],ys[k]-.002,pz[k]);for(let k=0;k<4;k++)v.push(px[k],hi,pz[k]);
    let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex([0,2,1,1,2,3,4,5,6,5,7,6,0,1,4,1,5,4,2,6,3,3,6,7,0,4,2,2,4,6,1,3,5,3,7,5]);geo.computeVertexNormals();let m=dark.clone();m.side=T.DoubleSide;mesh(g,geo,m);
    box(g,.070,-.040-hi,.075,metal,x,(hi-.040)/2,z);
   }
   for(let q of [-1,1])box(g,.073,.028,.073,steel,q*.16,.014,z);
  }
  const struts=[-.67,.62].map(z=>({z,body:rod(g,.014,metal),shaft:rod(g,.008,steel)}));
  const pose=(p)=>{pivot.rotation.z=-p*1.24;g.updateMatrixWorld(true);for(let a of struts){const start=V(.318,.075,a.z),end=g.worldToLocal(lid.localToWorld(V(.252,.204,a.z))),mid=start.clone().lerp(end,.58);poseRod(a.body,start,mid);poseRod(a.shaft,mid,end);}};
  pose(0);
  return {group:g,tray,lid,pivot,pose}
 }
 const loadingCasters=new WeakMap();
 function loadingTable(x=-1.66,y=1.53,z=-.875,l=2.1,w=.65,alongZ=false){
  const g=new T.Group();g.name='Rolling loading platform';g.position.set(x,0,z);stage.add(g);
  const wheels=[];loadingCasters.set(g,wheels);
  const rail=mat(0x527779,.51,.27),top=mat(0x9eabb0,.50,.48);box(g,w,.06,l,top,0,y-.03,0);
  for(let q of [-1,1])for(let h of [-1,1]){
   let xx=q*(w/2-.055),zz=h*(l/2-.095);box(g,.052,y-.19,.052,rail,xx,(y-.19)/2+.11,zz);
   const fork=new T.Group();fork.position.set(xx,.085,zz);fork.rotation[alongZ?'z':'x']=Math.PI/2;g.add(fork);
   wheels.push(cyl(fork,.08,.08,.042,rubber));box(g,.075,.08,.065,dark,xx,.165,zz);
  }
  for(let q of [-1,1])box(g,.055,.055,l-.14,rail,q*(w/2-.055),.49,0);for(let q of [-1,1])box(g,w-.1,.055,.055,rail,0,.49,q*(l/2-.095));
  return g;
 }
 function rollTable(group,distance){for(const wheel of loadingCasters.get(group))wheel.rotation.y=-distance/.08;}
 function strap(g,wx,h,d,x,y,z){rounded(g,wx,h,d,.005,dark,x,y,z)}
 function gear(kind){
  const g=new T.Group();g.name=kind;
  if(kind==='camp bag'){
   const cloth=mat(0xd58639,.92,.01),accent=mat(0xa34e28,.94,.01);rounded(g,.40,.19,.53,.055,cloth,0,.095,0);
   rounded(g,.39,.02,.43,.008,accent,0,.188,0);for(let z of [-.16,.16]){
    strap(g,.409,.025,.035,0,.186,z);for(let q of [-1,1])strap(g,.025,.14,.035,q*.193,.10,z)
    box(g,.058,.022,.055,metal,-.06,.20,z);
   }
   span(g,V(-.105,.195,0),V(-.105,.245,0),.018,dark);span(g,V(-.105,.245,0),V(.105,.245,0),.018,dark);span(g,V(.105,.245,0),V(.105,.195,0),.018,dark);
   for(let q of [-1,1])rounded(g,.06,.085,.19,.014,accent,q*.18,.095,0);
  }else if(kind==='tent roll'){
   const cloth=mat(0x7f9b5b,.91,.01),end=mat(0x607a41,.90,.01);
   const o=cyl(g,.103,.103,.51,cloth,0,.103,0,32);o.rotation.x=Math.PI/2;
   for(let q of [-1,1]){let p=cyl(g,.098,.098,.018,end,0,.103,q*.258,32);p.rotation.x=Math.PI/2;let seam=cyl(g,.107,.107,.035,dark,0,.103,q*.158,32);seam.rotation.x=Math.PI/2}
   span(g,V(-.045,.208,-.11),V(-.045,.227,-.11),.014,dark);span(g,V(-.045,.227,-.11),V(-.045,.227,.11),.014,dark);span(g,V(-.045,.227,.11),V(-.045,.208,.11),.014,dark);
  }else{
   const blue=mat(0x3c8aa9,.87,.01),edge=mat(0x84bfd3,.90,.01),o=cyl(g,.078,.078,.46,blue,0,.078,0,36);o.rotation.x=Math.PI/2;
   for(let q of [-1,1]){let disk=cyl(g,.073,.073,.01,edge,0,.078,q*.234,36);disk.rotation.x=Math.PI/2;for(let r of [.028,.047,.061]){let tor=new T.Mesh(new T.TorusGeometry(r,.0025,6,36),blue);tor.position.set(0,.078,q*.241);g.add(tor)}let belt=cyl(g,.081,.081,.024,dark,0,.078,q*.151,32);belt.rotation.x=Math.PI/2;}
  }
  return g;
 }
 function makeCargoStage(){
  if(!roof)roof=openBox();table=loadingTable();table.position.x=-2.88;const items=[['camp bag',-.57],['tent roll',0],['foam roll',.58]];
  items.forEach(([kind,z],i)=>{let o=gear(kind),bottom=new T.Box3().setFromObject(o).min.y;o.position.set(-1.66,1.53-bottom,-.875+z);stage.add(o);cargoItems.push({o,start:o.position.clone(),slot:V(0,.036-bottom,z),i});o.position.x=-2.88});
 }
 const cargoView=()=>ctx.view({center:[-.68,1.92,-.88],size:[2.52,1.15,2.49],angle:-.06,elevation:.61,padding:1.10,duration:520,portraitAngle:-.38,portraitCenter:[-.69,1.90,-.88],portraitSize:[2.3,1.3,2.65],portraitElevation:.65});
 const openLid=act(async()=>{ctx.targets([]);await ctx.anim(700,p=>roof.pose(smooth(p)));ctx.sound('click');cargoTargets();})
 function cargoTargets(){
  ctx.targets(cargoItems.filter(a=>!packed.has(a.i)).map(a=>({
   object:a.o,radius:36,onTap:act(()=>pack(a)),
   onDragStart:pointer=>{a.grip=a.start.clone().sub(pointer.screenPointAt(a.start));ctx.sound('click')},
   onDrag:pointer=>{
    if(ctx.busy)return;
    const v=pointer.screenPointAt(a.start).add(a.grip);
    a.o.position.set(clamp(v.x,-1.98,-.52),clamp(v.y,a.start.y,2.42),clamp(v.z,-2.0,.48));
   },
   onDrop:pointer=>{
    const target=roof.group.localToWorld(V(0,.13,a.slot.z));
    if(pointer.near(target,76))act(()=>pack(a))();
    else act(async()=>{const from=a.o.position.clone();await ctx.anim(240,p=>a.o.position.copy(from).lerp(a.start,smooth(p)))})();
   }
  })));
  if(!packed.size)ctx.cue?.({object:cargoItems[0].o,gesture:'drag'})
 }
 async function pack(a){
  ctx.targets([]);ctx.sound('click');let start=a.o.position.clone(),end=roof.group.localToWorld(a.slot.clone()),az=roof.group.localToWorld(V(0,.37,a.slot.z)),lift=start.clone();lift.y=az.y=Math.max(start.y,az.y);
  // Cross above the near rim on a continuous raised arc; seat vertically.
  const path=liftedTransfer(T,start,end,az.y,.26);
  await ctx.anim(850,p=>a.o.position.copy(path.getPoint(transferEase(p))));
  roof.group.attach(a.o);a.o.position.copy(a.slot);packed.add(a.i);ctx.sound('done');
  ctx.step(6+Math.round(packed.size/3*2),total);
  if(packed.size===cargoItems.length){ctx.targets([{object:roof.lid,onTap:closeLid,radius:46}]);ctx.cue?.({object:roof.lid,gesture:'tap'})}
  else cargoTargets()
 }
 const closeLid=act(async()=>{
  ctx.targets([]);await ctx.anim(690,p=>roof.pose(1-smooth(p)));
  await ctx.anim(430,p=>{const distance=1.22*(1-smooth(p));table.position.x=-2.88+distance;rollTable(table,distance)});
  // The actual public cabin has a separable rear seat and a proper liftgate.
  // If that geometry ever changes, the mission still works without requiring private files.
  hatchRig=prepareCabin(T,car);
  if(!hatchRig){step(10);await carView(600);ctx.complete();return;}
  step(8);await rearView();ctx.targets([{object:hatchRig.hatch,radius:44,onTap:openHatch}]);ctx.cue?.({object:hatchRig.hatch,gesture:'tap'});
 });
 const rearView=()=>ctx.view({center:[0,1.24,-2.24],size:[2.7,2.10,2.1],angle:-1.48,elevation:.17,padding:1.10,duration:650,portraitAngle:-1.53,portraitCenter:[0,1.20,-2.24],portraitSize:[2.6,2.15,2.45],portraitElevation:.30});
 const bedView=()=>ctx.view({center:[0,1.18,-2.88],size:[2.16,1.68,3.55],angle:-1.12,elevation:.27,padding:1.08,duration:500,portraitAngle:-1.28,portraitCenter:[0,1.18,-2.88],portraitSize:[2.25,1.96,3.55],portraitElevation:.34});
 const openHatch=act(async()=>{
  ctx.targets([]);await ctx.anim(660,p=>hatchRig.door(smooth(p)));ctx.targets([{object:hatchRig.pivot,onTap:foldSeat,radius:58}]);ctx.cue?.({object:hatchRig.pivot,gesture:'tap'});
 });
 const foldSeat=act(async()=>{
  ctx.targets([]);await ctx.anim(680,p=>hatchRig.fold(smooth(p)));step(9);
  makeBed();const p0=platform.start.clone(),t0=bedTable.position.clone();
  platform.group.position.z-=.78;bedTable.position.z-=.78;
  await bedView();await ctx.anim(480,p=>{
   const distance=.78*smooth(p);platform.group.position.z=p0.z-.78+distance;
   bedTable.position.z=t0.z-.78+distance;rollTable(bedTable,distance);
  });
  let grip;
  ctx.targets([{
   object:platform.group,onTap:installBed,radius:50,
   onDragStart:pointer=>{grip=p0.clone().sub(pointer.screenPointAt(p0));ctx.sound('click');},
   onDrag:pointer=>{const v=pointer.screenPointAt(p0).add(grip);platform.group.position.set(clamp(v.x,-.14,.14),0,clamp(v.z,-1.40,-.80));},
   onDrop:pointer=>{
    if(pointer.near(car.localToWorld(V(0,1.17,-2.33)),80))installBed();
    else act(async()=>{const from=platform.group.position.clone();await ctx.anim(260,p=>platform.group.position.copy(from).lerp(p0,smooth(p)))})();
   }
  }]);ctx.cue?.({object:platform.group,gesture:'drag'});
 });
 function makeBed(){
  const g=new T.Group();g.name='Sliding camping bed platform';g.position.set(0,0,-1.20);stage.add(g);
  // Compact rear portion slides in above the actual sill; extended deck is
  // telescopic, and legs stay retracted until the module clears the sill.
  const carpet=mat(0x3b4146,.92,.01),frame=mat(0x3c4b50,.57,.53),steelDark=mat(0x253238,.57,.63);
  const rearDeck=rounded(g,.94,.045,1.02,.022,carpet,0,1.185,-1.91);
  for(let q of [-1,1])box(g,.045,.041,1.02,frame,q*.388,1.145,-1.91);
  const ext=new T.Group();ext.position.set(0,0,-.74);g.add(ext);
  rounded(ext,.91,.035,.78,.015,carpet,0,1.14,-1.02);
  for(let q of [-1,1])box(ext,.038,.03,.80,steelDark,q*.31,1.11,-1.02);
  const legs=[];for(let z of [-2.26,-1.56])for(let q of [-1,1]){let x=q*.37,a=box(g,.055,.16,.055,frame,x,1.075,z),b=box(g,.038,.52,.038,steel,x,.99,z),foot=box(g,.080,.025,.08,rubber,x,.83,z);b.visible=false;foot.visible=false;legs.push({a,b,foot,x,z})}
  function pose(p){const e=clamp((p-.52)/.48);ext.position.z=-.74*(1-e);ext.position.y=.04*e;for(let l of legs){const f=clamp((p-.3)/.55);l.b.visible=f>.01;l.foot.visible=f>.01;let yTop=1.015,yEnd=1.015-(1.015-.416)*f;l.b.scale.y=Math.max(.02,(yTop-yEnd)/.52);l.b.position.y=(yTop+yEnd)/2;l.foot.position.y=yEnd-.013;}}
  // The rolled pad rides on the rear deck throughout setup.
  const bagRoll=new T.Group();bagRoll.name='Rolled camping sleeping pad';
  const cloth=mat(0x517e91,.88,.01),edge=mat(0x82aec1,.92,.01);
  const roll=cyl(bagRoll,.085,.085,.72,cloth,0,.085,0,32);roll.rotation.z=Math.PI/2;
  const pad=box(bagRoll,.72,.025,.008,cloth,0,.013,.004);
  const caps=[-1,1].map(q=>{
   const cap=cyl(bagRoll,.080,.080,.012,edge,q*.366,.085,0,32);cap.rotation.z=Math.PI/2;return cap;
  });
  bagRoll.position.set(0,1.213,-2.25);g.add(bagRoll);
  function unroll(p){
   const length=Math.max(.008,1.48*p),radius=Math.max(.05,1-p);
   pad.scale.z=length/.008;pad.position.z=length*.5;
   roll.rotation.x=p*7;
   for(const piece of [roll,...caps]){
    piece.position.set(piece.position.x,.013+.072*radius,1.48*p);
    piece.scale.x=piece.scale.z=radius;
   }
  }
  pose(0);platform={group:g,start:g.position.clone(),pose,bagRoll,unroll,rolledParts:[roll,...caps]};
  // Rolling platform at the actual deck underside — supports the compact bed
  // before the child slides it into the cargo compartment.
  bedTable=loadingTable(0,.995,-3.18,1.20,.95,true);
 }
 const installBed=act(async()=>{
  ctx.targets([]);let start=platform.group.position.clone(),end=V(0,car.position.y,0);
  await ctx.anim(720,t=>platform.group.position.copy(start).lerp(end,smooth(t)));
  car.attach(platform.group);platform.group.position.set(0,0,0);
  const tableZ=bedTable.position.z;
  await ctx.anim(860,p=>{
   const t=smooth(p),distance=1.6*t;platform.pose(t);bedTable.position.z=tableZ-distance;
   rollTable(bedTable,.78-distance);
  });ctx.sound('done');
  const {bagRoll,unroll,rolledParts}=platform;
  await rearView();ctx.targets([{object:bagRoll,onTap:act(async()=>{ctx.targets([]);await ctx.anim(760,p=>{
    unroll(smooth(p));
   });for(const piece of rolledParts)piece.visible=false;step(10);
   ctx.targets([{object:hatchRig.hatch,onTap:finish,radius:45}]);ctx.cue?.({object:hatchRig.hatch,gesture:'tap'})
  }),radius:42}]);ctx.cue?.({object:bagRoll,gesture:'tap'});
 });
 const finish=act(async()=>{ctx.targets([]);await ctx.anim(650,p=>hatchRig.door(1-smooth(p)));await carView(650,true);ctx.complete()});
 roof=openBox();await carView(0);ctx.targets([{object:jack,onTap:raise,radius:55}]);ctx.cue?.({object:jack,gesture:'tap'});
 return {dispose(){ctx.targets([])},update(){}};
}

// Extract the original rear bench upholstery and backrest from actual public
// mesh components, without coloring the front seats or cloning private assets.
export function prepareCabin(T,car){
 const hatch=car.getObjectByName('Rear_Tailgate'),base=car.getObjectByName('Vehicle_Seat_Cream'),insert=car.getObjectByName('Vehicle_Seat_Insert_Cream');
 if(!hatch||!base?.isMesh||!insert?.isMesh||!base.geometry.index||!insert.geometry.index)return null;
 const pivot=new T.Group();pivot.name='Rear bench';pivot.position.set(0,.89,-1.16);const splits=[];
 for(let [o,isInsert] of [[base,false],[insert,true]]){
  const geo=o.geometry,p=geo.attributes.position,ix=geo.index,parent=Array.from({length:p.count},(_,i)=>i),find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i},union=(i,j)=>{i=find(i);j=find(j);if(i!==j)parent[j]=i};
  const welded=new Map();for(let i=0;i<p.count;i++){let k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e4)).join(':');if(welded.has(k))union(i,welded.get(k));else welded.set(k,i)}
  for(let i=0;i<ix.count;i+=3){union(ix.getX(i),ix.getX(i+1));union(ix.getX(i),ix.getX(i+2))}
  let parts=new Map(),tmp=new T.Vector3();for(let i=0;i<p.count;i++){let k=find(i),b=parts.get(k)||new T.Box3();b.expandByPoint(tmp.fromBufferAttribute(p,i));parts.set(k,b)}
  const moving=new Set([...parts].filter(([_,b])=>isInsert?b.max.z< -1.07&&b.min.y>.80&&b.max.y>.89:b.min.z< -1.27&&b.max.z< -1.08&&b.min.y>.72).map(([k])=>k));
  if(moving.size!==(isInsert?12:4)){for(const a of splits){a.part.geometry.dispose();a.rest.dispose();}return null}
  const rest=[],back=[];for(let i=0;i<ix.count;i+=3){let a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);(moving.has(find(a))?back:rest).push(a,b,c)}
  function subset(indices){const ids=new Map(),ordered=[],newIX=[];for(let i of indices){if(!ids.has(i)){ids.set(i,ordered.length);ordered.push(i)}newIX.push(ids.get(i))}const g=new T.BufferGeometry();for(let [name,a] of Object.entries(geo.attributes)){let arr=new Float32Array(ordered.length*a.itemSize);for(let i=0;i<ordered.length;i++)for(let j=0;j<a.itemSize;j++)arr[i*a.itemSize+j]=a.getComponent(ordered[i],j);g.setAttribute(name,new T.BufferAttribute(arr,a.itemSize));}g.setIndex(newIX);g.computeBoundingBox();g.computeBoundingSphere();return g}
  const part=new T.Mesh(subset(back),o.material);part.position.copy(pivot.position).multiplyScalar(-1);part.castShadow=true;part.receiveShadow=true;splits.push({o,geo,part,rest:subset(rest)});
 }
 for(const a of splits){pivot.add(a.part);a.o.geometry=a.rest;a.geo.dispose();}car.add(pivot);
 const closed=hatch.quaternion.clone(),open=closed.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),78*Math.PI/180));
 return {hatch,pivot,fold(p){pivot.rotation.x=Math.PI*.5*p},door(p){hatch.quaternion.copy(closed).slerp(open,p)}};
}
