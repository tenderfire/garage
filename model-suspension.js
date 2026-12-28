// Real, source-specific suspension assemblies. A stand-alone coil must not carry
// its separate shock/damper out of the vehicle. Leaf springs stay flat, with the
// supplemental leaf shaped to the original pack instead of an unrelated tube.
export function sourceSuspension(T,car,key,full,shock,spring){
 // Reinforced coil option uses the actual separate spring, leaving its damper and seats intact.
 if(full&&shock&&spring?.userData.garageReinforcedCoil===true)return {key,node:spring,kind:'coil',profile:'reinforced-coil'};

 // Classic camper source has actual telescoping cylinder and rod, not a coil.
 if(car.getObjectByName('Roof_Lid')&&car.getObjectByName('Awning_Bar')){
  const cylinder=car.getObjectByName('Link_'+key+'_1_Cylinder'),rod=car.getObjectByName('Link_'+key+'_1_Rod');
  if(!cylinder||!rod)return null;
  if(full)return {key,node:full,kind:'strut',profile:'reinforced-damper'};
  const g=new T.Group();g.name='Service_Suspension_'+key;g.position.copy(car.worldToLocal(cylinder.getWorldPosition(new T.Vector3())));car.add(g);g.updateWorldMatrix(true,true);g.attach(cylinder);g.attach(rod);g.updateWorldMatrix(true,true);return {key,node:g,kind:'strut',profile:'reinforced-damper'};
 }

 // Source Tesla damper and measured coil form a complete replaceable strut.
 if(full&&shock&&spring&&spring.getObjectByName("Tesla_Coil_spring_enamel_"+key))return {key,node:full,kind:"strut",profile:"reinforced-coil"};
 const uaz=car.getObjectByName('UAZ_Leaf_'+key);if(uaz&&car.getObjectByName('UAZ_Shock_'+key))return {key,node:uaz,kind:'leaf',profile:'uaz-leaf'};
 const niva=full?.getObjectByName('Service_Suspension_'+key+'_Coil_spring_enamel');if(niva&&car.getObjectByName('Niva_RearBench')){
  const g=new T.Group();g.name='Service_Coil_'+key;full.add(g);g.updateMatrixWorld(true);g.attach(niva);return {key,node:g,kind:'coil',profile:'reinforced-coil'};
 }
 const van=car.getObjectByName('Service_Door_SLIDE_R')&&car.getObjectByName('Body_Detail_garage_cargo_liner');
 if(van&&spring&&shock&&full&&key[0]==='R')return{key,node:spring,kind:'coil',profile:'reinforced-coil'};
 return null;
}
export function sourceProfile(T,car,key,kind){
 if(kind==='leaf'&&car.getObjectByName('Service_BedMount_FL'))return 'hilux-leaf';
 if(car.getObjectByName('Service_Door_SLIDE_R')&&car.getObjectByName('Body_Detail_garage_cargo_liner'))return 'reinforced-coil';
 return null;
}
// Wire gauge increases in the original mesh surface-normal direction, preserving
// diameter, spring axis and seat locations. No chassis-height change is claimed.
export function tuneCoil(T,g,variant){
 g.traverse(o=>{if(!o.isMesh||!/spring_graphite|coil_spring_enamel/i.test(o.name))return;const geo=o.geometry,n=geo.attributes.normal;let p=geo.attributes.position;if(!p||!n)return;if(/^Tesla_Coil/i.test(o.name)&&p.normalized){p=new T.Float32BufferAttribute(Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),3);geo.setAttribute('position',p);}
  if(!geo.userData.serviceStockPosition){geo.userData.serviceStockPosition=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat();geo.userData.serviceStockNormal=Array.from({length:n.count},(_,i)=>[n.getX(i),n.getY(i),n.getZ(i)]).flat();}
  const rest=geo.userData.serviceStockPosition,ns=geo.userData.serviceStockNormal,d=variant==='reinforced'?0.0015:0,scale=/^Tesla_Coil/i.test(o.name)?o.getWorldScale(new T.Vector3()):new T.Vector3(1,1,1);
  for(let i=0;i<p.count;i++)p.setXYZ(i,rest[3*i]+d*ns[3*i]/Math.max(.00001,Math.abs(scale.x)),rest[3*i+1]+d*ns[3*i+1]/Math.max(.00001,Math.abs(scale.y)),rest[3*i+2]+d*ns[3*i+2]/Math.max(.00001,Math.abs(scale.z)));p.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere();
  for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m?.color)continue;if(m.userData.liftStockColour===undefined)m.userData.liftStockColour=m.userData.serviceOriginalColour?.getHex?.()??m.color.getHex();m.color.set(typeof variant==='string'&&variant.startsWith('#')?variant:variant==='reinforced'?0xd1a33f:m.userData.liftStockColour);}
 });
}
// Sample lower envelope of actual leaf steel in the assembly's own local metres.
// This keeps the additional steel strip immediately under the pack with the same
// curvature, width and taper; its centre stays under the existing clamp.
export function makeMeasuredLeaf(T,g,profile){
 const mesh=(g.children.find(o=>o.isMesh&&/Suspension_leaf_steel|spring_graphite/i.test(o.name)));if(!mesh)return null;
 g.updateWorldMatrix(true,true);const p=mesh.geometry.attributes.position,pts=[];for(let i=0;i<p.count;i++)pts.push(g.worldToLocal(mesh.localToWorld(new T.Vector3().fromBufferAttribute(p,i))));
 const b=new T.Box3().setFromPoints(pts),cz=(b.min.z+b.max.z)*.5,cx=(b.min.x+b.max.x)*.5,half=(b.max.z-b.min.z)*.255,w=profile==='uaz-leaf'?.053:.080,th=.009;
 // Derive centre curvature from lower boundary of the actual steel. The narrow
 // zone rejects the wide U-clamp surface; the quadratic is capped against the
 // measured lower surface in each Z slice so that the added leaf cannot cross it.
 const samples=pts.filter(v=>Math.abs(v.x-cx)<w*.64&&Math.abs(v.z-cz)<=half*1.35);if(!samples.length)return null;
 const centerBand=samples.filter(v=>Math.abs(v.z-cz)<half*.18),minY=Math.min(...(centerBand.length?centerBand:samples).map(v=>v.y));
 const endBand=samples.filter(v=>Math.abs(Math.abs(v.z-cz)-half)<half*.20),endY=endBand.length?Math.min(...endBand.map(v=>v.y)):minY+.04;
 const rise=Math.max(.006,Math.min(.075,endY-minY)),vertices=[],indices=[],N=40;
 for(let i=0;i<=N;i++){const f=i/N*2-1,z=cz+f*half,near=samples.filter(v=>Math.abs(v.z-z)<Math.max(.018,half*.13));let y=minY+rise*f*f-.001;if(near.length)y=Math.min(y,Math.min(...near.map(v=>v.y))-.001);const hw=w*.5*(1-.12*Math.pow(Math.abs(f),6));vertices.push(cx-hw,y-th,z,cx+hw,y-th,z,cx+hw,y,z,cx-hw,y,z);if(i){let a=(i-1)*4,c=i*4;for(let k=0;k<4;k++){let l=(k+1)%4;indices.push(a+k,c+k,a+l,a+l,c+k,c+l);}}}
 indices.push(0,1,2,0,2,3,N*4,N*4+2,N*4+1,N*4,N*4+3,N*4+2);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();const leaf=new T.Group();leaf.name='Additional reinforced leaf';const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x626e71,metalness:.48,roughness:.5}));m.name='Measured flat reinforcement leaf';m.castShadow=m.receiveShadow=true;leaf.add(m);return leaf;
}

