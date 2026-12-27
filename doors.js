// Functional, model-specific interchangeable body parts. Panels share the real paint
// material of their stock door; glass, gaskets, handles and hardware are separate.
const records=new WeakMap();
const labels={original:'Заводская деталь',glazed:'Раздвижная со стеклом',blank:'Раздвижная глухая','swing-solid':'Распашная глухая','swing-glazed':'Распашная со стеклом','double-solid':'Две распашные створки','double-glazed':'Две створки со стеклом','mesh-gate':'Решётчатый задний борт','panel-gate':'Сплошной задний борт','solid-rear':'Глухая задняя дверь','glazed-rear':'Задняя дверь со стеклом'};
const variantIds=new Set(Object.keys(labels));
export const doorLabel=k=>labels[k]||labels.original;
export function isDoorPaint(m,n){return !!m&&(/^garage_paint(?:_|$)/i.test(m.name||'')||(m.name||'').startsWith(n+'_paint_')||['front_door','tailgate','rear_door','sliding_door'].some(t=>(m.name||'').startsWith(n+'_'+t+'_pbr')))&&!/glass|trim|rim|hubcap|rubber|charcoal|handle|window|tire/i.test(m.name||'');}
export function normalizeDoorId(k){return typeof k==='string'&&variantIds.has(k)?k:'original';}
export function doorChoices(n,d){
 if(!d)return [];
 if(n==='delivery-van'&&/sliding_door$/i.test(d.name))return ['original','glazed','swing-solid','swing-glazed','double-solid','double-glazed'];
 if(n==='minivan'&&/sliding_door$/i.test(d.name))return ['original','blank','swing-glazed','swing-solid'];
 if(n==='vip-luxury-van'&&/sliding_door$/i.test(d.name))return ['original','blank','swing-glazed','swing-solid'];
 if(/tailgate$/i.test(d.name)&&['pickup-truck','vintage-truck','desert-performance-pickup'].includes(n))return ['original','mesh-gate']; // only a flat cargo-bed gate, never a glass SUV liftgate
 if(n==='off-road-4x4'&&/rear_door$/i.test(d.name))return ['original','glazed-rear'];
 return ['original']; // no implausible "door" conversion on tents, forklift or front-opening microcar.
}
export function wrapDoor(T,d){
 if(!d||!d.isMesh)return d;
 const p=d.parent,g=new T.Group();g.name=d.name;g.position.copy(d.position);g.quaternion.copy(d.quaternion);g.scale.copy(d.scale);g.userData={...d.userData};
 p.add(g);g.add(d);d.position.set(0,0,0);d.quaternion.identity();d.scale.set(1,1,1);return g;
}
function setup(T,d,n){
 let r=records.get(d);if(r)return r;
 const stock=[];d.traverse(o=>{if(o.isMesh&&o.userData.sticker===undefined&&!o.userData.doorBuilt&&!o.userData.extra&&!o.userData.doorAccessory){
  const m=Array.isArray(o.material)?o.material[0]:o.material;
  const paint=isDoorPaint(m,n),glass=/glass|window/i.test(m?.name||''),tire=/tire|rim|hubcap/i.test(m?.name||''),trim=/trim|chrome|handle/i.test(m?.name||'');
  if(o.userData.doorStockVisible===undefined)o.userData.doorStockVisible=o.visible;
  stock.push({o,m,paint,glass,tire,trim});
 }});
 const paint=stock.find(a=>a.paint)?.m;
 r={style:'original',stock,paint,parts:[],leaves:[],open:0};records.set(d,r);return r;
}
function rounded(T,x,y,w,h,r){
 r=Math.min(r,w/3,h/3);const s=new T.Shape();s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}
