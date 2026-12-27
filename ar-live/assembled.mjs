import * as T from '../assets/three/three.module.js';

function inTree(o,root){for(;o;o=o.parent)if(o===root)return true;return false;}
function visible(o,root){for(;o;o=o.parent){if(!o.visible)return false;if(o===root)return true;}return false;}
export function visibleBounds(root,omit=null){
 const out=new T.Box3();root.updateWorldMatrix(true,true);
 root.traverseVisible(o=>{
  if((omit&&inTree(o,omit))||!o.isMesh||o.userData.sprayOverlay||o.userData.sticker!==undefined)return;
  // Actual geometry only; no invisible original wheels or in-garage helper shadows.
  if(o.isInstancedMesh||o.isSkinnedMesh){o.computeBoundingBox();if(o.boundingBox)out.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld));}
  else {if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox)out.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}
 });
 return out;
}
export function cloneAssembled({car,wheelGroups,wheelMeta,parts=[],paintMaterials=[],lampDefinitions=[],lampTextures=new Map(),paintColors=[],exclude=[],trailer=null}){
 const nodes=new Map(),materials=new Map(),owned=new Set(),skeletons=new Set(),excluded=new Set(exclude);
 function release(){for(const m of owned)m.dispose();for(const s of skeletons)s.dispose();}
 try{
 const cloneMaterial=m=>{
  if(!m)return m;if(materials.has(m))return materials.get(m);
  const c=m.clone(); // retain private texture references in the same document, never serialize
  c.onBeforeCompile=m.onBeforeCompile;
  c.customProgramCacheKey=m.customProgramCacheKey;
  // MeshStandardMaterial.clone intentionally omits custom shader hooks; preserve spray.
  materials.set(m,c);owned.add(c);return c;
 };
 function clone(o){
  if(excluded.has(o))return null;
  const n=o.clone(false);nodes.set(o,n);
  if(o.isMesh)n.material=Array.isArray(o.material)?o.material.map(cloneMaterial):cloneMaterial(o.material);
  for(const c of o.children){const p=clone(c);if(p)n.add(p);}
  return n;
 }
 const sourceClone=clone(car);
 for(const [old,n] of nodes)if(old.isSkinnedMesh){
  const bones=old.skeleton.bones.map(b=>nodes.get(b));
  if(bones.some(b=>!b))throw Error('Неполный скелет модели');
  const s=new T.Skeleton(bones,old.skeleton.boneInverses.map(m=>m.clone()));skeletons.add(s);n.bind(s,old.bindMatrix);
 }
 // The attached trailer must not shrink or re-center the car. Its drawbar
 // remains coupled and the whole combination is still grounded on the floor.
 const tow=trailer&&nodes.get(trailer),bounds=visibleBounds(sourceClone,tow),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 const scale=.2/Math.max(size.x,size.z);
 if(!Number.isFinite(scale)||scale<=0||bounds.isEmpty())throw Error('Не удалось определить размер машины');
 const model=new T.Group();model.name='AR_Current_Car';model.scale.setScalar(scale);model.add(sourceClone);
 sourceClone.position.sub(new T.Vector3(center.x,bounds.min.y,center.z));model.updateMatrixWorld(true);
 const wheels=[];
 for(const axis of ['front','rear'])for(const [i,src] of (wheelGroups?.[axis]||[]).entries()){
  const o=nodes.get(src),meta=wheelMeta?.[axis]?.[i];
  if(o&&visible(o,model)&&meta){
   const b=visibleBounds(o),d=b.getSize(new T.Vector3());
   let radius=(d.y+d.z)/4;
   if(Number.isFinite(meta.currentR)&&meta.currentR>0)radius=meta.currentR*scale;
   wheels.push({o,axis,radius});
  }
 }
 let towRecord=null;
 if(tow&&visible(tow,model)&&tow.userData.towAxle){
  const a=tow.userData.towAxle;
  const hitch=tow.localToWorld(new T.Vector3(0,-.045,-.49));
  const axle=tow.localToWorld(new T.Vector3(0,a.y,a.z));
  const towWheels=[];
  for(const w of tow.children)if(w.name==='Trailer road wheel'&&visible(w,model)){
   const b=visibleBounds(w),p=w.getWorldPosition(new T.Vector3()),d=b.getSize(new T.Vector3());
   towWheels.push({o:w,p,radius:a.r*tow.getWorldScale(new T.Vector3()).z});
  }
  // Legacy drawbar is mounted on the car, not allowed to swing with the trailer.
  const drawbar=tow.getObjectByName('Fixed workshop drawbar');
  if(drawbar)sourceClone.attach(drawbar);
  if(towWheels.length===2)towRecord={o:tow,hitch,axle,wheels:towWheels,bounds:visibleBounds(tow)};
 }
 const bodyBounds=visibleBounds(model,tow);
 const moves=[];
 for(const p of parts){
  const o=nodes.get(p.node);if(!o||!visible(o,model)||!p.pose)continue;
  moves.push({o,kind:p.kind,pose:p.pose,amount:0,target:0});
 }
 const paint=[...new Set(paintMaterials.map(m=>materials.get(m)).filter(Boolean))];
 // Textured body paint already baked by garage. Do not promise live recolor on a mixed texture.
 const paintable=paint.length>0&&paint.every(m=>!m.map);
 const lamps=new Map(),lampNodes=new Set();
 for(const [old,n] of nodes){if(!old.isMesh||!visible(n,model))continue;
  const originals=Array.isArray(old.material)?old.material:[old.material];
  for(const m of originals){
   const def=lampDefinitions.find(d=>d.material===m.name&&(!d.object||old.name.includes(d.object)||old.parent?.name.includes(d.object)));
   const mask=def?.mask&&lampTextures.get(def.mask);
   if(!(old.userData.lightLens||def&&(!def.mask||mask)))continue;
   const cm=materials.get(m);if(!cm?.emissive)continue;
   lamps.set(cm,{color:m.emissive.clone(),intensity:m.emissiveIntensity,map:m.emissiveMap,mask:mask||null});
   lampNodes.add(n);
  }
 }
 const raycaster=new T.Raycaster();let lights=false,colorIndex=-1;
 const toggle=m=>{if(m)m.target=m.target?0:1;};
 function turnAllDoors(){const list=moves.filter(m=>m.kind==='door'),open=list.some(m=>!m.target);for(const m of list)m.target=open?1:0;}
 function recolor(){if(!paintable||!paintColors.length)return;colorIndex=(colorIndex+1)%paintColors.length;for(const m of paint)m.color.set(paintColors[colorIndex]);}
 function headlights(){lights=!lights;for(const [m,r] of lamps){m.emissive.copy(r.color);m.emissiveIntensity=r.intensity;m.emissiveMap=r.map;
  if(lights){m.emissive.set(0xffedb5);m.emissiveIntensity=4;m.emissiveMap=r.mask;}
  m.needsUpdate=true;
 }}
 function update(dt){const step=1-Math.exp(-12*Math.max(0,Math.min(dt,.1)));for(const m of moves){m.amount+=(m.target-m.amount)*step;if(Math.abs(m.target-m.amount)<.001)m.amount=m.target;const p=m.pose(m.amount);m.o.position.copy(p.p);m.o.quaternion.copy(p.q);}}
 function closeAll(){for(const m of moves)m.target=0;}
 function closed(){return moves.every(m=>!m.target&&m.amount<.012);}
 function tapRay(origin,direction){
  model.updateWorldMatrix(true,true);raycaster.set(origin,direction);
  const hit=raycaster.intersectObject(model,true).find(h=>visible(h.object,model)&&!h.object.userData.sprayOverlay&&h.object.userData.sticker===undefined);
  if(!hit)return null;const o=hit.object;
  const move=moves.find(m=>inTree(o,m.o));if(move){toggle(move);return move.kind;}
  if(lampNodes.has(o)){headlights();return 'lights';}
  if(paintable&&(Array.isArray(o.material)?o.material:[o.material]).some(m=>paint.includes(m))){recolor();return 'paint';}
  return null;
 }
 return {model,wheels,tow:towRecord,bodyBounds,moves,nodes,scale,mechanics:{closeAll,closed,update,tapRay,turnAllDoors,toggleHood:()=>toggle(moves.find(m=>m.kind==='hood')),recolor,headlights,capabilities:{doors:moves.some(m=>m.kind==='door'),hood:moves.some(m=>m.kind==='hood'),paint:paintable,lights:lamps.size>0}},dispose(){release();model.removeFromParent();}};
 }catch(error){release();throw error;}
}
