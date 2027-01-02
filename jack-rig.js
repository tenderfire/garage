// Four synchronized, grounded chassis pads. Each lift stands directly below its
// contact; nothing swings through the tyres. Positions are in vehicle-local metres.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const blocked=/glass|window|tyre|tire|wheel|(?:^|[_ -])rim(?:[_ -]|$)|lamp|seat|door|decal|sticker|mirror|steering|spring|shock|strut|suspension|interior|brake|exhaust/i;
function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
function inWheel(o,wheels){for(let p=o;p;p=p.parent)if(wheels.has(p))return true;return false;}
// Three published Pajero IV versions share the same measured chassis geometry.
// The old dummy Service_Jack markers are over holes/trim, and must not be used.
// Each point is on a steel underbody surface, with a validated ~0.10 m pad radius.
const pajeroFrameIDs=new Set(['pajero-iv-studio','pajero-iv-2011-original','pajero-iv-2011-remastered','pajero-iv-adapted']);
export const hasVettedPajeroFrame=name=>pajeroFrameIDs.has(name);
export function vettedPajeroFrameContacts(T,car,name){
 if(!hasVettedPajeroFrame(name))return null;
 car.updateWorldMatrix(true,true);
 const adapted=name==='pajero-iv-adapted';
 // Adapted's authored lower-body mesh includes the flat protective chassis panel.
 // It masks the separate steel subframe; support its actual exposed underside,
 // never pass through that mesh towards a buried frame rail (or the old sill).
 const points=adapted?[[-.36,-.63],[.44,-.63],[-.36,.63],[.44,.63]]:[[-.27,-.75],[.37,-.715],[-.27,.715],[.27,.715]];
 const ray=new T.Raycaster(),meshes=[];
 car.traverse(o=>{if(!o.isMesh||!visible(o))return;const b=new T.Box3().setFromObject(o);if(b.min.y<car.position.y+.70)meshes.push({o,b});});
 const frame=/^Service_Underbody_Detail_underbody_(?:frame_charcoal|dark_steel|brushed_steel)$/;
 const probe=(x,z)=>{
  const p=car.localToWorld(new T.Vector3(x,-.10,z));p.y=Math.min(p.y,-.10);ray.set(p,new T.Vector3(0,1,0));ray.far=Math.max(0,car.position.y)+1.05;
  const objs=meshes.filter(q=>p.x>=q.b.min.x-.001&&p.x<=q.b.max.x+.001&&p.z>=q.b.min.z-.001&&p.z<=q.b.max.z+.001).map(q=>q.o);
  const materials=new Map();for(const o of objs)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!materials.has(m)){materials.set(m,m.side);m.side=T.DoubleSide;}
  let h;try{h=ray.intersectObjects(objs,false)[0];}finally{for(const [m,s] of materials)m.side=s;}
  return h&&(adapted?h.object.name==='Pajero_Body_Plastic_Trim':frame.test(h.object.name))?car.worldToLocal(h.point.clone()).y:null;
 };
 const pads=[];
 for(const [x,z] of points){
  let min=Infinity,max=-Infinity;
  for(const r of [0,.05,.105])for(let i=0;i<(r===0?1:16);i++){
   const a=i*Math.PI/8,y=probe(x+r*Math.cos(a),z+r*Math.sin(a));
   // Fail closed if a wheel, exhaust, engine, unvetted trim or open shell lies in the pad.
   if(y===null||y<.15||y>.65)return null;
   min=Math.min(min,y);max=Math.max(max,y);
  }
  // Include the exact four corners of the rectangular 0.143 x 0.136 m contact pad.
  for(const dx of [-.22*.65/2,.22*.65/2])for(const dz of [-.20*.68/2,.20*.68/2]){const y=probe(x+dx,z+dz);if(y===null)return null;min=Math.min(min,y);max=Math.max(max,y);}
  if(max-min>.006)return null;
  // The perimeter check extends beyond the contact patch. On the curved
  // rear panel of Garage IV its lowest point is outside the rubber pad.
  // Stop when the actual pad touches, keeping the wider clearance check.
  let height=min;
  if(adapted){
   height=Infinity;
   for(const i of [-1,0,1])for(const j of [-1,-.75,-.5,-.25,0,.25,.5,.75,1]){
    const y=probe(x+i*.22*.65/2,z+j*.20*.68/2);
    if(y===null||y<min-.001||y>max+.001)return null;
    height=Math.min(height,y);
   }
  }
  pads.push(new T.Vector3(x,height,z));
 }
 pads.frameVetted=true;
 return pads;
}
export function chassisJackPlan(T,car,box,wheelGroups,wheelMeta,preferred,name){
 car.updateWorldMatrix(true,true);
 const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),wheels=new Set(Object.values(wheelGroups).flat()),ws=Object.values(wheelMeta).flat();
 if(ws.length<2)return null;
 const ray=new T.Raycaster(),meshes=[];
 car.traverse(m=>{if(!m.isMesh||!visible(m)||inWheel(m,wheels)||blocked.test(m.name+' '+(m.material?.name||'')))return;
  const bb=new T.Box3().setFromObject(m);if(bb.max.y>=car.position.y-.03&&bb.min.y<car.position.y+size.y*.55)meshes.push({m,bb});
 });
 const zs=ws.map(w=>w.pos.z),minZ=Math.min(...zs),maxZ=Math.max(...zs),span=maxZ-minZ;
 if(span<.15)return null;
 const mx=(maxZ+minZ)/2;
 // Protect the entire wheel footprint, including the biggest supported tyre.
 const safe=(x,z,halfX,halfZ)=>ws.every(w=>{
  const cx=w.currentX??w.pos.x,width=Math.max(w.width,w.currentWidth??0)*1.06;
  const r=Math.max(w.currentR??0,w.r*1.37);
  return Math.abs(cx-x)>width*.5+halfX+.035 || Math.abs(w.pos.z-z)>r+halfZ+.035;
 });
 const rayAt=(x,z)=>{const world=car.localToWorld(new T.Vector3(x,-.075,z));world.y=Math.min(-.075,world.y);ray.set(world,new T.Vector3(0,1,0));ray.far=size.y*.63+Math.max(0,car.position.y)+.10;
 const objs=meshes.filter(q=>world.x>=q.bb.min.x-.001&&world.x<=q.bb.max.x+.001&&world.z>=q.bb.min.z-.001&&world.z<=q.bb.max.z+.001).map(q=>q.m);
 const mats=new Map();for(const o of objs)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!mats.has(m)){mats.set(m,m.side);m.side=T.DoubleSide;}let h;try{h=ray.intersectObjects(objs,false)[0];}finally{for(const [m,s] of mats)m.side=s;}if(!h)return null;const p=car.worldToLocal(h.point.clone());return p.y>=.025&&p.y<=size.y*.52?p:null;};
 const pads=[];
 const baseW=clamp(size.x*.12,.12,.30),baseD=clamp(size.z*.045,.13,.28);
 if(hasVettedPajeroFrame(name)||preferred?.frameVetted){
  const contacts=hasVettedPajeroFrame(name)?vettedPajeroFrameContacts(T,car,name):preferred;
  const w=.22,d=.20;
  if(!contacts||contacts.length!==4||!contacts.every(p=>safe(p.x,p.z,w/2,d/2)))return null;
  return {pads:contacts,baseW:w,baseD:d,clear:(x,z)=>safe(x,z,w/2,d/2)};
 }
 for(const end of [-1,1])for(const side of [-1,1]){
  const target=mx+end*span*.32,nominalX=center.x+side*size.x*.26,own=preferred?.filter(p=>Math.sign(p.x-center.x)===side&&Math.sign(p.z-mx)===end);
  const choices=[];
  for(const z of [target,...(own||[]).map(p=>p.z),...Array.from({length:12},(_,i)=>mx+end*span*(.055+i*.045))])
   for(const x of [nominalX,...(own||[]).map(p=>p.x),...Array.from({length:9},(_,i)=>center.x+side*size.x*(.055+i*.045))]){
    if(!safe(x,z,baseW/2,baseD/2))continue;
    const near=own?.length?Math.min(...own.map(q=>Math.hypot(q.x-x,q.z-z))):0;
    const score=Math.abs(z-target)/span+Math.abs(x-nominalX)/size.x+.12*near/size.x;
    choices.push({x,z,score});
   }
  choices.sort((a,b)=>a.score-b.score);
  let p=null;for(const q of choices){p=rayAt(q.x,q.z);if(p)break;}
  if(!p)return null;
  pads.push(p);
 }
 return {pads,baseW,baseD,clear:(x,z)=>safe(x,z,baseW/2,baseD/2)};
}
function boxMesh(T,g,w,h,d,color,x,y,z,metal=.25){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,metalness:metal,roughness:.48}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function tube(T,g,r,h,color,x,y,z){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,20),new T.MeshStandardMaterial({color,metalness:.66,roughness:.34}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
export function makeChassisJacks(T,plan,{professional=false}={}){
 const group=new T.Group();group.name='Synchronized underframe lifts';
 const {pads,baseW:w,baseD:d}=plan,near=pads.filter(p=>p.x<0).sort((a,b)=>b.z-a.z)[0]||pads[0];
 group.position.set(near.x,0,near.z);
 const units=pads.map((p,i)=>{
  const g=new T.Group();g.name='Chassis pad '+i;g.position.set(p.x-near.x,0,p.z-near.z);group.add(g);
  const y0=Math.min(.035,p.y*.24),plateH=y0*.42,r=Math.min(w,d)*.27;
  const color=professional?0x477889:0xe1a52d;
  boxMesh(T,g,w,plateH,d,color,0,plateH/2,0);
  for(const x of [-w*.39,w*.39])boxMesh(T,g,w*.13,plateH*.7,d*.92,0x37444b,x,plateH*.95,0);
  for(const x of [-w*.35,w*.35])for(const z of [-d*.32,d*.32])tube(T,g,r*.15,plateH*.6,0xb8c3c6,x,plateH*1.28,z);
  const stages=Array.from({length:4},(_,j)=>tube(T,g,r*(1-.14*j),1,j%2?0xa8b5b9:color,0,y0,0));
  const padH=Math.min(.02,p.y*.22),pad=boxMesh(T,g,w*.65,padH,d*.68,0x343b3b,0,y0,0);
  for(let j=-1;j<=1;j++)boxMesh(T,pad,w*.54,padH*.12,d*.11,0x57615c,0,padH*.43,j*d*.20,.1);
  return {p,g,y0,padH,stages,pad};
 });
 // Lockstep operation, low parked pad, body only moves after contact.
 // Long, low connecting rails make each side an intentional paired lift.
// A rail is admitted only when its whole route is outside every tyre envelope.
 const links=[];
 for(const [a,b] of [[0,2],[1,3]]){const p=pads[a],q=pads[b],L=Math.hypot(p.x-q.x,p.z-q.z);if(!plan.clear||Array.from({length:25},(_,i)=>i/24).some(f=>!plan.clear(p.x+(q.x-p.x)*f,p.z+(q.z-p.z)*f)))continue;
  const beam=boxMesh(T,group,w*.48,.018,L,professional?0x477889:0xe1a52d,(p.x+q.x)/2-near.x,.009,(p.z+q.z)/2-near.z);beam.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);links.push(beam);
 }
 const controller={group,contacts:pads,units,links,pose(swing=1,lift=0,ride=0,contact=1){
  for(const u of units){const target=u.p.y+ride+lift,low=Math.min(target*.72,Math.max(u.y0*1.5,.035)),top=low+(target-low)*contact;
   const a=u.y0,b=Math.max(a+.001,top-u.padH);
   for(let j=0;j<4;j++){const lo=a+(b-a)*j/4,hi=a+(b-a)*(j+1.28)/4;const stage=u.stages[j];stage.position.y=(lo+Math.min(b,hi))/2;stage.scale.y=Math.max(.001,Math.min(b,hi)-lo);}
   u.pad.position.y=top-u.padH/2;
  }
  group.updateWorldMatrix(true,true);
 },dispose(){group.removeFromParent();group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}};
 controller.pose(1,0,0,0);return controller;
}
