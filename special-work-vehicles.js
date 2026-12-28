// Controls actuate the measured GLB joints. Each mechanism restores the exact factory pose.
const corners=['FL','FR','RL','RR'];
export const SPECIAL_WORK_VEHICLES=Object.freeze({
 'city-midibus':{label:'Открыть пассажирские двери',view:'tractorOppositeDoor',duration:4600,names:['Work_BusDoorFront','Work_BusDoorRear'],part:'Work_BusDoorFront'},
 'municipal-sweeper':{label:'Подмести улицу',view:'digFront',duration:5900,names:['Work_BrushArm_L','Work_BrushArm_R','Work_Brush_L','Work_Brush_R','Work_Suction'],part:'Work_Brush_L'},
 'utility-cherry-picker':{label:'Поднять рабочую люльку',view:'rear',duration:7600,names:['Work_Turntable','Work_Boom','Work_Extension','Work_Basket','Work_BoomRam','Work_RamRod',...corners.flatMap(k=>['Work_Outrigger_'+k,'Work_Foot_'+k])],part:'Work_Basket'}
});
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>x*x*(3-2*x);
const ramp=(p,a,b)=>smooth(clamp((p-a)/(b-a)));
const cycle=(p,a,b,c,d)=>ramp(p,a,b)-ramp(p,c,d);
export function prepareSpecialWorkVehicle(T,car,name){
 const spec=SPECIAL_WORK_VEHICLES[name];if(!spec)return null;
 const joints=new Map(spec.names.map(n=>[n,car.getObjectByName(n)]));
 if([...joints.values()].some(n=>!n))return null;
 const base=new Map([...joints.entries()].map(([n,o])=>[n,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}]));
 const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0);
 const rotate=(n,axis,angle)=>joints.get(n).quaternion.copy(base.get(n).q).multiply(new T.Quaternion().setFromAxisAngle(axis,angle));
 const reset=()=>{for(const[n,o] of joints){const b=base.get(n);o.position.copy(b.p);o.quaternion.copy(b.q);o.scale.copy(b.s);}};
 // The visible leaves flow from the brushes to the intake. Separate from paint
 // and invisible at rest, so they cannot affect the saved recipe.
 let pile=null;const debris=[];
 if(name==='municipal-sweeper'){
  pile=new T.Group();pile.name='Work_Debris_Demo';car.add(pile);pile.visible=false;
  const mats=[0xbd9039,0x956840,0x75844d,0xc17b35].map(color=>new T.MeshStandardMaterial({color,roughness:.89,metalness:0}));
  const shape=new T.Shape();shape.moveTo(-.025,0);shape.quadraticCurveTo(-.018,.034,.025,.02);shape.quadraticCurveTo(.021,-.022,-.025,0);
  const geometry=new T.ShapeGeometry(shape,5);geometry.rotateX(-Math.PI/2);
  for(let i=0;i<18;i++){
   const sign=i%2?1:-1,from=new T.Vector3(sign*(.59+.035*(i%9)),.008,.55+.036*(i%7)), leaf=new T.Mesh(geometry,mats[i%4]);
   leaf.rotation.y=i*1.17;leaf.position.copy(from);pile.add(leaf);debris.push({leaf,from,sign,delay:(i%9)*.025});
  }
 }
 const restore=()=>{reset();if(pile)pile.visible=false;for(const {leaf,from} of debris){leaf.visible=true;leaf.position.copy(from);}car.updateMatrixWorld(true);};
 function pose(value){
  const p=clamp(value);reset();
  if(name==='city-midibus'){
   const a=cycle(p,.04,.30,.70,.96)*Math.PI*73/180;
   rotate('Work_BusDoorFront',yAxis,a);rotate('Work_BusDoorRear',yAxis,-a);
  }else if(name==='municipal-sweeper'){
   const lower=cycle(p,.02,.22,.78,.98);const pitch=.34*lower;
   for(const [k,s] of [['L',1],['R',-1]]){
    const arm=joints.get('Work_BrushArm_'+k),brush=joints.get('Work_Brush_'+k);
    // Lower along the factory hinge, compensating the disc's pitch to keep it horizontal.
    arm.quaternion.copy(base.get('Work_BrushArm_'+k).q).multiply(new T.Quaternion().setFromAxisAngle(yAxis,.14*s*lower)).multiply(new T.Quaternion().setFromAxisAngle(xAxis,pitch));
    const spin=Math.PI*2*5*smooth(clamp((p-.2)/.60))*s;
    brush.quaternion.copy(new T.Quaternion().setFromAxisAngle(xAxis,-pitch)).multiply(base.get('Work_Brush_'+k).q).multiply(new T.Quaternion().setFromAxisAngle(yAxis,spin));
   }
   joints.get('Work_Suction').position.y-=.20*lower;
   pile.visible=p>.02&&p<.98;
   for(const {leaf,from,sign,delay} of debris){
    const t=clamp((p-.25-delay)/.40),mid=new T.Vector3(sign*.32,.015,.32),end=new T.Vector3(sign*.10,.08,-.43);
    leaf.position.copy(new T.QuadraticBezierCurve3(from,mid,end).getPoint(smooth(t)));
    leaf.visible=t<.997;leaf.rotation.y=sign*t*Math.PI*2;
   }
  }else{
   const out=cycle(p,.02,.14,.87,.98),ground=cycle(p,.10,.23,.77,.91);
   for(const k of corners){const sign=k.endsWith('L')?1:-1;
    joints.get('Work_Outrigger_'+k).position.x+=sign*.46*out;
    joints.get('Work_Foot_'+k).position.y-=.3495*ground;
   }
   const elevate=cycle(p,.24,.48,.65,.79),extend=cycle(p,.36,.52,.62,.73),yaw=cycle(p,.45,.57,.60,.69)*-.31;
   const angle=elevate*Math.PI*66/180;
   rotate('Work_Turntable',yAxis,yaw);rotate('Work_Boom',xAxis,angle);
   joints.get('Work_Extension').position.z-=1.0*extend;
   // Counter-rotate around the basket hinge to maintain a horizontal work deck.
   rotate('Work_Basket',xAxis,-angle);
   car.updateMatrixWorld(true);
   const turn=joints.get('Work_Turntable'),boom=joints.get('Work_Boom'),ram=joints.get('Work_BoomRam'),rod=joints.get('Work_RamRod');
   const end=turn.worldToLocal(boom.localToWorld(new T.Vector3(0,-.12,-.76))),delta=end.sub(ram.position),length=delta.length();
   // Maintain the authored roll of the cylinder around its long axis. A bare
   // +Y-to-direction quaternion drops that roll (180° in the original GLB).
   const restQ=base.get('Work_BoomRam').q,restAxis=yAxis.clone().applyQuaternion(restQ).normalize();
   ram.quaternion.copy(new T.Quaternion().setFromUnitVectors(restAxis,delta.normalize())).multiply(restQ);
   const geometry=rod.children[0].geometry;geometry.computeBoundingBox();const len=geometry.boundingBox.max.y;
   const protruding=Math.max(.001,length-.37999976),stretch=Math.max(1,protruding/len);
   rod.scale.y=base.get('Work_RamRod').s.y*stretch;rod.position.y=length-len*stretch;
   if(elevate<1e-8){const a=base.get('Work_BoomRam'),r=base.get('Work_RamRod');ram.quaternion.copy(a.q);rod.position.copy(r.p);rod.scale.copy(r.s);}
  }
  car.updateMatrixWorld(true);
 }
 return {...spec,joints,part:joints.get(spec.part),pose,restore,bounds:()=>new T.Box3().setFromObject(car)};
}
