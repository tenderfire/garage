// Pop-up hard shell. The end scissor links slide in horizontal rails, keeping
// their length constant as the top rises. Local y=0 rests on the roof bars.
export function buildRoofTent(T, base, compact) {
 const length=compact?1.71:1.98, width=1.36, half=length/2;
 const dark=0x20333a, alloy=0xb3bebe, fly=0xe49438, canvas=0xf1b758, piping=0x924626;
 const materials=new Map();
 function material(color){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({
   color,metalness:color===alloy?.67:.04,roughness:color===alloy?.34:.68
  }));
  return materials.get(color);
 }
 function mesh(parent,geo,color,x,y,z){
  const piece=new T.Mesh(geo,material(color));
  piece.position.set(x,y,z);parent.add(piece);return piece;
 }
 const cube=new T.BoxGeometry();
 function bar(parent,color,w,h,d,x,y,z){
  const part=mesh(parent,cube,color,x,y,z);part.scale.set(w,h,d);return part;
 }
 function panel(parent,color,w,h,d,r,x,y,z){
  const s=new T.Shape(),a=w/2,b=h/2;
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
  s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);
  s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const geom=new T.ExtrudeGeometry(s,{depth:d,bevelThickness:.006,bevelSize:.006,bevelSegments:2,curveSegments:4});
  geom.translate(0,0,-d/2);return mesh(parent,geom,color,x,y,z);
 }
 const top=new T.Group(),fabric=new T.Group(),links=[],pivots=[];
 base.add(top,fabric);fabric.position.y=.082;
 panel(base,dark,width,length,.08,.105,0,.045,0).rotation.x=-Math.PI/2;
 panel(top,dark,width,length,.05,.105,0,.025,0).rotation.x=-Math.PI/2;
 panel(top,0xe9e5d7,width-.016,length-.016,.082,.14,0,.088,0).rotation.x=-Math.PI/2;
 for(let i=-2;i<=2;i++)bar(top,0xd4d3c7,.066,.021,length-.34,i*.206,.135,0);
 bar(fabric,fly,1.22,1,length-.20,0,.5,0);
 for(const side of [-1,1]){
  const wall=new T.Group();wall.position.x=side*.612;wall.rotation.y=side*Math.PI/2;fabric.add(wall);
  panel(wall,canvas,length-.29,.85,.009,.05,0,.50,0);
  panel(wall,piping,1.06,.61,.012,.14,0,.50,.014);
  panel(wall,dark,1.01,.56,.012,.13,0,.50,.026);
  panel(wall,0x40585c,.94,.48,.012,.11,0,.50,.036);
  for(const z of [-.25,0,.25])bar(wall,dark,.018,.5,.015,z,.50,.047);
  // Rolled rain flap and straps stay attached to the rising shell.
  const roll=mesh(top,new T.CylinderGeometry(.047,.047,1.09,16),fly,side*.634,-.075,0);
  roll.rotation.x=Math.PI/2;
  for(const z of [-.42,.42]){
   mesh(top,new T.CylinderGeometry(.051,.051,.035,16),dark,side*.634,-.075,z).rotation.x=Math.PI/2;
   bar(top,dark,.034,.084,.035,side*.647,-.03,z);
  }
  for(const z of [-half+.19,half-.19]){
   bar(base,alloy,.025,.048,.077,side*.685,.058,z);
   bar(top,dark,.024,.044,.094,side*.685,.027,z);
  }
  const end=side*(half-.094);
  panel(fabric,piping,.82,.58,.012,.08,0,.5,end);
  panel(fabric,0x344c51,.76,.52,.014,.07,0,.5,end+side*.014);
  for(const q of [-1,1]){
   const link=bar(base,alloy,1.14,.033,.024,0,0,side*(half-.05+q*.015));
   links.push({link,q});
  }
  const pin=mesh(base,new T.CylinderGeometry(.034,.034,.081,14),dark,0,0,side*(half-.05));
  pin.rotation.x=Math.PI/2;pivots.push(pin);
 }
 base.userData.pose=p=>{
  const height=.035+1.01*p;
  fabric.scale.y=height;
  top.position.y=fabric.position.y+height;
  const mid=fabric.position.y+height/2;
  for(const {link,q} of links){link.position.y=mid;link.rotation.z=q*Math.asin(height/1.14);}
  for(const pin of pivots)pin.position.y=mid;
 };
 base.userData.pose(0);
}
