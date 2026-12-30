import {roundedTransfer} from './workshop-transfer.js?v=53-natural';
import {tireSpin} from './mission-work.js?v=53-natural';
// Isolated festive story: existing real bus + its native hinged cargo hatch.
// No modifications to the player's draft, collection, cloud or public model assets.
export async function createHolidayMission(T,ctx){
 const {scene:bus}=await ctx.loadModel('city-midibus');
 if(!ctx.alive)return;
 bus.name='Holiday bus';ctx.stage.add(bus);ctx.useWorkshop();
 const hatch=bus.getObjectByName('Service_Door_REAR');
 if(!hatch)throw Error('Holiday bus cargo hatch missing');
 const base=hatch.quaternion.clone(),axis=new T.Vector3(1,0,0);
 bus.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.name==='garage_paint_city-midibus')m.color.setHex(0x252b32)});
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const mat=(c,r=.55,m=.05)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const red=mat(0xc83d3b),teal=mat(0x288376),gold=mat(0xf2c75e,.32,.32),steel=mat(0x5a7380,.45,.45),rubber=mat(0x29343c,.85);
 const box=(g,w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};
 function cylinder(g,r,h,m,x,y,z){const o=new T.Mesh(new T.CylinderGeometry(r,r,h,18),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
 // A rolling low deck, open on its loading side. Gifts begin on its actual top.
 const cart=new T.Group();cart.name='Holiday trolley';cart.position.set(1.45,0,-4.62);ctx.stage.add(cart);
 box(cart,1.08,.065,.70,steel,0,.752,0);
 box(cart,1.00,.045,.62,steel,0,.195,0);
 for(const x of [-.46,.46])for(const z of [-.26,.26]){
  box(cart,.065,.54,.065,steel,x,.475,z);
  const w=cylinder(cart,.096,.062,rubber,x,.102,z);w.rotation.z=Math.PI/2;
  const hub=cylinder(cart,.041,.068,steel,x,.102,z);hub.rotation.z=Math.PI/2;
 }
 for(const x of [-.46,.46])box(cart,.048,.32,.048,steel,x,.95,-.29);
 box(cart,.99,.05,.055,steel,0,1.12,-.29);
 function parcel(name,color,x){
  const g=new T.Group();g.name=name;g.position.set(x,.785,-4.62);ctx.stage.add(g);
  const w=.35,h=.235,d=.31;
  box(g,w,h,d,color,0,h/2,0);
  box(g,w+.012,.037,d+.012,color,0,h-.01,0);
  box(g,.055,h+.012,d+.016,gold,0,h/2,0);
  box(g,w+.016,h+.012,.055,gold,0,h/2,0);
  for(const s of [-1,1]){const loop=new T.Mesh(new T.TorusGeometry(.046,.012,8,18),gold);loop.scale.set(1,.62,.8);loop.position.set(s*.047,h+.021,0);loop.rotation.z=s*.45;g.add(loop)}
  return g;
 }
 const parcels=[parcel('Holiday red parcel',red,1.19),parcel('Holiday green parcel',teal,1.70)];
 const slots=[V(-.30,.971,-3.11),V(.30,.971,-3.11)];
 const installed=new Set(),ease=p=>p*p*(3-2*p),motion=ms=>matchMedia('(prefers-reduced-motion: reduce)').matches?Math.min(140,ms):ms;
 const view={center:[.48,1.18,-3.65],size:[3.65,2.7,2.95],angle:-1.12,elevation:.32,portraitAngle:-1.40,portraitElevation:.28,padding:1.08,duration:0};
 await ctx.view(view);
 function setHatch(p){hatch.quaternion.copy(base).multiply(new T.Quaternion().setFromAxisAngle(axis,T.MathUtils.degToRad(92)*p));}
 async function open(){
  if(ctx.busy)return;ctx.busy=true;ctx.targets([]);ctx.sound?.();
  await ctx.anim(motion(660),p=>setHatch(ease(p)));
  if(!ctx.alive)return;ctx.busy=false;next();
 }
 async function load(i){
  if(ctx.busy||installed.has(i))return;ctx.busy=true;ctx.targets([]);ctx.sound?.();
  const g=parcels[i],p=g.position.clone(),end=slots[i];
  // Rise from the trolley, move laterally behind the raised hatch, then pass
  // through the opening below its hinge. Last segment settles onto the floor.
  const path=roundedTransfer([p,V(p.x,1.02,-4.58),V(end.x,1.02,-4.39),V(end.x,1.015,-3.30),V(end.x,1.015,end.z),end],.19);
  await ctx.anim(motion(1150),p=>g.position.copy(path.at(ease(p))));
  if(!ctx.alive)return;bus.attach(g);installed.add(i);ctx.busy=false;next();
 }
 async function close(){
  if(ctx.busy)return;ctx.busy=true;ctx.targets([]);ctx.sound?.();
  await ctx.anim(motion(650),p=>setHatch(1-ease(p)));
  if(!ctx.alive)return;
  // Show the whole bus rolling away under its own power. Wheels advance at
  // the same distance as the vehicle, not by an arbitrary animation speed.
  const spin=tireSpin(T,bus);
  await ctx.view({center:[0,1.35,.25],size:[2.7,2.85,8.25],angle:.63,elevation:.25,portraitAngle:.94,portraitElevation:.30,padding:1.03,duration:motion(720)});
  if(!ctx.alive)return;
  const start=bus.position.z;await ctx.anim(motion(1250),p=>{const dist=1.10*ease(p);bus.position.z=start+dist;spin(dist)});
  if(!ctx.alive)return;ctx.busy=false;ctx.announce('Новогодний рейс готов!');ctx.complete();
 }
 function next(){
  ctx.step(1+installed.size,4);
  if(installed.size===2){ctx.announce('Закрой багажник');ctx.targets([{object:hatch,radius:42,onTap:close}]);ctx.cue({object:hatch});return;}
  const available=parcels.map((object,i)=>({object,i})).filter(({i})=>!installed.has(i));
  ctx.announce('Погрузи подарок');ctx.targets(available.map(({object,i})=>({object,radius:40,onTap:()=>load(i),onDrop:p=>{if(!p.cancelled&&(p.near(slots[i],70)||p.near(V(0,1.10,-3.52),75)))return load(i);}})));ctx.cue({object:available[0].object});
 }
 ctx.step(0,4);ctx.announce('Открой багажник автобуса');ctx.targets([{object:hatch,radius:42,onTap:open}]);ctx.cue({object:hatch});
 return {};
}
