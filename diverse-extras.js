/** Detachable category-specific equipment, all dimensions in car metres. */
export const diverseExtraLabels={'race-telemetry':'Камера телеметрии','race-aerolets':'Дополнительные крылышки','snowcat-shoe-kit':'Запасные звенья гусениц'};
const mat=(T,c,metal=.35)=>new T.MeshStandardMaterial({color:c,metalness:metal,roughness:.41});
function box(T,g,size,pos,color,metal=.35){const o=new T.Mesh(new T.BoxGeometry(...size),mat(T,color,metal));o.position.set(...pos);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
function cyl(T,g,r,h,pos,color,axis='y'){const o=new T.Mesh(new T.CylinderGeometry(r,r,h,18),mat(T,color,.58));o.position.set(...pos);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;o.castShadow=o.receiveShadow=true;g.add(o);return o;}
export function makeDiverseExtra(T,id,t){
 const g=new T.Group();
 if(id==='formula-electric'&&t==='race-telemetry'){
  box(T,g,[.10,.026,.072],[0,.018,0],0x38434c);
  for(const s of [-1,1])box(T,g,[.035,.048,.077],[s*.036,.008,0],0x3e454b);
  box(T,g,[.075,.062,.105],[0,.062,.025],0x28353c);
  cyl(T,g,.027,.014,[0,.064,.084],0x9caeb3,'z');cyl(T,g,.019,.016,[0,.064,.096],0x244d56,'z');
  box(T,g,[.026,.009,.038],[0,.098,.024],0xe9a33c);g.position.set(0,1.138,-.61);
 }else if(id==='formula-electric'&&t==='race-aerolets'){
  for(const s of [-1,1]){box(T,g,[.05,.08,.28],[s*.205,.035,0],0x24313a);
   for(const a of [-1,1]){const v=box(T,g,[.12,.025,.225],[s*.27,.045+a*.033,.008],0xe4ddbb);v.rotation.z=s*.16;}
   for(const z of [-.09,.09])cyl(T,g,.011,.029,[s*.21,.086,z],0x9ea8aa);}
  g.position.set(0,.39,1.43);
 }else if(id==='alpine-snowcat'&&t==='snowcat-shoe-kit'){
  for(const s of [-1,1]){box(T,g,[.075,.19,.075],[s*.45,.09,0],0x313d44);box(T,g,[.05,.11,.08],[s*.45,.03,.07],0x70818a);cyl(T,g,.017,.024,[s*.45,.15,-.045],0xb8c1c3,'z');}
  for(let i=0;i<3;i++){box(T,g,[.65,.046,.09],[0,.105+i*.055,0],0x343b3c);box(T,g,[.73,.030,.043],[0,.12+i*.055,-.052],0x79868a);}
  g.position.set(0,1.69,-1.65);
 }else return null;
 g.userData.extra=t;return g;
}
