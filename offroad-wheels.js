// Original detailed workshop wheel designs. No manufacturer meshes or trademarks.
// Real-world visual cues: staggered and siped A/T tread; scalloped open M/T
// shoulders with interlocking centre blocks; deep sidewall, cast spokes and
// actual external beadlock fasteners. All geometry uses X as the axle.
// Form references (not copies): https://www.toyotires.com/product/open-country-at3/
// https://www.toyotires.com/product/open-country-mt/
// https://www.methodracewheels.com/products/701-bronze
// https://www.methodracewheels.com/products/105-beadlock-machined
// Generic original designs, no vendor logos, dimensions adapted to each game vehicle.
const kinds=['steel','allterrain','mud','mudplus','crawler','extreme','sand','beadlock'];
const base=Object.freeze({
  // maximum added diameter, section width multiplier and minimum rim OD (m)
  // Diameter cap preserves the clearance established by existing audited vehicles.
  'shaman-8x8':{ratio:[1,1,1,1,1,1,1,1],width:.96,minRim:.5334,bolts:8},
  'tundra-6x6':{ratio:[1,1.02,1.03,1.04,1.03,1.04,1.02,1.02],width:1,minRim:.56,bolts:8},
  'toros-4x4':{ratio:[1,1,1,1,1,1,1,1],width:.92,minRim:.56,bolts:8},
  'taiga-4x4':{ratio:[1,1.04,1.075,1.105,1.12,1.145,1.06,1.07],width:1,minRim:.4318,bolts:8},
  'uaz-390995-combi-original':{ratio:[1,1.02,1.04,1.04,1.04,1.04,1.02,1.02],width:1,minRim:.381,bolts:5},
  'niva-legend-2021-original':{ratio:[1,1.02,1.04,1.04,1.04,1.04,1.02,1.02],width:1,minRim:.381,bolts:5},
  'hilux-2016-original':{ratio:[1,1.04,1.06,1.07,1.07,1.07,1.04,1.04],width:1,minRim:.4064,bolts:6},
  'soft-top-4x4':{ratio:[1,1.02,1.03,1.03,1.03,1.04,1.02,1.03],width:.92,minRim:.4064,bolts:5},
  'rock-crawler':{ratio:[1,1,1,1,1,1,1,1],width:1,minRim:.4064,bolts:6},
  'expedition-truck':{ratio:[1,1,1,1,1,1,1,1],width:.95,minRim:.508,bolts:8},
  'boxy-off-roader':{ratio:[1,1.03,1.04,1.05,1.05,1.06,1.03,1.04],width:.92,minRim:.4318,bolts:6},
  'desert-performance-pickup':{ratio:[1,1.03,1.04,1.05,1.05,1.06,1.03,1.04],width:.92,minRim:.4318,bolts:6},
  'luxury-suv':{ratio:[1,1.02,1.03,1.04,1.04,1.04,1.02,1.03],width:.90,minRim:.4572,bolts:5},
  'lunar-survey-rover':{ratio:[1,1.04,1.05,1.07,1.08,1.08,1.06,1.04],width:.96,minRim:.45,bolts:8},
  'amphibious-hydro-explorer':{ratio:[1,1.02,1.04,1.05,1.04,1.05,1.05,1.03],width:.96,minRim:.40,bolts:8},
  // New civilian fantasy vehicles: physically limited to the authored fender
  // envelope; retain each metadata profile radius and near-stock section width.
  'atlas-planet-lab':{ratio:[1,1.015,1.025,1.035,1.04,1.045,1.03,1.02],width:.98,minRim:.40,bolts:8},
  'aero-cargo-lifter':{ratio:[1,1.015,1.025,1.035,1.04,1.045,1.03,1.02],width:.98,minRim:.36,bolts:6},
  'abyss-ocean-lab':{ratio:[1,1.015,1.025,1.035,1.04,1.045,1.03,1.02],width:.98,minRim:.40,bolts:8},
  'canopy-rescue-carrier':{ratio:[1,1.015,1.025,1.035,1.04,1.045,1.03,1.02],width:.98,minRim:.45,bolts:8}
});
export const DETAILED_OFFROAD_MODELS=Object.freeze(Object.keys(base));
export const DETAILED_OFFROAD_CHOICES=Object.freeze(['original',...kinds]);
export const DETAILED_OFFROAD_LABELS=Object.freeze({steel:'Штампованные диски, дорожная резина',allterrain:'Диски 8 спиц, A/T',mud:'Литые диски 6 спиц, M/T',mudplus:'Диски с раздвоенными спицами, глубокая M/T',crawler:'Тёмные диски с бэдлоком, скалы',extreme:'Усиленные диски с бэдлоком, экстремальная резина',sand:'Бронзовые диски, песчаный протектор',beadlock:'Диски с бэдлоком, гибрид A/T'});
export function hasDetailedOffroad(name,type){return !!base[name]&&(type===undefined||kinds.includes(type));}
export function detailedOffroadRatio(name,type){if(!base[name])return null;if(type==='original')return 1;const i=kinds.indexOf(type);return i<0?null:base[name].ratio[i];}
// Stock-width fit is deliberate: tyre design varies carcass aspect and tread,
// but cannot grow into the model frame, front steering or fender. This avoids
// the previous aggressive width growth and resulting wheel/body intersections.
export function detailedOffroadWidth(name,stockWidth){return stockWidth*(base[name]?.width||1);}
const designs={
 // rim aspect, count, tread depth (fraction radius), crown width, colour, dish and skirt
 steel:{rim:.64,count:48,depth:.019,crown:.79,col:0x606666,face:0x9ca5a2,style:'steel'},
 allterrain:{rim:.66,count:44,depth:.034,crown:.82,col:0x596562,face:0x9eaaa9,style:'eight'},
 mud:{rim:.60,count:32,depth:.053,crown:.82,col:0x555d5b,face:0x929996,style:'six'},
 mudplus:{rim:.57,count:28,depth:.065,crown:.83,col:0x3c4545,face:0xaeb4a9,style:'split'},
 crawler:{rim:.54,count:24,depth:.071,crown:.84,col:0x313b3d,face:0x7d8b8b,style:'twelve',bead:20},
 extreme:{rim:.51,count:20,depth:.093,crown:.85,col:0x353b3b,face:0xb3b4ac,style:'truss',bead:24},
 sand:{rim:.64,count:32,depth:.043,crown:.85,col:0x796647,face:0xb7a076,style:'sweep'},
 beadlock:{rim:.59,count:36,depth:.041,crown:.82,col:0x464b45,face:0xb2a579,style:'ten',bead:24}
};
// Local shape coordinates axial/tangential, each between -0.5 and +0.5.
// The shapes wrap onto the actual curved tread surface; there are no floating
// blocks or square tread bands sitting above a generic torus.
const cut=[[-.47,-.36],[-.17,-.47],[.35,-.43],[.47,-.11],[.32,.42],[-.29,.46],[-.48,.21]];
const zig=[[-.48,-.29],[-.16,-.45],[.38,-.44],[.48,-.08],[.16,.04],[.46,.37],[-.16,.47],[-.46,.21],[-.21,.06]];
const hook=[[-.48,-.39],[.19,-.46],[.48,-.22],[.26,.01],[.47,.38],[-.03,.47],[-.48,.22],[-.28,-.04]];
const tooth=[[-.47,-.40],[.30,-.45],[.48,-.12],[.36,.06],[.48,.37],[-.12,.46],[-.47,.27],[-.31,-.02]];
const slab=[[-.48,-.37],[.34,-.44],[.46,-.20],[.40,.38],[-.30,.45],[-.48,.19]];
const wing=[[-.48,-.20],[-.18,-.44],[.25,-.46],[.49,-.13],[.28,.17],[-.03,.18],[-.29,.44],[-.46,.38]];
export function makeDetailedOffroadWheel(T,r,width,type,name){
 const d=designs[type];if(!d)throw Error('Unknown detailed tire '+type);if(!(r>0&&width>0))throw Error('Invalid tire envelope');
 const spec=base[name]||{minRim:.381,bolts:6};const g=new T.Group();g.name='Detailed_'+type;g.userData.detailedWheel=type;
 const h=width/2, R=Math.min(r*.76,Math.max(d.rim*r,spec.minRim/2));
 const mat=(color,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const rubber=mat(0x151819,.018,.93), lugs=mat(0x1e2222,.018,.90), side=mat(0x202424,.015,.89), metal=mat(d.col,.82,.36), machined=mat(d.face,.91,.30), castFace=mat(({eight:0x87908d,six:0x626e69,split:0x4c5758,twelve:0x353d40,truss:0x505353,sweep:0xa18b62,ten:0x676758})[d.style]||d.col,.76,.44), interior=mat(0x13181a,.30,.67), nut=mat(0x939c9e,.87,.32);
 const mesh=(geo,m,name)=>{const o=new T.Mesh(geo,m);o.name=name||'';o.castShadow=o.receiveShadow=true;g.add(o);return o};
 function lathe(profile,m,label){let o=mesh(new T.LatheGeometry(profile.map(([rad,x])=>new T.Vector2(rad,x)),80),m,label);o.rotation.z=Math.PI/2;return o;}
 // Continuous bead-seat to shoulder profile; tyre width bulges outside the rim.
 const profile=[[R*.992,h*.57],[R*1.019,h*.76],[R+(r-R)*.21,h*.91],[R+(r-R)*.47,h*.995],[R+(r-R)*.60,h],[R+(r-R)*.75,h*.96],[r*(1-d.depth*1.25),h*d.crown],[r*(1-d.depth*1.035),h*.55],[r*(1-d.depth),h*.25],[r*(1-d.depth),0]];
 // Piecewise linear radius of carcass over axial tread locations. Used directly
 // for every block base/upper vertex. Radiused cross-section is coherent.
 const rev=[...profile].reverse();function shellRadius(x){x=Math.abs(x);for(let i=1;i<rev.length;i++)if(x<=rev[i][1]){let [a,u]=rev[i-1],[b,v]=rev[i];return a+(b-a)*((x-u)/(v-u||1));}return rev.at(-1)[0];}
 // profile ordered from bead of negative side to crown and positive bead. The
 // closing annulus is inside the barrel, never a disc across the rim holes.
 const cross=profile.map(([rad,x])=>[rad,-x]).concat([...profile].reverse().slice(1),[[R*.988,h*.54],[R*.988,-h*.54],[R*.992,-h*.57]]);lathe(cross,rubber,'Rounded tire carcass');
 const tp=[],ti=[],sp=[],si=[];
 function block(poly, centerX,w,a,pitch,depth,mirror=1,skew=0,radialScale=1,sideLug=false){
  const pos=sideLug?sp:tp,idx=sideLug?si:ti,off=pos.length/3, n=poly.length;
  // Bevelled chamfered solid wraps over the radius; 3 rings form base, shoulder,
  // and a slightly smaller top. Embedded base prevents floating lugs.
  for(let layer=0;layer<3;layer++)for(const p of poly){
   let f=layer===2?.84:1, u=p[0]*f, v=p[1]*f, x=centerX+u*w*mirror;
   x=Math.max(-h*.985,Math.min(h*.985,x));
   let ang=a+(v+u*skew)*pitch, rr=shellRadius(x)-depth*.27+(layer===1?depth*.89:layer===2?depth*1.10:0)*radialScale;
   pos.push(x,Math.cos(ang)*rr,Math.sin(ang)*rr);
  }
  for(let l=0;l<2;l++)for(let i=0;i<n;i++){let j=(i+1)%n;idx.push(off+l*n+i,off+l*n+j,off+(l+1)*n+i,off+l*n+j,off+(l+1)*n+j,off+(l+1)*n+i);}
  for(let [a,b,c] of T.ShapeUtils.triangulateShape(poly.map(([u,v])=>new T.Vector2(u,v)),[]))idx.push(off+2*n+a,off+2*n+c,off+2*n+b);
 }
 const pitch=2*Math.PI/d.count,dep=r*d.depth;
 function row(poly,xc,w,phase,len,depth=dep,mirror=1,skew=0,every=1,radialScale=1,sideLug=false){
  for(let j=0;j<d.count;j+=every){const stagger=j%2?0.02:-0.02;block(poly,xc+(sideLug?0:stagger*h*.14),w,(j+phase)*pitch,pitch*len,depth,mirror,skew,radialScale,sideLug);}
 }
 if(type==='steel'){
  // Real continuous centre highway rib and shallow siped outer ribs. Recessed
  // longitudinal grooves separate the ribs; road tyre must not resemble a
  // second all-terrain block pattern.
  function rib(x,w,depth){const a=x-w/2,b=x+w/2;lathe([[shellRadius(a)-depth*.30,a],[shellRadius(a)+depth*.64,a+w*.06],[shellRadius(x)+depth,x],[shellRadius(b)+depth*.64,b-w*.06],[shellRadius(b)-depth*.30,b],[shellRadius(a)-depth*.30,a]],lugs,'Continuous highway tread rib');}
  rib(0,h*.27,dep);for(let q of [-1,1]){row(slab,q*h*.35,h*.34,q<0?.0:.5,.985,dep*.87,q,.13);row(slab,q*h*.72,h*.33,q<0?.22:.72,.985,dep*.70,q,.08);}
 }else if(type==='allterrain'){
  for(let q of [-1,1]){row(zig,q*h*.18,h*.33,q<0?.03:.57,.88,dep,q,.22);row(cut,q*h*.47,h*.25,q<0?.49:.03,.87,dep,q,-.18);row(tooth,q*h*.78,h*.37,q<0?.22:.72,.88,dep*.94,q,.17);row(slab,q*h*.955,h*.10,q<0?.39:.89,.45,dep*.36,q,0,2,.75,true);}
 }else if(type==='beadlock'){
  // Denser hybrid tread with connected, alternating chevron centre blocks,
  // staggered shoulders and low sidewall bites distinct from the 5-row A/T.
  for(let q of [-1,1]){row(hook,q*h*.21,h*.45,q<0?.0:.49,.88,dep,q,.31);row(tooth,q*h*.67,h*.48,q<0?.45:.03,.92,dep*.91,q,-.16);row(slab,q*h*.935,h*.12,q<0?.14:.65,.55,dep*.40,q,0,2,1,true);}
 }else if(type==='mud'||type==='mudplus'){
  for(let q of [-1,1]){row(type==='mud'?hook:zig,q*h*.21,h*.44,q<0?.01:.53,type==='mud'?.84:.77,dep,q,.1);row(tooth,q*h*.68,h*.55,q<0?.46:.02,.82,dep,q,-.10);row(wing,q*h*.92,h*.145,q<0?.64:.13,.70,dep*.62,q,.12,1,1,true);}
 }else if(type==='crawler'||type==='extreme'){
  for(let q of [-1,1]){row(type==='crawler'?slab:hook,q*h*.23,h*.46,q<0?.04:.55,type==='crawler'?.83:.70,dep,q,.10);row(type==='crawler'?tooth:wing,q*h*.70,h*.56,q<0?.53:.03,type==='crawler'?.77:.66,dep*1.04,q,-.10);row(wing,q*h*.93,h*.13,q<0?.20:.72,.62,dep*.75,q,.10,1,1,true);}
 }else if(type==='sand'){
  // Directional swept chevrons, low continuous casing beneath broad paddle-like
  // but shallow tread, avoiding unrealistic tractor lugs on a road wheel.
  for(let q of [-1,1]){row(wing,q*h*.35,h*.67,q<0?.48:.02,.78,dep,q,q*.60);row(hook,q*h*.78,h*.32,q<0?.19:.68,.83,dep*.75,q,q*.38);}
 }
 function batch(pos,index,m,label){if(!index.length)return;let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();let o=mesh(geo,m,label);o.material.side=T.DoubleSide;}
 batch(tp,ti,lugs,'Cut tread blocks');batch(sp,si,side,'Shoulder sidewall protection');
 // Molded bead protection zones and two sidewall ribs, seated on the tyre.
 function tor(rad,tube,x,m,name){let o=mesh(new T.TorusGeometry(rad,tube,8,72),m,name);o.rotation.y=Math.PI/2;o.position.x=x;return o;}
 for(let q of [-1,1]){tor(R+(r-R)*.35,r*.008,q*h*.955,side,'Molded sidewall ridge');tor(R+(r-R)*.54,r*.004,q*h*.998,side,'Mold break line');}
 // Rim barrel, with turned flange and drop centre. Face stays inside sidewall.
 lathe([[R*.86,-h*.72],[R*.94,-h*.81],[R*.99,-h*.81],[R,-h*.73],[R*.98,-h*.64],[R*.94,-h*.49],[R*.91,-h*.40],[R*.91,h*.40],[R*.94,h*.49],[R*.98,h*.64],[R,h*.73],[R*.99,h*.81],[R*.94,h*.81],[R*.86,h*.72],[R*.90,h*.49],[R*.855,h*.32],[R*.855,-h*.32],[R*.90,-h*.49],[R*.86,-h*.72]],metal,'Turned rim barrel');
 function cyl(r1,r2,z,x,m,n=40,label=''){let o=mesh(new T.CylinderGeometry(r1,r2,z,n),m,label);o.rotation.z=Math.PI/2;o.position.x=x;return o;}
 // Cylindrical wheel hub and dark brake surface entirely behind face, not a
 // black plate painted between decorative spokes.
 cyl(R*.71,R*.71,h*.32,0,interior,64,'Inner hub and brake surface');
 // Shape of each spoke varies by radial contour, face slope and lateral offset.
 const contours={
  eight:[[-.115,.27],[-.073,.52],[-.073,.77],[-.111,.91],[.111,.91],[.073,.76],[.073,.52],[.115,.27]],
  six:[[-.18,.27],[-.145,.48],[-.19,.73],[-.12,.92],[.12,.92],[.19,.73],[.145,.48],[.18,.27]],
  split:[[-.12,.27],[-.10,.49],[-.18,.72],[-.24,.91],[-.14,.91],[0,.66],[.14,.91],[.24,.91],[.18,.72],[.10,.49],[.12,.27]],
  twelve:[[-.073,.28],[-.062,.56],[-.08,.90],[.08,.90],[.062,.56],[.073,.28]],
  truss:[[-.16,.27],[-.10,.45],[-.22,.72],[-.22,.92],[-.105,.92],[-.03,.68],[.03,.68],[.105,.92],[.22,.92],[.22,.72],[.10,.45],[.16,.27]],
  sweep:[[-.18,.27],[-.13,.52],[-.04,.78],[.03,.93],[.26,.93],[.16,.72],[.06,.47],[.14,.27]],
  ten:[[-.075,.27],[-.10,.50],[-.13,.74],[-.09,.91],[.09,.91],[.13,.74],[.10,.50],[.075,.27]]
 };
 let rm=[],ri=[],fm=[],fi=[];
 function spoke(q,profile,a){let off=rm.length/3,n=profile.length,cx=profile.reduce((a,p)=>a+p[0],0)/n,cy=profile.reduce((a,p)=>a+p[1],0)/n;
  for(let l=0;l<3;l++)for(let p of profile){let f=l===2?.91:1,u=cx+(p[0]-cx)*f,v=cy+(p[1]-cy)*f;let front=.32+.38*Math.pow(Math.max(0,(v-.27)/.64),1.25);let xx=q*h*(l===0?front-.20:l===1?front-.035:front), y=R*(v*Math.cos(a)-u*Math.sin(a)),z=R*(u*Math.cos(a)+v*Math.sin(a));rm.push(xx,y,z);}
  for(let l=0;l<2;l++)for(let i=0;i<n;i++){let j=(i+1)%n;ri.push(off+l*n+i,off+l*n+j,off+(l+1)*n+i,off+l*n+j,off+(l+1)*n+j,off+(l+1)*n+i);}
  let fo=fm.length/3;for(let i=0;i<n;i++){let j=(off+2*n+i)*3;fm.push(rm[j],rm[j+1],rm[j+2]);}
  for(let [u,v,w] of T.ShapeUtils.triangulateShape(profile.map(([a,b])=>new T.Vector2(a,b)),[]))fi.push(fo+u,fo+v,fo+w);
 }
 for(let q of [-1,1]){
  if(d.style==='steel'){
   // Pressed steel face with actual through-holes, not dark circles on a disk.
   const s=new T.Shape();s.absarc(0,0,R*.925,0,Math.PI*2,false);let center=new T.Path();center.absarc(0,0,R*.29,0,Math.PI*2,true);s.holes.push(center);
   for(let j=0;j<8;j++){let a=j*Math.PI/4,b=new T.Path(),cx=R*.65*Math.cos(a),cy=R*.65*Math.sin(a);b.absarc(cx,cy,R*.125,0,Math.PI*2,true);s.holes.push(b);}
   let depth=h*.11,geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:Math.min(.005,h*.035),bevelSize:Math.min(.004,R*.02),bevelSegments:2,steps:1,curveSegments:20});geo.translate(0,0,-depth/2);let o=mesh(geo,metal,'Perforated pressed-steel dish');o.rotation.y=Math.PI/2;o.position.x=q*h*.49;
   tor(R*.42,R*.024,q*h*.60,metal,'Pressed central dish shoulder');
  }else{
   let n={eight:8,six:6,split:5,twelve:12,truss:6,sweep:5,ten:10}[d.style];for(let j=0;j<n;j++)spoke(q,contours[d.style],j*2*Math.PI/n); 
  }
  tor(R*.975,r*.008,q*h*.764,machined,'Machined lip');
  tor(R*.888,r*.005,q*h*.721,metal,'Inner machined step');
  const centerX=q*h*.38;cyl(R*.25,R*.26,h*.16,centerX,metal,48,'Sculpted center flange');
  cyl(R*.125,R*.135,h*.12,q*h*.49,interior,40,'Recessed cap');tor(R*.147,r*.006,q*h*.555,machined,'Center cap edge');
  for(let j=0;j<spec.bolts;j++){let a=(j+.5)*2*Math.PI/spec.bolts,y=R*.196*Math.cos(a),z=R*.196*Math.sin(a);let well=cyl(R*.052,R*.052,h*.028,q*h*.477,interior,20,'Recessed lug well');well.position.y=y;well.position.z=z;let b=cyl(R*.033,R*.036,h*.075,q*h*.513,nut,6,'Hex wheel lug');b.position.y=y;b.position.z=z;}
  if(d.bead){tor(R*.934,R*.034,q*h*.79,machined,'Actual beadlock ring');for(let j=0;j<d.bead;j++){let a=(j+.5)*2*Math.PI/d.bead,y=R*.934*Math.cos(a),z=R*.934*Math.sin(a);let b=cyl(R*.019,R*.022,h*.055,q*h*.835,interior,12,'Recessed beadlock bolt seat');b.position.y=y;b.position.z=z;let c=cyl(R*.0135,R*.015,h*.064,q*h*.854,nut,6,'Beadlock fastener');c.position.y=y;c.position.z=z;}}
  let valve=cyl(R*.016,R*.019,h*.092,q*h*.703,interior,12,'Inflation valve');valve.position.y=R*.84*Math.cos(.27);valve.position.z=R*.84*Math.sin(.27);
 }
 batch(rm,ri,metal,'Sculpted spoke flanks');batch(fm,fi,castFace,'Cast satin spoke faces');
 // Merge static per-material detail meshes for rendering on mobile. No texture
 // or geometry sharing between independent wheels, so replacement/dispose is safe.
 let batches=new Map();for(let obj of [...g.children])if(obj.isMesh&&!obj.isInstancedMesh){let a=batches.get(obj.material)||[];a.push(obj);batches.set(obj.material,a);}
 for(let [m,objects] of batches){if(objects.length<2)continue;let ps=[],ns=[],ix=[],base=0;for(let o of objects){o.updateMatrix();let geo=o.geometry.clone().applyMatrix4(o.matrix),p=geo.attributes.position,n=geo.attributes.normal;for(let i=0;i<p.count;i++){ps.push(p.getX(i),p.getY(i),p.getZ(i));ns.push(n.getX(i),n.getY(i),n.getZ(i));}if(geo.index){for(let i=0;i<geo.index.count;i++)ix.push(base+geo.index.getX(i));}else for(let i=0;i<p.count;i++)ix.push(base+i);base+=p.count;geo.dispose();o.geometry.dispose();g.remove(o);}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('normal',new T.Float32BufferAttribute(ns,3));geo.setIndex(ix);geo.computeBoundingBox();geo.computeBoundingSphere();mesh(geo,m,'Wheel material batch');}
 // Constrain the actual generated tyre envelope, preserving ground contact and
 // exactly matching spare/rack fit. Symmetric patterns produce nearly equal y/z.
 g.updateMatrixWorld(true);let bb=new T.Box3().setFromObject(g),sz=bb.getSize(new T.Vector3()),rad=Math.max(sz.y,sz.z)*.5;let fit=new T.Matrix4().makeScale(width/sz.x,r/rad,r/rad);
 // Bake the fit into the actual child geometry; lift-rack copying resets group
 // scale, and a wheel's diameter must not change during the install animation.
 for(const o of g.children)if(o.isMesh){o.updateMatrix();o.geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(fit,o.matrix));o.position.set(0,0,0);o.quaternion.identity();o.scale.setScalar(1);o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();}
 g.updateMatrixWorld(true);g.userData.profile={type,r,width,rimDiameter:R*2*r/rad,design:d.style,depth:d.depth,boltCount:spec.bolts};return g;
}
