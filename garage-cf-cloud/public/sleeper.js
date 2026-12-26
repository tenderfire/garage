// A removable camping platform designed for the measured cabin of the locally
// supplied Pajero IV; no proprietary model is bundled. Split the rear seatback
// from the already-loaded model at runtime, retaining its original geometry.
export function preparePajeroSleeper(T,car){
 const mesh=car.getObjectByName('Pajero_Body_Cabin_Charcoal'),hatch=car.getObjectByName('Rear_Door');if(!mesh?.isMesh||!mesh.geometry.index||!hatch)return null;
 const source=mesh.geometry,p=source.attributes.position,ix=source.index,parent=Array.from({length:p.count},(_,i)=>i),find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i},union=(i,j)=>{i=find(i);j=find(j);if(i!==j)parent[j]=i};
 const welded=new Map();for(let i=0;i<p.count;i++){let k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*10000)).join(':');if(welded.has(k))union(i,welded.get(k));else welded.set(k,i)}
 for(let i=0;i<ix.count;i+=3){union(ix.getX(i),ix.getX(i+1));union(ix.getX(i),ix.getX(i+2));}
 const boxes=new Map(),v=new T.Vector3();for(let i=0;i<p.count;i++){let key=find(i);if(!boxes.has(key))boxes.set(key,new T.Box3());boxes.get(key).expandByPoint(v.fromBufferAttribute(p,i));}
 const moving=new Set([...boxes].filter(([_,b])=>b.min.z>=-1.20&&b.max.z<=-.77&&b.min.y>=.80&&b.max.y<=1.56&&b.min.x>=-.61&&b.max.x<=.61).map(([k])=>k));
 if(moving.size!==6)return null; // exact author-model contract; don't fake a missing seat.
 const rest=[],back=[];for(let i=0;i<ix.count;i+=3){let a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);(moving.has(find(a))?back:rest).push(a,b,c);}
 if(back.length<1000||rest.length<1000)return null;
 function subset(indices){const ids=new Map(),ordered=[],newIX=[];for(let i of indices){if(!ids.has(i)){ids.set(i,ordered.length);ordered.push(i)}newIX.push(ids.get(i));}const g=new T.BufferGeometry();for(let [n,a] of Object.entries(source.attributes)){let arr=new Float32Array(ordered.length*a.itemSize);for(let i=0;i<ordered.length;i++)for(let j=0;j<a.itemSize;j++)arr[i*a.itemSize+j]=a.getComponent(ordered[i],j);g.setAttribute(n,new T.BufferAttribute(arr,a.itemSize));}g.setIndex(newIX);g.computeBoundingBox();g.computeBoundingSphere();return g;}
 const seat= new T.Mesh(subset(back),mesh.material.clone());seat.name='Folding original rear bench';const pivot=new T.Group();pivot.name='Rear bench hinge';pivot.position.set(0,.84,-.865);seat.position.copy(pivot.position).multiplyScalar(-1);mesh.add(pivot);pivot.add(seat);mesh.geometry=subset(rest);source.dispose();
 const closed=hatch.quaternion.clone(),open=closed.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-100*Math.PI/180));
 return {hatch,pivot,seat,fold(p){pivot.rotation.x=Math.PI*.5*p;},door(p){hatch.quaternion.copy(closed).slerp(open,p);},doorAmount(){return closed.angleTo(hatch.quaternion)/(100*Math.PI/180);}};
}
export function makeSleeper(T){
 const g=new T.Group();g.name='Expedition sleeping platform';g.userData.extra='sleeper';
 const core=new T.Group(),left=new T.Group(),right=new T.Group();core.name='Frame and center deck';left.name='Left wheel-arch pad';right.name='Right wheel-arch pad';g.add(core,left,right);
 const metal=new T.MeshStandardMaterial({color:0x263034,metalness:.70,roughness:.48}),foot=new T.MeshStandardMaterial({color:0x1d2121,roughness:.86}),fabric=new T.MeshStandardMaterial({color:0x303335,roughness:.92}),edge=new T.MeshStandardMaterial({color:0x151819,roughness:.91}),seam=new T.MeshStandardMaterial({color:0x515657,roughness:.92}),hardware=new T.MeshStandardMaterial({color:0x8d9594,metalness:.76,roughness:.44});
 const block=(parent,w,h,d,m,x,y,z)=>{let o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;};
 const panel=(parent,w,z1,z2,x=0)=>{
  let depth=z2-z1,zc=(z1+z2)/2,sh=new T.Shape(),r=.016,x0=-w/2,y0=-depth/2;sh.moveTo(x0+r,y0);sh.lineTo(w/2-r,y0);sh.quadraticCurveTo(w/2,y0,w/2,y0+r);sh.lineTo(w/2,depth/2-r);sh.quadraticCurveTo(w/2,depth/2,w/2-r,depth/2);sh.lineTo(x0+r,depth/2);sh.quadraticCurveTo(x0,depth/2,x0,depth/2-r);sh.lineTo(x0,y0+r);sh.quadraticCurveTo(x0,y0,x0+r,y0);
  let geom=new T.ExtrudeGeometry(sh,{depth:.031,bevelEnabled:true,bevelThickness:.006,bevelSize:.004,bevelSegments:2,steps:1,curveSegments:5});geom.rotateX(-Math.PI/2);let p=new T.Mesh(geom,fabric);p.position.set(x,1.083,zc);parent.add(p);
  block(parent,w-.008,.015,depth-.008,edge,x,1.080,zc);
  // Sparse fine seam along the perimeter, separate panels with tiny dark gaps.
  for(let q of [-1,1]){block(parent,w-.034,.0015,.002,seam,x,1.119,zc+q*(depth/2-.014));block(parent,.002,.0015,depth-.032,seam,x+q*(w/2-.013),1.119,zc);}
 };
 // A slim steel frame with open storage volume beneath — no bulky mattress.
 const yRail=1.054;for(let q of [-1,1])block(core,.030,.028,1.06,metal,q*.395,yRail,-1.29);
 for(let z of [-1.76,-1.27,-.82])block(core,.84,.028,.030,metal,0,yRail,z);
 for(let [z,floor] of [[-1.72,.631],[-1.28,.624]])for(let q of [-1,1]){
  const x=q*.384,h=yRail-.015-floor;block(core,.031,h,.031,metal,x,floor+h/2,z);block(core,.052,.012,.052,foot,x,floor+.008,z);
  // End bracket, screw cap and visible bracing against fore/aft sway.
  block(core,.055,.030,.052,metal,x,yRail-.018,z);let screw=new T.Mesh(new T.CylinderGeometry(.008,.008,.004,12),hardware);screw.rotation.z=Math.PI/2;screw.position.set(x+q*.029,yRail-.018,z);core.add(screw);
 }
 panel(core,.965,-1.84,-1.30);panel(core,.965,-1.292,-.78);panel(core,.965,-.772,-.208);
 for(let [part,q] of [[left,-1],[right,1]]){
  // Fitted detachable wings over the wheelhouse. Narrow enough to clear the
  // body trim; inserted separately to pass the real hinged rear aperture.
  panel(part,.106,-1.80,-1.30,q*.538);panel(part,.124,-1.292,-.78,q*.547);panel(part,.132,-.772,-.25,q*.551);
  block(part,.040,.026,.92,metal,q*.478,1.054,-1.31);
 }
 g.sleeperParts={core,left,right};return g;
}
export function poseSleeper(g,p){
 const {core,left,right}=g.sleeperParts,clamp=x=>Math.max(0,Math.min(1,x)),a=clamp(p/.65),b=clamp((p-.65)/.175),c=clamp((p-.825)/.175);
 core.visible=p>0;core.position.set(0,.055*Math.sin(Math.PI*a)+(1-a)*.06,-(1-a)*1.80);
 // Wings arrive along the center of the bed and shift outward only when fully inside.
 for(let [o,q,t] of [[left,-1,b],[right,1,c]]){o.visible=t>0;o.position.set(-q*.42*(1-clamp((t-.58)/.42)),(1-t)*.055,-(1-clamp(t/.58))*1.65);}
}
