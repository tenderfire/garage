import {fantasyVehicles} from './fantasy-vehicles.js';
// Independent authored hinge nodes, not a rigid whole-vehicle rotation.
const specs={
 'lunar-survey-rover':{label:'Настроить антенну',view:'rear',duration:5600,names:['Fantasy_DishYaw','Fantasy_DishTilt']},
 'amphibious-hydro-explorer':{label:'Запустить гребные винты',view:'rear',duration:4200,names:['Fantasy_Prop_L','Fantasy_Prop_R']},
 'solar-city-pod':{label:'Раскрыть солнечные батареи',view:'roof',duration:5300,names:['Fantasy_Solar_L','Fantasy_Solar_R']}
};
const clamp=x=>Math.max(0,Math.min(1,x)),sm=x=>x*x*(3-2*x);
const ramp=(p,a,b)=>sm(clamp((p-a)/(b-a)));
export function prepareFantasyWorkVehicle(T,car,name){
 const spec=specs[name];if(!spec)return null;
 const joints=new Map(spec.names.map(n=>[n,car.getObjectByName(n)]));
 if([...joints.values()].some(n=>!n))return null;
 const original=new Map([...joints.entries()].map(([key,o])=>[key,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}]));
 const axis={x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1)};
 function rot(n,a,angle){joints.get(n).quaternion.copy(original.get(n).q).multiply(new T.Quaternion().setFromAxisAngle(axis[a],angle));}
 function restore(){for(const [n,o] of joints){const b=original.get(n);o.position.copy(b.p);o.quaternion.copy(b.q);o.scale.copy(b.s);}car.updateMatrixWorld(true);}
 function pose(p){p=clamp(p);restore();
  if(name==='lunar-survey-rover'){
   const yaw=(ramp(p,.02,.30)-ramp(p,.36,.63))*Math.PI*.50-(ramp(p,.37,.69)-ramp(p,.73,.99))*Math.PI*.52;
   const tilt=(ramp(p,.02,.25)-ramp(p,.72,.99))*Math.PI*.26;
   rot('Fantasy_DishYaw','y',yaw);rot('Fantasy_DishTilt','x',tilt);
  }else if(name==='amphibious-hydro-explorer'){
   const turn=12*Math.PI*ramp(p,0,1);rot('Fantasy_Prop_L','z',turn);rot('Fantasy_Prop_R','z',-turn);
  }else{
   const spread=(ramp(p,.02,.38)-ramp(p,.65,.99))*Math.PI*0.86;
   rot('Fantasy_Solar_L','z',-spread);rot('Fantasy_Solar_R','z',spread);
  }
  car.updateMatrixWorld(true);
 }
 return {...spec,part:joints.get(spec.names[0]),joints,pose,restore,bounds:()=>new T.Box3().setFromObject(car)};
}
export const fantasyExtraLabels={'lunar-sample-module':'Контейнер проб грунта','hydro-rescue-ring':'Спасательный круг','solar-range-pack':'Съёмный зарядный модуль'};
export const fantasyExtraZones={'lunar-sample-module':'roof','hydro-rescue-ring':'rear','solar-range-pack':'roof'};
export function makeFantasyExtra(T,id,t){
 const mount=fantasyVehicles[id]?.extraMounts?.[t];if(!mount||!fantasyExtraLabels[t])return null;
 const g=new T.Group();g.name='Fantasy_'+t;g.userData.extra=t;g.position.set(...mount);
 const mat=(color,metalness=.16,roughness=.44)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const dark=mat(0x28363d,.42),metal=mat(0xa6b8bf,.7,.27),orange=mat(0xef7c39),white=mat(0xece9db),blue=mat(0x274a72,.48,.29),glass=mat(0x73c5d9,.25,.19);
 function add(geo,m,xyz,angle){const o=new T.Mesh(geo,m);o.position.set(...xyz);if(angle)o.rotation.set(...angle);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
 function box(w,h,d,r,m,p){const s=new T.Shape(),x=-w/2,y=-h/2,a=Math.min(r,w*.47,h*.47);
  s.moveTo(x+a,y);s.lineTo(x+w-a,y);s.quadraticCurveTo(x+w,y,x+w,y+a);s.lineTo(x+w,y+h-a);s.quadraticCurveTo(x+w,y+h,x+w-a,y+h);s.lineTo(x+a,y+h);s.quadraticCurveTo(x,y+h,x,y+h-a);s.lineTo(x,y+a);s.quadraticCurveTo(x,y,x+a,y);const z=Math.max(.002,d-.014),geo=new T.ExtrudeGeometry(s,{depth:z,bevelEnabled:true,bevelThickness:.007,bevelSize:.006,bevelSegments:2,steps:1,curveSegments:5});geo.translate(0,0,-z/2);return add(geo,m,p);}
 function rod(a,b,r,m){const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u),o=add(new T.CylinderGeometry(r,r,dir.length(),12),m,u.clone().lerp(v,.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o;}
 if(t==='lunar-sample-module'){
  for(const x of [-.12,.12])for(const z of [-.08,.08]){box(.065,.056,.055,.008,dark,[x,-.024,z]);box(.074,.012,.064,.005,metal,[x,-.049,z]);}
  box(.36,.028,.29,.012,metal,[0,.02,0]);box(.29,.20,.25,.03,white,[0,.13,0]);box(.30,.047,.264,.015,orange,[0,.235,0]);
  for(const x of [-.106,.106]){box(.032,.21,.272,.009,dark,[x,.14,0]);box(.027,.04,.019,.005,metal,[x,.186,.139]);}
  for(const z of [-.065,.065])rod([-.06,.269,z],[.06,.269,z],.011,metal);
  box(.11,.052,.007,.008,blue,[0,.12,.133]);
 }else if(t==='hydro-rescue-ring'){
  const tube=add(new T.TorusGeometry(.142,.044,16,48),orange,[.044,0,0],[0,Math.PI/2,0]);
  for(let i=0;i<4;i++){const a=i*Math.PI/2,strap=add(new T.TorusGeometry(.142,.045,10,8,Math.PI*.19),white,[.044,0,0],[0,Math.PI/2,0]);strap.rotation.z=a;}
  for(const y of [-.115,.115]){box(.073,.07,.07,.01,dark,[-.020,y,0]);rod([.012,y,0],[.062,y,0],.014,metal);}
 }else{
  for(const x of [-.105,.105])box(.065,.026,.18,.006,dark,[x,-.009,0]);
  box(.31,.031,.24,.011,metal,[0,.017,0]);box(.26,.16,.22,.025,dark,[0,.105,0]);box(.25,.035,.20,.014,blue,[0,.199,0]);
  for(const x of [-.088,-.03,.03,.088])box(.006,.006,.185,.002,metal,[x,.220,0]);
  box(.105,.045,.009,.009,glass,[0,.102,-.117]);for(const x of [-.113,.113])box(.018,.11,.08,.008,orange,[x,.11,.078]);
 }
 return g;
}