// Reinforced casing is a wider actual source barrel; local X/Z are transverse
// to the original piston axis. Stock eye/rod and pin positions remain unchanged.
export function tuneDamper(T,g,variant){
 g.traverse(o=>{if(!o.isMesh||o.material?.name!=='Cage'||!o.name.includes('Cylinder'))return;
  const geo=o.geometry;let p=geo.attributes.position;if(!p)return;if(p.normalized){p=new T.Float32BufferAttribute(Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),3);geo.setAttribute('position',p);}
  if(!geo.userData.damperStock){geo.computeBoundingBox();const c=geo.boundingBox.getCenter(new T.Vector3());geo.userData.damperStock={c:c.toArray(),p:Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat()};}
  const {c,p:rest}=geo.userData.damperStock,k=variant==='reinforced'?1.13:1;
  for(let i=0;i<p.count;i++)p.setXYZ(i,c[0]+(rest[3*i]-c[0])*k,rest[3*i+1],c[2]+(rest[3*i+2]-c[2])*k);p.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere();geo.computeVertexNormals();
  if(o.material.userData.liftStockColour===undefined)o.material.userData.liftStockColour=o.material.color.getHex();o.material.color.setHex(variant==='reinforced'?0xd1a33f:o.material.userData.liftStockColour);
 });
}
