import {carryService,serviceCarryWaypoints} from './service-motion.js?v=53-natural';
import {bayLayout} from './service-bay-layout.js?v=53-natural';
import {expansionVehicles} from './catalog-expansion.js?v=52-future';
import {sourceSuspension,sourceProfile} from './model-suspension.js?v=50-transport';
// Real workshop geometry. UI only exposes operations backed by actual model joints.
const names={hood:'Service_Hood',fl:'Service_Door_FL',fr:'Service_Door_FR',rl:'Service_Door_RL',rr:'Service_Door_RR',tail:'Service_Door_REAR',battery:'Service_Battery',coolant:'Service_CoolantCap',washer:'Service_WasherCap',oil:'Service_OilCap'};
const doorDefs=[['fl','Передняя левая дверь'],['fr','Передняя правая дверь'],['rl','Задняя левая дверь'],['rr','Задняя правая дверь'],['tail','Задняя дверь']];
const liquidDefs={coolant:['Долить охлаждающую жидкость',0xf0af6c,0xe06e5c],washer:['Долить омыватель',0xd8eef7,0x459be1],oil:['Долить масло',0xe8c06e,0xb88439]};
const corners=['FL','FR','RL','RR'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function contains(o,p){for(let t=o;t;t=t.parent)if(t===p)return true;return false}
function visible(o){for(let t=o;t;t=t.parent)if(!t.visible)return false;return true}
function meshPart(THREE,g,geometry,color,x,y,z,metal=.12,rough=.52){const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
const cube=(T,g,w,h,d,c,x,y,z,m=.12,r=.52)=>meshPart(T,g,new T.BoxGeometry(w,h,d),c,x,y,z,m,r);
// Bevels are real geometry, confined to the existing tool envelope. The
// contact datum (bottom) and bottle mouth stay exactly the authored values.
function molded(T,g,w,h,d,c,x,y,z,bevel=.014,m=.08,r=.46){
 const a=w*.5-bevel,b=h*.5-bevel,sh=new T.Shape();
 sh.moveTo(-a,-b);sh.lineTo(a,-b);sh.lineTo(a,b);sh.lineTo(-a,b);sh.closePath();
 const geo=new T.ExtrudeGeometry(sh,{depth:Math.max(.002,d-2*bevel),bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:2,steps:1});
 geo.translate(0,0,-d/2+bevel);
 return meshPart(T,g,geo,c,x,y,z,m,r);
}
const cylinder=(T,g,r1,r2,h,c,x,y,z,m=.12,r=.52,n=24)=>meshPart(T,g,new T.CylinderGeometry(r1,r2,h,n),c,x,y,z,m,r);
function rod(T,g,a,b,r,c){const d=b.clone().sub(a),m=cylinder(T,g,r,r,d.length(),c,0,0,0,.7,.36,20);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}
export function freeServiceObject(g){g?.removeFromParent();g?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();}})}
function copyPart(T,o,colour=null){const n=o.clone(true),mats=new Set();n.traverse(p=>{if(p.isMesh){p.geometry=p.geometry.clone();p.material=(Array.isArray(p.material)?p.material.map(m=>m.clone()):p.material.clone());for(const m of Array.isArray(p.material)?p.material:[p.material]){mats.add(m);if(colour){const k=(p.name+' '+m.name).toLowerCase();if(/spring|coil|damper|shock|housing|case|plastic|battery/i.test(k)&&!/bolt|metal|terminal|wire|connector/i.test(k))m.color?.set(colour);}}}});return n}
function bounds(T,o){o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o)}
function center(T,o){return bounds(T,o).getCenter(new T.Vector3())}
function localBounds(T,car,o){const b=bounds(T,o),ib=new T.Box3();for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])ib.expandByPoint(car.worldToLocal(new T.Vector3(x,y,z)));return ib}
// Four contact points under the actual sill/chassis. Explicit model contacts win.
// A mesh-based fallback admits only passenger-size 4-wheel models, and only when
// four upward rays hit a solid lower surface between the axles; never a wheel.
export function liftContacts(T,car,carBox,wheelGroups,wheelMeta,name){
 const size=carBox.getSize(new T.Vector3()),wheel=[...(wheelMeta.front||[]),...(wheelMeta.rear||[])];
 const own=corners.map(k=>car.getObjectByName('Service_Jack_'+k));
 const mounted=own.every(Boolean);
 // New authored special vehicles have explicit physical support points.
 if(expansionVehicles[name]){
  if(!mounted||wheel.length<3||!wheelMeta.front?.length||!wheelMeta.rear?.length)return null;
  const pads=own.map(o=>car.worldToLocal(o.getWorldPosition(new T.Vector3())));
  if(!pads.every(p=>Number.isFinite(p.x+p.y+p.z)&&p.y>=0&&p.y<size.y))return null;
  pads.vinishHeavy=!!expansionVehicles[name].heavyLift;
  pads.vinishLowProfile=!!expansionVehicles[name].liftLowProfile||pads.some(p=>p.y<.14);
  return pads;
 }
 // Oversize hulls require all four measured pads. Never infer them by raycast.
 if(name==='tundra-6x6'||name==='shaman-8x8'||name==='toros-4x4'){
  const count=name==='shaman-8x8'?4:2;
  if(!mounted||wheelMeta.front?.length!==count||wheelMeta.rear?.length!==(name==='tundra-6x6'?4:count))return null;
 }else if(wheel.length!==4||!wheelMeta.front?.length||!wheelMeta.rear?.length||size.z>6.05||size.x>2.65||size.y>2.75||/tractor|excavator|forklift|bus|fire-truck|dump-truck|tow-truck|monster|golf-cart|tuk-tuk|microcar/i.test(name))return null;
 if(mounted){const pads=own.map(o=>car.worldToLocal(o.getWorldPosition(new T.Vector3())));if(name==="tesla-model3-2018-open")pads.vinishLowProfile=true;return pads;}
 const wheels=Object.values(wheelGroups).flat(),meshes=[];car.traverse(o=>{if(o.isMesh&&visible(o)&&!wheels.some(w=>contains(o,w))&&!/glass|window|tire|tyre|wheel|rim|lamp|interior|seat|door|decal|sticker/i.test(o.name+' '+(o.material?.name||'')))meshes.push(o)});
 const front=wheelMeta.front.reduce((a,m)=>a+m.pos.z,0)/wheelMeta.front.length,rear=wheelMeta.rear.reduce((a,m)=>a+m.pos.z,0)/wheelMeta.rear.length;
 const midpoint=(front+rear)/2,base=car.position.y,ray=new T.Raycaster(),result=[];
 for(const side of [-1,1])for(const z0 of [front,rear]){
  const z=z0+(midpoint-z0)*.39;let pick=null,best=Infinity;
  for(const fac of [.36,.32,.28,.24])for(const shift of [0,.08,-.08,.16,-.16]){
   const x=(carBox.min.x+carBox.max.x)/2+side*size.x*fac,p=new T.Vector3(x,-.10,z+shift),world=car.localToWorld(p.clone());world.y=Math.min(-.10,world.y);ray.set(world,new T.Vector3(0,1,0));ray.far=2.2;
   const hit=ray.intersectObjects(meshes,false).find(h=>visible(h.object));if(!hit)continue;
   const local=car.worldToLocal(hit.point.clone());if(local.y<.14||local.y>.57||local.y>size.y*.40)continue;
   let score=Math.abs(shift)*1.5+Math.abs(fac-.34)*.6+Math.abs(local.y-.29)*.2;
   if(score<best){best=score;pick=local;}
  }if(!pick)return null;result.push(pick);
 }
 return result;
}
function boltPlate(T,g,x,z){cube(T,g,.48,.045,.58,0x343d40,x,.023,z,.55,.42);for(const dx of [-.18,.18])for(const dz of [-.22,.22]){const n=cylinder(T,g,.027,.027,.024,0xb6b8b2,x+dx,.065,z+dz,.75,.32,6);n.rotation.y=.18}}
// Two-post hydraulic lift, open top, telescoping swing arms and actual rubber pads.
// pose(swing,height,base): body starts moving only after the pads touch its contact points.
export function makeServiceLift(T,contacts,carBox){
 if(contacts.vinishHeavy)return makeHeavyChassisLift(T,contacts,carBox);
 const group=new T.Group();group.name='Two post hydraulic workshop lift';const size=carBox.getSize(new T.Vector3()),c=carBox.getCenter(new T.Vector3()),postX=size.x*.5+.42,centerZ=contacts.reduce((v,p)=>v+p.z,0)/4,height=Math.max(2.85,Math.min(3.55,size.y+1.6));
 const blue=0x477889,steel=0x455158,yellow=0xe0aa38,rubber=0x333735,posts=[],lowProfile=contacts.vinishLowProfile===true;
 for(const sign of [-1,1]){const x=c.x+postX*sign,z=centerZ;boltPlate(T,group,x,z);cube(T,group,.29,height,.29,blue,x,height/2+.065,z,.47,.40);cube(T,group,.23,.09,.24,0x284753,x,height+.02,z,.35,.42);for(const dz of [-.095,.095])cube(T,group,.052,height-.24,.055,steel,x-sign*.135,height/2+.09,z+dz,.68,.33);
  cube(T,group,.31,.16,.31,0xc0c7c1,x,.16,z,.43,.42);
  let carriage=new T.Group();group.add(carriage);cube(T,carriage,.36,.33,.32,steel,x,.115,z,.55,.38);cube(T,carriage,.052,.25,.28,yellow,x-sign*.191,.115,z,.25,.42);
  const liftCylinder=cylinder(T,group,.062,.062,1,0xa6b2b4,x+sign*.17,.5,z,.72,.26);const sleeve=cylinder(T,group,.075,.075,.78,0x303d43,x+sign*.17,.47,z,.45,.44);
  for(let i=0;i<6;i++)cube(T,group,.02,.08,.23,i%2?0x273337:yellow,x-sign*.157,.20+i*.085,z,.12,.58);
  if(sign===-1){cube(T,group,.22,.35,.16,0x39464a,x-sign*.05,1.12,z+.23,.25,.48);cube(T,group,.16,.23,.025,0xe7dcb6,x-sign*.05,1.12,z+.32,.1,.6);for(const [dy,c0] of [[.06,0x4ea76a],[-.045,0xca5045]])cylinder(T,group,.039,.039,.027,c0,x-sign*.05,1.12+dy,z+.35,.1,.55).rotation.x=Math.PI/2;cube(T,group,.16,.29,.26,steel,x+sign*.19,.73,z,.45,.45);cylinder(T,group,.084,.084,.30,yellow,x+sign*.19,1.01,z,.27,.55);}
  const side=contacts.filter(p=>Math.sign(p.x-c.x)===sign).sort((a,b)=>a.z-b.z),arms=[];for(let i=0;i<side.length;i++){let p=side[i],a=new T.Group();carriage.add(a);const arm=cube(T,a,.16,lowProfile?.050:.11,1,yellow,0,0,.5,.5,.42),inner=cube(T,a,.115,lowProfile?.036:.083,1,0xc9a436,0,.004,.5,.55,.42),pin=cylinder(T,a,.092,.092,lowProfile?.056:.12,steel,0,0,0,.58,.36),screw=cylinder(T,a,.053,.053,1,0xaab3b0,0,.05,1,.76,.35),pad=cylinder(T,a,.096,.096,.045,rubber,0,.12,1,.03,.87);
   for(let j=0;j<4;j++)cube(T,pad,.14,.006,.014,0x414844,0,.0225,-.048+j*.032,.05,.95);arms.push({a,arm,inner,pin,screw,pad,p,i});}
  posts.push({sign,x,z,carriage,liftCylinder,sleeve,arms});}
 const controller={group,contacts,postX,centerZ,height,pose(swing=0,lift=0,ride=0,contact=1){for(const post of posts){let contactBase=Math.min(...post.arms.map(a=>a.p.y))+ride;let low=lowProfile?.038:.065;let y=low+(Math.max(low,contactBase-.22)-low)*contact+lift;post.carriage.position.y=y;post.liftCylinder.scale.y=Math.max(.09,y+.20);post.liftCylinder.position.y=(y+.20)/2+.05;
   for(const a of post.arms){const pivotX=post.x-post.sign*.19,pivotZ=post.z+(a.i===0?-.11:.11);a.a.position.set(pivotX,0,pivotZ);const dx=a.p.x-pivotX,dz=a.p.z-pivotZ,angle=Math.atan2(dx,dz),park=a.i===0?Math.PI:0;let delta=Math.atan2(Math.sin(angle-park),Math.cos(angle-park));a.a.rotation.y=park+delta*swing;
    const len=Math.hypot(dx,dz),l=.72+(len-.72)*swing;let outer=Math.min(l*.75,.80);a.arm.scale.z=outer;a.arm.position.z=outer*.5;a.inner.scale.z=l-outer*.42;a.inner.position.z=outer*.42+(l-outer*.42)*.5;a.pad.position.z=l;a.screw.position.z=l;let targetTop=a.p.y+ride+lift-y;const parkPad=lowProfile?.052:.067;let padTop=Math.max(parkPad,targetTop);padTop=parkPad+(padTop-parkPad)*contact;a.pad.position.y=padTop-.0225;a.screw.scale.y=Math.max(.012,a.pad.position.y-.041);a.screw.position.y=(.04+a.pad.position.y)*.5;
   }
  }group.updateWorldMatrix(true,true);},dispose(){freeServiceObject(group)}};
 controller.pose(0,0,0,0);return controller;
}
export function serviceTool(T,kind){let g=new T.Group();if(kind==='heavy-lift'){const cb=new T.Box3(new T.Vector3(-1.25,0,-3.6),new T.Vector3(1.25,3,3.8)),contacts=[-1,1].flatMap(s=>[-1.45,1.45].map(z=>new T.Vector3(s*.47,.65,z)));contacts.vinishHeavy=true;const rig=makeServiceLift(T,contacts,cb);rig.pose(1,.70,0,1);return rig.group;}if(kind==='lift'){let cb=new T.Box3(new T.Vector3(-.9,0,-2.1),new T.Vector3(.9,1.65,2.1));let l=makeServiceLift(T,[-1,1].flatMap(s=>[-1,1].map(z=>new T.Vector3(s*.54,.28,z*1.1))),cb);l.pose(1,.75,0,1);return l.group;}
 if(kind==='battery'){molded(T,g,.49,.30,.34,0x393e3d,0,.15,0,.013,.08,.6);molded(T,g,.51,.06,.36,0x5b6260,0,.32,0,.009);cube(T,g,.25,.016,.18,0xd7d8c9,0,.359,0);for(let z of [-.12,.12])cube(T,g,.38,.014,.025,0x69716e,0,.352,z,.24,.55);for(let x of [-.215,.215]){cube(T,g,.03,.245,.31,0x464d4b,x,.15,0,.13,.64);for(let i=0;i<5;i++)cube(T,g,.018,.20,.024,0x596260,x*1.04,.15,-.12+i*.055,.13,.64);}for(let s of [-1,1]){cylinder(T,g,.048,.048,.08,s===-1?0xc74e41:0x9ca5a5,s*.16,.39,-.10,.5,.38);cube(T,g,.045,.014,.025,0xe1e0cf,s*.16,.435,-.10);}
 // Recessed folding handle, terminal polarity relief and lid seams.
 for(const sx of [-1,1]){rod(T,g,new T.Vector3(sx*.16,.356,.12),new T.Vector3(sx*.125,.392,.12),.013,0x1d2425);}
 rod(T,g,new T.Vector3(-.125,.392,.12),new T.Vector3(.125,.392,.12),.016,0x313b3b);
 for(const x of [-.16,.16])cube(T,g,.046,.006,.012,x<0?0xffcec2:0xeeeeec,x,.374,-.023,.05,.55);
 cube(T,g,.012,.007,.046,0xffcec2,-.16,.374,-.023,.05,.55);
 for(const z of [-.12,.12])cube(T,g,.45,.012,.015,0x313a39,0,.287,z,.05,.75);
 return g;}
 if(kind==='leaf'){for(let i=0;i<5;i++){let L=.96-i*.12,points=[];for(let j=0;j<=32;j++){let v=j/32,x=(v-.5)*L;points.push(new T.Vector3(0,.12+i*.020+.14*Math.pow(2*x/L,2),x));}let curve=new T.CatmullRomCurve3(points);meshPart(T,g,new T.TubeGeometry(curve,48,.025,8,false),i===0?0xc6a044:0x39464a,0,0,0,.42,.55);}for(const z of [-.47,.47]){let eye=new T.Mesh(new T.TorusGeometry(.045,.018,8,18),new T.MeshStandardMaterial({color:0x4c575c,metalness:.5,roughness:.48}));eye.rotation.y=Math.PI/2;eye.position.set(0,.27,z);g.add(eye);}for(const z of [-.15,.15])cube(T,g,.12,.08,.08,0x434d51,0,.18,z,.45,.5);return g;}
 if(kind==='strut'){const radius=.13;let pts=[];for(let i=0;i<=100;i++){let p=i/100,a=p*Math.PI*12;pts.push(new T.Vector3(radius*Math.cos(a),.12+p*.66,radius*Math.sin(a)));}meshPart(T,g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),100,.025,9,false),0xe2b342,0,0,0,.35,.45);cylinder(T,g,.062,.062,.64,0x505c60,0,.33,0,.5,.42);cylinder(T,g,.031,.031,.37,0xb5c5c6,0,.79,0,.81,.3);for(let y of [.08,.80])cylinder(T,g,.155,.155,.045,0x343c3e,0,y,0,.35,.5);return g;}
 if(liquidDefs[kind]){
  const def=liquidDefs[kind],lid=new T.Group();
  lid.name='Service_JugLid';lid.position.set(-.022,.515,0);g.add(lid);
  molded(T,g,.26,.38,.16,def[1],0,.19,0,.021,.08,.48);molded(T,g,.24,.055,.15,def[1],0,.405,0,.009,.08,.5);
  cylinder(T,g,.04,.05,.09,def[1],-.064,.47,0,.08,.48);
  cylinder(T,lid,.045,.045,.045,0x30393d,-.042,.020,0,.1,.65);
  for(let i=0;i<10;i++){let a=i*Math.PI/5;cube(T,lid,.012,.045,.012,0x475354,-.042+.043*Math.cos(a),.02,.043*Math.sin(a),.1,.65).rotation.y=-a;}
  molded(T,g,.17,.22,.010,def[2],0,.20,.084,.003,.05,.66);cube(T,g,.10,.018,.006,0xf5ebd7,0,.25,.091,.05,.72);
 // Raised capacity marks and broad color-coded label. No tiny text required.
 for(let i=0;i<4;i++)cube(T,g,i%2?.032:.045,.006,.004,0xf8f3dc,-.030,.137+i*.026,.091,.05,.73);
 for(let y of [.108,.291])molded(T,g,.092,.029,.010,def[1],0,y,-.079,.004,.08,.56);
 const seal=new T.Mesh(new T.TorusGeometry(.037,.004,8,24),new T.MeshStandardMaterial({color:0x424a47,roughness:.48}));seal.name='Service_JugSeal';seal.position.set(-.064,.505,0);seal.rotation.x=Math.PI/2;g.add(seal);
  cube(T,g,.045,.085,.085,def[1],.086,.416,0,.08,.48);cube(T,g,.095,.025,.085,def[1],.064,.458,0,.08,.48);cube(T,g,.028,.065,.085,def[1],.034,.444,0,.08,.48);
  for(const y of [.09,.32])cube(T,g,.235,.012,.012,def[1],0,y,-.084,.08,.58);
  return g;
 }

 if(kind==='hood'||kind.startsWith('door:')){let part=cube(T,g,.54,.055,.45,0x7d8d8a,0,.36,0,.38,.35);part.rotation.x=-.5;cube(T,g,.52,.06,.42,0x415155,0,.13,.04,.4,.5);return g;}
 return g;
}
const poseConfig={seat:{axis:[1,0,0],deg:30},hood:{axis:[1,0,0],deg:-55},fl:{axis:[0,1,0],deg:-65},fr:{axis:[0,1,0],deg:65},rl:{axis:[0,1,0],deg:-65},rr:{axis:[0,1,0],deg:65},tail:{axis:[0,1,0],deg:82}};
export function prepareService(T,car,suspensionKeys,vehicleId=null){
 const parts={},doors=[];for(const [k,n] of Object.entries(names)){const o=car.getObjectByName(n);if(o)parts[k]=o;}
 // Source Vinish hinges retain their names and node paths, including saved spray paths.
 for(const [k,n] of Object.entries(car.userData.vinishAccess||{})){const o=car.getObjectByName(n);if(o)parts[k]=o;}
 const cabInside=!!car.getObjectByName('UAZ_CargoLiner');if(cabInside){const hood=car.getObjectByName('UAZ_EngineCover'),seat=car.getObjectByName('Service_DriverSeat');if(hood)parts.hood=hood;if(seat)parts.seat=seat;}
 const vanTailL=car.getObjectByName('Service_Door_REAR_L'),vanTailR=car.getObjectByName('Service_Door_REAR_R'),slide=car.getObjectByName('Service_Door_SLIDE_R');
 if(vanTailL&&vanTailR){parts.tail=vanTailL;parts.tail2=vanTailR;}if(slide)parts.rr=slide;
 for(const [k,label] of doorDefs)if(parts[k])doors.push({key:k,label:k==='tail'&&car.userData.vinishCargoLabel?car.userData.vinishCargoLabel:k==='tail'&&car.userData.vinishFrontCargo?'Передний багажник':k==='tail'&&parts.tail2?'Задние распашные двери':k==='rr'&&slide?'Сдвижная боковая дверь':k==='rr'&&car.getObjectByName('UAZ_CargoLiner')?'Боковая распашная дверь':label,node:parts[k]});
 const suspension=[];for(const k of suspensionKeys||car.userData.vinishSuspensionKeys||corners){const full=car.getObjectByName('Service_Suspension_'+k),shock=car.getObjectByName('Service_Shock_'+k),spring=car.getObjectByName('Service_Spring_'+k);if(full?.userData.vinishKind&&spring&&shock){suspension.push({key:k,node:spring,kind:full.userData.vinishKind});continue;}const actual=sourceSuspension(T,car,k,full,shock,spring);if(actual){suspension.push(actual);continue;}if(!full||!shock||!spring)continue;const leaf=!!car.getObjectByName('Service_BedMount_FL')&&k[0]==='R';if(leaf){suspension.push({key:k,node:spring,kind:'leaf',profile:sourceProfile(T,car,k,'leaf')});continue;}const g=new T.Group();g.name='Service_Strut_'+k;full.add(g);g.position.copy(full.worldToLocal(shock.getWorldPosition(new T.Vector3())));g.updateWorldMatrix(true,true);g.attach(shock);g.attach(spring);suspension.push({key:k,node:g,kind:'strut',profile:sourceProfile(T,car,k,'strut')});}
 const poses=new Map();for(const [k,o] of Object.entries(parts)){if(!poseConfig[k]&&k!=='tail2'&&k!=='tailExtra')continue;const config=poseConfig[k]||poseConfig.tail,axis=Array.isArray(o.userData.serviceAxis)&&o.userData.serviceAxis.length===3?o.userData.serviceAxis:({X:[1,0,0],Y:[0,1,0],Z:[0,0,1]}[o.userData.serviceAxis]||config.axis),deg=k==='hood'&&Number.isFinite(bayLayout(vehicleId)?.hoodDegrees)?bayLayout(vehicleId).hoodDegrees:Number.isFinite(o.userData.serviceDeg)?o.userData.serviceDeg:config.deg;const slide=o.userData.serviceMotion==='slide'?new T.Vector3(Number(o.userData.serviceSlideX)||0,0,Number(o.userData.serviceSlideZ)||0):null;poses.set(k,{node:o,position:o.position.clone(),q:o.quaternion.clone(),slide,target:new T.Quaternion().setFromAxisAngle(new T.Vector3(...axis).normalize(),(slide?0:deg)*Math.PI/180),f:0});}
 const originals=new Map();for(const part of [parts.battery,...suspension.map(x=>x.node)].filter(Boolean)){const mats=[];part.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.color)mats.push([o,m,m.color.clone()]);}});originals.set(part,mats);}
 const c={parts,doors,suspension,poses,cabInside,hasHood:!!parts.hood,hasBay:!!parts.hood&&(!!parts.battery||Object.keys(liquidDefs).some(k=>parts[k])),canSuspend:suspension.length>0,hasDoors:doors.length>0,has(k){return !!parts[k]},amount(k){return poses.get(k)?.f||0},pose(k,f){const p=poses.get(k);if(!p)return;p.f=f;p.node.position.copy(p.position);if(p.slide){const q=clamp(f,0,1);p.node.position.x+=p.slide.x*T.MathUtils.smoothstep(q,0,.22);p.node.position.z+=p.slide.z*T.MathUtils.smoothstep(q,.19,1);}p.node.quaternion.copy(p.q).multiply(new T.Quaternion().slerpQuaternions(new T.Quaternion(),p.target,clamp(f,0,1)));p.node.updateWorldMatrix(true,true);if(k==='tail'){const light=car.getObjectByName('Vinish_Camper_Light');if(light)light.visible=f>.04;}if(k==='tail'&&poses.has('tail2'))c.pose('tail2',f);if(k==='tail'&&poses.has('tailExtra'))c.pose('tailExtra',clamp((f-.60)/.40,0,1));},point(k){const n=parts[k];return n?center(T,n):null},partAt(o){for(const [k,n] of Object.entries(parts))if(contains(o,n))return k==='tail2'||k==='tailExtra'?'tail':k;return null},restore(){for(const k of poses.keys())c.pose(k,0)},applyService(state={}){for(const [part,mats] of originals){const k=part===parts.battery?'battery':suspension.find(s=>s.node===part)?.key,col=state[k];for(const [o,m,base] of mats){const label=o.name+' '+m.name;if(typeof col==='string'&&col.startsWith('#')&&/spring|coil|damper|shock|body|case|plastic|battery/i.test(label)&&!/bolt|terminal|wire|metal|connector|brushed_steel|dark_steel|label/i.test(label)){if(!m.userData.serviceOriginalColour)m.userData.serviceOriginalColour=base.clone();m.color.set(col)}else if(m.userData.serviceOriginalColour)m.color.copy(base)}}},originals};return c;
}
export const serviceLiquid=liquidDefs;
// Keep the installed geometry throughout the exchange. Its model pivot can be
// well outside the part, so align the actual footprint when setting it down.
export async function exchangeServicePart(T,{car,node,root,anim,draw,finishColour,replacementKey,showAt,incomingAt,incomingQuaternion=null,replacementMesh=null,sideways=false,withdrawPath=null,frontHingedHood=false,baySide=0,discardAt=null,discardApproach=null,discardQuaternion=null,discardParent=null}){
 const home=node.getWorldPosition(new T.Vector3()),parent=node.parent,box=bounds(T,node),extent=box.getSize(new T.Vector3()),carB=bounds(T,car);
 const centerX=carB.getCenter(new T.Vector3()).x,side=home.x<centerX?-1:1;
 const oldQ=node.getWorldQuaternion(new T.Quaternion());
 const old=copyPart(T,node),next=replacementMesh?new T.Group():copyPart(T,node,finishColour);
 if(replacementMesh)next.add(replacementMesh);
 const rest=node.userData.physicalRest;
 const target=replacementMesh&&rest?parent.localToWorld(new T.Vector3(...rest.p)):home.clone();
 for(const part of [old,next]){
  part.position.copy(root.worldToLocal(home.clone()));
  part.quaternion.copy(oldQ);
  part.scale.copy(part===next&&replacementMesh&&rest?parent.getWorldScale(new T.Vector3()).multiply(new T.Vector3(...rest.s)):node.getWorldScale(new T.Vector3()));
  root.add(part);
 }
 old.userData.serviceRemoved=replacementKey;next.userData.serviceMoving=replacementKey;
 const seat=showAt?.clone()||new T.Vector3(side<0?carB.min.x-.55:carB.max.x+.55,.92,home.z+.12);
 const atSeat=(part,position,quaternion)=>{
  part.quaternion.copy(quaternion);
  const measured=bounds(T,part),c=measured.getCenter(new T.Vector3()),origin=part.getWorldPosition(new T.Vector3());
  return position.clone().sub(c.setY(measured.min.y).sub(origin));
 };
 const cartQ=incomingQuaternion||oldQ,oldCartQ=discardQuaternion||cartQ;
 const oldSeat=atSeat(old,discardAt||seat.clone().add(new T.Vector3(side*Math.max(.35,extent.x+.10),-seat.y,0)),oldCartQ);
 // Rack samples share the installed model's pivot. The bay trolley uses a
 // bottom-centered display piece, so there the actual part must be aligned.
 const newSeat=replacementMesh?(incomingAt?.clone()||seat.clone()):atSeat(next,incomingAt||seat,cartQ);
 old.quaternion.copy(oldQ);
 next.position.copy(root.worldToLocal(newSeat.clone()));next.quaternion.copy(cartQ);
 const move=async(part,point,orientation=part.quaternion)=>{
  const start=part.getWorldPosition(new T.Vector3()),q=part.quaternion.clone();
  await carryService(T,{points:[start,point],anim,q0:q,q1:orientation,pose:(p,ori)=>{part.position.copy(root.worldToLocal(p));part.quaternion.copy(ori);draw?.();},max:650});
 };
 const moveThrough=async(part,points,round=()=>false,orientation=part.quaternion)=>{
  const start=part.getWorldPosition(new T.Vector3()),q=part.quaternion.clone();
  await serviceCarryWaypoints(T,{points:[{p:start,q},...points.map(p=>({p,q:orientation}))],anim,round,radius:.20,pose:(p,ori)=>{part.position.copy(root.worldToLocal(p));part.quaternion.copy(ori);draw?.();}});
 };
 const clear=home.clone(),lowered=home.clone();
 let route,approach;
 if(withdrawPath?.length){
  route=withdrawPath;
  approach=[...route].reverse();
 }else if(sideways){
  clear.x=side<0?carB.min.x-.16:carB.max.x+.16;
  if(replacementMesh){lowered.y-=.17;clear.y=lowered.y;}
  route=replacementMesh?[lowered,clear]:[clear];
  approach=replacementMesh?[clear,target.clone().add(new T.Vector3(0,-.17,0))]:[clear];
 }else{
  clear.y=Math.max(home.y+.34,box.max.y+.24);
  if(baySide){
   const sideClear=clear.clone().setX(baySide<0?carB.min.x-extent.x-.15:carB.max.x+extent.x+.15);
   route=[clear,sideClear];approach=[...route].reverse();
  }else if(frontHingedHood){
   // A front-hinged bonnet is a tall barrier between the bay and trolley.
   // Lift off the mount, come out beside the front wing and go around its
   // leading edge; never pass directly through the open bonnet panel.
   const sideClear=clear.clone().setX(side<0?carB.min.x-extent.x-.15:carB.max.x+extent.x+.15);
   const frontClear=sideClear.clone().setZ(carB.max.z+extent.z+.15);
   route=[clear,sideClear,frontClear];approach=[...route].reverse();
  }else{route=[clear];approach=[clear];}
 }
 const last=route[route.length-1];
 const handoffY=Math.max(last.y,newSeat.y+.16);
 const handoff=newSeat.clone().setY(handoffY);
 const edge=discardApproach?oldSeat.clone().add(discardApproach):oldSeat;
 // A service part travels on its own mounting axis until completely free.
 // Carry it outside using a continuous top-to-bottom arc; keep the vertical
 // final installation and trolley seating precise to avoid clipping lip/rim.
 const freeAir=(p)=>p.y>=Math.max(handoffY-.04,carB.min.y+.25)
   &&(p.x<carB.min.x-extent.x*.55-.06||p.x>carB.max.x+extent.x*.55+.06
      ||p.z<carB.min.z-extent.z*.55-.06||p.z>carB.max.z+extent.z*.55+.06);
 node.visible=false;
 try{
  await moveThrough(old,route,(frontHingedHood||baySide)?freeAir:()=>false);
  // Keep the cabin's audited path through the UAZ door untouched until the
  // final outside waypoint. Preserve the body-side clearance in suspension.
  const oldTravel=[last.clone().setY(handoffY),edge.clone().setY(handoffY),edge];
  await moveThrough(old,oldTravel,freeAir,oldCartQ);
  await move(old,oldSeat,oldCartQ);
  if(discardParent){
   freeServiceObject(discardParent.children.find(p=>p.userData.serviceRemoved===replacementKey));
   discardParent.attach(old);
  }
  await move(next,handoff,cartQ);
  await moveThrough(next,[last],freeAir,oldQ);
  await moveThrough(next,approach,(frontHingedHood||baySide)?freeAir:()=>false);
  await move(next,target,oldQ);
 }finally{
  node.visible=true;
  if(old.parent!==discardParent)freeServiceObject(old);
  freeServiceObject(next);
 }
 return replacementKey;
}
export async function fillServiceLiquid(T,{cap,kind,root,anim,draw,tool,from,returnTo,pourSide=1,capOffset=null,sidePath=null,pourApproachHeight=.34,tipHeight=.15,tiltAxis=null,startOffset=null,tiltStaging=null}){
 const c0=center(T,cap),initial=cap.position.clone(),q=cap.quaternion.clone(),parent=cap.parent;
 const capHome=cap.getWorldPosition(new T.Vector3()),unscrewed=capHome.clone().add(new T.Vector3(0,.035,0));
 const capAside=capHome.clone().add(capOffset||new T.Vector3(.17,.025,.02));
 const bottle=tool||serviceTool(T,kind),homeParent=tool?.parent;
 const homePos=tool?new T.Vector3().fromArray(tool.userData.restPosition):null;
 const homeQ=tool?new T.Quaternion().fromArray(tool.userData.restQuaternion):null;
 const source=from?.clone()||bottle.getWorldPosition(new T.Vector3());
 const back=returnTo?.clone()||source.clone();
 if(tool)root.attach(bottle);else root.add(bottle);
 bottle.position.copy(root.worldToLocal(source.clone()));bottle.visible=true;
 const sourceQ=bottle.quaternion.clone(),restQ=new T.Quaternion();
 const backQ=homeParent?root.getWorldQuaternion(new T.Quaternion()).invert().multiply(homeParent.getWorldQuaternion(new T.Quaternion())).multiply(homeQ):sourceQ;
 const lid=bottle.getObjectByName('Service_JugLid');
 const mouth=new T.Vector3(-.064,.516,0).multiply(bottle.scale);
 const tip=c0.clone().add(new T.Vector3(0,tipHeight,0));
 const start=c0.clone().add(startOffset||new T.Vector3(.25*pourSide,pourApproachHeight,.04));
 const outside=source.clone().setY(Math.max(start.y,source.y+.12));
 const returnOutside=back.clone().setY(Math.max(start.y,back.y+.12));
 const tilt=new T.Quaternion().setFromAxisAngle(tiltAxis||new T.Vector3(0,0,1),tiltAxis?1.6:1.6*pourSide);
 const pourAt=tip.clone().sub(mouth.clone().applyQuaternion(tilt));
 const openQ=q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),2.7));
 const move=async(o,a,b,q0,q1,duration)=> {
  await carryService(T,{points:[a,b],anim,q0,q1,speed:570,min:duration||170,max:duration||560,pose:(p,ori)=>{o.position.copy(o.parent.worldToLocal(p));o.quaternion.copy(ori);draw?.();}});
 };
 const carryBottle=async(points,round=()=>false,qEnd=restQ)=>{
  const qStart=bottle.quaternion.clone(),p0=bottle.getWorldPosition(new T.Vector3());
  await serviceCarryWaypoints(T,{points:[{p:p0,q:qStart},...points.map(p=>({p,q:qEnd}))],anim,radius:.14,round,pose:(p,ori)=>{bottle.position.copy(root.worldToLocal(p));bottle.quaternion.copy(ori);draw?.();}});
 };
 const stream=new T.Group();root.add(stream);
 const jet=new T.Mesh(new T.CylinderGeometry(.010,.012,1,10),new T.MeshStandardMaterial({color:liquidDefs[kind][2],metalness:.1,roughness:.22,transparent:true,opacity:.85}));
 stream.add(jet);jet.visible=false;
 try{
  await move(cap,capHome,unscrewed,q,openQ,310);
  await move(cap,unscrewed,capAside,openQ,openQ,200);
  await carryBottle([...(sidePath||[outside]),start],sidePath?()=>false:(p,i)=>i===1);
  if(lid)await anim(170,p=>{lid.rotation.z=-2.18*p;});
  if(tiltStaging){
   await move(bottle,start,tiltStaging,restQ,restQ);
   await move(bottle,tiltStaging,tiltStaging,restQ,tilt,360);
   await move(bottle,tiltStaging,pourAt,tilt,tilt);
  }else await move(bottle,start,pourAt,restQ,tilt,480);
  const a=root.worldToLocal(tip.clone()),b=root.worldToLocal(c0.clone().add(new T.Vector3(0,.02,0))),d=b.clone().sub(a);
  jet.position.copy(a).lerp(b,.5);jet.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());jet.scale.y=d.length();jet.visible=true;
  await anim(780,p=>{jet.scale.x=jet.scale.z=.75+.25*Math.sin(Math.PI*p);draw?.();});
  jet.visible=false;
  if(tiltStaging){
   await move(bottle,pourAt,tiltStaging,tilt,tilt);
   await move(bottle,tiltStaging,tiltStaging,tilt,restQ,360);
   await move(bottle,tiltStaging,start,restQ,restQ);
  }else await move(bottle,pourAt,start,tilt,restQ,410);
  if(lid)await anim(170,p=>{lid.rotation.z=-2.18*(1-p);});
  await carryBottle(sidePath?[...sidePath].reverse():[returnOutside],sidePath?()=>false:()=>true);
  await move(bottle,bottle.getWorldPosition(new T.Vector3()),back,restQ,backQ);
  await move(cap,capAside,unscrewed,openQ,openQ,200);
  await move(cap,unscrewed,capHome,openQ,q,310);
 }finally{
  freeServiceObject(stream);cap.position.copy(initial);cap.quaternion.copy(q);
  if(lid)lid.rotation.z=0;
  if(tool&&homeParent){homeParent.attach(tool);tool.position.copy(homePos);tool.quaternion.copy(homeQ);tool.scale.setScalar(tool.userData.restScale||1);}
  else freeServiceObject(bottle);
  draw?.();
 }
}
// Four synchronized mobile heavy chassis jacks. Their folded narrow trolleys
// enter between the actual truck axles; a four-stack linkage raises the exact
// structural frame contacts. The wheel assemblies remain completely accessible.
function makeHeavyChassisLift(T,contacts,carBox){const group=new T.Group();group.name='Synchronized heavy chassis scissor jacks';const blue=0x477889,steel=0x39464d,yellow=0xdba43b,pins=0xb3b4b1,jacks=[];
 for(const p of contacts){const j=new T.Group();group.add(j);cube(T,j,.58,.045,.244,steel,0,.052,0,.5,.5);for(const x of [-.23,.23])for(const z of [-.083,.083]){let w=cylinder(T,j,.037,.037,.044,0x353737,x,.037,z,.25,.65);w.rotation.x=Math.PI/2;}
  for(const z of [-.10,.10])cube(T,j,.53,.024,.026,yellow,0,.083,z,.35,.45);
  const stages=[];for(let i=0;i<4;i++){const rows=[];for(let z of [-.073,.073]){const a=cube(T,j,.041,1,.030,yellow,0,0,z,.42,.42),b=cube(T,j,.041,1,.030,blue,0,0,z+(z>0?.033:-.033),.42,.42);const pin=cylinder(T,j,.027,.027,.10,pins,0,0,z+(z>0?.016:-.016),.65,.32);pin.rotation.x=Math.PI/2;rows.push({a,b,pin});}stages.push(rows);}
  const short=p.z<-3.5,depth=short?.068:.14,pad=cube(T,j,.18,.040,depth,0x313a39,0,.15,0,.12,.87),neck=cylinder(T,j,short?.030:.045,short?.036:.052,1,steel,0,.15,0,.65,.38);for(let z of [-depth*.27,0,depth*.27])cube(T,pad,.15,.010,.014,0x59645f,0,.023,z,.10,.9);jacks.push({j,p,stages,pad,neck});}
 const controller={group,contacts,heavy:true,pose(swing=0,lift=0,ride=0,contact=1){for(const {j,p,stages,pad,neck} of jacks){const side=Math.sign(p.x),park=(side>0?carBox.max.x:carBox.min.x)+side*.43;if(p.z<-3.5){const back=carBox.min.z-.62;j.position.set(p.x,0,back+(p.z-back)*swing);}else j.position.set(park+(p.x-park)*swing,0,p.z);const h=.16+(p.y+ride-.16)*contact+lift,bottom=.092,top=h-Math.min(.17,.032+Math.max(0,h-.16)*.36),dy=Math.max(.006,(top-bottom)/4);for(let i=0;i<stages.length;i++){const yy=bottom+dy*(i+.5),w=Math.sqrt(Math.max(.02,.47*.47-dy*dy)),a=Math.atan2(w,dy);for(const {a:A,b:B,pin} of stages[i]){A.position.y=B.position.y=pin.position.y=yy;A.rotation.z=-a;B.rotation.z=a;A.scale.y=B.scale.y=Math.hypot(w,dy);}}pad.position.y=h-.028;neck.scale.y=Math.max(.012,h-.047-top);neck.position.y=(h-.047+top)/2;}group.updateWorldMatrix(true,true);},dispose(){freeServiceObject(group)}};
 controller.pose(0,0,0,0);return controller;}
