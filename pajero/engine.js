const batteryDefs = {
 battery: {label:'Аккумулятор A', body:'E01', handle:'E02', strap:'E04', clamps:['E05','E06'], cover:'E07', side:-1},
 batteryB: {label:'Аккумулятор B', body:'E08', handle:'E09', strap:'E11', clamps:['E12','E13'], cover:'E14', side:1},
};
const liquidDefs = {
 washer: {label:'Омыватель', pour:'Долить омыватель', cap:'E22', tank:'E21', jug:'S11', lid:'S12', mouth:[-.640,.184,.283], color:0x249ac3},
 oil: {label:'Масло', pour:'Долить масло', cap:'E17', jug:'S13', lid:'S14', mouth:[.016,.210,.066], color:0xde9f36},
 coolant: {label:'Антифриз', pour:'Долить антифриз', cap:'E24', tank:'E23', jug:'S15', lid:'S16', mouth:[.526,.146,.222], color:0xcf524a},
};
const serviceNames = {
 battery:'Service_Battery', batteryB:'Service_Battery_B', washer:'Service_WasherCap',
 oil:'Service_OilCap', coolant:'Service_CoolantCap', brake:'Service_BrakeCap',
};
const initialLevel = .18;
const legacyBay = /^Body_Detail_(?:Brake_reservoir_fluid|Brushed_engine_metal|Cast_engine_alloy|Clamp_stainless|Coolant_blue_green_fluid|Engine_textured_black_polymer|EPDM_pressure_hose|Reservoir_milky_polymer|Washer_liquid_blue)$/;

