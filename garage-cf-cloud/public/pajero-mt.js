// Original game geometry inspired by the open voids, staggered center blocks and
// scalloped shoulders of a contemporary M/T. X is the rotating wheel axle.
// This is not a vendor asset: every tread lug, rim spoke, barrel and fastener
// below is a real solid/mesh (the opposite faces are also modeled).
export function makePajeroMT(T,r,stockWidth){
 const g=new T.Group();g.name='Pajero_Mud_Terrain';
 const mat=(color,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const rubber=mat(0x17191a,.015,.88),tread=mat(0x222526,.02,.83),sidewall=mat(0x272a29,.015,.85),alloy=mat(0x686f70,.82,.32),machined=mat(0xadb5b4,.87,.27),dark=mat(0x252b2e,.63,.40),bolt=mat(0x969b98,.85,.31);
 const half=Math.max(.086,stockWidth*.49),disc=.56*r;
 const mesh=(geo,m)=>new T.Mesh(geo,m);
 function lathe(profile,m){const o=mesh(new T.LatheGeometry(profile.map(([rad,x])=>new T.Vector2(rad,x)),80),m);o.rotation.z=Math.PI/2;g.add(o);return o;}
 // The crown sits below the tread; the bulging sidewalls sit outside the rim lip.
 lathe([[disc-.009,-half*.77],[disc+.008,-half*.91],[r*.71,-half*.985],[r*.83,-half],[r*.906,-half*.85],[r*.935,-half*.54],[r*.942,-half*.26],[r*.942,0],[r*.942,half*.26],[r*.935,half*.54],[r*.906,half*.85],[r*.83,half],[r*.71,half*.985],[disc+.008,half*.91],[disc-.009,half*.77],[disc-.009,-half*.77]],rubber);
 // Make a radial chamfered prism in the X/Z tangent plane. All four sidewalls
 // are solid and the narrow bevel gives individual tread blocks clean edges.
 function prism(poly,height,widthScale,lengthScale,m){
  const s=new T.Shape();poly.forEach(([x,z],i)=>{const a=x*widthScale,b=z*lengthScale;i?s.lineTo(a,b):s.moveTo(a,b)});s.closePath();
  const depth=height*.64,bevel=Math.min(height*.18,r*.013);
  const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:1,steps:1});
  // shape xy -> wheel tangent xz; extrusion +z -> outward +y.
  geo.rotateX(-Math.PI/2);geo.translate(0,-depth/2,0);geo.computeVertexNormals();return {geo,m,height:depth+bevel*2};
 }
 const pitch=2*Math.PI/27,tangent=r*pitch;
 // Staggered interlocking irregular central lugs, with independent split outer blocks.
 // Alternating offsets and bevels deliberately leave wide mud-release channels.
 const center=prism([[-.48,-.41],[.19,-.45],[.49,-.13],[.28,.08],[.48,.36],[-.11,.47],[-.47,.21],[-.25,.04]],r*.075,half*.80,tangent*.79,tread),
  shoulder=prism([[-.47,-.43],[.37,-.40],[.46,-.08],[.18,.05],[.45,.38],[-.30,.43],[-.46,.17]],r*.070,half*.75,tangent*.84,tread),
  sideBlock=prism([[-.46,-.36],[.35,-.44],[.49,-.08],[.22,.13],[.41,.40],[-.44,.36]],r*.065,half*.39,tangent*.62,sidewall);
 function ringLugs(shape,side,axial,radial,phase,tilt,zigzag){
  const inst=new T.InstancedMesh(shape.geo.clone(),shape.m,27),dummy=new T.Object3D();inst.castShadow=true;inst.receiveShadow=true;
  for(let i=0;i<27;i++){
   const a=(i+phase)*pitch,sign=i%2?1:-1;
   const rotateRadial=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a),localTilt=new T.Quaternion().setFromEuler(new T.Euler(0,side*(zigzag?sign*.16:.10),-side*tilt));
   dummy.quaternion.copy(rotateRadial).multiply(localTilt);dummy.position.set(side*(axial+sign*zigzag*half),Math.cos(a)*radial,Math.sin(a)*radial);dummy.scale.set(1,1,1);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate=true;inst.computeBoundingBox();inst.computeBoundingSphere();g.add(inst);
 }
 for(const side of [-1,1]){
  ringLugs(center,side,half*.22,r*.962,side<0?.02:.51,0,.035);
  ringLugs(shoulder,side,half*.68,r*.929,side<0?.55:.04,.22,.025);
  ringLugs(sideBlock,side,half*.93,r*.852,side<0?.30:.80,.85,0);
 }
 center.geo.dispose();shoulder.geo.dispose();sideBlock.geo.dispose();
 // The barrel and lip remain recessed within the rubber sidewall. Open deep
 // spaces between sculptured spokes reveal a dark interior instead of a flat disk.
 lathe([[disc*.84,-half*.78],[disc,-half*.79],[disc,-half*.65],[disc*.94,-half*.58],[disc*.94,half*.58],[disc,half*.65],[disc,half*.79],[disc*.84,half*.78],[disc*.88,half*.64],[disc*.87,-half*.64],[disc*.84,-half*.78]],alloy);
 function cylinder(rad1,rad2,depth,x,m,sides=48){const o=mesh(new T.CylinderGeometry(rad1,rad2,depth,sides),m);o.rotation.z=Math.PI/2;o.position.x=x;g.add(o);return o;}
 function torus(rad,tube,x,m){const o=mesh(new T.TorusGeometry(rad,tube,8,72),m);o.rotation.y=Math.PI/2;o.position.x=x;g.add(o);}
 // Internal axle drum, not a blocking plate at the face of the rim.
 cylinder(disc*.77,disc*.77,half*.35,0,dark,48);
 const spokePoly=[[-.067,.14],[-.078,.28],[-.096,.48],[-.063,.535],[.065,.535],[.10,.47],[.073,.28],[.066,.14]];
 function makeSpoke(side){
  // two radial contours, varying depth. A sculpted spoke rises away from the
  // inset hub flange and rolls back into the outer barrel like a cast alloy.
  const n=spokePoly.length,pos=[],ix=[];
  for(let outer of [false,true])for(const [u,v] of spokePoly){let t=(v-.14)/.395;let x=side*half*((outer?.38:.12)+(outer?.34:.27)*t);pos.push(x,r*v,r*u);}
  for(let i=0;i<n;i++){let j=(i+1)%n;ix.push(i,j,n+i,j,n+j,n+i);}
  const flat=spokePoly.map(([u,v])=>new T.Vector2(v,u));for(let tri of T.ShapeUtils.triangulateShape(flat,[])){let [a,b,c]=tri;ix.push(a,c,b,n+a,n+b,n+c);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals();if(side<0){const arr=geo.index.array;for(let i=0;i<arr.length;i+=3)[arr[i+1],arr[i+2]]=[arr[i+2],arr[i+1]];geo.index.needsUpdate=true;geo.computeVertexNormals();}return geo;
 }
 for(let side of [-1,1]){
  torus(disc*.99,r*.011,side*half*.74,machined);torus(disc*.86,r*.007,side*half*.71,alloy);
  torus(r*.704,r*.007,side*half*.986,sidewall);torus(r*.787,r*.004,side*half*.997,sidewall);
  const spokes=new T.InstancedMesh(makeSpoke(side),alloy,6),dummy=new T.Object3D();spokes.castShadow=true;spokes.receiveShadow=true;
  for(let i=0;i<6;i++){dummy.rotation.x=i*Math.PI/3;dummy.updateMatrix();spokes.setMatrixAt(i,dummy.matrix);}spokes.computeBoundingBox();g.add(spokes);
  cylinder(r*.208,r*.223,half*.18,side*half*.40,alloy,48);
  cylinder(r*.114,r*.12,half*.12,side*half*.55,dark,32);
  torus(r*.105,r*.008,side*half*.615,machined);
  for(let i=0;i<6;i++){
   const a=(i+.5)*Math.PI/3;
   let well=cylinder(r*.046,r*.046,half*.035,side*half*.51,dark,24);well.position.y=Math.cos(a)*r*.167;well.position.z=Math.sin(a)*r*.167;
   let nut=cylinder(r*.029,r*.033,half*.092,side*half*.57,bolt,6);nut.position.y=well.position.y;nut.position.z=well.position.z;
  }
  const valve=cylinder(r*.014,r*.018,half*.15,side*half*.73,dark,12);valve.position.y=Math.cos(.29)*disc*.83;valve.position.z=Math.sin(.29)*disc*.83;
 }
 // Combine static metal/rubber elements by material. The detailed hub and
 // sidewall still have real meshes but need only one drawcall per finish.
 const batches=new Map();for(let obj of [...g.children])if(obj.isMesh&&!obj.isInstancedMesh){let a=batches.get(obj.material);if(!a){a=[];batches.set(obj.material,a)}a.push(obj);}
 for(let [m,objects] of batches){if(objects.length<2)continue;let ps=[],ns=[],ix=[],base=0;
  for(let o of objects){o.updateMatrix();let geo=o.geometry.clone().applyMatrix4(o.matrix),p=geo.attributes.position,n=geo.attributes.normal;for(let i=0;i<p.count;i++){ps.push(p.getX(i),p.getY(i),p.getZ(i));ns.push(n.getX(i),n.getY(i),n.getZ(i));}if(geo.index){for(let i=0;i<geo.index.count;i++)ix.push(base+geo.index.getX(i));}else for(let i=0;i<p.count;i++)ix.push(base+i);base+=p.count;geo.dispose();o.geometry.dispose();g.remove(o);}
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('normal',new T.Float32BufferAttribute(ns,3));geo.setIndex(ix);geo.computeBoundingBox();geo.computeBoundingSphere();g.add(mesh(geo,m));
 }
 // Let the rim and every 3D block spin as one rigid assembly. Correct nominal
 // radius to the exact measured overall mesh envelope for ground/spare math.
 g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(g),sz=b.getSize(new T.Vector3()),rad=Math.max(sz.y,sz.z)*.5;g.scale.set(1,r/rad,r/rad);g.updateMatrixWorld(true);
 return g;
}
