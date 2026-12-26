// Loader Tractor and articulated backhoe adaptation. Geometry of excavator arm,
// cylinders and its Dig clip are original Vinish.Dev assets under CC BY 4.0.
const rigs=new WeakMap();
export function cloneTractorPart(source){
 const g=source.clone(true);
 g.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();const cm=m=>{const x=m.clone();for(const k of Object.keys(x))if(x[k]?.isTexture)x[k]=x[k].clone();return x};o.material=Array.isArray(o.material)?o.material.map(cm):cm(o.material);}});
 return g;
}
function block(T,g,x,y,z,w,h,d,c,metal=.48){const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,metalness:metal,roughness:.52}));o.position.set(x,y,z);g.add(o);return o}
function segment(T,g,r,c){const o=new T.Mesh(new T.CylinderGeometry(r,r,1,16),new T.MeshStandardMaterial({color:c,metalness:.65,roughness:.44}));g.add(o);return o}
function align(T,o,a,b){const v=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());o.scale.y=v.length();}
export function makeTractorBackhoe(T,template){
 if(!template)return new T.Group();
 const g=new T.Group();g.name='Tractor_Backhoe';g.userData.extra='backhoe';
 // Actual source lower lift arms end at x±.38,y≈.59,z=-2.715; group origin z=-2.65.
 // Two coupling eyes and top link terminate at a steel subframe, then at the real boom hinge.
 const dark=0x454947,steel=0x8c9391,yellow=0xc29132;
 for(const x of [-.38,.38]){
  block(T,g,x,.59,-.068,.17,.13,.16,dark);
  align(T,segment(T,g,.069,dark),new T.Vector3(x,.59,-.068),new T.Vector3(x*.54,.76,-.38));
  align(T,segment(T,g,.044,steel),new T.Vector3(x,.68,-.08),new T.Vector3(x*.38,1.22,-.38));
  const pin=segment(T,g,.045,steel);align(T,pin,new T.Vector3(x-.11,.59,-.068),new T.Vector3(x+.11,.59,-.068));
 }
 align(T,segment(T,g,.046,steel),new T.Vector3(0,1.22,.42),new T.Vector3(0,1.24,-.38));
 block(T,g,0,.76,-.37,.91,.17,.24,dark);
 block(T,g,0,1.045,-.41,.36,.56,.27,dark);
 block(T,g,0,1.30,-.42,.37,.11,.30,yellow);
 const pivot=segment(T,g,.065,steel);align(T,pivot,new T.Vector3(-.25,1.31,-.42),new T.Vector3(.25,1.31,-.42));
 // Real hydraulic mechanism rebased at boom pivot. Scale and height chosen by
 // measuring all 101 samples of Dig: min y -3.961*.32+1.31 = .0425 m above floor.
 const arm=cloneTractorPart(template.scene);arm.position.set(0,1.31,-.42);arm.rotation.y=Math.PI;arm.scale.setScalar(.32);g.add(arm);
 const supports=[];
 for(const sign of [-1,1]){
  const hinge=new T.Vector3(sign*.43,.78,-.47),fixed=new T.Vector3(sign*.31,1.03,-.47);
  const leg=segment(T,g,.079,yellow),cylinder=segment(T,g,.045,dark),rod=segment(T,g,.024,steel);
  const foot=block(T,g,0,0,0,.28,.085,.29,dark);
  supports.push({sign,hinge,fixed,leg,cylinder,rod,foot});
 }
 rigs.set(g,{arm,clip:template.animations.find(a=>a.name==='Dig'),supports});
 poseBackhoeSupports(T,g,0,0);
 return g;
}
export function backhoeAnimation(g){return rigs.get(g)||null;}
export function poseBackhoeSupports(T,g,p,bodyY=0){
 const r=rigs.get(g);if(!r)return;
 for(const a of r.supports){
  const fold=new T.Vector3(a.sign*.65,1.21,-.47),plant=new T.Vector3(a.sign*1.12,Math.max(-.3,.085-bodyY),-.57),tip=fold.lerp(plant,p);
  align(T,a.leg,a.hinge,tip);const mid=a.hinge.clone().lerp(tip,.64),join=a.fixed.clone().lerp(mid,.60);
  align(T,a.cylinder,a.fixed,join);align(T,a.rod,join,mid);
  a.foot.position.copy(tip);a.foot.position.y-=.03;
  a.foot.rotation.z=(1-p)*a.sign*-.65;
 }
}
