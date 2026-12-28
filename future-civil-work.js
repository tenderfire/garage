import {futureCivilVehicles} from './future-civil-vehicles.js';
const defs={
 'atlas-planet-lab':{label:'Переложить образец грунта',view:'rear',duration:9000},
 'aero-cargo-lifter':{label:'Проверить поворот турбин',view:'rear',duration:4600},
 'abyss-ocean-lab':{label:'Проверить винты и манипулятор',view:'rear',duration:5600},
 'canopy-rescue-carrier':{label:'Перенести спасательный груз',view:'rear',duration:9000}
};
const clamp=x=>Math.max(0,Math.min(1,x)),sm=x=>x*x*(3-2*x),r=(p,a,b)=>sm(clamp((p-a)/(b-a)));
export function prepareFutureCivilWorkVehicle(T,car,name){
 const spec=defs[name];if(!spec)return null;
 const aero=name==='aero-cargo-lifter',abyss=name==='abyss-ocean-lab';
 const names=aero?['Future_Duct_L','Future_Duct_R','Future_Fan_L','Future_Fan_R']:['Future_Turret','Future_Boom','Future_Stick','Future_Claw','Future_Jaw_L','Future_Jaw_R',...(abyss?['Future_Prop_L','Future_Prop_R']:['Future_Load'])];
 const joints=new Map(names.map(n=>[n,car.getObjectByName(n)]));if([...joints.values()].some(n=>!n))return null;
 const orig=new Map([...joints].map(([n,o])=>[n,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}]));
 const axes={x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1)};
 function rot(n,a,angle){joints.get(n).quaternion.copy(orig.get(n).q).multiply(new T.Quaternion().setFromAxisAngle(axes[a],angle));}
 function restore(){for(const [n,o] of joints){const b=orig.get(n);o.position.copy(b.p);o.quaternion.copy(b.q);o.scale.copy(b.s);}car.updateMatrixWorld(true);}
 const load=joints.get('Future_Load'),claw=joints.get('Future_Claw');
 const gripLocal=new T.Vector3(0,-.22,0);
 function pose(p){p=clamp(p);restore();if(aero){const a=(r(p,.05,.38)-r(p,.67,.99))*Math.PI*.33;for(const k of ['L','R']){rot('Future_Duct_'+k,'x',a);rot('Future_Fan_'+k,'y',(k==='L'?1:-1)*10*Math.PI*r(p,0,1));}}else if(load){
  // One outward carry and one return carry; no teleport or floating payload.
  const a=name==='atlas-planet-lab'?.38:.31;
  const swing=r(p,.16,.34)-r(p,.66,.84);
  const raise=r(p,.09,.16)-r(p,.34,.43)+r(p,.57,.66)-r(p,.84,.93);
  const open=(r(p,0,.03)-r(p,.03,.09))+(r(p,.43,.48)-r(p,.52,.57))+r(p,.93,.97)-r(p,.97,1);
  rot('Future_Turret','y',a*swing);rot('Future_Boom','x',.20*raise);rot('Future_Jaw_L','z',.30*open);rot('Future_Jaw_R','z',-.30*open);
  car.updateMatrixWorld(true);
  if(p>=.09&&p<=.43||p>=.57&&p<=.93){const w=claw.localToWorld(gripLocal.clone());load.position.copy(load.parent.worldToLocal(w));load.quaternion.copy(orig.get('Future_Load').q).multiply(new T.Quaternion().setFromAxisAngle(axes.y,a*swing));}
  else if(p>.43&&p<.57){const b=orig.get('Future_Load').p.clone(),pivot=orig.get('Future_Turret').p;const q=b.sub(pivot).applyAxisAngle(axes.y,a).add(pivot);load.position.copy(q);load.quaternion.copy(orig.get('Future_Load').q).multiply(new T.Quaternion().setFromAxisAngle(axes.y,a));}
 }else{
  const side=(r(p,.04,.30)-r(p,.69,.99))*Math.PI*.22;
  const reach=(r(p,.20,.43)-r(p,.70,.99));
  const grasp=(r(p,.08,.23)-r(p,.48,.61)+r(p,.76,.88)-r(p,.9,.99));
  rot('Future_Turret','y',side);rot('Future_Boom','x',-reach*.20);rot('Future_Stick','x',reach*.24);
  rot('Future_Claw','x',-reach*.18);rot('Future_Jaw_L','z',grasp*.28);rot('Future_Jaw_R','z',-grasp*.28);
  if(abyss){rot('Future_Prop_L','z',10*Math.PI*r(p,0,1));rot('Future_Prop_R','z',-10*Math.PI*r(p,0,1));}
 }car.updateMatrixWorld(true);}
 return {...spec,joints,part:joints.get(names[0]),pose,restore,bounds:()=>new T.Box3().setFromObject(car)};
}
export const futureCivilExtraLabels={'atlas-sample-box':'Контейнер образцов','aero-charge-module':'Запасной энергетический модуль','abyss-beacon':'Аварийный буй','canopy-medical-box':'Спасательный контейнер'};
export const futureCivilExtraZones=Object.fromEntries(Object.keys(futureCivilExtraLabels).map(k=>[k,'roof']));
export function makeFutureCivilExtra(T,id,t){
 const mount=futureCivilVehicles[id]?.extraMounts?.[t];if(!mount)return null;
 const g=new T.Group();g.name='Future_'+t;g.userData.extra=t;g.position.set(...mount);
 const mat=(color,metalness=.20,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const steel=mat(0xa6b8bf,.72),dark=mat(0x29333b,.30),white=mat(0xece9df),orange=mat(0xef6936),yellow=mat(0xe9c047),teal=mat(0x4ba5bc),red=mat(0xb83038),blue=mat(0x1e526e);
 function add(geo,m,xyz){const o=new T.Mesh(geo,m);o.position.set(...xyz);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
 function box(w,h,d,m,p,r=.015){const s=new T.Shape(),x=-w/2,y=-h/2,a=Math.min(r,w*.47,h*.47);s.moveTo(x+a,y);s.lineTo(x+w-a,y);s.quadraticCurveTo(x+w,y,x+w,y+a);s.lineTo(x+w,y+h-a);s.quadraticCurveTo(x+w,y+h,x+w-a,y+h);s.lineTo(x+a,y+h);s.quadraticCurveTo(x,y+h,x,y+h-a);s.lineTo(x,y+a);s.quadraticCurveTo(x,y,x+a,y);const z=Math.max(.002,d-.012),geo=new T.ExtrudeGeometry(s,{depth:z,bevelEnabled:true,bevelThickness:.006,bevelSize:.005,bevelSegments:2,steps:1,curveSegments:5});geo.translate(0,0,-z/2);return add(geo,m,p);}
 const cyl=(r,h,m,p)=>add(new T.CylinderGeometry(r,r,h,24),m,p);
 for(const x of [-.125,.125]){box(.065,.03,.20,dark,[x,.013,0],.006);box(.055,.014,.055,steel,[x,.036,.055],.007);}
 box(.32,.036,.26,steel,[0,.044,0]);
 if(t==='abyss-beacon'){
  cyl(.105,.17,orange,[0,.148,0]);cyl(.112,.035,white,[0,.236,0]);cyl(.070,.073,yellow,[0,.285,0]);cyl(.022,.11,steel,[0,.365,0]);
  for(const z of [-.10,.10])box(.055,.17,.025,dark,[0,.15,z],.007);
 }else{
  const m=t==='atlas-sample-box'?white:t==='aero-charge-module'?teal:red;
  box(.29,.19,.24,m,[0,.156,0],.026);box(.305,.043,.255,dark,[0,.255,0],.017);
  for(const x of [-.10,.10]){box(.033,.20,.258,dark,[x,.158,0],.008);box(.041,.045,.02,steel,[x,.195,.133],.006);}
  box(.11,.055,.014,t==='canopy-medical-box'?white:blue,[0,.166,.127],.007);
  if(t==='canopy-medical-box'){box(.025,.051,.011,red,[0,.166,.139],.003);box(.057,.02,.011,red,[0,.166,.140],.004);}
  else for(let j=0;j<3;j++)box(.014,.028,.011,t==='aero-charge-module'?yellow:orange,[-.031+j*.031,.166,.138],.003);
 }
 return g;
}