function mesh(T,parent,geo,mat){const o=new T.Mesh(geo,mat);o.userData.doorBuilt=true;parent.add(o);return o;}
function plate(T,group,s,mat,depth,side,offset,shift=0){
 const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:5});
 if(side){g.rotateY(Math.PI/2);g.translate(offset,0,shift);}else g.translate(shift,0,offset);
 return mesh(T,group,g,mat);
}
function box(T,group,w,h,d,x,y,z,mat){
 const o=mesh(T,group,new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);return o;
}
function clearBuilt(d,r,disposeGeometry=true){
 const gone=d.children.filter(o=>o.userData.doorBuiltRoot);
 for(const o of gone){o.removeFromParent();if(disposeGeometry)o.traverse(x=>{if(x.isMesh){x.geometry?.dispose();if(x.material?.userData?.doorOwned)x.material.dispose();}});}
 r.parts=[];r.leaves=[];r.open=0;
}
function material(T,color,metalness=0,roughness=.45,opacity=1){
 const m=new T.MeshStandardMaterial({color,metalness,roughness,transparent:opacity<1,opacity,side:T.DoubleSide});
 m.userData.doorOwned=true;return m;
}
function variantRoot(T,d){let g=new T.Group();g.userData.doorBuiltRoot=true;d.add(g);return g;}
function makeVanDoor(T,d,r,n,style){
 const split=style.startsWith('double-'),glazed=style.includes('glazed'),swing=style.startsWith('swing-')||split;
 const W=n==='minivan'?1.23:1.22,H=n==='minivan'?1.232:1.521,P=-.018,thick=n==='minivan'?.08:.041;
 const main=variantRoot(T,d),paint=r.paint;
 if(!paint)return;
 const seal=material(T,0x272d2c,0,.68),darkGlazing=material(T,0x405e65,.18,.17,.71),grip=material(T,n==='minivan'?0xb8bdba:0x353c3a,.35,.37),metal=material(T,0x686f6c,.56,.47);
 // Stock sliding door is authentic; generated swing and split doors fit exactly its opening.
 const panel=(start,end,pivot,angle)=>{
  const width=end-start,g=new T.Group();g.position.z=-pivot;main.add(g);r.leaves.push({o:g,angle});
  const u=start+.006, w=width-.012, radius=split?.032:.055,sh=rounded(T,u,0,w,H,radius);
  let glassRect=null;
  if(glazed){const margin=Math.min(.135,w*.17),bottom=H*.49,vh=H*.40;glassRect=[u+margin,bottom,w-2*margin,vh,.055];sh.holes.push(rounded(T,...glassRect));}
  plate(T,g,sh,paint,thick,true,P,pivot);
  // A continuous black rubber window frame, a genuine opening in the sheet metal,
  // and a recessed lightly tinted glass pane rather than a coloured rectangle overlay.
  if(glassRect){let [x,y,a,b,rr]=glassRect,frame=rounded(T,x-.008,y-.008,a+.016,b+.016,rr+.008);frame.holes.push(rounded(T,x+.026,y+.026,a-.052,b-.052,rr*.7));
    plate(T,g,frame,seal,.025,true,P-.006,pivot);
    plate(T,g,rounded(T,x+.023,y+.023,a-.046,b-.046,rr*.72),darkGlazing,.011,true,P+.014,pivot);
  }
  // Real grip at the opening edge; side-hinged replacements receive visible hinge plates.
  const hU=split?(start===0?end-.11:start+.11):swing?end-.17:start+.18;
  box(T,g,.035,.054,.17,P-.014,H*.36,-hU+pivot,grip);
  if(swing){const edge=pivot===start?start+.045:end-.045;for(let y of [H*.18,H*.82]){
    box(T,g,.045,.080,.105,P-.022,y,-edge+pivot,metal);
  }}
  if(!swing){box(T,g,.014,.026,w*.82,P-.008,H*.38,-(start+width*.50)+pivot,seal);}
  // Minivan body side slopes inward at the top. Warp matching outer faces and glazing.
  if(n==='minivan')g.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position&&o.geometry.type==='ExtrudeGeometry'){let a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i);a.setX(i,a.getX(i)+Math.max(0,y-H*.43)*.13);}a.needsUpdate=true;o.geometry.computeVertexNormals();}});
 };
 if(split){panel(0,W/2,0,1.43);panel(W/2,W,W,-1.43);}else panel(0,W,0,0);
 r.parts.push(main); // group is omitted when stock is shown.
}
function makeGate(T,d,r,n){
 const main=variantRoot(T,d);r.parts.push(main);
 const b=new T.Box3();for(const a of r.stock){if(!a.paint)continue;a.o.geometry.computeBoundingBox();const bb=a.o.geometry.boundingBox.clone();a.o.updateWorldMatrix(true,false);d.updateWorldMatrix(true,false);bb.applyMatrix4(d.matrixWorld.clone().invert().multiply(a.o.matrixWorld));b.union(bb);}
 if(b.isEmpty())return;
 const w=b.max.x-b.min.x,h=b.max.y-b.min.y,c=(b.min.x+b.max.x)/2,y=b.min.y,z=(b.min.z+b.max.z)/2;
 const frame=material(T,0x424b47,.42,.48),meshMat=material(T,0x65706b,.55,.44),hand=material(T,0x252c29,.22,.5);
 for(let xx of [c-w/2+.033,c+w/2-.033])box(T,main,.064,h,.065,xx,y+h/2,z,frame);
 for(let yy of [y+.031,y+h-.031])box(T,main,w,.061,.065,c,yy,z,frame);
 for(let i=1;i<13;i++)box(T,main,.022,h-.09,.02,c-w/2+i*w/13,y+h/2,z,meshMat);
 for(let i=1;i<4;i++)box(T,main,w-.10,.021,.022,c,y+i*h/4,z,meshMat);
 box(T,main,.19,.055,.037,c,y+h-.055,z-.042,hand);
}
function makeRear(T,d,r,style){
 const main=variantRoot(T,d);r.parts.push(main);const paint=r.paint;if(!paint)return;
 // The factory model's rear panel is solid. Replace it with a genuinely glazed
 // cut-out panel, preserving the original spare and its steel carrier/attachment.
 const x=.12,y=.735,w=1.00,h=.41,outer=rounded(T,0,0,1.24,1.26,.058);
 outer.holes.push(rounded(T,x,y,w,h,.060));plate(T,main,outer,paint,.032,false,-.006);
 const seal=material(T,0x272d2c,0,.66),pane=material(T,0x435f65,.22,.20,.74);
 const s=rounded(T,x-.016,y-.016,w+.032,h+.032,.068);s.holes.push(rounded(T,x+.026,y+.026,w-.052,h-.052,.045));
 plate(T,main,s,seal,.018,false,-.018);plate(T,main,rounded(T,x+.022,y+.022,w-.044,h-.044,.046),pane,.012,false,.006);
}
function makePremiumBlank(T,d,r){const main=variantRoot(T,d);r.parts.push(main);if(!r.paint)return;d.updateWorldMatrix(true,true);const inv=d.matrixWorld.clone().invert();for(const a of r.stock){if(!a.glass)continue;const clone=mesh(T,main,a.o.geometry.clone(),r.paint);a.o.updateWorldMatrix(true,false);clone.applyMatrix4(inv.clone().multiply(a.o.matrixWorld));}}
function makePremiumHinges(T,d,r){const main=variantRoot(T,d);r.parts.push(main);const steel=material(T,0x535f60,.62,.40);for(const y of [-.50,.50]){box(T,main,.045,.112,.14,-.080,y,.53,steel);const hinge=mesh(T,main,new T.CylinderGeometry(.026,.026,.13,12),steel);hinge.position.set(-.092,y,.575);}}
export function configureDoor(T,d,n,style,{disposeGeometry=true}={}){
 if(!d)return 'original';const r=setup(T,d,n);
 style=normalizeDoorId(style);if(!doorChoices(n,d).includes(style))style='original';
 clearBuilt(d,r,disposeGeometry);
 r.style=style;
 // Only toggle factory panel geometry / glazing when a replacement is active.
 // Do not touch the independently installed spare wheel, carrier, etc.
 const premiumBlank=n==='vip-luxury-van'&&['blank','swing-solid'].includes(style),replaceVan=n==='delivery-van'&&style!=='original'||n==='minivan'&&style!=='original',replaceGate=style==='mesh-gate',replaceRear=n==='off-road-4x4'&&style==='glazed-rear';
 for(const a of r.stock){if(a.o.userData.extra)continue;let replaced=(premiumBlank&&(a.glass||/frit/i.test(a.m?.name||'')))||(replaceVan&&(a.paint||a.glass||a.trim))||(replaceGate&&(a.paint||a.trim||/bed_liner|plastic|gap|seal/i.test(a.m?.name||'')))||(replaceRear&&a.paint);if(replaced)a.o.visible=false;else if(n!=='off-road-4x4'||a.paint||a.glass)a.o.visible=a.o.userData.doorStockVisible!==false;}
 if(premiumBlank)makePremiumBlank(T,d,r);
 else if(replaceVan)makeVanDoor(T,d,r,n,style);
 else if(replaceGate)makeGate(T,d,r,n);
 else if(style==='solid-rear'||style==='glazed-rear')makeRear(T,d,r,style);
 if(n==='vip-luxury-van'&&style.startsWith('swing-'))makePremiumHinges(T,d,r);
 let idx=0;for(const g of r.parts)g.traverse(o=>{if(o.isMesh&&o.userData.doorBuilt)o.name='door_variant_'+style+'_'+idx++;});
 return style;
}
export function currentDoorStyle(d){return records.get(d)?.style||'original';}
export function doorOpenAmount(d){return records.get(d)?.open||0;}
export function setDoorOpenAmount(d,v){const r=records.get(d);if(!r)return;r.open=v;for(const q of r.leaves)q.o.rotation.y=q.angle*v;}
export function slidingDoorOffset(T,amount,x,y,z){
 const travel=(start,end)=>T.MathUtils.smoothstep(amount,start,end);
 return new T.Vector3(x*travel(0,.23),y*travel(0,.23),z*travel(.18,1));
}
export function visibleDoorBounds(T,door){
 door.updateWorldMatrix(true,true);
 const bounds=new T.Box3(),meshBounds=new T.Box3();
 door.traverseVisible(o=>{
  if(!o.isMesh||o.userData.sprayOverlay||o.userData.sticker!==undefined)return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  meshBounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
  bounds.union(meshBounds);
 });
 return bounds;
}
export function cloneDoorForPhoto(T,d,n,style){
 const obj=d.clone(true);obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.visible=true;
 const remove=[];obj.traverse(o=>{if(o.userData.extra||o.userData.doorBuiltRoot)remove.push(o);});for(const o of remove)o.removeFromParent();
 const mats=new Map();obj.traverse(o=>{if(o.isMesh){const clone=m=>{if(!mats.has(m))mats.set(m,m.clone());return mats.get(m)};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);if(o.userData.doorStockVisible!==undefined)o.visible=o.userData.doorStockVisible;}});
 configureDoor(T,obj,n,style,{disposeGeometry:false});if(style.startsWith('double-'))setDoorOpenAmount(obj,.24);return obj;
}
