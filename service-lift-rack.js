import {tuneCoil,tuneDamper,makeMeasuredLeaf} from './model-suspension.js?v=44-open-models';
// Physical parts inventory for a lifted vehicle. Each selectable part has one scene object.
export function suspensionChoices(part){return part.kind==='air'?['stock','air-heavy']:part.kind==='leaf'||part.kind==='coil'||(part.profile==='reinforced-coil'||part.profile==='reinforced-damper')?['stock','reinforced']:['stock','lifted'];}
const M=(T,c)=>new T.MeshStandardMaterial({color:c,metalness:.45,roughness:.48});
function mesh(T,group,g,c,x=0,y=0,z=0){const m=new T.Mesh(g,M(T,c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;group.add(m);return m;}
export function suspensionSample(T,part,variant){const g=part.node.clone(true);g.getObjectByName('Additional reinforced leaf')?.removeFromParent();g.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.userData.liftStockColour!==undefined)m.color?.setHex(m.userData.liftStockColour);}});g.position.set(0,0,0);g.quaternion.identity();g.scale.setScalar(1);modify(T,g,part.kind,variant,part.profile);return g;}
function modify(T,g,kind,variant,profile){if(kind==='air'){setAirVariant(g,variant);return;}if(kind==='leaf'&&g.userData.vinishLeaf){if(variant==='reinforced')addVinishReinforcedLeaf(T,g);return;}if(profile==='reinforced-coil'){tuneCoil(T,g,variant);return;}if(profile==='reinforced-damper'){tuneDamper(T,g,variant);return;}if((profile==='uaz-leaf'||profile==='hilux-leaf')&&variant==='reinforced'){const leaf=makeMeasuredLeaf(T,g,profile);if(leaf)g.add(leaf);return;}const b=new T.Box3().setFromObject(g),sz=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());if(variant==='lifted'){g.scale.y=1.13;g.position.y+=b.max.y*(1-1.13);g.traverse(o=>{if(o.isMesh&&/spring_graphite/i.test(o.name))o.material.color?.set(0xd1a33f);});}
 else if(variant==='reservoir'&&kind==='strut'){const a=new T.Group();a.name='Auxiliary damper reservoir';const side=c.x>=0?1:-1;const x=b.max.x+.038,y=c.y+.04,z=c.z;mesh(T,a,new T.CylinderGeometry(.032,.032,.14,20),0x637b8c,x,y,z);for(const d of [-.072,.072])mesh(T,a,new T.CylinderGeometry(.034,.034,.018,20),0x3e484b,x,y+d,z);const path=new T.CatmullRomCurve3([new T.Vector3(x,y+.07,z),new T.Vector3(x+.015,y+.11,z),new T.Vector3(x-.045,y+.13,z),new T.Vector3(c.x,y+.12,z)]);mesh(T,a,new T.TubeGeometry(path,24,.009,8,false),0x262b2c);g.add(a);}
 else if(variant==='reinforced'&&kind==='leaf'){const leaf=new T.Group();leaf.name='Additional reinforced leaf';const L=sz.z*.72,pts=[];for(let i=0;i<=40;i++){const z=(i/40-.5)*L;pts.push(new T.Vector3(c.x,b.min.y-.019+.13*Math.pow(z/(L*.5),2),c.z+z));}mesh(T,leaf,new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,.024,8,false),0x626e71);g.add(leaf);}
}
export function makeWheelServiceRack(T,{parts,wheels,side,position,diameter,focus=null}){const group=new T.Group();group.name='Physical lift parts rack';group.position.copy(position);const tools=new Map(),add=(k,o,x,y,z)=>{let b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3());o.position.add(new T.Vector3(x-c.x,y-b.min.y,z-c.z));o.userData.cartAction=k;o.userData.restPosition=o.position.toArray();o.userData.restQuaternion=o.quaternion.toArray();o.userData.restScale=1;group.add(o);tools.set(k,o);};// Reserve room for the largest size, including a one-tyre final page.
 const pitch=diameter+.12;
 for(const [k,o] of parts)if(o.userData.kind!=='leaf')o.rotation.set(0,0,0);const partSizes=parts.map(([k,o])=>new T.Box3().setFromObject(o).getSize(new T.Vector3()).z),W=Math.max(1.7,pitch*2,partSizes.reduce((a,b)=>a+b,0)+.28*(parts.length-1)),D=.64,top=parts.length?Math.max(1.0,diameter+.23):Math.max(.30,diameter*.42);
 for(const x of [-D*.5,D*.5])for(const z of [-W*.5,W*.5])mesh(T,group,new T.BoxGeometry(.06,top-.06,.06),0x547075,x,top*.5+.03,z);mesh(T,group,new T.BoxGeometry(D,.06,W+.12),0x547075,0,.10,0);if(parts.length)mesh(T,group,new T.BoxGeometry(D,.045,W+.12),0x36484b,0,top,0);else{for(const x of [-side*D*.5])mesh(T,group,new T.BoxGeometry(.045,.045,W+.10),0x547075,x,top,0);for(const z of [-W*.5,W*.5])mesh(T,group,new T.BoxGeometry(D,.045,.045),0x547075,0,top,z);}// Recessed castors, axle hubs, stamped shelves and a tubular push handle.
 // Keep dimensions within the original footprint: the aisle audit uses the
 // real rack bounds and reserves clearance for all stock tyre widths.
 const castors=[];let casterBase=0,casterTravel=0;
 for(const z of [-W*.5,W*.5])for(const x of [-D*.5,D*.5]){
  const fork=new T.Group(),axle=new T.Group();fork.position.set(x,.075,z);group.add(fork);fork.add(axle);
  const tire=mesh(T,axle,new T.CylinderGeometry(.075,.075,.05,20),0x292f31);tire.rotation.z=Math.PI/2;
  const metal=mesh(T,axle,new T.CylinderGeometry(.038,.038,.053,20),0x9daeb0);metal.rotation.z=Math.PI/2;
  for(const s of [-1,1])mesh(T,fork,new T.BoxGeometry(.013,.080,.075),0x56696d,s*.032,.035,0);
  castors.push(axle);
 }
 // Shelf panels are ribbed and visibly attached to the frame.
 for(const z of [-W*.32,0,W*.32])mesh(T,group,new T.BoxGeometry(D-.055,.018,.07),0x34494d,0,.07,z);
 const endZ=W*.5-.025,handleY=Math.max(.28,top-.10);
 // Compact push bar does not protrude into the parking lane.
 for(const x of [-D*.37,D*.37])mesh(T,group,new T.BoxGeometry(.032,.17,.034),0x728a8e,x,handleY-.052,endZ);
 mesh(T,group,new T.BoxGeometry(D*.74,.034,.036),0x263b40,0,handleY+.030,endZ);
 function stock(items){
  items.forEach(([key,wheel],i)=>add('wheel:'+key,wheel,0,.14,(i-(items.length-1)/2)*pitch));
 }
 stock(wheels);
 const partTotal=partSizes.reduce((a,b)=>a+b,0)+.28*(parts.length-1);let z=-partTotal/2;parts.forEach(([k,o],i)=>{const d=partSizes[i],zz=z+d/2;if(o.userData.kind!=='leaf')mesh(T,group,new T.CylinderGeometry(.085,.10,.045,20),0x526266,0,top+.045,zz);add('susp:'+k,o,0,top+(o.userData.kind==='leaf'?.024:.068),zz);z+=d+.28;});if(focus){const delta=focus.clone().sub(position),lamp=new T.Group();lamp.name='Portable inspection lamp';lamp.position.set(-side*.29,.83,Math.sign(delta.z)*(W*.5-.09));group.add(lamp);mesh(T,lamp,new T.BoxGeometry(.13,.13,.18),0x495f61);mesh(T,lamp,new T.BoxGeometry(.025,.10,.15),0xffe6b4,-side*.074,0,0);const light=new T.SpotLight(0xffe6c6,9,3.8,.52,.65,1.35);light.position.copy(lamp.position);const aim=new T.Object3D();aim.position.copy(delta);group.add(light,aim);light.target=aim;}return{group,tools,stock,kind:'wheel-service',point(k,rest=false){const t=tools.get(k);return t?rest?group.localToWorld(new T.Vector3(...t.userData.restPosition)):t.getWorldPosition(new T.Vector3()):null},action(o){for(let p=o;p&&p!==group;p=p.parent)if(p.userData.cartAction)return p.userData.cartAction;return null;},beginRoll(){casterBase=casterTravel;},roll(distance){casterTravel=casterBase+distance;for(const axle of castors)axle.rotation.x=casterTravel/.075;},dispose(){group.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});group.removeFromParent();}};
}
// The rack enters and leaves along Z. Reserve a parallel, obstacle-free aisle
// using the real bounds (including the jack handle, lift posts and old tyre),
// rather than adding a fixed offset to the body width. All stock pages share
// this aisle, even the broadest tyre that may not be on the current page.
export function clearWheelRackAisle(T,{group,side,obstacles=[],futureOuter=0,stockWidth=0,clearance=.14}){
 const outward=side<0?-1:1;
 const box=new T.Box3().setFromObject(group);
 const insideReach=Math.max(outward*group.position.x-(outward<0?-box.max.x:box.min.x),stockWidth*.5);
 let edge=futureOuter;
 for(const object of obstacles){
  if(!object)continue;
  const b=object.isBox3?object:new T.Box3().setFromObject(object);
  if(!b.isEmpty())edge=Math.max(edge,outward<0?-b.min.x:b.max.x);
 }
 const next=outward*Math.max(outward*group.position.x,edge+insideReach+clearance),dx=next-group.position.x;
 group.position.x=next;
 // Keep the inspection light aimed at the exposed suspension after shifting
 // its trolley sideways in world space.
 group.traverse(o=>{if(o.isSpotLight&&o.target.parent===group)o.target.position.x-=dx;});
 group.updateWorldMatrix(true,true);
 return next;
}
// Real model pivots preserved. Extended struts grow downward from their upper seat.
export function applyPhysicalSuspension(T,part,variant){const n=part.node;if(!n.userData.physicalRest){n.userData.physicalRest={p:n.position.toArray(),s:n.scale.toArray()};const c=n.clone(true);c.position.set(0,0,0);c.quaternion.identity();c.scale.setScalar(1);const b=new T.Box3().setFromObject(c);n.userData.physicalBounds={min:b.min.toArray(),max:b.max.toArray()};}const r=n.userData.physicalRest;n.position.fromArray(r.p);n.scale.fromArray(r.s);const old=n.getObjectByName('Additional reinforced leaf');if(old){old.removeFromParent();old.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}const b=n.userData.physicalBounds;if(part.profile==='reinforced-coil'){tuneCoil(T,n,variant);n.updateMatrixWorld(true);return;}if(part.profile==='reinforced-damper'){tuneDamper(T,n,variant);n.updateMatrixWorld(true);return;}if((part.profile==='uaz-leaf'||part.profile==='hilux-leaf')&&variant==='reinforced'){const leaf=makeMeasuredLeaf(T,n,part.profile);if(leaf)n.add(leaf);n.updateMatrixWorld(true);return;}
 n.traverse(o=>{if(o.isMesh&&/spring_graphite/i.test(o.name)&&o.material.color){const m=o.material;if(m.userData.liftStockColour===undefined)m.userData.liftStockColour=m.userData.serviceOriginalColour?.getHex?.()??m.color.getHex();if(typeof variant!=='string'||!variant.startsWith('#'))m.color.set(variant==='lifted'?0xd1a33f:m.userData.liftStockColour);}});if(variant==='lifted'&&part.kind==='strut'){n.scale.y*=1.13;n.position.y+=b.max[1]*(r.s[1]-n.scale.y);}
 if(part.kind==='air'&&n.userData.vinishAir)setAirVariant(n,variant);
 if(variant==='reinforced'&&part.kind==='leaf'&&n.userData.vinishLeaf)addVinishReinforcedLeaf(T,n);
 else if(variant==='reinforced'&&part.kind==='leaf'){const leaf=new T.Group();leaf.name='Additional reinforced leaf';const L=(b.max[2]-b.min[2])*.72,cx=(b.max[0]+b.min[0])/2,cz=(b.max[2]+b.min[2])/2,pts=[];for(let i=0;i<=40;i++){const z=(i/40-.5)*L;pts.push(new T.Vector3(cx,b.min[1]-.019+.13*Math.pow(z/(L*.5),2),cz+z));}mesh(T,leaf,new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,.024,8,false),0x626e71);n.add(leaf);}
 n.updateMatrixWorld(true);
}
function setAirVariant(g,variant){const heavy=variant==='air-heavy';const a=g.getObjectByName('Air_Bellows_stock'),b=g.getObjectByName('Air_Bellows_heavy');if(a)a.visible=!heavy;if(b)b.visible=heavy;}
// Extra curved flat spring leaf fits the actual stock pack top, between its
// eyes. Unlike a generic coil or round tube, it follows measured source arch.
function addVinishReinforcedLeaf(T,g){const stock=g.children.find(o=>o.isMesh&&/^Vinish_Leaf_Pack/.test(o.name));if(!stock)return;const b=stock.geometry.boundingBox||new T.Box3().setFromBufferAttribute(stock.geometry.attributes.position),c=b.getCenter(new T.Vector3()),d=b.getSize(new T.Vector3()),length=d.z*.68,width=d.x*.78,thick=.014,positions=[],index=[];g.updateWorldMatrix(true,true);const under=g.userData.vinishLeafUnderslung===true,ray=new T.Raycaster(),down=new T.Vector3(0,under?1:-1,0).transformDirection(g.matrixWorld);for(let i=0;i<=24;i++){let z=c.z-length/2+length*i/24;ray.set(g.localToWorld(new T.Vector3(c.x,under?b.min.y-.06:b.max.y+.06,z)),down);const hit=ray.intersectObject(stock,false)[0];if(!hit)return;const y=g.worldToLocal(hit.point.clone()).y+(under?-.003-thick:.003);positions.push(c.x-width/2,y,z,c.x+width/2,y,z,c.x-width/2,y+thick,z,c.x+width/2,y+thick,z);if(i){let j=4*(i-1),k=4*i;index.push(j,k,j+1,j+1,k,k+1,j+2,j+3,k+2,j+3,k+3,k+2,j,j+2,k,j+2,k+2,k,j+1,k+1,j+3,j+3,k+1,k+3);}}let e=24*4;index.push(0,1,2,1,3,2,e,e+2,e+1,e+1,e+2,e+3);const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(index);geometry.computeVertexNormals();let leaf=new T.Group();leaf.name='Additional reinforced leaf';const m=mesh(T,leaf,geometry,0x829198);m.name='Auxiliary flat steel leaf';g.add(leaf);}
