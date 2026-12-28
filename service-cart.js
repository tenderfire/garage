import {serviceTool,freeServiceObject} from './service.js?v=50-transport';
const material=(T,c,metalness=.15,roughness=.55)=>new T.MeshStandardMaterial({color:c,metalness,roughness});
function mesh(T,g,geo,c,x,y,z,m=.15,r=.55){const o=new T.Mesh(geo,material(T,c,m,r));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
const box=(T,g,w,h,d,c,x,y,z,m,r)=>mesh(T,g,new T.BoxGeometry(w,h,d),c,x,y,z,m,r);
const cyl=(T,g,r1,r2,h,c,x,y,z,m,r)=>mesh(T,g,new T.CylinderGeometry(r1,r2,h,20),c,x,y,z,m,r);
function rod(T,g,a,b,r,c){const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p),o=cyl(T,g,r,r,d.length(),c,0,0,0,.7,.35);o.position.copy(p).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
// All props are physical 3D assets, sitting on a real rubber-lined trolley.
export function cargoProp(T,kind){const g=new T.Group();
 if(kind==='crate'){box(T,g,.48,.28,.40,0x718476,0,.14,0);box(T,g,.51,.055,.43,0x465b50,0,.29,0);for(const x of [-.22,.22])for(const z of [-.18,.18])box(T,g,.038,.28,.038,0x576a61,x,.14,z);for(let y of [.055,.20]){box(T,g,.49,.035,.017,0x576a61,0,y,.205);box(T,g,.49,.035,.017,0x576a61,0,y,-.205);}for(let z of [-.205,.205])rod(T,g,[-.10,.275,z],[.10,.275,z],.024,0x343b37);}
 else if(kind==='bag'){mesh(T,g,new T.CapsuleGeometry(.145,.26,6,16),0xb98d51,0,.15,0).rotation.z=Math.PI/2;for(let x of [-.09,.09]){const loop=mesh(T,g,new T.TorusGeometry(.148,.014,7,24),0x6a5842,x,.15,0);loop.rotation.y=Math.PI/2;}rod(T,g,[-.11,.29,0],[.11,.29,0],.022,0x463d32);}
 else if(kind==='mat'){let o=cyl(T,g,.14,.14,.47,0x4e8290,0,.14,0,.05,.79);o.rotation.z=Math.PI/2;for(let x of [-.16,.16]){let t=mesh(T,g,new T.TorusGeometry(.142,.017,6,24),0x303a3d,x,.14,0);t.rotation.y=Math.PI/2;}let v=cyl(T,g,.095,.095,.009,0x355d68,.238,.14,0,.05,.72);v.rotation.z=Math.PI/2;}
 return g;
}
export function makeServiceCart(T,kind,keys,cargoFactory=null,options={}){const group=new T.Group();group.name='Rolling workshop material trolley';const frame=0x456372,steel=0xa9b8ba,rubber=0x363d3e,red=0xb75f42;const wheels=[],w=kind==='bay'?(options.compactBay?Math.max(.68,keys.length*.32+.15):1.56):1.20,h=w/2;
 for(const x of [-h+.05,h-.05])for(const z of [-.30,.30]){box(T,group,.08,.72,.08,frame,x,.53,z,.35,.42);box(T,group,.12,.045,.12,steel,x,.15,z,.65,.36);const wheel=new T.Group();wheel.position.set(x,.075,z);group.add(wheel);const tire=cyl(T,wheel,.075,.075,.055,rubber,0,0,0,.05,.85);tire.rotation.x=Math.PI/2;const hub=cyl(T,wheel,.035,.035,.065,steel,0,0,0,.65,.32);hub.rotation.x=Math.PI/2;wheels.push(wheel);}
 for(let y of [.22,.87]){box(T,group,w,.055,.69,frame,0,y,0,.32,.50);box(T,group,w-.07,.018,.62,rubber,0,y+.035,0,.02,.97);for(let z of [-.33,.33])box(T,group,w,.07,.040,frame,0,y+.045,z,.32,.5);for(let x of [-h+.01,h-.01])box(T,group,.04,.07,.64,frame,x,y+.045,0,.32,.5);}
 box(T,group,w-.10,.18,.60,red,0,.68,0,.25,.5);for(let z of [-.31,.31]){box(T,group,w-.12,.14,.026,red,0,.68,z,.27,.46);box(T,group,.35,.035,.055,steel,0,.69,z+Math.sign(z)*.028,.65,.34);}for(let z of [-.24,.24])rod(T,group,[h-.01,.81,z],[h+.16,1.0,z],.025,steel);rod(T,group,[h+.16,1,-.24],[h+.16,1,.24],.035,rubber);
 const tools=new Map(),add=(k,o,x,y,z,scale=1)=>{o.position.set(x,y,z);Array.isArray(scale)?o.scale.fromArray(scale):o.scale.setScalar(scale);o.userData.cartAction=k;o.userData.restScale=Array.isArray(scale)?scale.slice():scale;o.userData.restPosition=[x,y,z];o.userData.restQuaternion=o.quaternion.toArray();group.add(o);tools.set(k,o);};
 if(kind==='bay'){if(options.compactBay){keys.forEach((k,i)=>add(k,serviceTool(T,k),(i-(keys.length-1)*.5)*.32,.916,.02,k==='battery'?.58:k==='coolant'?.62:.42));}else{let fluids=keys.filter(k=>k!=='battery');if(keys.includes('battery'))add('battery',serviceTool(T,'battery'),-.51,.916,.02,.83);fluids.forEach((k,i)=>add(k,serviceTool(T,k),-.10+i*.31,.916,.02,1));}}
 if(kind==='suspension'){const o=serviceTool(T,'strut');o.rotation.z=Math.PI/2;add('strut',o,.39,1.034,keys.includes('leaf')?-.16:0,.75);if(keys.includes('leaf')){const leaf=serviceTool(T,'leaf');leaf.rotation.x=Math.PI/2;leaf.rotation.z=-.12;add('leaf',leaf,-.71,.62,-.09,.92);for(const y of [.36,.84])box(T,group,.18,.045,.045,steel,-.65,y,.02,.68,.38);}}
 if(kind==='bed'&&cargoFactory){const crate=cargoFactory('crate'),gear=cargoFactory('gear');add('crate',crate,-.30,.916,0,crate.scale.toArray());add('gear',gear,.30,.916,0,gear.scale.toArray());if(keys.includes('dualspare')){const rack=cargoFactory('dualspare'),z=-1.04,dx=.20;box(T,group,1.16,.085,.88,frame,dx,.12,z,.35,.42);for(const x of [-.47,.47])for(const dz of [-.32,.32]){const wheel=new T.Group();wheel.position.set(x+dx,.07,z+dz);group.add(wheel);const tire=cyl(T,wheel,.07,.07,.055,rubber,0,0,0,.05,.85);tire.rotation.x=Math.PI/2;wheels.push(wheel);}add('dualspare',rack,dx,.168,z,1);}}
 if(kind==='cargo'){const scale=options.cargoScale??1;add('crate',cargoProp(T,'crate'),-.30,.928,0,scale);add('bag',cargoProp(T,'bag'),.30,.928,0,scale);const mat=cargoProp(T,'mat');mat.rotation.z=Math.PI/2;add('mat',mat,.86,.48,0,scale);for(const y of [.29,.66])box(T,group,.18,.045,.045,steel,.66,y,0,.68,.38);if(keys.includes('sleeper'))add('sleeper',sleeperSample(T),0,.265,-.23,1);}

 return {group,tools,wheels,kind,point(k,rest=false){const t=tools.get(k);return !t?null:rest?group.localToWorld(new T.Vector3(...t.userData.restPosition)):t.getWorldPosition(new T.Vector3())},action(o){for(let p=o;p&&p!==group;p=p.parent)if(p.userData.cartAction)return p.userData.cartAction;return null;},roll(distance){for(const w of wheels)w.rotation.z=distance/.075;},dispose(){freeServiceObject(group)}};
}
function sleeperSample(T){const g=new T.Group();for(let i=0;i<3;i++){box(T,g,.44,.32,.045,0x41494b,0,.16,-.05+i*.055,.1,.79);box(T,g,.42,.015,.05,0x7d8c88,0,.32,-.05+i*.055,.2,.6);}box(T,g,.05,.31,.16,0xc69b51,-.14,.16,0,.12,.7);box(T,g,.05,.31,.16,0xc69b51,.14,.16,0,.12,.7);return g;}
export function makeSleeperPlatform(T){const g=new T.Group();g.name='Removable raised camping platform';const c=0x40484b,steel=0x758186;for(let i=0;i<4;i++){const z=-1.98+i*.32;box(T,g,1.36,.065,.30,c,0,.930,z,.06,.75);box(T,g,1.32,.014,.28,0x50595a,0,.970,z,.04,.88);}for(const x of [-.59,.59]){box(T,g,.038,.05,1.20,steel,x,.873,-1.50,.65,.42);for(const z of [-2.04,-1.62])box(T,g,.045,.113,.045,steel,x,.812,z,.68,.39)}return g;}


// Keep the load clear of the bumper while it turns, then slide it through
// the opening in the same orientation as the load floor.
export async function transferCabinCargo(T,{object,start,end,opening,outerZ,loadedQuaternion,cartQuaternion,isLoading,anim}){
 const entry=opening.clone().setZ(outerZ);
 const cart=isLoading?start:end;
 const height=Math.max(cart.y+.10,entry.y);
 const aboveCart=cart.clone().setY(height),outside=entry.clone().setY(height);
 const route=[
  [cart,cartQuaternion],[aboveCart,cartQuaternion],[outside,loadedQuaternion],
  [entry,loadedQuaternion],[opening,loadedQuaternion],[isLoading?end:start,loadedQuaternion]
 ];
 if(!isLoading)route.reverse();
 const [first,firstQ]=route.shift();
 object.position.copy(first);object.quaternion.copy(firstQ);
 for(const [target,targetQ] of route){
  const from=object.position.clone(),q=object.quaternion.clone();
  if(from.distanceToSquared(target)<.00001&&q.angleTo(targetQ)<.01)continue;
  await anim(T.MathUtils.clamp(from.distanceTo(target)*520,160,590),p=>{
   object.position.lerpVectors(from,target,p);
   object.quaternion.slerpQuaternions(q,targetQ,p);
  });
 }
}
