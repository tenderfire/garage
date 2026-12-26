import {serviceTool,freeServiceObject} from './service.js?v=21';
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
export function makeServiceCart(T,kind,keys){const group=new T.Group();group.name='Rolling workshop material trolley';const frame=0x456372,steel=0xa9b8ba,rubber=0x363d3e,red=0xb75f42;const wheels=[];
 for(const x of [-.55,.55])for(const z of [-.30,.30]){box(T,group,.08,.72,.08,frame,x,.53,z,.35,.42);box(T,group,.12,.045,.12,steel,x,.15,z,.65,.36);const wheel=new T.Group();wheel.position.set(x,.075,z);group.add(wheel);const tire=cyl(T,wheel,.075,.075,.055,rubber,0,0,0,.05,.85);tire.rotation.x=Math.PI/2;const hub=cyl(T,wheel,.035,.035,.065,steel,0,0,0,.65,.32);hub.rotation.x=Math.PI/2;wheels.push(wheel);}
 for(let y of [.22,.87]){box(T,group,1.20,.055,.69,frame,0,y,0,.32,.50);box(T,group,1.13,.018,.62,rubber,0,y+.035,0,.02,.97);for(let z of [-.33,.33])box(T,group,1.20,.07,.040,frame,0,y+.045,z,.32,.5);for(let x of [-.59,.59])box(T,group,.04,.07,.64,frame,x,y+.045,0,.32,.5);}
 box(T,group,1.10,.18,.60,red,0,.68,0,.25,.5);for(let z of [-.31,.31]){box(T,group,1.08,.14,.026,red,0,.68,z,.27,.46);box(T,group,.35,.035,.055,steel,0,.69,z+Math.sign(z)*.028,.65,.34);}for(let z of [-.24,.24])rod(T,group,[.59,.81,z],[.76,1.0,z],.025,steel);rod(T,group,[.76,1,-.24],[.76,1,.24],.035,rubber);
 const tools=new Map(),add=(k,o,x,y,z,scale=1)=>{o.position.set(x,y,z);o.scale.setScalar(scale);o.userData.cartAction=k;o.userData.restScale=scale;group.add(o);tools.set(k,o);};
 if(kind==='bay'){let fluids=keys.filter(k=>k!=='battery');if(keys.includes('battery'))add('battery',serviceTool(T,'battery'),-.30,.916,0,.80);fluids.forEach((k,i)=>add(k,serviceTool(T,k),.07+(i%2)*.28,.916,i===2?-.18:.16,.66));}
 if(kind==='suspension'){const o=serviceTool(T,'strut');o.rotation.z=Math.PI/2;add('strut',o,.39,1.034,0,.75);}
 if(kind==='cargo'){const places=[[-.38,0],[0,0],[.37,.05],[.37,-.20]];keys.forEach((k,i)=>add(k,k==='sleeper'?sleeperSample(T):cargoProp(T,k),k==='sleeper'?0:places[i][0],k==='sleeper'?.265:.928,k==='sleeper'?-.23:places[i][1],k==='sleeper'?1:.65));}
 return {group,tools,wheels,kind,point(k){return tools.get(k)?.getWorldPosition(new T.Vector3())||null},action(o){for(let p=o;p&&p!==group;p=p.parent)if(p.userData.cartAction)return p.userData.cartAction;return null;},roll(distance){for(const w of wheels)w.rotation.z=distance/.075;},dispose(){freeServiceObject(group)}};
}
function sleeperSample(T){const g=new T.Group();for(let i=0;i<3;i++){box(T,g,.44,.32,.045,0x41494b,0,.16,-.05+i*.055,.1,.79);box(T,g,.42,.015,.05,0x7d8c88,0,.32,-.05+i*.055,.2,.6);}box(T,g,.05,.31,.16,0xc69b51,-.14,.16,0,.12,.7);box(T,g,.05,.31,.16,0xc69b51,.14,.16,0,.12,.7);return g;}
export function makeSleeperPlatform(T){const g=new T.Group();g.name='Removable raised camping platform';const c=0x40484b,steel=0x758186;for(let i=0;i<4;i++){const z=-1.98+i*.32;box(T,g,1.36,.065,.30,c,0,.930,z,.06,.75);box(T,g,1.32,.014,.28,0x50595a,0,.970,z,.04,.88);}for(const x of [-.59,.59]){box(T,g,.038,.05,1.20,steel,x,.873,-1.50,.65,.42);for(const z of [-2.04,-1.62])box(T,g,.045,.113,.045,steel,x,.812,z,.68,.39)}return g;}
