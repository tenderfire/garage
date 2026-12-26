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
 if(wheel.length!==4||!wheelMeta.front?.length||!wheelMeta.rear?.length||size.x>2.65||size.z>6.05||size.y>2.75||/tractor|excavator|forklift|bus|fire-truck|dump-truck|tow-truck|monster|golf-cart|tuk-tuk|microcar/i.test(name))return null;
 const own=corners.map(k=>car.getObjectByName('Service_Jack_'+k));if(own.every(Boolean)){return own.map(o=>car.worldToLocal(o.getWorldPosition(new T.Vector3())))}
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
 const group=new T.Group();group.name='Two post hydraulic workshop lift';const size=carBox.getSize(new T.Vector3()),c=carBox.getCenter(new T.Vector3()),postX=size.x*.5+.42,centerZ=contacts.reduce((v,p)=>v+p.z,0)/4,height=Math.max(2.85,Math.min(3.55,size.y+1.6));
 const blue=0x477889,steel=0x455158,yellow=0xe0aa38,rubber=0x333735,posts=[];
 for(const sign of [-1,1]){const x=c.x+postX*sign,z=centerZ;boltPlate(T,group,x,z);cube(T,group,.29,height,.29,blue,x,height/2+.065,z,.47,.40);cube(T,group,.23,.09,.24,0x284753,x,height+.02,z,.35,.42);for(const dz of [-.095,.095])cube(T,group,.052,height-.24,.055,steel,x-sign*.135,height/2+.09,z+dz,.68,.33);
  cube(T,group,.31,.16,.31,0xc0c7c1,x,.16,z,.43,.42);
  let carriage=new T.Group();group.add(carriage);cube(T,carriage,.36,.33,.32,steel,x,.115,z,.55,.38);cube(T,carriage,.052,.25,.28,yellow,x-sign*.191,.115,z,.25,.42);
  const liftCylinder=cylinder(T,group,.062,.062,1,0xa6b2b4,x+sign*.17,.5,z,.72,.26);const sleeve=cylinder(T,group,.075,.075,.78,0x303d43,x+sign*.17,.47,z,.45,.44);
  for(let i=0;i<6;i++)cube(T,group,.02,.08,.23,i%2?0x273337:yellow,x-sign*.157,.20+i*.085,z,.12,.58);
  if(sign===-1){cube(T,group,.22,.35,.16,0x39464a,x-sign*.05,1.12,z+.23,.25,.48);cube(T,group,.16,.23,.025,0xe7dcb6,x-sign*.05,1.12,z+.32,.1,.6);for(const [dy,c0] of [[.06,0x4ea76a],[-.045,0xca5045]])cylinder(T,group,.039,.039,.027,c0,x-sign*.05,1.12+dy,z+.35,.1,.55).rotation.x=Math.PI/2;cube(T,group,.16,.29,.26,steel,x+sign*.19,.73,z,.45,.45);cylinder(T,group,.084,.084,.30,yellow,x+sign*.19,1.01,z,.27,.55);}
  const side=contacts.filter(p=>Math.sign(p.x-c.x)===sign).sort((a,b)=>a.z-b.z),arms=[];for(let i=0;i<side.length;i++){let p=side[i],a=new T.Group();carriage.add(a);const arm=cube(T,a,.16,.11,1,yellow,0,0,.5,.5,.42),inner=cube(T,a,.115,.083,1,0xc9a436,0,.004,.5,.55,.42),pin=cylinder(T,a,.092,.092,.12,steel,0,0,0,.58,.36),screw=cylinder(T,a,.053,.053,1,0xaab3b0,0,.05,1,.76,.35),pad=cylinder(T,a,.096,.096,.045,rubber,0,.12,1,.03,.87);
   for(let j=0;j<4;j++)cube(T,pad,.14,.006,.014,0x414844,0,.0225,-.048+j*.032,.05,.95);arms.push({a,arm,inner,pin,screw,pad,p,i});}
  posts.push({sign,x,z,carriage,liftCylinder,sleeve,arms});}
 const controller={group,contacts,postX,centerZ,height,pose(swing=0,lift=0,ride=0,contact=1){for(const post of posts){let contactBase=Math.min(...post.arms.map(a=>a.p.y))+ride;let low=.065;let y=low+(Math.max(low,contactBase-.22)-low)*contact+lift;post.carriage.position.y=y;post.liftCylinder.scale.y=Math.max(.09,y+.20);post.liftCylinder.position.y=(y+.20)/2+.05;
   for(const a of post.arms){const pivotX=post.x-post.sign*.19,pivotZ=post.z+(a.i===0?-.11:.11);a.a.position.set(pivotX,0,pivotZ);const dx=a.p.x-pivotX,dz=a.p.z-pivotZ,angle=Math.atan2(dx,dz),park=a.i===0?Math.PI:0;let delta=Math.atan2(Math.sin(angle-park),Math.cos(angle-park));a.a.rotation.y=park+delta*swing;
    const len=Math.hypot(dx,dz),l=.72+(len-.72)*swing;let outer=Math.min(l*.75,.80);a.arm.scale.z=outer;a.arm.position.z=outer*.5;a.inner.scale.z=l-outer*.42;a.inner.position.z=outer*.42+(l-outer*.42)*.5;a.pad.position.z=l;a.screw.position.z=l;let targetTop=a.p.y+ride+lift-y;let padTop=Math.max(.067,targetTop);padTop=.067+(padTop-.067)*contact;a.pad.position.y=padTop-.0225;a.screw.scale.y=Math.max(.012,a.pad.position.y-.041);a.screw.position.y=(.04+a.pad.position.y)*.5;
   }
  }group.updateWorldMatrix(true,true);},dispose(){freeServiceObject(group)}};
 controller.pose(0,0,0,0);return controller;
}
export function serviceTool(T,kind){let g=new T.Group();if(kind==='lift'){let cb=new T.Box3(new T.Vector3(-.9,0,-2.1),new T.Vector3(.9,1.65,2.1));let l=makeServiceLift(T,[-1,1].flatMap(s=>[-1,1].map(z=>new T.Vector3(s*.54,.28,z*1.1))),cb);l.pose(1,.75,0,1);return l.group;}
 if(kind==='battery'){cube(T,g,.49,.30,.34,0x393e3d,0,.15,0,.08,.6);cube(T,g,.51,.06,.36,0x5b6260,0,.32,0);cube(T,g,.25,.016,.18,0xd7d8c9,0,.359,0);for(let z of [-.12,.12])cube(T,g,.38,.014,.025,0x69716e,0,.352,z,.24,.55);for(let x of [-.215,.215]){cube(T,g,.03,.245,.31,0x464d4b,x,.15,0,.13,.64);for(let i=0;i<5;i++)cube(T,g,.018,.20,.024,0x596260,x*1.04,.15,-.12+i*.055,.13,.64);}for(let s of [-1,1]){cylinder(T,g,.048,.048,.08,s===-1?0xc74e41:0x9ca5a5,s*.16,.39,-.10,.5,.38);cube(T,g,.045,.014,.025,0xe1e0cf,s*.16,.435,-.10);}return g;}
 if(kind==='leaf'){for(let i=0;i<5;i++){let L=.96-i*.12,points=[];for(let j=0;j<=32;j++){let v=j/32,x=(v-.5)*L;points.push(new T.Vector3(0,.12+i*.020+.14*Math.pow(2*x/L,2),x));}let curve=new T.CatmullRomCurve3(points);meshPart(T,g,new T.TubeGeometry(curve,48,.025,8,false),i===0?0xc6a044:0x39464a,0,0,0,.42,.55);}for(const z of [-.47,.47]){let eye=new T.Mesh(new T.TorusGeometry(.045,.018,8,18),new T.MeshStandardMaterial({color:0x4c575c,metalness:.5,roughness:.48}));eye.rotation.y=Math.PI/2;eye.position.set(0,.27,z);g.add(eye);}for(const z of [-.15,.15])cube(T,g,.12,.08,.08,0x434d51,0,.18,z,.45,.5);return g;}
 if(kind==='strut'){const radius=.13;let pts=[];for(let i=0;i<=100;i++){let p=i/100,a=p*Math.PI*12;pts.push(new T.Vector3(radius*Math.cos(a),.12+p*.66,radius*Math.sin(a)));}meshPart(T,g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),100,.025,9,false),0xe2b342,0,0,0,.35,.45);cylinder(T,g,.062,.062,.64,0x505c60,0,.33,0,.5,.42);cylinder(T,g,.031,.031,.37,0xb5c5c6,0,.79,0,.81,.3);for(let y of [.08,.80])cylinder(T,g,.155,.155,.045,0x343c3e,0,y,0,.35,.5);return g;}
 if(liquidDefs[kind]){let def=liquidDefs[kind];cube(T,g,.26,.38,.16,def[1],0,.19,0,.08,.48);cube(T,g,.24,.055,.15,def[1],0,.405,0,.08,.5);cylinder(T,g,.04,.05,.09,def[1],-.064,.47,0,.08,.48);cylinder(T,g,.045,.045,.045,0x30393d,-.064,.535,0,.1,.65);cube(T,g,.17,.22,.012,def[2],0,.20,.088,.05,.66);cube(T,g,.10,.018,.012,0xf5ebd7,0,.23,.096,.05,.72);for(let i=0;i<10;i++){let a=i*Math.PI/5;cube(T,g,.012,.045,.012,0x475354,-.064+.043*Math.cos(a),.535,.043*Math.sin(a),.1,.65).rotation.y=-a;}cube(T,g,.045,.085,.085,def[1],.086,.416,0,.08,.48);cube(T,g,.095,.025,.085,def[1],.064,.458,0,.08,.48);cube(T,g,.028,.065,.085,def[1],.034,.444,0,.08,.48);for(const y of [.09,.32])cube(T,g,.235,.012,.012,def[1],0,y,-.084,.08,.58);return g;}
 if(kind==='hood'||kind.startsWith('door:')){let part=cube(T,g,.54,.055,.45,0x7d8d8a,0,.36,0,.38,.35);part.rotation.x=-.5;cube(T,g,.52,.06,.42,0x415155,0,.13,.04,.4,.5);return g;}
 return g;
}
const poseConfig={hood:{axis:[1,0,0],deg:-55},fl:{axis:[0,1,0],deg:-65},fr:{axis:[0,1,0],deg:65},rl:{axis:[0,1,0],deg:-65},rr:{axis:[0,1,0],deg:65},tail:{axis:[0,1,0],deg:82}};
export function prepareService(T,car){
 const parts={},doors=[];for(const [k,n] of Object.entries(names)){const o=car.getObjectByName(n);if(o)parts[k]=o;}
 const vanTailL=car.getObjectByName('Service_Door_REAR_L'),vanTailR=car.getObjectByName('Service_Door_REAR_R'),slide=car.getObjectByName('Service_Door_SLIDE_R');
 if(vanTailL&&vanTailR){parts.tail=vanTailL;parts.tail2=vanTailR;}if(slide)parts.rr=slide;
 for(const [k,label] of doorDefs)if(parts[k])doors.push({key:k,label:k==='tail'&&parts.tail2?'Задние распашные двери':k==='rr'&&slide?'Сдвижная боковая дверь':label,node:parts[k]});
 const suspension=[];for(const k of corners){const full=car.getObjectByName('Service_Suspension_'+k),shock=car.getObjectByName('Service_Shock_'+k),spring=car.getObjectByName('Service_Spring_'+k);if(!full||!shock||!spring)continue;const leaf=!!car.getObjectByName('Service_BedMount_FL')&&k[0]==='R';if(leaf){suspension.push({key:k,node:spring,kind:'leaf'});continue;}const g=new T.Group();g.name='Service_Strut_'+k;full.add(g);g.position.copy(full.worldToLocal(shock.getWorldPosition(new T.Vector3())));g.updateWorldMatrix(true,true);g.attach(shock);g.attach(spring);suspension.push({key:k,node:g,kind:'strut'});}
 const poses=new Map();for(const [k,o] of Object.entries(parts)){if(!poseConfig[k]&&k!=='tail2')continue;const config=poseConfig[k]||poseConfig.tail,axis=Array.isArray(o.userData.serviceAxis)&&o.userData.serviceAxis.length===3?o.userData.serviceAxis:({X:[1,0,0],Y:[0,1,0],Z:[0,0,1]}[o.userData.serviceAxis]||config.axis),deg=Number.isFinite(o.userData.serviceDeg)?o.userData.serviceDeg:config.deg;const slide=o.userData.serviceMotion==='slide'?new T.Vector3(Number(o.userData.serviceSlideX)||0,0,Number(o.userData.serviceSlideZ)||0):null;poses.set(k,{node:o,position:o.position.clone(),q:o.quaternion.clone(),slide,target:new T.Quaternion().setFromAxisAngle(new T.Vector3(...axis).normalize(),(slide?0:deg)*Math.PI/180),f:0});}
 const originals=new Map();for(const part of [parts.battery,...suspension.map(x=>x.node)].filter(Boolean)){const mats=[];part.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.color)mats.push([o,m,m.color.clone()]);}});originals.set(part,mats);}
 const c={parts,doors,suspension,poses,hasHood:!!parts.hood,hasBay:!!parts.hood&&(!!parts.battery||Object.keys(liquidDefs).some(k=>parts[k])),canSuspend:suspension.length>0,hasDoors:doors.length>0,has(k){return !!parts[k]},amount(k){return poses.get(k)?.f||0},pose(k,f){const p=poses.get(k);if(!p)return;p.f=f;p.node.position.copy(p.position);if(p.slide){const q=clamp(f,0,1);p.node.position.x+=p.slide.x*Math.min(1,q/.20);p.node.position.z+=p.slide.z*Math.max(0,(q-.20)/.80);}p.node.quaternion.copy(p.q).multiply(new T.Quaternion().slerpQuaternions(new T.Quaternion(),p.target,clamp(f,0,1)));p.node.updateWorldMatrix(true,true);if(k==='tail'&&poses.has('tail2'))c.pose('tail2',f);},point(k){const n=parts[k];return n?center(T,n):null},partAt(o){for(const [k,n] of Object.entries(parts))if(contains(o,n))return k==='tail2'?'tail':k;return null},restore(){for(const k of poses.keys())c.pose(k,0)},applyService(state={}){for(const [part,mats] of originals){const k=part===parts.battery?'battery':suspension.find(s=>s.node===part)?.key,col=state[k];for(const [o,m,base] of mats){const label=o.name+' '+m.name;if(col&&/spring|coil|damper|shock|body|case|plastic|battery/i.test(label)&&!/bolt|terminal|wire|metal|connector|brushed_steel|dark_steel|label/i.test(label)){if(!m.userData.serviceOriginalColour)m.userData.serviceOriginalColour=base.clone();m.color.set(col)}else if(m.userData.serviceOriginalColour)m.color.copy(base)}}},originals};return c;
}
export const serviceLiquid=liquidDefs;
// Move a model part in world space above the actual bay before putting it aside.
export async function exchangeServicePart(T,{car,node,root,anim,draw,finishColour,replacementKey,showAt,incomingAt,sideways=false}){
 const home=node.getWorldPosition(new T.Vector3()),parent=node.parent,basePos=node.position.clone(),baseQ=node.quaternion.clone(),box=bounds(T,node),extent=box.getSize(new T.Vector3()),carB=bounds(T,car);
 const side=home.x<carB.getCenter(new T.Vector3()).x?-1:1,up=replacementKey==='battery'?Math.max(box.max.y+.30,home.y+.47):Math.max(box.max.y+.26,carB.max.y+.08),clear=new T.Vector3(home.x,up,home.z),out=showAt?.clone()||new T.Vector3(carB.getCenter(new T.Vector3()).x+side*(carB.getSize(new T.Vector3()).x*.51+.37),Math.max(extent.y*.65,home.y-.42),home.z+.12);
 if(sideways){clear.set(carB.getCenter(new T.Vector3()).x+side*(carB.getSize(new T.Vector3()).x*.51+.20),home.y,home.z);if(!showAt)out.set(clear.x+side*.35,home.y,home.z);}
 const old=copyPart(T,node),newPart=copyPart(T,node,finishColour);const oldQ=node.getWorldQuaternion(new T.Quaternion());for(const p of [old,newPart]){p.position.copy(root.worldToLocal(home.clone()));p.quaternion.copy(oldQ);p.scale.copy(node.getWorldScale(new T.Vector3()));root.add(p);}const incoming=incomingAt?.clone()||out.clone(),oldRest=out.clone().add(new T.Vector3(side*.35,.0,.22)),staging=incoming.distanceTo(home)<Math.max(.7,extent.length())?clear.clone().add(new T.Vector3(side*.4,.26,.18)):incoming.clone();newPart.position.copy(root.worldToLocal(incoming.clone()));newPart.visible=!!incomingAt;newPart.userData.serviceMoving=replacementKey;old.userData.serviceRemoved=replacementKey;node.visible=false;
 const move=(o,a,b,d=450)=>anim(d,t=>{o.position.copy(root.worldToLocal(a.clone().lerp(b,t)));draw?.()});if(incoming.distanceTo(staging)>.01)await move(newPart,incoming,staging,260);await move(old,home,clear);await move(old,clear,oldRest);old.visible=false;newPart.visible=true;await move(newPart,staging,clear);await move(newPart,clear,home);
 node.visible=true;node.position.copy(basePos);node.quaternion.copy(baseQ);freeServiceObject(old);freeServiceObject(newPart);return replacementKey;
}
export async function fillServiceLiquid(T,{cap,kind,car,root,anim,draw,tool,from,returnTo}){
 const c0=center(T,cap),initial=cap.position.clone(),q=cap.quaternion.clone(),parent=cap.parent,worldPos=cap.getWorldPosition(new T.Vector3()),off=worldPos.clone().add(new T.Vector3(.13,.135,0));
 const bottle=tool||serviceTool(T,kind),homeParent=tool?.parent,homePos=tool?new T.Vector3(...tool.userData.restPosition):null,homeQ=tool?new T.Quaternion().fromArray(tool.userData.restQuaternion):null,homeScale=tool?.userData.restScale||1;
 const source=from?.clone()||bottle.getWorldPosition(new T.Vector3()),back=returnTo?.clone()||source.clone();if(tool)root.attach(bottle);else root.add(bottle);bottle.position.copy(root.worldToLocal(source.clone()));bottle.scale.setScalar(homeScale);bottle.visible=true;
 const stream=new T.Group();root.add(stream);const geo=new T.CylinderGeometry(.010,.012,1,10),m=new T.MeshStandardMaterial({color:liquidDefs[kind][2],metalness:.1,roughness:.22,transparent:true,opacity:.85});const jet=new T.Mesh(geo,m);stream.add(jet);jet.visible=false;
 const mouth=new T.Vector3(-.064,.56,0),tip=new T.Vector3(c0.x,c0.y+.15,c0.z),start=new T.Vector3(c0.x+.25,c0.y+.47,c0.z+.04);const restQ=bottle.quaternion.clone();
 try{
 await anim(350,p=>{cap.position.copy(parent.worldToLocal(worldPos.clone().lerp(off,p)));cap.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),p*2.7));bottle.position.copy(root.worldToLocal(source.clone().lerp(start,p)));draw?.()});
 const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),1.6);await anim(500,p=>{bottle.quaternion.copy(restQ).multiply(new T.Quaternion().slerpQuaternions(new T.Quaternion(),tilt,p));const v=mouth.clone().multiplyScalar(homeScale).applyQuaternion(bottle.quaternion),target=tip.clone().sub(v);bottle.position.copy(root.worldToLocal(start.clone().lerp(target,p)));draw?.()});
 jet.visible=true;const a=root.worldToLocal(tip.clone()),b=root.worldToLocal(c0.clone().add(new T.Vector3(0,.02,0))),d=b.clone().sub(a);jet.position.copy(a).lerp(b,.5);jet.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());jet.scale.y=d.length();await anim(900,p=>{jet.scale.x=.75+.25*Math.sin(Math.PI*p);jet.scale.z=jet.scale.x;draw?.()});jet.visible=false;
 const p0=bottle.position.clone(),q0=bottle.quaternion.clone();await anim(330,p=>{bottle.quaternion.slerpQuaternions(q0,restQ,p);bottle.position.copy(p0.clone().lerp(root.worldToLocal(start.clone()),p));draw?.()});
 await anim(520,p=>{bottle.position.copy(root.worldToLocal(start.clone().lerp(back,p)));draw?.()});
 await anim(350,p=>{cap.position.copy(parent.worldToLocal(off.clone().lerp(worldPos,p)));cap.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),(1-p)*2.7));draw?.()});
 }finally{freeServiceObject(stream);cap.position.copy(initial);cap.quaternion.copy(q);if(tool&&homeParent){homeParent.add(tool);tool.position.copy(homePos);tool.quaternion.copy(homeQ);tool.scale.setScalar(homeScale);tool.visible=true;}else freeServiceObject(bottle);draw?.();}
}
