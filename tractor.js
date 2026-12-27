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
// A real pile, loose falling soil clods and a receiving pile. No overlay or sprite.
const smooth=(x)=>x*x*(3-2*x);
const ramp=(p,a,b)=>smooth(Math.max(0,Math.min(1,(p-a)/(b-a))));
function soil(T,w,d,h){
 const g=new T.Group(),geo=new T.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),noise=1+.09*Math.sin(x*17+z*13)*Math.sin(z*12-y*9);p.setXYZ(i,x*w*.5*noise,y*h*noise,z*d*.5*noise);}geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({color:0x89664d,roughness:.98,flatShading:false}),m=new T.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;g.add(m);
 for(let i=0;i<19;i++){const a=i*2.399963,rr=.30+.54*((i*17%19)/19),c=new T.Mesh(new T.IcosahedronGeometry(.034+.025*(i%3),0),new T.MeshStandardMaterial({color:[0xb18a63,0x7d5942,0x9d7758][i%3],roughness:1}));c.position.set(Math.cos(a)*w*.5*rr,Math.sqrt(Math.max(0,1-rr*rr))*h,Math.sin(a)*d*.5*rr);c.rotation.set(i,.6*i,2*i);c.castShadow=true;g.add(c);}return g;
}
export function makeDigGround(T,root,{x=0,z,width=2,scoop,tip,sampleLip,bucket}){
 const g=new T.Group();g.name='TractorDigSoil';root.add(g);
 const src=soil(T,width*.88,1.20,.44);src.position.set(x,.012,z);g.add(src);
 const center=root.worldToLocal(sampleLip(tip+.025)).setY(.012);
 const dst=soil(T,width*.76,.82,.22);dst.position.copy(center);dst.visible=false;g.add(dst);
 let carried=null;
 if(bucket){
  carried=soil(T,width*.76,.68,.26);carried.position.set(0,.04,.45);
  carried.visible=false;bucket.add(carried);
 }
 const chunks=[];
 for(let i=0;i<20;i++){
  const radius=.058+.024*(i%3),start=tip+i*.0028,offset=(i%7-3)*width*.09;
  const from=root.worldToLocal(sampleLip(start));from.x+=offset;
  const to=new T.Vector3(center.x+offset,radius,center.z+.32*Math.sin(i*2.4));
  const m=new T.Mesh(new T.IcosahedronGeometry(radius,0),new T.MeshStandardMaterial({color:[0x87644b,0xa27b54,0x795b43][i%3],roughness:1}));
  m.position.copy(from);m.castShadow=true;m.visible=false;g.add(m);chunks.push({m,from,to,start});
 }
 g.userData.dig={src,dst,chunks,scoop,tip,carried};return g;
}
export function poseDigGround(g,p){
 const {src,dst,chunks,scoop,tip,carried}=g.userData.dig;
 const take=ramp(p,...scoop),dump=ramp(p,tip+.09,tip+.16);
 src.scale.set(1-.48*take,1-.80*take,1-.36*take);
 dst.visible=dump>0;dst.scale.set(1,dump,1);
 if(carried){
  const amount=take*(1-ramp(p,tip,tip+.055));
  carried.visible=amount>0;carried.scale.y=amount;
 }
 for(let i=0;i<chunks.length;i++){
  const {m,from,to,start}=chunks[i],f=Math.min(1,Math.max(0,(p-start)/.10));
  m.visible=p>=start;
  if(m.visible){
   m.position.lerpVectors(from,to,f);m.position.y=from.y+(to.y-from.y)*f*f;
   m.rotation.set(3*f+i,2*f,5*f);
  }
 }
}
const legacyDigRigs=new WeakMap();
export function makeLegacyDigRig(T,g,{armParts,bucketParts,hydraulics,armPivot,bucketPivot,lip}){
 const boom=new T.Group(),bucket=new T.Group();boom.name='LegacyLoaderArm';bucket.name='LegacyLoaderBucket';boom.position.set(...armPivot);g.add(boom);g.updateMatrixWorld(true);for(let o of armParts)boom.attach(o);bucket.position.set(...bucketPivot);g.add(bucket);g.updateMatrixWorld(true);boom.attach(bucket);for(let o of bucketParts)bucket.attach(o);
 const lipNode=new T.Object3D();lipNode.position.set(...lip);g.add(lipNode);g.updateMatrixWorld(true);bucket.attach(lipNode);
 const cargo=soil(T,1.60,.69,.32);cargo.position.set(0,-.31,.45);cargo.visible=false;bucket.add(cargo);
 const rams=hydraulics.map(h=>{const a=new T.Vector3(...h.base),b=new T.Vector3(...h.tip),aNode=new T.Object3D(),bNode=new T.Object3D();g.add(aNode,bNode);aNode.position.copy(a);bNode.position.copy(b);g.updateMatrixWorld(true);if(h.between==='bucket'){boom.attach(aNode);bucket.attach(bNode);}else boom.attach(bNode);return {a:aNode,b:bNode,cylinder:segment(T,g,h.r,0x39443e),rod:segment(T,g,h.rod,0xc0c8c0)};});
 legacyDigRigs.set(g,{boom,bucket,lipNode,rams,cargo});poseLegacyDigRig(T,g,1,0);return g;
}
export function poseLegacyDigRig(T,g,p,bodyY){const r=legacyDigRigs.get(g);if(!r)return g.getWorldPosition(new T.Vector3());const {boom,bucket,lipNode,rams,cargo}=r;
 let tuck=ramp(p,.12,.25),raise=ramp(p,.25,.46),tip=ramp(p,.51,.62),reset=ramp(p,.73,.96);let groundPitch=Math.min(.18,Math.max(0,(bodyY+.08)/3.2));boom.rotation.x=(groundPitch*ramp(p,0,.10)*(1-raise)-.87*raise)*(1-reset);bucket.rotation.x=(-.46*tuck+1.12*tip)*(1-reset);if(p>=.96){boom.rotation.x=0;bucket.rotation.x=0;}cargo.visible=p>.13&&p<.69;cargo.scale.set(1,Math.max(.001,tuck*(1-ramp(p,.55,.69))),1);
 g.updateWorldMatrix(true,true);for(const q of rams){const a=g.worldToLocal(q.a.getWorldPosition(new T.Vector3())),b=g.worldToLocal(q.b.getWorldPosition(new T.Vector3())),mid=a.clone().lerp(b,.62);align(T,q.cylinder,a,mid);align(T,q.rod,mid,b);}return lipNode.getWorldPosition(new T.Vector3());
}