export default function engine(ctx) {
 const {T,car,root,base,rig,state} = ctx;
 const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
 const X = vec(1,0,0), Y = vec(0,1,0), Z = vec(0,0,1);
 const pos = object => object.getWorldPosition(vec());
 const yaw = angle => new T.Quaternion().setFromAxisAngle(Y,angle);
 const turns = (axis,angle) => new T.Quaternion().setFromAxisAngle(axis,angle);
 const smooth = T.MathUtils.smoothstep;
 const mainPosition = vec(1.17,0,2.56), parkedPosition = vec(2.28,0,2.56);
 const bayRest = new Map(), cartRest = new Map(), paint = new Map(), levels = {};
 let bay, cart, stream, indicators = [], cables = [], casters = [];
 let page = 'home', work = null, drawerOpen = false, lighting = false;
 // Legacy tanks and castings extend through the new wheelhouses even with
 // the hood shut. Retire them before the first visit to the engine station.
 car.traverse(o => {if(legacyBay.test(o.name)) o.visible=false;});
 base.engineStock.visible=false;
 const e = id => bay.getObjectByName(id);
 const s = id => cartRest.has(id) ? cartRest.get(id).object : cart.getObjectByName(id);

 function remember(map, key, object) {
  map.set(key,{object,parent:object.parent,position:object.position.clone(),quaternion:object.quaternion.clone()});
 }
 function restore({object,parent,position,quaternion}) {
  parent.add(object);
  object.position.copy(position);
  object.quaternion.copy(quaternion);
 }
 function rememberPaint(object) {
  const materials = new Map();
  object.traverse(o => {
   if(!o.isMesh || !/^(coal|black|dark)$/.test(o.material.name)) return;
   if(!materials.has(o.material)) materials.set(o.material,o.material.clone());
   o.material=materials.get(o.material);
  });
  paint.set(object,[...materials.values()].map(material=>[material,material.color.clone()]));
 }
 function batteryColor(object,color) {
  for(const [material,original] of paint.get(object)) {
   if(color) material.color.set(color).multiplyScalar(material.name==='dark'?.58:.83);
   else material.color.copy(original);
  }
 }
 function batteryIcon(object,color) {
  const icon=object.clone(true);
  icon.name=object.name+' icon '+(color||'stock');
  return icon;
 }
 function splitFasteners(strap,axis) {
  const joined = strap.children.find(o => o.isMesh && o.material.name==='silver');
  joined.visible=false;
  const {index,attributes:{position}} = joined.geometry;
  return [-1,1].map(side => {
   const indices=[];
   for(let i=0;i<index.count;i+=3) {
    const a=index.getX(i), b=index.getX(i+1), c=index.getX(i+2);
    const coordinate=axis==='x' ? position.getX(a)+position.getX(b)+position.getX(c) : position.getZ(a)+position.getZ(b)+position.getZ(c);
    if(Math.sign(coordinate)===side) indices.push(a,b,c);
   }
   const geometry=new T.BufferGeometry();
   for(const [name,attribute] of Object.entries(joined.geometry.attributes)) {
    const array=new attribute.array.constructor(indices.length*attribute.itemSize);
    for(const [i,index] of indices.entries()) {
     const start=index*attribute.itemSize;
     array.set(attribute.array.subarray(start,start+attribute.itemSize),i*attribute.itemSize);
    }
    geometry.setAttribute(name,new T.BufferAttribute(array,attribute.itemSize,attribute.normalized));
   }
   const nut=new T.Mesh(geometry,joined.material);
   nut.name=strap.name+' nut '+side;
   strap.add(nut);
   return {nut,axis,side};
  });
 }

 function mount() {
  bay=ctx.model('E00');
  bay.name='Pajero_4M41';
  bay.rotation.x=Math.PI/60;
  bay.position.set(0,.757,1.570);
  car.add(bay);

  // The atlas sits inside the shaped inner wings of the adapted car.
  for(const id of ['E01','E02','E03','E04','E05','E06','E07','E27']) e(id).position.y+=.030;
  for(const id of ['E21','E22']) e(id).position.add(vec(.020,.025,.010));
  rig.poses.get('hood').target.copy(turns(X,-70*Math.PI/180));

  for(const [key,id] of Object.entries({battery:'E01',batteryB:'E08',washer:'E22',oil:'E17',coolant:'E24',brake:'E30'})) {
   const previous=car.getObjectByName(serviceNames[key]);
   if(previous) {
    previous.visible=false;
    previous.name='Stock_'+previous.name;
   }
   const part=e(id);
   const alias=new T.Group();
   alias.name=serviceNames[key];
   part.parent.add(alias);
   alias.position.copy(part.position);
   alias.attach(part);
   rig.parts[key]=alias;
  }
  bay.updateWorldMatrix(true,true);
  for(const def of Object.values(batteryDefs)) {
   const body=e(def.body), handle=e(def.handle);
   body.attach(handle);
   rememberPaint(body);
   const strap=e(def.strap);
   defMount.set(def.body,splitFasteners(strap,def.side===1?'x':'z'));
   for(const id of [def.body,def.handle,def.strap,...def.clamps,def.cover]) remember(bayRest,id,e(id));
  }
  const ends=Object.values(batteryDefs).flatMap(def=>def.clamps.map(id=>[
   id,e(id).position.clone().add(vec(0,def.side<0?-.030:0,0)),
  ]));
  e('E29').traverse(o => {
   if(!o.isMesh) return;
   o.geometry=o.geometry.clone();
   const attribute=o.geometry.attributes.position;
   const source=attribute.array.slice();
   const weights=[];
   const origin=e('E29').position;
   for(let i=0;i<attribute.count;i++) {
    const p=vec().fromArray(source,3*i).add(origin);
    let distance=.15, nearest=null;
    for(const [id,end] of ends) {
     const next=p.distanceTo(end);
     if(next<distance) {distance=next;nearest=id;}
    }
    const weight=1-smooth(distance,.022,.15);
    const innerWingLift=.057*smooth(Math.abs(p.x),.54,.63)*(1-smooth(p.y,.060,.155));
    const terminalLift=(nearest==='E05'||nearest==='E06') ? .030*weight : 0;
    const inset=.031*smooth(-p.x,.624,.684);
    const height=p.y+innerWingLift+terminalLift;
    const cableClearance=.043*smooth(-p.x-inset,.56,.63)*(1-smooth(height,.152,.227));
    source[3*i]+=inset;
    source[3*i+1]+=innerWingLift+terminalLift+cableClearance;
    weights.push([nearest,weight]);
   }
   attribute.array.set(source);
   attribute.needsUpdate=true;
   cables.push({attribute,source,weights});
   o.frustumCulled=false;
  });

  for(const [key,def] of Object.entries(liquidDefs)) {
   remember(bayRest,def.cap,e(def.cap));
   const tank=def.tank&&e(def.tank);
   tank?.traverse(o => {
    if(o.isMesh&&o.material.name==='paper') {
     o.material.transparent=true;
     o.material.opacity=.52;
     o.material.depthWrite=false;
    }
   });
   const size=key==='washer'?[.065,.104]:key==='coolant'?[.137,.085]:[.044,.044];
   const mesh=new T.Mesh(new T.BoxGeometry(size[0],1,size[1]),new T.MeshStandardMaterial({color:def.color,roughness:.22}));
   mesh.name='Pajero_Level_'+key;
   const bottom=key==='washer'?vec(-.634,.062,.275):key==='coolant'?vec(.493,.037,.250):vec(...def.mouth).add(vec(0,-.035,0));
   bay.add(mesh);
   levels[key]={mesh,bottom,height:key==='oil'?.030:.085,settled:initialLevel};
   showLevel(key,initialLevel);
  }
  for(const def of Object.values(batteryDefs)) {
   const indicator=new T.Group();
   indicator.position.set(.13*def.side,.225,.319);
   indicator.rotation.x=-Math.PI*.18;
   const mat=new T.MeshStandardMaterial({color:0x95ed76,emissive:0x60de39,emissiveIntensity:1.6});
   const bars=[[.078,.031,0,0],[.008,.014,.042,0],[.009,.020,0,0],[.054,.008,0,0]];
   for(const [w,h,x,y] of bars) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,.004),mat);
    mesh.position.set(x,y,0);
    if(w===.078) {mesh.material=new T.MeshStandardMaterial({color:0x184128});}
    indicator.add(mesh);
   }
   indicator.children[2].position.z=indicator.children[3].position.z=.004;
   indicator.visible=false;
   bay.add(indicator);
   indicators.push(indicator);
  }
 }
 const defMount=new Map();

 function showLevel(key,amount) {
  const {mesh,bottom,height}=levels[key];
  mesh.scale.y=height*amount;
  mesh.position.copy(bottom).add(vec(0,mesh.scale.y/2,0));
 }

 function openCart() {
  cart=ctx.model('S00');
  cart.name='Pajero_Service_Cart';
  root.add(cart);
  cart.rotation.y=Math.PI/2;
  cart.position.copy(parkedPosition);
  for(const id of ['S02','S07','S08','S09','S11','S12','S13','S14','S15','S16','S17','S18']) remember(cartRest,id,s(id));
  rememberPaint(s('S17'));
  casters=['S03','S04','S05','S06'].map(id=>{
   const caster=cart.getObjectByName(id);
   const wheel=new T.Group();
   caster.add(wheel);
   const tyre=caster.children.find(o=>o.isMesh&&o.material.name==='rubber');
   tyre.geometry.computeBoundingBox();
   tyre.geometry.boundingBox.getCenter(wheel.position);
   wheel.attach(tyre);
   return {caster,wheel};
  });
  stream=new T.Mesh(new T.CylinderGeometry(.004,.006,1,10),new T.MeshStandardMaterial({color:0xffffff,roughness:.28}));
  stream.name='Pajero_Liquid_Stream';
  stream.visible=false;
  cart.add(stream);
 }
 function rollCart(a,b) {
  const destinationYaw=b.x<a.x?Math.PI:0;
  const start=casters.map(({caster,wheel})=>[caster.rotation.y,wheel.rotation.x]);
  const roll=a.distanceTo(b)/.046;
  return ctx.anim(620,p=>{
   cart.position.lerpVectors(a,b,p);
   for(const [i,{caster,wheel}] of casters.entries()) {
    caster.rotation.y=T.MathUtils.lerp(start[i][0],destinationYaw,smooth(p,0,.24));
    wheel.rotation.x=start[i][1]+p*roll;
   }
  });
 }
 function sync() {
  if(!bay) return;
  for(const key of Object.keys(batteryDefs)) batteryColor(e(batteryDefs[key].body),state.service[key]);
  for(const [key,level] of Object.entries(levels)) {
   const saved=state.service[key+'Level'];
   level.settled=Number.isInteger(saved) ? saved/100 : initialLevel;
   showLevel(key,level.settled);
  }
 }
 function focusBay() {
  return ctx.focus(car.localToWorld(vec(.38,1.13,1.94)),[.29,.87,1],2.92);
 }
 function focusWork(target,source,span) {
  const centre=new T.Box3().setFromObject(target).getCenter(vec());
  centre.lerp(pos(source),.46);
  centre.y+=.10;
  return ctx.focus(centre,[.29,.87,1],span);
 }
 async function enter({part}={}) {
  if(!bay) mount();
  sync();
  openCart();
  const opening=rig.amount('hood');
  await Promise.all([
   focusBay(),
   ctx.anim(530,p=>rig.pose('hood',opening+(1-opening)*p)),
   rollCart(parkedPosition,mainPosition),
  ]);
  if(Object.hasOwn(batteryDefs,part)) await selectBattery(part);
  if(Object.hasOwn(liquidDefs,part)) await selectLiquid(part);
 }

 async function move(object,end,ms,endQ=null) {
  const start=object.position.clone(), startQ=object.quaternion.clone();
  await ctx.anim(ms,p=>{
   object.position.lerpVectors(start,end,p);
   if(endQ) object.quaternion.slerpQuaternions(startQ,endQ,p);
  });
 }
 function toRoot(p) {return root.worldToLocal(p.clone());}
 function rootPose(object) {
  return [toRoot(pos(object)),root.getWorldQuaternion(new T.Quaternion()).invert().multiply(object.getWorldQuaternion(new T.Quaternion()))];
 }
 function backTo(rest) {
  const {object,parent,position,quaternion}=rest;
  const p=toRoot(parent.localToWorld(position.clone()));
  const q=root.getWorldQuaternion(new T.Quaternion()).invert().multiply(parent.getWorldQuaternion(new T.Quaternion())).multiply(quaternion);
  return move(object,p,360,q).then(()=>restore(rest));
 }

 function selectBattery(key) {
  page='battery';
  work={key,def:batteryDefs[key],unplugged:new Set(),nuts:new Set()};
  batteryColor(s('S17'),nextColor());
  // Both batteries are disconnected and reconnected, also for a single swap.
  const pair=pos(e('E01')).lerp(pos(e('E08')),.5);
  return ctx.focus(pair.lerp(pos(s('S17')),.31),[.29,.87,1],2.45);
 }
 function nextColor() {return state.service[work.key]==='#526c7c'?'#dca944':'#526c7c';}

 function poseCables() {
  for(const {attribute,source,weights} of cables) {
   const offsets=new Map();
   for(const {clamps} of Object.values(batteryDefs)) {
    for(const id of clamps) offsets.set(id,e(id).position.clone().sub(bayRest.get(id).position));
   }
   for(let i=0;i<weights.length;i++) {
    const [id,w]=weights[i];
    if(!id) continue;
    const d=offsets.get(id);
    attribute.setXYZ(i,source[3*i]+d.x*w,source[3*i+1]+d.y*w,source[3*i+2]+d.z*w);
   }
   attribute.needsUpdate=true;
  }
 }
 async function turnSocket(target,offset,side) {
  const tool=s('S07'), socket=s('S08');
  const t=target.localToWorld(offset.clone());
  const axis=bay.localToWorld(Y.clone()).sub(pos(bay)).normalize();
  const q=bay.getWorldQuaternion(new T.Quaternion()).multiply(yaw(-Math.PI/2-(t.x>0 ? .50 : 0)));
  root.attach(tool);
  root.attach(socket);
  const contact=toRoot(t), toolAt=toRoot(t.addScaledVector(axis,.028));
  // Lift clear of the bottles before crossing the wing. Join the socket
  // above the fastener and keep the ratchet handle away from the cowl.
  const high=contact.clone().setY(1.235), raised=high.clone().addScaledVector(axis,.055);
  const rackTool=tool.position.clone().setY(raised.y), rackSocket=socket.position.clone().setY(high.y);
  await Promise.all([move(tool,rackTool,130),move(socket,rackSocket,130)]);
  await Promise.all([move(tool,raised,240,q),move(socket,high,240,q)]);
  await Promise.all([move(tool,toolAt,130),move(socket,contact,130)]);
  await ctx.anim(220,p=>tool.quaternion.copy(q).multiply(yaw(side*.45*Math.sin(p*2*Math.PI))));
  ctx.sound('click');
  await Promise.all([move(tool,raised,130),move(socket,high,130)]);
  await Promise.all([move(tool,rackTool,240,cart.quaternion),move(socket,rackSocket,240,cart.quaternion)]);
  await Promise.all([backTo(cartRest.get('S07')),backTo(cartRest.get('S08'))]);
 }

 async function unplug(key,disconnect,withTool=false) {
  const def=batteryDefs[key], cover=e(def.cover), original=bayRest.get(def.cover);
  const axis=vec(...cover.userData.axis);
  const openQ=original.quaternion.clone().multiply(turns(axis,-1.68*def.side));
  if(disconnect) await move(cover,original.position,140,openQ);
  for(const [i,id] of def.clamps.entries()) {
   const clamp=e(id), rest=bayRest.get(id);
   if(withTool) await turnSocket(clamp,vec(.013*def.side,.013,0),disconnect?1:-1);
   const away=rest.position.clone().add(def.side===1 ? vec(.065,.048,i ? .06 : -.06) : vec(i ? -.065 : .065,.039,.037));
   const up=rest.position.clone().add(vec(0,.035,0));
   const from=clamp.position.clone();
   const to=disconnect?away:rest.position;
   await ctx.anim(180,p=>{
    clamp.position.copy(from).lerp(up,smooth(p,0,.45)).lerp(to,smooth(p,.45,1));
    if(!i)cover.position.copy(original.position).add(clamp.position).sub(rest.position);
    poseCables();
   });
  }
  if(!disconnect) await move(cover,original.position,140,original.quaternion);
  if(disconnect) work.unplugged.add(key);
  else work.unplugged.delete(key);
  ctx.sound('click');
 }
 async function freeNut(fastener,withTool) {
  const {nut,axis,side}=fastener;
  const offset=axis==='x'?vec(side*.097,.022,0):vec(0,.022,side*.097);
  if(withTool) await turnSocket(nut,offset,-1);
  await move(nut,vec(0,.022,0),140);
  work.nuts.add(fastener);
  ctx.sound('click');
 }
 // Lay the hold-down on the free strip beside the ratchet. The two
 // batteries run across different axes, so align both bars with the cart.
 async function carryStrap(def,returning) {
  const {object,parent,position,quaternion}=bayRest.get(def.strap);
  const raised=position.clone().add(vec(0,.056,0));
  const onCart=parent.worldToLocal(cart.localToWorld(vec(.114,.850,.154)));
  const high=parent.worldToLocal(cart.localToWorld(vec(.114,1.255,.154)));
  const facing=parent.getWorldQuaternion(new T.Quaternion()).invert()
   .multiply(cart.getWorldQuaternion(new T.Quaternion())).multiply(yaw(def.side<0?Math.PI/2:0));
  if(returning){
   await move(object,high,180);
   await move(object,raised,340,quaternion);
   await move(object,position,180);
  } else {
   await move(object,raised,180);
   await move(object,high,340,facing);
   await move(object,onCart,180);
  }
 }
 async function releaseStrap() {
  const {def}=work;
  const handle=e(def.handle);
  await carryStrap(def,false);
  const handleRest=bayRest.get(def.handle);
  const q=handleRest.quaternion.clone().multiply(turns(vec(...handle.userData.axis),Math.PI/2));
  await move(handle,handleRest.position,170,q);
  work.released=true;
  ctx.sound('click');
 }

 async function transferBattery(color) {
  const {key,def}=work, body=e(def.body), spare=s('S17'), handle=s('S18');
  const [installed,installedQ]=rootPose(body), [slot,slotQ]=rootPose(spare);
  const installedTravel=installed.clone().add(vec(0,def.side<0?.248:.275,0));
  const lane=installedTravel.clone().setZ(2.35);
  const staging=vec(.30,Math.max(lane.y,1.25),2.95);
  const upperSlot=slot.clone().setY(staging.y);
  const rotation=def.side===1?yaw(Math.PI/2):yaw(0);
  const incomingQ=installedQ.clone().multiply(rotation);
  const outgoingQ=slotQ.clone().multiply(rotation.clone().invert());
  batteryColor(spare,color);
  spare.attach(handle);
  await move(handle,handle.position.clone(),150,turns(X,Math.PI/2));
  root.attach(spare);
  await move(spare,upperSlot,315);
  await move(spare,staging,445,incomingQ);
  root.attach(body);
  await move(body,installedTravel,380);
  await move(body,lane,465);
  await move(body,upperSlot,420,outgoingQ);
  await move(body,slot,300,outgoingQ);
  ctx.sound('click');
  await move(spare,lane,460,incomingQ);
  await move(spare,installedTravel,430,incomingQ);
  await move(spare,installed,350,incomingQ);

  // The spare uses the same case and posts. Swap back to the fixed anchors
  // only once the mounted and trolley poses of the two cases coincide.
  const oldColor=state.service[key];
  restore(cartRest.get('S17'));
  restore(cartRest.get('S18'));
  batteryColor(spare,oldColor);
  restore(bayRest.get(def.body));
  batteryColor(body,color);
  const handleRest=bayRest.get(def.handle);
  await move(handleRest.object,handleRest.position,150,handleRest.quaternion);
  await carryStrap(def,true);
  for(const {nut} of defMount.get(def.body)) await move(nut,vec(),140);
  for(const other of Object.keys(batteryDefs).reverse()) await unplug(other,false);
  ctx.commit({service:{[key]:color}});
  ctx.serviced(key);
  lighting=true;
  ctx.lights(true);
  for(const indicator of indicators) indicator.visible=true;
  await ctx.anim(510,()=>{});
  if(lighting) ctx.lights(false);
  lighting=false;
  for(const indicator of indicators) indicator.visible=false;
  await returnToBay();
  ctx.sound('done');
 }

 async function fastBattery(color) {
  for(const key of Object.keys(batteryDefs)) if(!work.unplugged.has(key)) await unplug(key,true);
  if(!work.released) {
   for(const fastener of defMount.get(work.def.body)) if(!work.nuts.has(fastener)) await freeNut(fastener,true);
   await releaseStrap();
  }
  await transferBattery(color);
 }

 function selectLiquid(key) {
  page='liquid';
  work={key,def:liquidDefs[key],progress:levels[key].settled,prepared:false,filled:false};
  return focusWork(e(work.def.cap),s(work.def.jug),key==='washer'?2.55:1.90);
 }
 function liquidPoint(y=0) {
  return bay.localToWorld(vec(...work.def.mouth).add(vec(0,y,0)));
 }
 async function prepareLiquid() {
  const {key,def}=work, cap=bayRest.get(def.cap), lid=s(def.lid), lidRest=cartRest.get(def.lid);
  if(key==='washer') {
   await move(cap.object,cap.position,180,cap.quaternion.clone().multiply(turns(Z,1.57)));
  } else {
   const up=cap.position.clone().add(vec(0,.075,0));
   await move(cap.object,up,240,cap.quaternion.clone().multiply(yaw(2.3)));
   await move(cap.object,up.clone().add(vec(key==='oil' ? .13 : -.09,0,.033)),220);
  }
  await move(lid,lidRest.position.clone().add(vec(0,.045,0)),170,yaw(2.3));
  await move(lid,lidRest.position.clone().add(vec(0,-.232,.105)),220);
  const funnel=s('S09'), seat=toRoot(liquidPoint(-.005));
  root.attach(funnel);
  await move(funnel,funnel.position.clone().setY(1.36),230);
  await move(funnel,seat.clone().setY(1.36),420,bay.quaternion);
  await move(funnel,seat,220);
  work.prepared=true;
  ctx.sound('click');
 }

 function jet(on,amount) {
  stream.visible=on;
  if(!on) return;
  stream.material.color.setHex(work.def.color);
  const mouth=cart.worldToLocal(pos(s(work.def.jug)));
  const funnel=cart.worldToLocal(liquidPoint(.139));
  const vector=funnel.clone().sub(mouth);
  stream.position.copy(mouth).lerp(funnel,.5);
  stream.quaternion.setFromUnitVectors(Y,vector.clone().normalize());
  stream.scale.set(amount,vector.length(),amount);
 }
 function previewPour(fraction,dx,dy,onTarget) {
  const {def}=work, jug=s(def.jug), rest=cartRest.get(def.jug);
  if(!work.dragged) {
   work.dragged=true;
   work.beforeDrag=work.progress;
   root.attach(jug);
  }
  const source=toRoot(rest.parent.localToWorld(rest.position.clone()));
  const tip=toRoot(liquidPoint(.235));
  const sourceQ=rest.parent.getWorldQuaternion(new T.Quaternion()).multiply(rest.quaternion);
  const tipped=onTarget&&fraction>.45;
  jug.position.copy(source).lerp(tip,tipped?1:Math.min(.55,fraction));
  jug.quaternion.copy(sourceQ).slerp(turns(X,-1.95),tipped?1:0);
  if(tipped) {
   work.progress=Math.max(work.progress,Math.min(1,work.beforeDrag+(fraction-.45)*.9));
   showLevel(work.key,work.progress);
  }
  work.dragAligned=tipped;
  jet(tipped,.92);
  ctx.draw();
 }
 function cancelPour() {
  if(!work?.dragged) return;
  restore(cartRest.get(work.def.jug));
  work.progress=work.beforeDrag;
  work.dragged=false;
  showLevel(work.key,work.progress);
  jet(false);
  ctx.draw();
 }

 async function pour() {
  const {def,key}=work, jug=s(def.jug), rest=cartRest.get(def.jug);
  jet(false);
  if(work.dragged) {
   work.dragged=false;
   work.filled=work.dragAligned&&work.progress>=.99;
   await backTo(rest);
   return;
  }
  root.attach(jug);
  const tip=toRoot(liquidPoint(.235));
  const approach=tip.clone().add(vec(0,.06,.12)), upright=turns(X,0), tilt=turns(X,-1.95);
  const raised=jug.position.clone().setY(Math.max(1.49,approach.y));
  await move(jug,raised,220);
  await move(jug,approach,470,upright);
  await move(jug,tip,320,tilt);
  const start=work.progress;
  await ctx.anim(620,p=>{
   jet(true,.83+.17*Math.sin(Math.PI*p));
   work.progress=start+(1-start)*p;
   showLevel(key,work.progress);
  });
  jet(false);
  work.filled=true;
  await move(jug,approach,270,upright);
  await move(jug,raised,420);
  await backTo(rest);
  ctx.sound('click');
 }
 async function finishLiquid() {
  const {key,def,progress}=work, funnel=s('S09'), cap=bayRest.get(def.cap), lid=cartRest.get(def.lid);
  await move(funnel,funnel.position.clone().setY(1.34),200);
  await move(funnel,toRoot(cart.localToWorld(cartRest.get('S09').position.clone())).setY(1.34),350);
  await backTo(cartRest.get('S09'));
  await move(lid.object,lid.position.clone().add(vec(0,.045,0)),220,lid.quaternion);
  await move(lid.object,lid.position,160);
  if(key!=='washer') await move(cap.object,cap.position.clone().add(vec(0,.075,0)),220);
  await move(cap.object,cap.position,210,cap.quaternion);
  const level=levels[key];
  const value=Math.round(progress*100);
  if(value>Math.round(level.settled*100)) {
   ctx.commit({service:{[key+'Level']:value}});
   level.settled=value/100;
   showLevel(key,level.settled);
  }
  if(work.filled) ctx.serviced(key);
  await returnToBay();
  ctx.sound('done');
 }
 async function toggleDrawer() {
  const drawer=s('S02'), home=cartRest.get('S02').position;
  await move(drawer,home.clone().add(vec(0,0,drawerOpen?0:.31)),310);
  drawerOpen=!drawerOpen;
  ctx.sound('click');
 }

 async function close() {
  if(drawerOpen) await toggleDrawer();
  await rollCart(mainPosition,parkedPosition);
  const start=rig.amount('hood');
  await ctx.anim(480,p=>rig.pose('hood',start*(1-p)));
  ctx.close();
 }
 const action=(id,label,icon,target,run,options={})=>({id,label,icon,target,run,...options});
 async function returnToBay() {
  const hadWork=!!work;
  page='home';
  work=null;
  if(hadWork) await focusBay();
 }

 function actions() {
  if(!cart) return [];
  const back=action('engine-back','Назад','↶',null,returnToBay,{hint:false,mark:false});
  if(page==='home') {
   return [
    ...Object.entries(batteryDefs).map(([key,def])=>action(key,def.label,batteryIcon(e(def.body),state.service[key]),e(def.body),()=>selectBattery(key),{installed:!!state.service[key],mark:[e(def.cover),e(def.body)]})),
    action('liquids','Жидкости',s('S11'),Object.values(liquidDefs).map(def=>e(def.cap)),()=>{page='liquids';},{
     individual:hit=>{const key=Object.keys(liquidDefs).find(key=>e(liquidDefs[key].cap)===hit);if(key) return selectLiquid(key);},
    }),
    action('cart',drawerOpen?'Задвинуть ящик':'Выдвинуть ящик',s('S02'),[s('S02'),rig.parts.hood],toggleDrawer,{
     mark:s('S02'),markPoint:drawer=>drawer.localToWorld(vec(0,.069,.252)),
     individual:object=>object===rig.parts.hood?close():toggleDrawer(),
    }),
   ];
  }
  if(page==='liquids') return [
   ...Object.entries(liquidDefs).map(([key,def])=>action(key,def.label,s(def.jug),e(def.cap),()=>selectLiquid(key),{
    source:s(def.jug),installed:levels[key].settled>=.99,requiresTarget:true,
   })),back,
  ];
  if(page==='battery') {
   const {key,def,unplugged,nuts,released}=work, body=e(def.body), spare=s('S17');
   const fast=action('swap-battery','Заменить аккумулятор',batteryIcon(spare,nextColor()),body,()=>fastBattery(nextColor()),{source:spare,requiresTarget:true,mark:released?body:spare});
   const stock=action('stock-battery','Вернуть штатный',body,null,()=>fastBattery(null),{mark:false});
   if(released) return state.service[key]?[fast,stock]:[fast];
   if(unplugged.size<2) {
    const pending=Object.keys(batteryDefs).filter(k=>!unplugged.has(k));
    const targets=pending.flatMap(k=>batteryDefs[k].clamps.map(e).concat(e(batteryDefs[k].cover)));
    const disconnect=action('unplug','Отсоединить провода',s('S07'),targets,async()=>{
     for(const k of pending) await unplug(k,true,true);
    },{source:s('S07'),mark:pending.map(k=>e(batteryDefs[k].cover)),individual:hit=>unplug(pending.find(k=>[...batteryDefs[k].clamps,batteryDefs[k].cover].some(id=>e(id)===hit)),true,true)});
    return unplugged.size?[disconnect,fast]:state.service[key]?[fast,disconnect,stock,back]:[fast,disconnect,back];
   }
   const pending=defMount.get(def.body).filter(fastener=>!nuts.has(fastener));
   return [
    action('unfasten','Снять прижим',s('S07'),pending.map(f=>f.nut),async()=>{
     for(const fastener of pending) await freeNut(fastener,true);
     await releaseStrap();
    },{source:s('S07'),individual:async hit=>{
     await freeNut(pending.find(f=>f.nut===hit),true);
     if(work.nuts.size===2) await releaseStrap();
    }}),fast,
   ];
  }
  const {def,prepared,filled}=work;
  if(!prepared) return [action('prepare-liquid','Открыть крышки и поставить воронку',s('S09'),e(def.cap),prepareLiquid,{source:s('S09'),requiresTarget:true}),back];
  const result=[action('pour',def.pour,s(def.jug),s('S09'),pour,{
   source:s(def.jug),drag:previewPour,cancelDrag:cancelPour,requiresTarget:true,
  })];
  if(filled) result.shift();
  result.push(action('finish-liquid','Убрать воронку и закрыть крышки',e(def.cap),e(def.cap),finishLiquid,{mark:filled?s('S09'):false}));
  return result;
 }

 function exit() {
  if(lighting) ctx.lights(false);
  lighting=false;
  for(const indicator of indicators) indicator.visible=false;
  for(const rest of bayRest.values()) restore(rest);
  for(const fasteners of defMount.values()) for(const {nut} of fasteners) nut.position.set(0,0,0);
  poseCables();
  for(const rest of cartRest.values()) restore(rest);
  if(cart) ctx.dispose(cart);
  cartRest.clear();
  cart=null;
  stream=null;
  page='home';
  work=null;
  drawerOpen=false;
  sync();
  rig.pose('hood',0);
 }

 return {sync,enter,actions,exit,close,title:()=>work?.def.label};
}
