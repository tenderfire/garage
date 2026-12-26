import * as T from './vendor/three/three.module.min.js';

const limits={Service_Hood:['x',-55],Service_Door_FL:['y',-65],Service_Door_FR:['y',65],Service_Door_RL:['y',-65],Service_Door_RR:['y',65],Service_Door_REAR:['y',82]};
const paints=[0x3a80cd,0xca343c,0x459355,0xd4d7da];
const paintRx=/^garage_paint(?:_side_cladding)?$/;
const lampName='Body_Headlamp_Headlamp_chrome_bowls';

export function normalizeCar(root){
  root.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(root);
  const size=b.getSize(new T.Vector3()), center=b.getCenter(new T.Vector3());
  const s=.2/Math.max(size.x,size.z);
  if(!Number.isFinite(s)||s<=0)throw new Error('Empty model bounds');
  const g=new T.Group();
  g.scale.setScalar(s);
  g.add(root);
  root.position.sub(new T.Vector3(center.x,b.min.y,center.z));
  g.updateMatrixWorld(true);
  return g;
}

export function prepareInteractive(root){
  const pivots=new Map(),paint=new Set(),lamps=new Set();
  const raycaster=new T.Raycaster();
  let paintIndex=-1,lights=false;
  for(const [name,[axis,deg]] of Object.entries(limits)){
    const obj=root.getObjectByName(name);
    if(!obj||!obj.children.length)throw new Error('Missing pivot '+name);
    pivots.set(name,{obj,axis,rest:obj.rotation[axis],angle:deg*Math.PI/180,open:false});
  }
  root.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of (Array.isArray(o.material)?o.material:[o.material])){
      if(paintRx.test(m.name))paint.add(m);
      if(o.name===lampName && m.emissive)lamps.add(m);
    }
  });
  const lampRest=new Map([...lamps].map(m=>[m,{color:m.emissive.clone(),intensity:m.emissiveIntensity}]));
  if(!paint.size||!lamps.size)throw new Error('Missing materials');
  const toggle=name=>{const p=pivots.get(name);if(!p)return false;p.open=!p.open;return true};
  function turnAllDoors(){
    const doors=[...pivots.entries()].filter(([name])=>name!=='Service_Hood').map(([,p])=>p);
    const open=doors.some(p=>!p.open);for(const p of doors)p.open=open;
  }
  function recolor(){
    paintIndex=(paintIndex+1)%paints.length;for(const m of paint)m.color.setHex(paints[paintIndex]);
  }
  function headlights(){
    lights=!lights;for(const [m,rest] of lampRest){
      m.emissive.copy(rest.color);m.emissiveIntensity=rest.intensity;
      if(lights){m.emissive.setHex(0xffefd6);m.emissiveIntensity=1.65;}
    }
  }
  function update(dt){
    const step=1-Math.exp(-12*Math.max(0,Math.min(dt,.1)));
    for(const p of pivots.values()){
      const target=p.rest+(p.open?p.angle:0);
      p.obj.rotation[p.axis]+=(target-p.obj.rotation[p.axis])*step;
      if(Math.abs(target-p.obj.rotation[p.axis])<.001)p.obj.rotation[p.axis]=target;
    }
  }
  function classify(o){
    for(let n=o;n;n=n.parent){
      if(pivots.has(n.name))return n.name;
      if(/^Body_Headlamp_/.test(n.name)&&!/_paint$/.test(n.name))return 'lights';
      if(n===root)break;
    }
    const mats=Array.isArray(o.material)?o.material:[o.material];
    return mats.some(m=>paint.has(m))?'paint':null;
  }
  function tapRay(origin,direction){
    root.updateWorldMatrix(true,true);
    raycaster.set(origin,direction);
    const hit=raycaster.intersectObject(root,true).find(h=>{
      for(let o=h.object;o;o=o.parent){if(!o.visible)return false;if(o===root)break;}return true;
    });
    const kind=hit&&classify(hit.object);
    if(kind==='lights')headlights();
    else if(kind==='paint')recolor();
    else if(kind)toggle(kind);
    return kind||null;
  }
  const closeAll=()=>{for(const p of pivots.values())p.open=false;};
  const closed=()=>[...pivots.values()].every(p=>!p.open&&Math.abs(p.obj.rotation[p.axis]-p.rest)<.012);
  return {closeAll,closed,toggle,turnAllDoors,recolor,headlights,update,tapRay,classify,pivots,paint,lamps};
}
