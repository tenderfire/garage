const corners=['FL','FR','RL','RR'];
const supports=corners.flatMap(k=>['Work_Outrigger_'+k,'Work_Foot_'+k]);
const specs={
 'atlas-crane':{label:'Поднять крюк',view:'side',duration:10400,part:'Work_Hook',names:['Work_Turret','Work_Boom','Work_Extension','Work_Tip','Work_Cable','Work_Hook','Work_Ram_L','Work_Ram_R','Work_Rod_L','Work_Rod_R',...supports]},
 'port-container-lifter':{label:'Поднять контейнер',view:'digFront',duration:8600,part:'Work_Spreader',names:['Work_Carriage','Work_Reach','Work_Spreader','Work_Container']},
 'rescue-engineering-rover':{label:'Убрать препятствие',view:'rear',duration:10500,part:'Work_Claw',names:['Work_Turret','Work_Boom','Work_Elbow','Work_Claw','Work_Jaw_L','Work_Jaw_R','Work_RescueLoad',...supports]}
};
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>x*x*(3-2*x);
const ramp=(p,a,b)=>smooth(clamp((p-a)/(b-a))),cycle=(p,a,b,c,d)=>ramp(p,a,b)-ramp(p,c,d);
export function prepareFutureSpecialWork(T,car,name){
 const spec=specs[name];if(!spec)return null;
 const joints=new Map(spec.names.map(n=>[n,car.getObjectByName(n)]));
 if([...joints.values()].some(n=>!n))return null;
 const base=new Map([...joints.entries()].map(([n,o])=>[n,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}]));
 const x=new T.Vector3(1,0,0),y=new T.Vector3(0,1,0);
 const q=(n,axis,theta)=>joints.get(n).quaternion.copy(base.get(n).q).multiply(new T.Quaternion().setFromAxisAngle(axis,theta));
 const add=(n,axis,amount)=>joints.get(n).position[axis]+=amount;
 const load=joints.get(name==='port-container-lifter'?'Work_Container':'Work_RescueLoad');
 const cable=joints.get('Work_Cable')?.children.find(n=>n.isMesh);
 const cableScale=cable?.scale.clone();
 const reset=()=>{for(const[n,o] of joints){const b=base.get(n);o.position.copy(b.p);o.quaternion.copy(b.q);o.scale.copy(b.s);}if(cable)cable.scale.copy(cableScale);if(load)load.visible=false;};
 const stand=(p)=>{const o=cycle(p,.01,.14,.88,.99),g=cycle(p,.11,.24,.77,.91);
  for(const k of corners){add('Work_Outrigger_'+k,'x',(k.endsWith('L')?1:-1)*.52*o);add('Work_Foot_'+k,'y',-.20*g);}};
 function solveRam(){
  if(name!=='atlas-crane')return;
  car.updateMatrixWorld(true);const boom=joints.get('Work_Boom');
  for(const [k,s] of [['L',1],['R',-1]]){
   const ram=joints.get('Work_Ram_'+k),rod=joints.get('Work_Rod_'+k);
   const pin=ram.parent.worldToLocal(boom.localToWorld(new T.Vector3(s*.255,.02,.78)));
   const delta=pin.sub(ram.position),d=delta.length();
   ram.quaternion.setFromUnitVectors(y,delta.normalize());
   rod.position.y=.38;rod.scale.y=Math.max(.15,(d-.38)/.44);
  }
  car.updateMatrixWorld(true);
 }
 const restore=()=>{reset();solveRam();car.updateMatrixWorld(true);};
 let contact;
 if(name==='rescue-engineering-rover'){
  q('Work_Turret',y,-Math.PI);q('Work_Boom',x,-.626);q('Work_Elbow',x,-1.24);q('Work_Claw',x,1.666);
  car.updateMatrixWorld(true);contact=load.parent.worldToLocal(joints.get('Work_Claw').localToWorld(new T.Vector3(0,-.04,-.36)));
  restore();
 }
 function pose(t){const p=clamp(t);reset();
  if(name==='atlas-crane'){
   stand(p);const a=cycle(p,.25,.49,.64,.78)*-.98,ext=cycle(p,.39,.55,.61,.72);
   q('Work_Boom',x,a);add('Work_Extension','z',1.32*ext);
   q('Work_Turret',y,cycle(p,.42,.55,.62,.75)*-.44);
   q('Work_Cable',x,-a);
   const d=.77*cycle(p,.50,.58,.64,.71);
   if(cable)cable.scale.y=cableScale.y*(1+d/.48);
   add('Work_Hook','y',-d);solveRam();
  }else if(name==='port-container-lifter'){
   // Cargo starts on floor. Spreader moves horizontally until the four locks align,
   // then real cargo follows the spreader throughout lift, retract, descend and release.
   const reach=cycle(p,.08,.23,.76,.93)*.29,up=cycle(p,.28,.48,.60,.75)*1.46;
   add('Work_Reach','z',reach);add('Work_Carriage','y',up);load.visible=p>.02&&p<.98;
   load.position.set(0,.52+up,3.22-.13+1.52);
   if(p>.48&&p<.76){const shift=cycle(p,.48,.56,.63,.74)*.15;add('Work_Reach','z',-shift);add('Work_Container','z',-shift);}
  }else{
   stand(p);
   const turn=cycle(p,.16,.29,.86,.98),dip=cycle(p,.29,.39,.78,.86),lift=cycle(p,.46,.58,.64,.76);
   const a=-.626*dip+.80*lift,b=-1.24*dip+.60*lift;
   q('Work_Boom',x,a);q('Work_Elbow',x,b);q('Work_Claw',x,-a-b-.20*dip);
   q('Work_Turret',y,-Math.PI*turn+.55*cycle(p,.53,.62,.65,.73));
   const gripped=cycle(p,.39,.46,.76,.80);
   const open=.48*ramp(p,.02,.13)*(1-ramp(p,.87,.98))*(1-gripped);
   q('Work_Jaw_L',y,open);q('Work_Jaw_R',y,-open);
   load.visible=p>.22&&p<.87;car.updateMatrixWorld(true);
   const claw=joints.get('Work_Claw');
   const target=load.parent.worldToLocal(claw.localToWorld(new T.Vector3(0,-.04,-.36)));
   load.position.copy(p>=.46&&p<=.76?target:contact);

  }
  car.updateMatrixWorld(true);
 }
 restore();
 return {...spec,joints,part:joints.get(spec.part),pose,restore,bounds:()=>new T.Box3().setFromObject(car)};
}
