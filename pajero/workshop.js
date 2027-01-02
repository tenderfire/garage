// One owner for a hand, a camera and a cancellable service transaction.
import {prepareBase} from './base.js';
import {makeWheel} from './tyre.js?v=57';
import wheel from './wheel.js?v=57';
import engine from './engine.js';
import bumper from './bumper.js';
import cabin from './cabin.js';
import roof from './roof.js?v=57';
import {makeControls} from './controls.js?v=57';

const factories={wheel,engine,bumper,cabin,roof};
const kits={wheel:['J00','T00','D00','W00','W10'],engine:['E00','S00'],bumper:['B00','N00'],cabin:['L00','C00'],roof:['A00','R00']};
const extras={winch:'bumper',steelbumper:'bumper',recovery:'bumper',sleeper:'cabin',aurora560:'roof'};
const permanent={bumper:['B00'],cabin:kits.cabin,roof:kits.roof};
const materialsOf=m=>Array.isArray(m)?m:[m];
const cancelled=new Error('Workshop closed');

export async function makeWorkshop(host){
 const {T,loader,car,state,camera,scene,root}=host;
 const templates=new Map(), shared=new WeakSet(), stations={}, inflight=new Map();
 let active=null, generation=0, busy=false, frame=null, orbit=null, destroyed=false, entered=false;
 function load(...codes){
  return Promise.all(codes.map(async id=>{
   if(templates.has(id))return;
   if(!inflight.has(id))inflight.set(id,loader.loadAsync('assets/pajero-workshop/'+id+'.glb?v=55').then(({scene})=>{
    if(destroyed){host.dispose(scene);return;}
    scene.traverse(o=>{if(o.isMesh)shared.add(o.geometry);});
    templates.set(id,scene);
   }).finally(()=>inflight.delete(id)));
   await inflight.get(id);
  }));
 }
 function model(id){
  const copy=templates.get(id).clone(true),mats=new Map();
  function own(m){if(!mats.has(m))mats.set(m,m.clone());return mats.get(m);}
  copy.traverse(o=>{
   if(!o.isMesh)return;
   o.material=Array.isArray(o.material)?o.material.map(own):own(o.material);
   o.receiveShadow=true;
  });
  return copy;
 }
 function dispose(o){
  o?.removeFromParent();
  o?.traverse(m=>{
   if(!m.isMesh)return;
   if(!shared.has(m.geometry))m.geometry.dispose();
   for(const material of materialsOf(m.material))material.dispose();
   if(m.isInstancedMesh)m.dispose();
  });
 }
 let replay=false,entry,initial;
 const history=[];
 function anim(ms,fn){
  if(replay){fn(1,1);return Promise.resolve();}
  const token=generation;
  if(!active)return Promise.reject(cancelled);
  return new Promise((resolve,reject)=>{
   let raf,start;
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)ms=Math.min(ms,110);
   const abort=()=>{cancelAnimationFrame(raf);motions.delete(abort);reject(cancelled);};
   function tick(now){
    if(token!==generation)return abort();
    start??=now;
    const t=Math.min(1,(now-start)/Math.max(1,ms));
    try{fn(t*t*(3-2*t),t);submit();}
    catch(error){motions.delete(abort);reject(error);return;}
    if(t<1)raf=requestAnimationFrame(tick);
    else{motions.delete(abort);resolve();}
   }
   motions.add(abort);
   raf=requestAnimationFrame(tick);
  });
 }
 const motions=new Set();
 // Separate moving joints can share a frame (e.g. hood, cart and camera).
 let pending=false;
 function submit(){
  if(pending)return;
  pending=true;
  const token=generation;
  requestAnimationFrame(()=>{pending=false;if(token===generation)host.draw();});
 }
 const vec=()=>new T.Vector3();
 const center=o=>o.isVector3?o.clone():new T.Box3().setFromObject(o).getCenter(vec());
 function fit(){
  if(!frame||!active)return false;
  const w=scene.clientWidth,h=scene.clientHeight,aspect=w/Math.max(h,1);
  const a=frame.angle,e=frame.elevation;
  // Reserve the bottom strip for the real tools without moving the orbit pivot.
  const strip=Math.min(98,.18*Math.min(w,h)) + Math.min(20,.025*h);
  const height=Math.max(frame.span/Math.max(.15,aspect),frame.span/(1-.90*strip/h));
  camera.zoom=1;
  host.room.frame(camera,{target:frame.target,angle:a,elevation:e,h:height,aspect,depth:.05});
  const up=vec().setFromMatrixColumn(camera.matrixWorld,1);
  camera.position.addScaledVector(up,-height*strip*.33/h);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  controls.projectMarks();
  return true;
 }
 async function focus(target,offset,span,options={}){
  const to=center(target),delta=vec().fromArray(offset).normalize();
  const aim=camera.userData.aim?.clone()||vec(),dir=camera.position.clone().sub(aim);
  const start=frame||{target:aim,angle:Math.atan2(dir.z,-dir.x),elevation:Math.asin(dir.y/dir.length()),
   span:2*dir.length()*Math.tan(camera.fov*Math.PI/360)/camera.zoom*Math.min(1,camera.aspect)};
  // Keep the inspection angle while it still faces the work. The wheel
  // picker is deliberately unrestricted: its angle selects the axle side.
  const angle=Math.atan2(delta.z,-delta.x),elevation=Math.asin(delta.y);
  const {side,free}=options;
  const manual=orbit&&(free||(side
   ? -Math.cos(orbit.angle)*side>.68&&Math.abs(orbit.elevation-elevation)<.32
   : Math.cos(orbit.angle-angle)>.985&&Math.abs(orbit.elevation-elevation)<.14));
  const turn=(manual?orbit.angle:angle)-start.angle;
  const da=Math.atan2(Math.sin(turn),Math.cos(turn));
  const de=(manual?orbit.elevation:elevation)-start.elevation;
  if(frame&&Math.abs(da)+Math.abs(de)+Math.abs(start.span-span)+start.target.distanceTo(to)<.0001){
   Object.assign(frame,{offset,options,inspected:false});
   return;
  }
  await anim(620,p=>{
   frame={offset,options,target:start.target.clone().lerp(to,p),angle:start.angle+da*p,elevation:start.elevation+de*p,span:start.span+(span-start.span)*p};
   fit();
  });
 }
 function rotate(dx,dy){
  if(!frame)return;
  frame.angle+=2*Math.PI*dx/Math.max(300,scene.clientWidth);
  frame.elevation=T.MathUtils.clamp(frame.elevation+dy*.008,.025,1.45);
  frame.inspected=true;
  orbit={angle:frame.angle,elevation:frame.elevation};
  fit();host.draw(false);
 }
 const ctx={...host,load,model,ready:id=>templates.has(id),dispose,anim,focus,active:()=>!!active,
  sound:(...args)=>{if(!replay)host.sound(...args);},
  draw:(...args)=>{if(!replay)host.draw(...args);},
  serviced:(...args)=>{if(!replay)host.serviced(...args);},
  lights:on=>{if(!replay)host.lights(on);},
  commit:patch=>host.commit(patch,replay),
  hit:o=>{if(!replay)controls.flash(o);},close:()=>host.leave(),legacyWheels:()=>host.leave('legacy'),cargo:()=>host.leave('cargo')};
 const controls=makeControls(ctx,rotate,perform,()=>act(undo));
 const fitted=state.extra.flatMap(id=>permanent[extras[id]]||[]);
 const custom=Object.values(state.wheels).some(type=>type==='pajero-mt'||type==='pajero-road');
 await load(...new Set(['F00','W20','W40',...custom?['W00','W10']:[],...fitted]));
 if(!host.current()){destroy();return null;}
 ctx.base=prepareBase(T,car);
 if(ctx.base.stockTyre)shared.add(ctx.base.stockTyre);
 for(const [name,create] of Object.entries(factories))stations[name]=create({...ctx,active:()=>active===name});
 function sync(){
  for(const [name,station] of Object.entries(stations))if(active!==name)station.sync();
 }
 // Keep input choices, not meshes. Rebuild transient tools and individual
 // fasteners from the same station entry without rendering intermediate poses.
 const snapshot=()=>structuredClone({service:state.service,wheels:state.wheels,extra:state.extra});
 function restore(saved){
  const service={};
  for(const key of new Set([...Object.keys(state.service),...Object.keys(saved.service)]))
   if(state.service[key]!==saved.service[key])service[key]=saved.service[key]??null;
  const extras=JSON.stringify(saved.extra)!==JSON.stringify(state.extra);
  if(extras||Object.keys(service).length||JSON.stringify(saved.wheels)!==JSON.stringify(state.wheels)){
   host.commit({service,wheels:saved.wheels,...extras?{remove:state.extra,add:saved.extra}:{}},true);
   if('cargoL' in service||'cargoR' in service)host.refreshCargo();
  }
 }
 function applyChoice(action,index){
  if(index<0)return action.run();
  const targets=[action.target].flat().filter(Boolean);
  if(!targets[index])throw Error('Missing target '+action.id);
  return action.individual(targets[index]);
 }
 function perform(action,index=-1,preview){
  return act(async()=>{
   const step={id:action.id,index,preview,orbit,frame:frame&&{...frame}};
   const token=generation;
   await applyChoice(action,index);
   if(token===generation)history.push(step);
  });
 }
 async function undo(){
  if(!history.length)return;
  const station=stations[active],before=snapshot(),last=history.pop();
  replay=true;
  try{
   station.exit();
   if(active==='wheel'&&host.lift())await ctx.lower();
   restore(initial);
   frame=orbit=null;
   await station.enter(entry);
   for(const step of history){
    const action=station.actions().find(a=>a.id===step.id);
    if(!action)throw Error('Missing action '+step.id);
    orbit=step.orbit;frame=step.frame;fit();
    if(step.preview)action.drag(...step.preview);
    await applyChoice(action,step.index);
   }
   orbit=last.orbit;frame=last.frame;fit();
   if(JSON.stringify(before)!==JSON.stringify(snapshot()))host.commit({});
  }catch(error){
   restore(before);throw error;
  }finally{replay=false;}
 }
 async function act(fn){
  if(!active||busy)return;
  const token=generation;
  busy=true;
  controls.lock(true);host.busy(true);
  try{
   if(frame?.inspected){
    await focus(frame.target,frame.offset,frame.span,frame.options);
    if(token!==generation)return;
   }
   await fn();
   if(token!==generation)return;
   controls.render(active,stations[active].actions(),stations[active].title?.(),history.length>0);
   host.draw();
  }catch(error){
   if(error!==cancelled&&token===generation){
    console.error('Pajero workshop',active,error);
    host.leave('error');
   }
  }finally{
   if(token===generation){
    busy=false;controls.lock(false);host.busy(false);
   }
  }
 }
 async function enter(name,option={}){
  if(active||destroyed||!Object.hasOwn(stations,name))return;
  active=name;orbit=null;entry=option;initial=snapshot();history.length=0;
  const token=++generation;
  controls.mount(name);
  await act(async()=>{
   await load(...kits[name]);
   if(token!==generation)throw cancelled;
   entered=true;
   await stations[name].enter(option);
  });
 }
 function exit(){
  if(!active)return;
  const station=stations[active];
  history.length=0;entry=initial=null;
  generation++;active=null;frame=null;busy=false;
  for(const abort of motions)abort();
  controls.reset();
  if(entered)station.exit();
  entered=false;
  host.restore();
  sync();
 }
 function destroy(){
  if(active)exit();
  destroyed=true;
  for(const station of Object.values(stations))station.destroy?.();
  for(const o of templates.values())host.dispose(o);
  templates.clear();
 }
 function direct(object){
  if(!object)return;
  for(const k of ['roof','cabin','bumper'])if(stations[k].contains?.(object))return k;
 }
 return {enter,exit,destroy,fit,sync,direct,extra:t=>extras[t],base:ctx.base,
  get active(){return active;},
  fitTravelCabin:car=>stations.cabin.fitTravelCabin(car),
  makeWheel:(type,rim,side)=>makeWheel(ctx,type,rim,side),
  rideChanged:()=>stations.wheel.rideChanged?.(),travel:on=>stations.cabin.travel?.(on),
  down:controls.down,move:controls.move,up:controls.up,cancel:controls.cancel};
}
