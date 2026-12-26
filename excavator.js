// Tracked Excavator by vinish.dev, CC BY 4.0. The source GLB and its Dig
// animation are unchanged. Motion below operates the actual authored meshes.
const R=.42,Z=1.85,Y=.485,STR=2*Z,CIRC=Math.PI*R,TOTAL=2*STR+2*CIRC;
export const EXCAVATOR_DIG_RISE=2.16;
function components(geo){
 const a=geo.attributes.position,i=geo.index,n=a.count,parent=new Int32Array(n),seen=new Map();
 for(let k=0;k<n;k++)parent[k]=k;
 const find=x=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x]}return x;};
 const join=(x,y)=>{x=find(x);y=find(y);if(x!==y)parent[y]=x;};
 for(let k=0;k<n;k++){let key=[a.getX(k),a.getY(k),a.getZ(k)].map(v=>Math.round(v*1e5)).join(':');if(seen.has(key))join(k,seen.get(key));else seen.set(key,k);}
 let count=i?i.count:n;for(let k=0;k<count;k+=3){let x=i?i.getX(k):k,y=i?i.getX(k+1):k+1,z=i?i.getX(k+2):k+2;join(x,y);join(x,z);}
 const groups=new Map();
 for(let k=0;k<n;k++){let root=find(k);if(!groups.has(root))groups.set(root,[]);groups.get(root).push(k);}
 return [...groups.values()].map(ids=>{let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let k of ids){const p=[a.getX(k),a.getY(k),a.getZ(k)];for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);}}return {ids,c:lo.map((v,j)=>(v+hi[j])/2),size:lo.map((v,j)=>hi[j]-v)}});
}
function trackPose(s){
 s=((s%TOTAL)+TOTAL)%TOTAL;
 if(s<STR)return {y:Y-R,z:-Z+s,a:0};
 if(s<STR+CIRC){let t=(s-STR)/R-Math.PI/2;return {y:Y+R*Math.sin(t),z:Z+R*Math.cos(t),a:Math.atan2(-Math.cos(t),-Math.sin(t))};}
 if(s<2*STR+CIRC)return {y:Y+R,z:Z-(s-STR-CIRC),a:Math.PI};
 let t=(s-2*STR-CIRC)/R+Math.PI/2;return {y:Y+R*Math.sin(t),z:-Z+R*Math.cos(t),a:Math.atan2(-Math.cos(t),-Math.sin(t))};
}
function trackPhase(y,z){
 if(z>Z)return STR+(Math.atan2(y-Y,z-Z)+Math.PI/2)*R;
 if(z<-Z){let a=Math.atan2(y-Y,z+Z);if(a<Math.PI/2)a+=2*Math.PI;return 2*STR+CIRC+(a-Math.PI/2)*R;}
 return y<Y?z+Z:STR+CIRC+Z-z;
}
function dynamicAttribute(T,g,name){
 const a=g.attributes[name];if(!a)return null;let out=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){out[i*3]=a.getX(i);out[i*3+1]=a.getY(i);out[i*3+2]=a.getZ(i);}
 let attr=new T.BufferAttribute(out,3);attr.setUsage(T.DynamicDrawUsage);g.setAttribute(name,attr);return attr;
}
function prepareTrack(T,mesh){
 let geo=mesh.geometry=mesh.geometry.clone(),parts=components(geo),main=parts.filter(p=>p.size[0]>.59);
 if(main.length!==106)throw Error('Track shoe count mismatch');
 let shoes=main.map(p=>({p,ids:[],phase:trackPhase(p.c[1],p.c[2])}));
 for(const p of parts){let side=Math.sign(p.c[0]),nearest=null,d=Infinity;for(let x of shoes){if(Math.sign(x.p.c[0])!==side)continue;let v=Math.hypot(p.c[1]-x.p.c[1],p.c[2]-x.p.c[2]);if(v<d){nearest=x;d=v;}}nearest.ids.push(...p.ids);}
 const pos=dynamicAttribute(T,geo,'position'),n=dynamicAttribute(T,geo,'normal'),original=pos.array.slice(),origN=n?.array.slice();pos.setUsage(T.DynamicDrawUsage);n?.setUsage(T.DynamicDrawUsage);
 const work=shoes.map(s=>({...s,origin:trackPose(s.phase)}));
 return {mesh,shoes:work,move(distance){
   for(const s of work){let d=Array.isArray(distance)?distance[s.p.c[0]>0?1:0]:distance,now=trackPose(s.phase-d),a=now.a-s.origin.a,c=Math.cos(a),sn=Math.sin(a);
    for(let i of s.ids){let k=i*3,x=original[k],y=original[k+1]-s.origin.y,z=original[k+2]-s.origin.z;pos.setXYZ(i,x,now.y+c*y-sn*z,now.z+sn*y+c*z);if(n)n.setXYZ(i,origN[k],c*origN[k+1]-sn*origN[k+2],sn*origN[k+1]+c*origN[k+2]);}
   }pos.needsUpdate=true;if(n)n.needsUpdate=true;
 }};
}
function prepareRollers(T,mesh){
 let geo=mesh.geometry=mesh.geometry.clone(),pos=dynamicAttribute(T,geo,'position'),n=dynamicAttribute(T,geo,'normal'),src=pos.array.slice(),normal=n?.array.slice();
 const parts=components(geo).filter(p=>Math.abs(p.c[0])>.94&&p.size[1]>.08&&p.size[2]>.08).map(p=>{
  const c=p.c,z=c[2],upper=c[1]>.64,front=abs(z)>1.70,yy=front?.485:upper?.785:.205,zz=front?Math.sign(z)*1.85:upper?Math.sign(z)*.70:Math.round(z/.483333)*.483333;
  return {...p,y:yy,z:zz,r:front?R:upper?.09:.11};});
 function abs(x){return Math.abs(x)}
 pos.setUsage(T.DynamicDrawUsage);n?.setUsage(T.DynamicDrawUsage);
 return {move(distance){for(const p of parts){let d=Array.isArray(distance)?distance[p.c[0]>0?1:0]:distance,a=d/p.r,c=Math.cos(a),sn=Math.sin(a);for(let i of p.ids){let k=3*i,y=src[k+1]-p.y,z=src[k+2]-p.z;pos.setXYZ(i,src[k],p.y+c*y-sn*z,p.z+sn*y+c*z);if(n)n.setXYZ(i,normal[k],c*normal[k+1]-sn*normal[k+2],sn*normal[k+1]+c*normal[k+2]);}}pos.needsUpdate=true;if(n)n.needsUpdate=true;}};
}
function disposeOwn(group){if(!group)return;group.removeFromParent();const gs=new Set(),ms=new Set();group.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(let m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
function terrainMesh(T,w,d,h){
 let v=[],ix=[],N=4;
 const layers=[[-.05,w+.95,d+.85],[.35*h,w+.55,d+.48],[h,w,d]];
 for(let [y,ww,dd] of layers)v.push(-ww/2,y,-dd/2,ww/2,y,-dd/2,ww/2,y,dd/2,-ww/2,y,dd/2);
 for(let k=0;k<2;k++)for(let j=0;j<N;j++){const a=k*N+j,b=k*N+(j+1)%N,c=a+N,e=b+N;ix.push(a,c,b,b,c,e)}ix.push(8,10,9,8,11,10);
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();let mat=new T.MeshStandardMaterial({color:0xa58a60,roughness:.92,side:T.DoubleSide});
 let mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
function soilChunk(T,r,color){
 let geo=new T.DodecahedronGeometry(r,0);geo.scale(1,.66,.85);let m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.98}));m.castShadow=true;m.receiveShadow=true;return m;
}
function makeSite(T,root,bucket,scale){
 const terrain=new T.Group();terrain.name='Excavation training ground';root.add(terrain);
 // Outdoor practice ground is a real receiving surface independent of the
 // indoor workshop group, which is hidden while this task is active.
 const groundGeo=new T.PlaneGeometry(90,90,32,32);groundGeo.rotateX(-Math.PI/2);
 const a=groundGeo.attributes.position,groundColors=new Float32Array(a.count*3),base=new T.Color(0xc3b08a);
 for(let i=0;i<a.count;i++){let x=a.getX(i),z=a.getZ(i),tone=.965+.025*Math.sin(x*.31)*Math.cos(z*.27)+.013*Math.sin(x*.78+z*.55);groundColors[i*3]=base.r*tone;groundColors[i*3+1]=base.g*tone;groundColors[i*3+2]=base.b*tone;}
 groundGeo.setAttribute('color',new T.BufferAttribute(groundColors,3));let ground=new T.Mesh(groundGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:.98}));ground.position.y=-.028;ground.receiveShadow=true;terrain.add(ground);
 const h=EXCAVATOR_DIG_RISE*scale;
 terrain.add(terrainMesh(T,4.35*scale,5.75*scale,h));
 // Compact trench floor and a sequence of soil fragments along the actual bucket sweep.
 let floor=new T.Mesh(new T.BoxGeometry(2.15*scale,.075*scale,4.45*scale),new T.MeshStandardMaterial({color:0xb09770,roughness:1}));floor.position.set(-.20*scale,.035*scale,6.65*scale);floor.receiveShadow=true;terrain.add(floor);
 const source=[],load=[],falls=[],colors=[0x9c7951,0x806344,0xb49265,0xa48458,0x71583d];
 let rand=23;const rng=()=>{rand=(Math.imul(rand,1664525)+1013904223)|0;return (rand>>>0)/4294967296};
 for(let i=0;i<14;i++){let r=(.19+rng()*.15)*scale,m=soilChunk(T,r,colors[i%colors.length]);m.position.set((-.2+(rng()-.5)*.8)*scale,(.11+rng()*.19)*scale,(7.75-i*.18+(rng()-.5)*.22)*scale);m.rotation.set(rng(),rng()*3,rng());terrain.add(m);source.push(m);}
 const loadGroup=new T.Group();loadGroup.name='Excavator bucket soil';bucket.add(loadGroup);
 for(let i=0;i<14;i++){let r=.12+rng()*.09,m=soilChunk(T,r,colors[i%colors.length]);m.position.set((rng()-.5)*.52,-.65-rng()*.43,-.27+rng()*.22);m.rotation.set(rng(),rng()*3,rng());m.visible=false;loadGroup.add(m);load.push(m);}
 return {terrain,loadGroup,source,load,falls,h,scale,dispose(){disposeOwn(loadGroup);disposeOwn(terrain);},update(t){
  // Bucket crawls from roughly z=7.8 to z=4.9 author units at 3.5..5.5 seconds.
  let collected=Math.max(0,Math.min(load.length,Math.floor((t-3.70)/1.62*load.length)));
  for(let i=0;i<load.length;i++){source[i].visible=i>=collected;load[i].visible=i<collected;}
  // At the authored tipping pose, actual bucket positions become world-space
  // falling soil, then settle together as a visible pile in the dump bay.
  for(let i=0;i<load.length;i++){
   let start=8.84+i*.036;if(t<start)continue;load[i].visible=false;
   if(!falls[i]){let from=terrain.worldToLocal(load[i].getWorldPosition(new T.Vector3())),r=(.15+i%3*.045)*scale,m=soilChunk(T,r,colors[i%colors.length]);m.position.copy(from);terrain.add(m);falls[i]={m,from,start,end:from.clone(),r};let f=falls[i];f.end.set((7.30+(i%4-1.5)*.22)*scale,(.14+Math.floor(i/4)*.085)*scale,(.30+(Math.floor(i/4)-1.5)*.23)*scale);}
   let f=falls[i],p=Math.max(0,Math.min(1,(t-f.start)/.75));f.m.position.set(f.from.x+(f.end.x-f.from.x)*p,f.from.y+(f.end.y-f.from.y)*p*p,f.from.z+(f.end.z-f.from.z)*p);f.m.rotation.set(p*4,p*2,i*.7);
  }
 }};
}
export function prepareExcavator(T,car,animations){
 let trackMesh=null,rollerMesh=null;
 car.traverse(o=>{if(!o.isMesh)return;if(o.material?.name==='Track')trackMesh=o;if(o.material?.name==='Steel_Dark'&&o.geometry.attributes.position.count===5802)rollerMesh=o;});
 const bucket=car.getObjectByName('Bucket'),clip=animations.find(a=>a.name==='Dig');if(!bucket||!clip||!trackMesh)throw Error('Authentic excavator articulation missing');
 const track=prepareTrack(T,trackMesh),rollers=rollerMesh?prepareRollers(T,rollerMesh):null;
 // Sample the GLB's authored keyframe interpolants directly. A staged clip is
 // time-scrubbed rather than played as a LoopOnce AnimationAction (which may
 // disable itself after the endpoint, or lose binding state on repeat).
 const channels=clip.tracks.map(k=>{const parsed=T.PropertyBinding.parseTrackName(k.name),node=car.getObjectByName(parsed.nodeName),prop=parsed.propertyName;if(!node||!node[prop]?.fromArray)throw Error('Missing excavator joint '+k.name);return {node,prop,rest:node[prop].toArray(),sample:k.createInterpolant(new Float32Array(k.getValueSize()))};});
 if(channels.length!==12)throw Error('Incomplete excavation hydraulic channels');
 let site=null,time=0,stage=0,frame=null;
 const scale=car.scale.x;
 const pose=t=>{t=Math.max(0,Math.min(clip.duration,t));for(const c of channels){c.node[c.prop].fromArray(c.sample.evaluate(t));if(c.prop==='quaternion')c.node.quaternion.normalize();c.node.updateMatrix();}time=t;car.updateMatrixWorld(true);site?.update(t);};
 function resetPose(){for(const c of channels){c.node[c.prop].fromArray(c.rest);c.node.updateMatrix();}time=0;car.updateMatrixWorld(true);}
 function reset(root){site?.dispose();site=null;frame=null;stage=0;resetPose();track.move(0);rollers?.move(0);car.position.set(0,0,0);car.updateMatrixWorld(true);}
 function begin(root){reset(root);site=makeSite(T,root,bucket,scale);car.position.y=site.h;car.updateMatrixWorld(true);pose(0);stage=1;}
 function setFrame(which){
  // A fixed envelope per action avoids zoom pulsing during the hydraulic arc.
  const ranges=[null,[[-2.65,0,-3.3],[2.65,7.90,9.05]],[[-2.75,0,-3.3],[5.95,8.85,7.70]],[[-2.75,0,-3.3],[8.18,8.85,7.00]]];
  let p=ranges[which];frame=new T.Box3(new T.Vector3(...p[0]).multiplyScalar(scale),new T.Vector3(...p[1]).multiplyScalar(scale));
 }
 return {track:trackMesh,bucket,scale,
  get stage(){return stage},get time(){return time},get frame(){return frame},get site(){return site},
  begin,reset,pose,frameFor:setFrame,advance(){stage=stage===3?4:stage+1;},
  drive(distance){car.position.z=distance;track.move(distance/scale);rollers?.move(distance/scale);car.updateMatrixWorld(true);},
  dispose(){reset();}
 };
}
