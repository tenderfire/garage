// Real-size camping trailer family: all dimensions in metres. Generic designs,
// informed by Niewiadów N126D (3.88 x 1.94 x 2.18 m) and the TOPO2 dimensions.
// Models of the tow vehicles are never resized to fit a trailer.
export const DETAILED_TOW_SPECS=Object.freeze({
 trailer:{width:1.28,length:1.95,floor:.39,height:.44,r:.255,tyre:.155,front:.87,axle:.57},
 teardrop:{width:1.48,length:2.55,floor:.48,height:1.21,r:.32,tyre:.195,front:.93,axle:.57},
 expedition:{width:1.63,length:2.65,floor:.56,height:1.36,r:.36,tyre:.235,front:1.02,axle:.57},
 caravan:{width:1.94,length:2.78,floor:.44,height:1.56,r:.275,tyre:.155,front:1.38,axle:.56}
});
export const TOW_ROAD_WHEEL='Trailer road wheel';
export function rollTrailer(trailer,distance,startAngles){
 const wheels=trailer.children.filter(o=>o.name===TOW_ROAD_WHEEL);
 const radius=trailer.userData.towAxle?.r;
 if(!radius)return;
 wheels.forEach((wheel,i)=>{wheel.rotation.x=startAngles[i]+distance/radius;});
}
export function makeDetailedTow(T,type,m){
 const d=DETAILED_TOW_SPECS[type];if(!d)return null;
 const g=new T.Group();g.name='Detailed '+type;
 const col={frame:0x32383b,steel:0x92999b,black:0x262b2c,rubber:0x212426,trim:0x52686c,cream:0xe6e1d3,blue:0x7d969e,glass:0x203841,reflect:0x405964,copper:0xaf7650,white:0xeae3d5};
 const mat=(c,metal=0,rough=.57)=>new T.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});
 const add=(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,p=g)=>{const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);a.castShadow=a.receiveShadow=true;p.add(a);return a};
 const roundedRect=(w,h,r)=>{r=Math.min(r,w/2,h/2);const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s};
 const roundBox=(w,h,dep,r,c,x,y,z,rx=0,ry=0,rz=0,metal=0)=>{let b=Math.min(.012,dep*.20,r*.2);const geo=new T.ExtrudeGeometry(roundedRect(w,h,r),{depth:dep-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:2,steps:1,curveSegments:8});geo.translate(0,0,-(dep-2*b)/2);return add(geo,mat(c,metal),x,y,z,rx,ry,rz)};
 const box=(w,h,z,c,x,y,zz,metal=0)=>add(new T.BoxGeometry(w,h,z),mat(c,metal),x,y,zz);
 const beam=(a,b,w=.045,h=.065,c=col.frame)=>{a=new T.Vector3(...a);b=new T.Vector3(...b);const o=add(new T.BoxGeometry(w,h,a.distanceTo(b)),mat(c,.35),...a.clone().add(b).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),b.sub(a).normalize());return o};
 const cyl=(r,h,c,x,y,z,axis='y',metal=0,n=32)=>add(new T.CylinderGeometry(r,r,h,n),mat(c,metal),x,y,z,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0);
 const y0=-m.rear[0], f=d.front,b=f+d.length,ax=f+d.length*d.axle,bed=y0+d.floor,top=bed+d.height,r=d.r,tw=d.tyre;
 const hitch=[0,-.045,-.49], axleZ=-ax;
 // A-frame, drawbar coupler and jockey wheel: independently solve tow height and ground.
 for(const q of [-1,1]){beam([q*d.width*.31,bed-.085,-f-.14],hitch,.075,.075);box(.065,.092,d.length-.13,col.frame,q*d.width*.29,bed-.065,-(f+b)/2,.35)}
 box(d.width*.69,.07,.095,col.frame,0,bed-.05,axleZ,.25);cyl(.034,.12,col.steel,0,-.06,-.50,'z',.75);roundBox(.16,.095,.25,.035,col.steel,0,-.035,-.52,0,0,0,.7);
 const jx=-.19,jz=-(f-.20),jy=y0+.36;beam([jx,jy,jz],[jx,bed+.09,jz],.052,.052,col.steel);cyl(.046,.16,col.black,jx,jy-.07,jz,'x',.1);cyl(.028,.17,col.steel,jx,jy-.07,jz,'x',.7);beam([jx,bed+.09,jz],[jx-.11,bed+.09,jz],.024,.024,col.black);
 function wheel(x,y,z,spare=false){const w=new T.Group();w.name=spare?'Trailer spare':TOW_ROAD_WHEEL;w.position.set(x,y,z);g.add(w);
  // Lathed cross section, real recessed dish not an external painted disk. Axis X.
  const p=[[-.48,.67],[-.50,.77],[-.50,.86],[-.46,.94],[-.32,.985],[-.18,1],[.18,1],[.32,.985],[.46,.94],[.50,.86],[.50,.77],[.48,.67],[-.48,.67]].map(([u,v])=>new T.Vector2(v*r,u*tw));
  add(new T.LatheGeometry(p,64),mat(col.rubber,0,.92),0,0,0,0,0,Math.PI/2,w);
  const metal=mat(type==='expedition'?0x596364:0xb8bfc0,.72,.30);const rimR=r*.67;for(let s of [-1,1]){
   const lip=new T.Mesh(new T.TorusGeometry(rimR*.97,.009,8,64),metal);lip.rotation.y=Math.PI/2;lip.position.x=s*tw*.42;w.add(lip);
   add(new T.CylinderGeometry(rimR*.92,rimR*.92,tw*.12,48),metal,s*tw*.27,0,0,0,0,Math.PI/2,w);
   for(let i=0;i<8;i++){const a=i*Math.PI/4;add(new T.CylinderGeometry(r*.05,r*.05,.013,12),mat(col.black),s*tw*.345,Math.cos(a)*r*.46,Math.sin(a)*r*.46,0,0,Math.PI/2,w)}
   add(new T.CylinderGeometry(r*.19,r*.19,tw*.18,32),mat(0x899597,.65,.32),s*tw*.33,0,0,0,0,Math.PI/2,w);for(let i=0;i<5;i++){let a=i*2*Math.PI/5;add(new T.CylinderGeometry(.010,.010,.016,6),mat(col.steel,.7),s*tw*.44,Math.cos(a)*r*.145,Math.sin(a)*r*.145,0,0,Math.PI/2,w)}
  }
  if(type==='expedition'||type==='teardrop'){const block=new T.BoxGeometry(tw*.33,r*.04,r*.14),bm=mat(col.rubber,0,.90),N=40;const mesh=new T.InstancedMesh(block,bm,N*2);const o=new T.Object3D();let j=0;for(let i=0;i<N;i++)for(let q of [-1,1]){let a=(i+(q===1?.45:0))*2*Math.PI/N;o.position.set(q*tw*.19,Math.cos(a)*r*.975,Math.sin(a)*r*.975);o.rotation.set(a,q*.22,0);o.updateMatrix();mesh.setMatrixAt(j++,o.matrix);}w.add(mesh);}
  if(spare)w.rotation.y=Math.PI/2;return w;
 }
 const inset=type==='caravan',wx=inset?d.width/2-tw*.5-.035:d.width/2+tw*.5+.034;
 for(let q of [-1,1]){wheel(q*wx,y0+r,axleZ);if(!inset){const c=y0+r,fR=r+.045,w=tw+.065;const path=new T.CurvePath();let prev=null;for(let i=0;i<=24;i++){let a=i*Math.PI/24;let p=new T.Vector3(q*wx,c+Math.sin(a)*fR,axleZ+Math.cos(a)*fR);if(prev)path.add(new T.LineCurve3(prev,p));prev=p;}const verts=[],idx=[];for(let i=0;i<=24;i++){let a=i*Math.PI/24,yy=c+Math.sin(a)*fR,zz=axleZ+Math.cos(a)*fR;verts.push(q*wx-w/2,yy,zz,q*wx+w/2,yy,zz);if(i<24){let j=i*2;idx.push(j,j+1,j+2,j+1,j+3,j+2)}}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();let m=mat(0x42494b,.25,.43);m.side=T.DoubleSide;add(geo,m);for(let zz of [axleZ-r-.04,axleZ+r+.04])beam([q*d.width*.42,bed-.05,zz],[q*wx,c+.045,zz],.034,.04);}
  roundBox(tw+.04,.14,.026,.008,col.black,q*wx,y0+r-.08,axleZ-r-.06);}
 g.userData.towAxle={y:y0+r,z:axleZ,r};
 if(type==='trailer'){
  box(d.width,.06,d.length,col.steel,0,bed,-(f+b)/2,.12);
  for(let q of [-1,1]){roundBox(d.length,.40,.048,.025,0x939e96,q*(d.width/2-.025),bed+.22,-(f+b)/2,0,Math.PI/2);for(let k=0;k<4;k++)box(.026,.35,.035,col.frame,q*d.width/2,bed+.22,-(f+.24+k*(d.length-.5)/3));}
  for(let z of [-f,-b])roundBox(d.width,.40,.055,.025,0xa0aaa2,0,bed+.22,z);for(let i=0;i<5;i++)box(d.width-.04,.016,.045,0x54605c,0,bed+.034,-(f+.20+i*(d.length-.42)/4));
 }else{
  // Matching shell is built once to final dimensions; no non-uniform scaling of doors/windows or other fittings.
  const s=new T.Shape();const ar=r+.050,arch=type==='caravan', notch=ar*.94;
  s.moveTo(f+.08,bed);if(arch){s.lineTo(ax-notch,bed);s.bezierCurveTo(ax-notch*.90,bed+.12,ax-notch*.46,y0+2*r+.075,ax,y0+2*r+.075);s.bezierCurveTo(ax+notch*.46,y0+2*r+.075,ax+notch*.90,bed+.12,ax+notch,bed)}s.lineTo(b-.10,bed);
  if(type==='teardrop'){s.bezierCurveTo(b+.08,bed+.06,b+.05,bed+.44,b-.18,bed+.71);s.bezierCurveTo(b-.42,top-.08,b-1.08,top,b-1.53,top);s.bezierCurveTo(f+.28,top,f-.03,bed+.89,f+.03,bed+.44);s.quadraticCurveTo(f-.03,bed+.12,f+.08,bed)}
  else{let corner=type==='caravan'?.24:.15;s.quadraticCurveTo(b+.02,bed,b+.02,bed+corner);s.lineTo(b-.02,top-corner);s.quadraticCurveTo(b-.025,top,b-corner,top);s.lineTo(f+corner+.12,top);s.bezierCurveTo(f+.12,top,f+.01,top-corner*.5,f+.01,top-corner);s.lineTo(f-.035,bed+.33);s.quadraticCurveTo(f-.04,bed+.10,f+.08,bed)}s.closePath();
  const bevel=type==='caravan'?.075:.055,geo=new T.ExtrudeGeometry(s,{depth:d.width-2*bevel,bevelEnabled:true,bevelSegments:4,bevelSize:bevel,bevelThickness:bevel,curveSegments:24,steps:1});geo.translate(0,0,-(d.width-2*bevel)/2);geo.rotateY(Math.PI/2);const shell=add(geo,mat(type==='expedition'?0x9ca99e:col.cream,.10,.41));shell.updateMatrixWorld(true);
  // Thin recessed-looking framed windows and door: one coherent material palette and aligned edges.
  for(let q of [-1,1]){const x=q*(d.width/2+.001),rot=q*Math.PI/2,doorW=type==='teardrop'?.64:.60,doorH=type==='teardrop'?.81:type==='expedition'?1.05:1.40,doorZ=-(f+(type==='teardrop'?.89:.68)),doorY=bed+.09+doorH/2;
   roundBox(doorW+.025,doorH+.025,.02,.075,col.frame,x,doorY,doorZ,0,rot);roundBox(doorW-.014,doorH-.014,.019,.066,type==='expedition'?0xaab4a8:col.white,x+q*.012,doorY,doorZ,0,rot);
   const dwh=type==='caravan'?.38:.31,dy=doorY+doorH*.20;roundBox(doorW*.74,dwh,.016,.055,col.black,x+q*.023,dy,doorZ,0,rot);roundBox(doorW*.69,dwh-.035,.013,.047,col.glass,x+q*.033,dy,doorZ,0,rot,.16);roundBox(.095,.023,.02,.008,col.steel,x+q*.03,doorY-.055,doorZ-doorW*.34,0,rot,.7);
   if(type!=='teardrop'){const winZ=-(f+d.length*.70),ww=type==='expedition'?.67:.82,wh=type==='expedition'?.38:.48,wy=top-.49;roundBox(ww,wh,.024,.062,col.frame,x,wy,winZ,0,rot);roundBox(ww-.065,wh-.052,.016,.05,col.glass,x+q*.018,wy,winZ,0,rot,.12);roundBox(ww-.105,.016,.014,.006,col.reflect,x+q*.028,wy+wh*.29,winZ,0,rot);}
   for(let k=0;k<2;k++)roundBox(.025,.105,.023,.005,col.steel,x+q*.025,doorY+(k?-.29:.29)*doorH,doorZ+doorW*.49,0,rot,.4);
   if(type==='caravan'){
    // Painted belt-line and lower trim flush to the actual body, split at door seam.
    const sideStripe=(length,h,centerU,centerY,color)=>{const pa=new T.ShapeGeometry(roundedRect(length,h,Math.min(.018,h*.24)),12),pos=pa.attributes.position,rr=new T.Raycaster();for(let i=0;i<pos.count;i++){const y=pos.getY(i)+centerY,z=-(centerU+pos.getX(i));rr.set(new T.Vector3(q*(d.width+1),y,z),new T.Vector3(-q,0,0));const hit=rr.intersectObject(shell,true)[0];if(!hit)return;const n=hit.face.normal.clone().transformDirection(shell.matrixWorld);pos.setXYZ(i,hit.point.x+n.x*.004,hit.point.y+n.y*.004,hit.point.z+n.z*.004);}pos.needsUpdate=true;pa.computeVertexNormals();let m=mat(color,.04,.62);m.side=T.DoubleSide;add(pa,m);};
    const stripeL=d.length-1.30,stripeU=f+1.05+stripeL/2;sideStripe(stripeL,.10,stripeU,bed+.27,0x829eaa);sideStripe(stripeL,.025,stripeU,bed+.355,0x567786);
   }
   if(type==='expedition'){const hatchZ=-(f+d.length*.78),hatchY=bed+.38;roundBox(.57,.34,.018,.045,col.frame,x,hatchY,hatchZ,0,rot);roundBox(.54,.31,.016,.04,0x778679,x+q*.011,hatchY,hatchZ,0,rot);roundBox(.12,.025,.02,.006,col.steel,x+q*.024,hatchY+.10,hatchZ,0,rot,.5);}
  }
  if(type==='caravan'){
   // Project the entire front window outline onto the sloped fiberglass shell.
   const frontPanel=(w,h,round,offset,c,metal=0)=>{const pa=new T.ShapeGeometry(roundedRect(w,h,round),18);const pos=pa.attributes.position,rr=new T.Raycaster();for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i)+top-.53;rr.set(new T.Vector3(x,y,1),new T.Vector3(0,0,-1));const hit=rr.intersectObject(shell,true)[0];if(!hit)return;const n=hit.face.normal.clone().transformDirection(shell.matrixWorld);pos.setXYZ(i,hit.point.x+n.x*offset,hit.point.y+n.y*offset,hit.point.z+n.z*offset);}pos.needsUpdate=true;pa.computeVertexNormals();add(pa,mat(c,metal,.27));};
   frontPanel(1.05,.48,.075,.009,col.frame);frontPanel(.97,.42,.067,.017,col.glass,.12);
   // Flat molded roof vent sits on the roof surface (not a floating large box).
   roundBox(.43,.43,.075,.075,col.white,0,top+bevel+.034,-(f+d.length*.52),Math.PI/2);roundBox(.32,.32,.045,.045,0xc0cfcb,0,top+bevel+.082,-(f+d.length*.52),Math.PI/2);
  }else if(type==='expedition'){
   for(let q of [-1,1]){beam([q*d.width*.36,top+bevel+.06,-f-.30],[q*d.width*.36,top+bevel+.06,-b+.30],.033,.035,col.frame);for(let u of [.26,.72]){const xx=q*d.width*.36,zz=-f-d.length*u;box(.095,.018,.12,col.frame,xx,top+bevel+.004,zz,.2);beam([xx,top+bevel+.004,zz],[xx,top+bevel+.06,zz],.031,.033,col.frame);}}for(let u of [.25,.72])beam([-d.width*.35,top+bevel+.07,-f-d.length*u],[d.width*.35,top+bevel+.07,-f-d.length*u],.04,.04,col.frame);
   beam([-.24,bed+.49,-b-.05],[.24,bed+.49,-b-.05],.065,.065,col.frame);beam([0,bed+.54,-b-.02],[0,bed+.54,-b-tw*.55-.08],.075,.075,col.frame);wheel(0,bed+.54,-b-tw*.55-.08,true);
  }
 }
 // Rear cross member, cabin/tail lamps integrated against mounting plate, short drawbar chain.
 roundBox(d.width*.93,.10,.075,.025,col.frame,0,bed-.025,-b-.055);for(let q of [-1,1]){let x=q*d.width*.37;roundBox(.22,.115,.03,.025,col.frame,x,bed+.045,-b-.084);roundBox(.19,.084,.025,.018,0x9e393c,x,bed+.045,-b-.101);roundBox(.06,.074,.025,.015,0xc89239,x+q*.06,bed+.045,-b-.115);}
 roundBox(.23,.092,.02,.006,0xd7d8cf,0,bed+.065,-b-.107);beam([-.085,-.055,-.49],[-.18,bed-.08,-(f-.10)],.014,.018,col.steel);
 return g;
}
