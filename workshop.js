import {decorateHoliday,holidaySeason} from './holiday-workshop.js?v=54-holiday';
import { HDRLoader } from './assets/three/HDRLoader.js';
import { mergeGeometries } from './assets/three/BufferGeometryUtils.js';

// The workshop uses CC0 real-world material scans and a workshop HDRI. All scenery shares the vehicle's camera and ground.
// Generated material textures are deterministic and stored entirely on-device.
// Lowest high-bay fixture is 8.07 m; even the tall crane has clearance.
export const WORKSHOP_ROOF_HEIGHT=9.0, WORKSHOP_CLEAR_HEIGHT=WORKSHOP_ROOF_HEIGHT-.93;
export function setupWorkshop(THREE, world, renderer) {
  const group = new THREE.Group(); group.name='Workshop'; world.add(group);
  const backdrop = new THREE.Group(); backdrop.name='Workshop walls'; group.add(backdrop);
  const bg = new THREE.Color(0xece0ca); world.background=bg;
  let lastCamera=null, redrawPending=false;
  const redraw=()=>{if(redrawPending||!lastCamera)return;redrawPending=true;requestAnimationFrame(()=>{redrawPending=false;if(lastCamera&&!world.userData.suspendRender&&renderer.getRenderTarget()===null)renderer.render(world,lastCamera);});};
  // Every texture is local, with a working procedural fallback. Colour maps are sRGB, normal/roughness are linear.
  const scan=(name,srgb,x,y,done)=>{const t=new THREE.TextureLoader().load('./assets/workshop/'+name,(loaded)=>{done?.(loaded);redraw();},undefined,()=>console.warn('workshop material unavailable',name));t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;};
  const attachScan=(mat,slot,name,srgb,x,y,rotation=0)=>{scan(name,srgb,x,y,t=>{t.rotation=rotation;t.center.set(.5,.5);let old=mat[slot];mat[slot]=t;mat.needsUpdate=true;if(old?.isCanvasTexture)old.dispose();});};
  let seed=1209;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296};
  const tex=(w,h,paint,repeat=false)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
  // Warm sealed concrete with tiny aggregate and broad mottling.
  const concrete=tex(512,512,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=4*(y*w+x);const n=(random()-.5)*8+3*Math.sin(x*.043+y*.027)+1.4*Math.cos(x*.17-y*.09)+2*Math.sin(x*.018-y*.041);
      im.data[p]=200+n;im.data[p+1]=193+n;im.data[p+2]=179+n;im.data[p+3]=255;
    }ctx.putImageData(im,0,0);
    for(let i=0;i<120;i++){let x=random()*w,y=random()*h,r=4+random()*26;let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(57,48,41,${random()*.045})`);g.addColorStop(1,'rgba(57,48,41,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
  },true); concrete.repeat.set(22,22);
  const floorMat=new THREE.MeshStandardMaterial({map:concrete,roughness:.91,normalScale:new THREE.Vector2(.21,.21)});
  // The scan is intentionally blended into the lighter sealed-concrete fallback:
  // its hairline marks retain human scale rather than dominating a small car.
  scan('concrete_floor_worn_001_Diffuse.jpg',true,22,22,t=>{
    const c=concrete.image.getContext('2d');c.save();c.globalAlpha=.55;c.drawImage(t.image,0,0,512,512);c.restore();concrete.needsUpdate=true;t.dispose();
  });
  attachScan(floorMat,'normalMap','concrete_floor_worn_001_nor_gl.jpg',false,22,22);
  attachScan(floorMat,'roughnessMap','concrete_floor_worn_001_Rough.jpg',false,22,22);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=-.008;floor.receiveShadow=true;group.add(floor);
  const material=(color,rough=.7,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
  const plasterTex=tex(256,256,(c,w,h)=>{let im=c.createImageData(w,h);for(let i=0;i<w*h;i++){let d=(random()-.5)*6;im.data[4*i]=250+d;im.data[4*i+1]=237+d;im.data[4*i+2]=211+d;im.data[4*i+3]=255}c.putImageData(im,0,0)},true);plasterTex.repeat.set(8,4);
  const plaster=new THREE.MeshStandardMaterial({map:plasterTex,roughness:.94,emissive:0xd9c2a0,emissiveIntensity:.12,normalScale:new THREE.Vector2(.18,.18)});
  attachScan(plaster,'normalMap','beige_wall_001_nor_gl.jpg',false,8,4);
  const lower=material(0x567784,.74), rail=material(0x314750,.58), accent=material(0xd3ae68,.63);
  const structure=material(0x54646a,.62,.24), concreteEdge=material(0xc9c5b9,.83), warmGrey=material(0xc4c5be,.7,.08);
  const metal=material(0x41586b,.45,.28), charcoal=material(0x293f4c,.55,.16), silver=material(0xe1dbcc,.38,.35);
  const red=material(0xcc483b,.39,.1), yellow=material(0xecb447,.53,.06), wood=material(0xb98d5d,.78);
  const woodTex=tex(512,128,(c,w,h)=>{c.fillStyle='#be9260';c.fillRect(0,0,w,h);for(let i=0;i<240;i++){const y=random()*h;c.strokeStyle=`rgba(92,56,30,${.02+random()*.15})`;c.lineWidth=.5+random()*1.5;c.beginPath();c.moveTo(0,y);for(let x=0;x<=w;x+=16)c.lineTo(x,y+Math.sin(x*.015+i)*2+Math.cos(x*.045+i)*.5);c.stroke()}},true);wood.map=woodTex;wood.color.set(0xffffff);wood.normalScale.set(.27,.27);
  attachScan(wood,'map','kitchen_wood_Diffuse.jpg',true,2,1,-Math.PI/2);
  attachScan(wood,'normalMap','kitchen_wood_nor_gl.jpg',false,2,1,-Math.PI/2);
  const boxGeo=new THREE.BoxGeometry(1,1,1);
  const box=(parent,w,h,d,x,y,z,mat,shadow=false)=>{let o=new THREE.Mesh(boxGeo,mat);o.scale.set(w,h,d);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=shadow;parent.add(o);return o};
  const cylinderGeo=new THREE.CylinderGeometry(1,1,1,20);
  const cyl=(parent,r,h,x,y,z,mat,shadow=false)=>{let o=new THREE.Mesh(cylinderGeo,mat);o.scale.set(r,h,r);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o};
  const rod=(parent,a,b,r,mat)=>{let av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),v=bv.clone().sub(av);let o=cyl(parent,r,v.length(),0,0,0,mat);o.position.copy(av.addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o};
  // A real, stationary garage with a cutaway on the camera side. Walls never follow the vehicle.
  // A stationary service bay, 17 m wide so long vehicles and side aisles fit.
  // Real aperture cutouts, tall industrial service bay; near walls are omitted by the
  // same camera cutaway logic as before.
  const halfRoom=8.5, span=halfRoom*2, wallHeight=WORKSHOP_ROOF_HEIGHT,roofLift=wallHeight-6.6;
  const wallPost=material(0xd7cdbb,.82);
  const steelBolt=material(0x929b9b,.36,.55);
  const windows=[{x:-3.25,y:2.72,w:4.15,h:2.42},null,{x:4.0,y:2.65,w:4.15*.84,h:2.42*.9},null];
  const doorOpening={x:1.0,y:2.05,w:4.4,h:4.1};
  function wallStructure(w,i){
    const aperture=i===1?doorOpening:windows[i];
    const section=(l,r,b,t,depth=.26,z=-.13,mat=plaster)=>{
      if(r-l>.02&&t-b>.02)box(w,r-l,t-b,depth,(l+r)/2,(b+t)/2,z,mat);
    };
    if(aperture){
      const a=aperture,l=a.x-a.w/2,r=a.x+a.w/2,b=a.y-a.h/2,t=a.y+a.h/2;
      section(-halfRoom,l,0,wallHeight);section(r,halfRoom,0,wallHeight);
      section(l,r,0,b);section(l,r,t,wallHeight);
    }else section(-halfRoom,halfRoom,0,wallHeight);
    const intervals=i===1?[[-halfRoom,doorOpening.x-doorOpening.w/2],[doorOpening.x+doorOpening.w/2,halfRoom]]:[[-halfRoom,halfRoom]];
    for(const [l,r] of intervals){
      section(l,r,.12,1.28,.045,.016,lower);
      section(l,r,1.28,1.365,.090,.04,rail);
      section(l,r,1.365,1.399,.095,.05,accent);
      section(l,r,0,.105,.125,.052,charcoal);
    }
    // Visible beam web and flanges, anchored piers and conduit above fixtures.
    box(w,span,.31,.35,0,4.92,.10,structure);
    box(w,span,.055,.50,0,5.075,.13,metal);
    box(w,span,.055,.50,0,4.765,.13,metal);
    for(const x of [-8.31,8.31]){
      box(w,.27,4.79,.24,x,2.4,.10,structure);
      for(const xx of [-.13,.13])box(w,.065,4.79,.34,x+xx,2.4,.13,metal);
      box(w,.49,.065,.48,x,.035,.14,charcoal);
      for(const xx of [-.19,.19]){box(w,.055,.065,.055,x+xx,.082,.27,steelBolt);box(w,.055,.065,.055,x+xx,.082,-.00,steelBolt);}
      box(w,.45,.08,.42,x,4.77,.15,charcoal);
      const upper=wallHeight-5.30;box(w,.24,upper,.22,x,5.12+upper/2,.10,structure);
      for(const xx of [-.115,.115])box(w,.055,upper,.30,x+xx,5.12+upper/2,.13,metal);
    }
    // A narrow commercial cable raceway and outlet boxes. Never route a
    // decorative conduit across the shutter opening, window or service aisle.
    box(w,span-.8,.055,.055,0,4.54,.075,metal);
    for(const x of i===1?[-5.8,6.0]:[-6.0,5.9]){
      box(w,.053,2.97,.052,x,3.08,.07,metal);
      box(w,.15,.19,.095,x,1.55,.09,charcoal);
      box(w,.108,.124,.028,x,1.55,.148,warmGrey);
      for(const dx of [-.028,.028])box(w,.014,.047,.012,x+dx,1.56,.166,charcoal);
    }
  }
  wallStructure(backdrop,0);
  const walls=[backdrop,...Array.from({length:3},(_,i)=>{let w=new THREE.Group();wallStructure(w,i+1);group.add(w);return w})];
  const directions=[[-1,0],[0,1],[1,0],[0,-1]];
  const wallClearance=[1.23,1.37,1.15,1.35];
  walls.forEach((w,i)=>{const [nx,nz]=directions[i];w.position.set(-nx*halfRoom,0,-nz*halfRoom);w.rotation.y=Math.atan2(nx,nz);w.userData.workshopCutaway={kind:'wall',normal:[nx,nz],clearance:wallClearance[i]};});
  // Soft daylight through a real recessed window, with a subdued defocused woodland view.
  const windowView=tex(512,320,(c,w,h)=>{
    let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#c7e0e9');g.addColorStop(.64,'#dfe8cc');g.addColorStop(1,'#a4b39b');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.filter='blur(3px)';for(let i=0;i<90;i++){let x=random()*w,y=100+random()*h*.65,r=10+random()*50;const col=['#8caa80','#99b58a','#b3c9a1','#c8d7aa','#6f9175'][i%5];c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,r*.75,0,0,Math.PI*2);c.fill()}
    c.filter='none';let a=c.createLinearGradient(0,0,w,h);a.addColorStop(0,'rgba(255,255,255,.25)');a.addColorStop(.5,'rgba(255,255,255,.04)');a.addColorStop(1,'rgba(255,255,255,.16)');c.fillStyle=a;c.fillRect(0,0,w,h);
  });
  const winMat=new THREE.MeshBasicMaterial({map:windowView,toneMapped:true});
  // True daylight scenery, a compact crop from the CC0 Epping Forest 02 HDRI.
  attachScan(winMat,'map','window-forest.jpg',true,1,1);
  const glazing=new THREE.MeshPhysicalMaterial({color:0xc2d6d3,roughness:.19,metalness:.08,transparent:true,opacity:.085,depthWrite:false,clearcoat:.65,clearcoatRoughness:.10});
  const windowGroup=new THREE.Group();windowGroup.position.set(-3.25,2.72,.14);backdrop.add(windowGroup);
  // Depth-correct jambs, sill and recessed glazing. The outdoor image sits
  // beyond the wall opening; mullions and masonry cast real contact shadows.
  for(const x of [-2.04,2.04])box(windowGroup,.12,2.42,.31,x,0,-.135,wallPost);
  for(const y of [-1.15,1.15])box(windowGroup,4.04,.12,.31,0,y,-.135,wallPost);
  box(windowGroup,3.91,2.22,.035,0,0,-.19,winMat);
  box(windowGroup,3.83,2.13,.012,0,0,-.14,glazing);
  for(const x of [-1.93,1.93])box(windowGroup,.10,2.25,.16,x,0,-.102,charcoal);
  for(const y of [-1.08,1.08])box(windowGroup,3.94,.11,.16,0,y,-.102,charcoal);
  for(let i=1;i<4;i++)box(windowGroup,.058,2.08,.09,-1.93+i*.965,0,-.07,metal);
  box(windowGroup,3.86,.064,.09,0,0,-.07,metal);
  box(windowGroup,4.25,.12,.42,0,-1.19,.025,concreteEdge,true);
  box(windowGroup,4.12,.04,.44,0,-1.115,.03,silver);
  // A low workshop cabinet with functional drawers, worktop and a peg board.
  const rack=new THREE.Group();rack.position.set(2.55,0,.08);backdrop.add(rack);
  box(rack,2.35,.95,.64,0,.665,.41,red,true);
  box(rack,2.53,.1,.76,0,1.19,.40,wood,true);
  box(rack,2.22,.10,.55,0,.18,.43,charcoal);
  const drawerGap=material(0x7f322d,.63);
  box(rack,2.22,.76,.045,0,.64,.741,drawerGap);
  for(let i=0;i<3;i++){box(rack,2.16,.22,.038,0,.39+i*.25,.773,red);box(rack,.96,.04,.067,0,.42+i*.25,.80,silver)}
  for(let x of [-.97,.97])for(let z of [.69,.14]){box(rack,.14,.07,.14,x,.16,z,silver);let caster=cyl(rack,.07,.055,x,.075,z,charcoal,true);caster.rotation.z=Math.PI/2;let axle=cyl(rack,.024,.061,x,.075,z,silver);axle.rotation.z=Math.PI/2;}
  for(let i=0;i<5;i++)box(rack,.12,.026,.008,-.81+i*.17,.25,.766,charcoal);
  for(let x of [-1.03,1.03])for(let y of [.35,1.03]){let screw=cyl(rack,.018,.009,x,y,.79,silver);screw.rotation.x=Math.PI/2;}
  const pegTex=tex(256,256,(c,w,h)=>{c.fillStyle='#b79871';c.fillRect(0,0,w,h);for(let y=12;y<h;y+=18)for(let x=12;x<w;x+=18){c.fillStyle='#8c7358';c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill()}},true);
  const pegMat=new THREE.MeshStandardMaterial({map:pegTex,roughness:.85});
  box(rack,2.38,1.48,.06,0,2.22,.03,wood);
  box(rack,2.26,1.36,.055,0,2.22,.08,pegMat);
  // Recognisable hanging spanners, pliers and screwdrivers, restrained background detail.
  let tor=new THREE.TorusGeometry(1,.17,6,16,Math.PI*1.65);
  for(let i=0;i<4;i++){const x=-.82+i*.30,y=2.75;const o=new THREE.Mesh(tor,silver);o.scale.setScalar(.115+i*.009);o.position.set(x,y,.19);o.rotation.z=.55;rack.add(o);rod(rack,[x,y-.08,.19],[x,1.89+i*.12,.19],.034,silver);let t=new THREE.Mesh(new THREE.TorusGeometry(.065,.022,6,12),silver);t.position.set(x,1.91+i*.12,.19);rack.add(t)}
  for(let i=0;i<3;i++){const x=.42+i*.24;rod(rack,[x,2.78,.19],[x,2.26,.19],.029,silver);rod(rack,[x,2.31,.19],[x,2.02,.19],.058,i===1?yellow:red)}
  box(rack,.49,.28,.37,-.70,1.40,.42,charcoal);box(rack,.52,.07,.39,-.70,1.58,.42,red);box(rack,.18,.11,.08,-.70,1.65,.42,charcoal);
  // Bench vise, tool trays and real drawer runners. Tight groups at the wall
  // leave the central shop accessible to every model and to mobile touch gestures.
  const vice=new THREE.Group();vice.position.set(1.0,1.26,.66);rack.add(vice);
  box(vice,.40,.06,.29,0,.035,0,metal,true);
  cyl(vice,.13,.10,0,.11,0,metal,true);
  box(vice,.13,.14,.28,-.10,.185,0,metal);
  box(vice,.13,.14,.28,.115,.185,0,metal);
  for(const x of [-.035,.049])box(vice,.032,.10,.26,x,.225,0,silver);
  rod(vice,[-.065,.12,0],[.25,.12,0],.022,silver);
  rod(vice,[.26,.05,-.12],[.26,.19,.12],.014,silver);
  for(const z of [-.13,.13])cyl(vice,.027,.035,.26,.12,z,charcoal);
  for(let i=0;i<3;i++){
    const x=-.18+i*.18;
    box(rack,.14,.045,.26,x,1.26,.53,metal);
    for(let k=0;k<3;k++)box(rack,.035,.045,.04,x-.043+k*.043,1.305,.55,charcoal);
  }
  // A small oil can and folded cloth break up the cabinet silhouette without clutter.
  cyl(rack,.084,.25,.57,1.36,.40,metal);cyl(rack,.035,.075,.57,1.53,.40,yellow);box(rack,.36,.065,.25,.85,1.275,.39,material(0xa5aaa0,.95));

  // Enamel pit signs use the same legible marks as track equipment. A sign on
  // each side of the corner keeps the theme visible across the bay's camera views.
  const enamel=(wall,x,y,width,height,paint)=>{
    const sign=tex(512,320,(c,w,h)=>{
      c.fillStyle='#29465b';c.beginPath();c.roundRect(2,2,w-4,h-4,38);c.fill();
      c.fillStyle='#f9ebce';c.beginPath();c.roundRect(13,13,w-26,h-26,29);c.fill();
      paint(c,w,h);
      c.fillStyle='#a7885e';
      for(const boltX of [31,w-31])for(const boltY of [32,h-32]){
        c.beginPath();c.arc(boltX,boltY,4.5,0,Math.PI*2);c.fill();
      }
    });
    const face=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({
      map:sign,alphaTest:.5,alphaToCoverage:true,roughness:.48,metalness:.03,emissiveMap:sign,emissive:0xffffff,emissiveIntensity:.10
    }));
    face.position.set(x,y,.031);wall.add(face);return face;
  };
  const checks=(c,x,y,columns,rows,size,color)=>{
    c.fillStyle=color;
    for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
      if((row+col)%2===0)c.fillRect(x+col*size,y+row*size,size,size);
    }
  };
  const baySign=enamel(backdrop,-.07,2.76,1.66,1.04,(c,w)=>{
    c.fillStyle='#29465b';c.textAlign='center';c.textBaseline='middle';
    c.font='900 italic 205px system-ui, sans-serif';c.fillText('01',w/2-9,127);
    c.fillStyle='#c13e35';c.fillRect(42,233,w-84,8);
    checks(c,140,251,8,2,29,'#29465b');
  });
  const trackSign=enamel(walls[1],5.05,3.37,1.98,1.24,(c,w)=>{
    c.fillStyle='#c13e35';c.fillRect(42,246,w-84,11);
    for(const direction of [-1,1]){
      c.save();c.translate(w/2,179);c.scale(direction,1);c.rotate(-.43);
      c.fillStyle='#29465b';c.fillRect(-6,-104,12,143);
      c.strokeStyle='#29465b';c.lineWidth=7;c.strokeRect(4,-104,120,72);
      checks(c,4,-104,5,3,24,'#29465b');c.restore();
    }
  });
  // Roller shutter and contrasting jamb at the far side of the workshop.
  const doorGroup=new THREE.Group();doorGroup.position.set(1.0,0,.12);walls[1].add(doorGroup);
  box(doorGroup,4.31,4.07,.095,0,2.05,-.20,metal);
  const slatMat=material(0x98b1be,.63,.1), darkSlat=material(0x6f8e9d,.72,.12);
  const shutterRows=(mat,height,depth,y,z)=>{
    const rows=new THREE.InstancedMesh(boxGeo,mat,19);
    const transform=new THREE.Matrix4().makeScale(4.14,height,depth);
    for(let i=0;i<rows.count;i++)rows.setMatrixAt(i,transform.setPosition(0,y+i*.207,z));
    rows.instanceMatrix.needsUpdate=true;
    rows.receiveShadow=true;doorGroup.add(rows);
  };
  shutterRows(slatMat,.186,.075,.14,-.08);
  shutterRows(darkSlat,.018,.035,.233,-.02);
  for(const x of [-2.18,2.18]){
    box(doorGroup,.15,4.21,.27,x,2.10,-.035,charcoal);
    box(doorGroup,.045,4.02,.085,x-Math.sign(x)*.055,2.02,-.005,silver);
    for(const y of [.24,1.2,2.2,3.2,3.9])box(doorGroup,.027,.029,.014,x,y,.108,steelBolt);
  }
  box(doorGroup,4.58,.33,.35,0,4.23,-.035,charcoal);
  box(doorGroup,4.34,.07,.12,0,.065,-.025,charcoal);
  box(doorGroup,4.31,.022,.30,0,.025,.05,concreteEdge);
  box(doorGroup,.19,.25,.09,2.47,1.38,.06,metal);
  for(const dy of [-.055,.055]){const b=cyl(doorGroup,.025,.012,2.47,1.38+dy,.116,dy>0?yellow:charcoal);b.rotation.x=Math.PI/2;}
  // Threshold and jamb guards are visible at actual wheel height.
  for(const x of [-2.43,2.43]){
    cyl(doorGroup,.07,.67,x,.335,.32,yellow,true);
    cyl(doorGroup,.083,.04,x,.025,.32,charcoal);
    cyl(doorGroup,.072,.14,x,.48,.32,charcoal);
  }
  // Spare tyres stay tucked against the wall, clear of the service and driving area.
  const tyreRubber=material(0x37424b,.92);
  const tyreGeo=new THREE.TorusGeometry(.36,.137,10,28);
  const shoulderGeo=new THREE.TorusGeometry(.454,.016,5,28);
  const shoulderRubber=material(0x4a5560,.88);
  for(let i=0;i<3;i++){
    const x=6.94+(i%2)*.10,y=.142+i*.253,z=.71-i*.035;
    const tyre=new THREE.Mesh(tyreGeo,tyreRubber);
    tyre.rotation.x=-Math.PI/2;tyre.position.set(x,y,z);tyre.receiveShadow=true;walls[1].add(tyre);
    const shoulder=new THREE.Mesh(shoulderGeo,shoulderRubber);
    shoulder.rotation.x=-Math.PI/2;shoulder.position.set(x,y+.094,z);walls[1].add(shoulder);
  }
  // Service wall: a proper powder-coated shelf with labelled lidded bins,
  // shelves supported by steel uprights, replacement tyres held upright.
  const binGrey=material(0x6b878c,.77),capGrey=material(0x97a5a4,.59), orange=material(0xcf8d4d,.64), blue=material(0x3f637a,.6), rubber=material(0x293034,.93);
  function supplyShelf(wall,x){
    const shelf=new THREE.Group();shelf.position.set(x,0,.10);wall.add(shelf);
    for(const xx of [-1.12,1.12])for(const zz of [.10,.66]){
      box(shelf,.085,2.66,.085,xx,1.36,zz,structure,true);
      box(shelf,.14,.03,.14,xx,.021,zz,charcoal);
      for(let y=.36;y<2.55;y+=.18)box(shelf,.021,.036,.009,xx,y,zz+.045,charcoal);
    }
    for(const y of [.28,1.15,1.93,2.62]){
      box(shelf,2.30,.08,.64,0,y,.38,metal);
      box(shelf,2.38,.082,.045,0,y-.01,.725,charcoal);
    }
    const bin=(x,y,z,w,mat)=>{
      box(shelf,w,.27,.46,x,y+.14,z,mat,true);
      box(shelf,w+.034,.045,.49,x,y+.292,z,capGrey);
      box(shelf,w*.57,.043,.012,x,y+.16,z+.237,silver);
      box(shelf,.055,.037,.018,x+.07,y+.22,z+.24,charcoal);
    };
    for(let j=0;j<4;j++)bin(-.82+j*.55,1.19,.38,.44,j%2?blue:binGrey);
    for(let j=0;j<3;j++)bin(-.74+j*.74,1.97,.38,.63,j===1?orange:binGrey);
    for(let j=0;j<3;j++){
      const x=-.74+j*.74;
      box(shelf,.55,.46,.46,x,.55,.37,warmGrey,true);
      box(shelf,.57,.06,.48,x,.81,.37,metal);
      box(shelf,.23,.055,.015,x,.66,.606,charcoal);
    }
    // Horizontal tire rack; tyre and metal rim are readable from the bay.
    for(const y of [.90,1.86])rod(shelf,[-1.13,y,.16],[1.13,y,.16],.029,structure);
  }
  supplyShelf(walls[2],-4.9);
  // Compressor and coiled air hose are stored against the rear wall outside
  // the universal lift/cart envelope. Lowered handles and wheels ground it.
  function compressor(wall,x){
    const g=new THREE.Group();g.position.set(x,.0,.22);wall.add(g);
    const tank=cyl(g,.235,.90,0,.37,.35,blue,true);tank.rotation.z=Math.PI/2;
    for(const xx of [-.45,.45]){let cap=new THREE.Mesh(new THREE.SphereGeometry(.235,18,12),blue);cap.scale.set(.62,1,1);cap.position.set(xx,.37,.35);cap.castShadow=true;g.add(cap);}
    for(const xx of [-.42,.42])for(const zz of [.21,.49])box(g,.14,.08,.11,xx,.065,zz,rubber,true);
    box(g,.34,.115,.25,.09,.67,.35,metal);
    cyl(g,.105,.16,.20,.79,.35,charcoal);
    for(let j=0;j<5;j++)box(g,.18,.027,.28,-.11,.66+j*.039,.35,metal);
    for(const [xx,yy] of [[-.27,.72],[-.095,.85]]){const face=cyl(g,.056,.035,xx,yy,.49,silver);face.rotation.x=Math.PI/2;const dial=cyl(g,.044,.006,xx,yy,.51,warmGrey);dial.rotation.x=Math.PI/2;rod(g,[xx,yy,.517],[xx+.021,yy+.016,.517],.004,charcoal);}
    const reel=new THREE.Group();reel.position.set(0,1.90,.10);g.add(reel);
    box(reel,.18,.26,.19,0,0,0,structure);
    for(const z of [.10,.23]){const d=cyl(reel,.205,.045,0,0,z,charcoal);d.rotation.x=Math.PI/2;}
    for(let i=0;i<4;i++){let t=new THREE.Mesh(new THREE.TorusGeometry(.153,.023,7,24),orange);t.position.z=.12+i*.026;reel.add(t);}
    const hosePts=[[.145,1.90,.31],[.36,1.55,.34],[.34,1.02,.39],[.28,.94,.38],[.19,1.08,.37]];
    const spline=new THREE.CatmullRomCurve3(hosePts.map(p=>new THREE.Vector3(...p)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(spline,20,.021,7,false),orange));
    rod(g,[.19,1.08,.37],[.19,1.19,.37],.025,silver);
  }
  compressor(walls[3],3.4);
  const sideWindow=windowGroup.clone(true); sideWindow.position.set(4.0,2.65,.14);sideWindow.scale.set(.84,.9,1);walls[2].add(sideWindow);
  // Folded metal storage cabinet on the fourth wall, simple and quiet.
  const storage=new THREE.Group();storage.position.set(-3.2,0,.13);walls[3].add(storage);
  box(storage,1.35,2.2,.55,0,1.15,.30,metal,true);
  box(storage,.62,2.1,.07,-.32,1.15,.62,material(0x737b77,.48,.25));box(storage,.62,2.1,.07,.32,1.15,.62,material(0x737b77,.48,.25));
  for(let x of [-.12,.12])box(storage,.025,.17,.055,x,1.14,.68,silver);
  for(let x of [-.32,.32])for(let i=0;i<4;i++)box(storage,.43,.018,.012,x,1.96-i*.05,.666,charcoal);
  box(storage,1.42,.075,.60,0,2.27,.30,metal,true);
  for(const x of [-.57,.57])box(storage,.14,.09,.21,x,.045,.44,charcoal,true);
  for(const x of [-.32,.32]){
    box(storage,.16,.058,.018,x,1.51,.667,silver);
    box(storage,.13,.028,.018,x,1.51,.681,blue);
  }
  const lockerBench=new THREE.Group();lockerBench.position.set(-5.48,0,.15);walls[3].add(lockerBench);
  box(lockerBench,1.82,.075,.49,0,.48,.38,wood,true);
  for(const x of [-.77,.77]){
    box(lockerBench,.09,.46,.40,x,.24,.38,structure,true);
    box(lockerBench,.19,.04,.46,x,.022,.38,charcoal);
  }
  box(lockerBench,1.47,.07,.085,0,.22,.38,metal);

  // The two walls seen from the default camera are intentionally furnished as
  // a single mechanic's work area: closed cabinets below the main window,
  // an open tools console beside the shutter and a visible safety station.
  // Depth is bounded to the same service-free wall strip.
  const creamCabinet=material(0xbac2bd,.52,.14), handleMetal=material(0xa1b5b7,.37,.48);
  const toolBlue=material(0x315f73,.47,.18), toolDark=material(0x313a3c,.66), redBottle=material(0xb9322b,.42,.16);
  const workLampMat=new THREE.MeshBasicMaterial({color:0xfff1ce,toneMapped:false});
  const windowBench=new THREE.Group();windowBench.position.set(-3.25,0,.12);backdrop.add(windowBench);
  box(windowBench,3.45,.67,.57,0,.55,.32,creamCabinet,true);
  box(windowBench,3.60,.095,.69,0,.94,.34,wood,true);
  box(windowBench,3.36,.08,.52,0,.17,.31,toolDark);
  for(const x of [-1.60,1.60])for(const z of [.14,.49])box(windowBench,.10,.14,.10,x,.07,z,structure);
  for(const [x,w] of [[-1.10,1.01],[0,1.01],[1.10,1.01]]){
    box(windowBench,w,.57,.04,x,.57,.63,toolBlue);
    box(windowBench,w-.09,.042,.04,x,.77,.664,handleMetal);
    box(windowBench,.035,.035,.025,x,.42,.67,toolDark);
    box(windowBench,.13,.043,.008,x+.29,.68,.67,creamCabinet);
  }
  // Wall-side bins and a compact battery charger on the worktop. All have
  // contact bases; the sill and window remain clear.
  for(let j=0;j<3;j++){
    const x=-1.18+j*.34;
    box(windowBench,.29,.15,.33,x,1.065,.27,j===1?orange:binGrey);
    box(windowBench,.30,.045,.35,x,1.15,.27,capGrey);
    box(windowBench,.12,.034,.015,x,1.08,.446,silver);
  }
  box(windowBench,.61,.22,.38,.97,1.10,.28,charcoal,true);
  box(windowBench,.64,.045,.40,.97,1.23,.28,toolBlue);
  for(let j=0;j<5;j++)box(windowBench,.032,.09,.014,.78+j*.09,1.10,.481,creamCabinet);
  for(const [x,mat] of [[.78,redBottle],[1.16,toolDark]]){cyl(windowBench,.032,.045,x,1.265,.28,mat);box(windowBench,.11,.04,.035,x,1.27,.34,mat);}
  rod(windowBench,[.74,1.22,.14],[1.23,1.22,.14],.016,silver);
  // Service console between the shutter and the right corner. The perforated
  // metal panel has separately modelled tools, rather than painted silhouettes.
  const serviceConsole=new THREE.Group();serviceConsole.position.set(5.14,0,.12);walls[1].add(serviceConsole);
  box(serviceConsole,1.64,.86,.58,0,.54,.31,toolBlue,true);
  box(serviceConsole,1.78,.08,.68,0,.99,.34,metal,true);
  box(serviceConsole,1.55,.10,.52,0,.095,.32,toolDark);
  for(let j=0;j<3;j++){
    box(serviceConsole,1.53,.22,.05,0,.30+j*.24,.63,creamCabinet);
    box(serviceConsole,.9,.045,.04,0,.36+j*.24,.665,handleMetal);
  }
  box(serviceConsole,1.77,1.36,.08,0,1.90,.07,metal);
  const steelPegTex=tex(192,192,(c,w,h)=>{c.fillStyle='#6b858b';c.fillRect(0,0,w,h);for(let y=8;y<h;y+=16)for(let x=8;x<w;x+=16){c.fillStyle='#384e55';c.beginPath();c.arc(x,y,1.5,0,Math.PI*2);c.fill()}},true);
  const steelPeg=new THREE.MeshStandardMaterial({map:steelPegTex,roughness:.65,metalness:.12});
  box(serviceConsole,1.65,1.25,.035,0,1.90,.13,steelPeg);
  // Box wrench, ratchet, mallet and two large socket handles.
  for(let i=0;i<3;i++){
    const x=-.63+i*.31,y=2.35,h=.49+i*.075;
    const a=new THREE.Mesh(new THREE.TorusGeometry(.07,.019,7,16),silver);a.position.set(x,y,.20);serviceConsole.add(a);
    rod(serviceConsole,[x,y-.063,.20],[x,y-h,.20],.031,silver);
    const b=new THREE.Mesh(new THREE.TorusGeometry(.052,.018,6,12),silver);b.position.set(x,y-h,.20);serviceConsole.add(b);
  }
  rod(serviceConsole,[.45,1.45,.20],[.45,2.16,.20],.035,wood);
  box(serviceConsole,.36,.11,.15,.45,2.20,.20,toolDark,true);
  for(const x of [.14,.24]){rod(serviceConsole,[x,1.42,.22],[x,1.65,.22],.034,orange);rod(serviceConsole,[x,1.65,.22],[x,1.91,.22],.016,silver);}
  box(serviceConsole,.58,.20,.38,-.36,1.13,.28,toolDark);
  box(serviceConsole,.57,.04,.39,-.36,1.25,.28,yellow);
  for(let j=0;j<4;j++){const x=.17+j*.13;cyl(serviceConsole,.049,.14,x,1.10,.34,silver);}
  // Wall-mounted fire extinguisher and guard are visibly attached to the
  // jamb-side wall, away from the shutter sill and tire stack.
  const fireStation=new THREE.Group();fireStation.position.set(7.55,0,.11);walls[1].add(fireStation);
  box(fireStation,.36,.52,.11,0,1.56,.075,structure);
  cyl(fireStation,.145,.48,0,1.56,.24,redBottle,true);
  for(const y of [1.32,1.80]){const cap=new THREE.Mesh(new THREE.SphereGeometry(.143,14,10),redBottle);cap.scale.set(1,.38,1);cap.position.set(0,y,.24);fireStation.add(cap);}
  cyl(fireStation,.062,.10,0,1.88,.24,toolDark);
  rod(fireStation,[-.10,1.95,.24],[.11,1.95,.24],.027,redBottle);
  box(fireStation,.15,.12,.025,0,1.59,.385,creamCabinet);
  rod(fireStation,[.145,1.86,.25],[.25,1.66,.27],.021,rubber);
  rod(fireStation,[.25,1.66,.27],[.23,1.45,.27],.021,rubber);
  for(const y of [1.40,1.77]){let t=new THREE.Mesh(new THREE.TorusGeometry(.153,.016,5,20),handleMetal);t.rotation.x=Math.PI/2;t.position.set(0,y,.24);fireStation.add(t);}
  // Low-profile LED housings above the mechanic's two target walls. Their
  // angle brackets explicitly attach to the wall; they are not floating.
  function wallWorklight(wall,x,y,length){
    const lamp=new THREE.Group();lamp.position.set(x,y,.13);wall.add(lamp);
    for(const xx of [-length*.40,length*.40]){
      box(lamp,.085,.25,.07,xx,0,.04,structure);
      rod(lamp,[xx,-.08,.075],[xx,.15,.47],.026,structure);
    }
    box(lamp,length,.11,.24,0,.14,.45,charcoal);
    box(lamp,length-.10,.021,.16,0,.071,.46,workLampMat);
    box(lamp,length-.08,.04,.03,0,.12,.573,silver);
  }
  wallWorklight(backdrop,-3.25,4.19,3.62);
  wallWorklight(backdrop,2.55,3.22,2.48);
  wallWorklight(walls[1],5.14,2.77,1.82);

  // Pendant lamps; they are attached to a distant high ceiling and never intrude into the bay.
  // A real workshop roof grid: fixed beams, linear high-bay luminaires, cable trays.
  // It is omitted during high-angle inspection so details never cover the model.
  const emitter=new THREE.MeshBasicMaterial({color:new THREE.Color(0xfff8e9).multiplyScalar(1.55),toneMapped:false});
  const pendants=new THREE.Group();pendants.name='Roof structure and high-bay lighting';pendants.userData.workshopCutaway={kind:'roof'};group.add(pendants);
  const roofMat=material(0xe3e3d8,.94);
  box(pendants,span,.095,span,0,wallHeight+.09,0,roofMat);
  for(const x of [-4.3,0,4.3]){
    box(pendants,.17,.31,span,x,6.34+roofLift,0,structure);
    box(pendants,.36,.06,span,x,6.49+roofLift,0,metal);
    box(pendants,.36,.055,span,x,6.16+roofLift,0,metal);
  }
  for(const z of [-4.35,0,4.35]){
    box(pendants,span,.12,.16,0,6.45+roofLift,z,structure);
    box(pendants,span,.044,.26,0,6.37+roofLift,z,structure);
  }
  for(const x of [-3.5,3.5])for(const z of [-3.6,3.6]){
    let top=5.77+roofLift;
    for(const zz of [-.74,.74])rod(pendants,[x,6.42+roofLift,z+zz],[x,top+.11,z+zz],.016,metal);
    box(pendants,.28,.13,1.82,x,top,z,charcoal);
    box(pendants,.23,.038,1.72,x,top-.079,z,emitter);
    for(const dx of [-.137,.137])box(pendants,.023,.060,1.77,x+dx,top-.04,z,silver);
    box(pendants,.32,.033,.047,x,top+.07,z-.58,metal);
    box(pendants,.32,.033,.047,x,top+.07,z+.58,metal);
  }
  // Real slab joints are much subtler than a high-contrast tiled grid.

  const seamMat=material(0x807b70,.96);for(let k=-2;k<=2;k++){
    box(group,.025,.001,17,k*4.4,-.0058,0,seamMat);box(group,17,.001,.025,0,-.0056,k*4.4,seamMat);
  }
  // Recessed flush trench grates catch the light, never obstructing a wheel,
  // cart or lift. A linear groove faces the roller shutter; a matching short
  // return runs near the bench. Fine slotted detail is texture, not 100 meshes.
  const grateTex=tex(512,128,(c,w,h)=>{
    c.fillStyle='#788487';c.fillRect(0,0,w,h);c.fillStyle='#394548';c.fillRect(9,15,w-18,h-30);
    for(let i=18;i<w-12;i+=21){c.fillStyle='#a9b0ad';c.fillRect(i,21,10,h-42);c.fillStyle='#627377';c.fillRect(i+10,21,3,h-42);}
    c.fillStyle='#d3d0c4';c.fillRect(0,6,w,4);c.fillRect(0,h-10,w,4);
  },true);grateTex.repeat.set(8,1);
  const grateMat=new THREE.MeshStandardMaterial({map:grateTex,roughness:.61,metalness:.22});
  function drain(length,x,z,rotation=0){
    const gr=new THREE.Mesh(new THREE.PlaneGeometry(length,.215),grateMat);gr.rotation.x=-Math.PI/2;gr.rotation.z=rotation;gr.position.set(x,-.003,z);gr.receiveShadow=true;group.add(gr);
    const edge=box(group,length+.045,.004,.247,x,-.007,z,charcoal);edge.rotation.y=rotation;
  }
  drain(5.55,1.0,-6.28);
  drain(4.6,6.52,3.25,Math.PI/2);

  // One painted floor decal, kept outside the contact patches of the work bay.
  const bayPaint=tex(1024,1024,(c,w,h)=>{
    c.translate(w/2,h/2);c.scale(w/10,h/10);
    c.strokeStyle='#d9ae51';c.lineWidth=.082;c.lineCap='butt';c.lineJoin='miter';
    for(const xSign of [-1,1])for(const zSign of [-1,1]){
      c.beginPath();
      c.moveTo(xSign*1.22,zSign*3.86);
      c.lineTo(xSign*2.15,zSign*3.86);
      c.lineTo(xSign*2.15,zSign*2.40);
      c.stroke();
    }
  });
  const bayMarks=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshStandardMaterial({
    map:bayPaint,alphaTest:.4,alphaToCoverage:true,roughness:.91
  }));
  bayMarks.rotation.x=-Math.PI/2;bayMarks.position.y=-.004;bayMarks.receiveShadow=true;group.add(bayMarks);
  // Merge static opaque scenery within each cutaway wall by material and
  // shadow flags. Shared primitives as well as small custom shapes (tools,
  // hose, grips) contribute to a single batch per finish. No transformed
  // geometry crosses cutaway boundaries; transparent glazing and signs stay
  // independent. This trades ~0.5–1 MB of static vertices for far fewer
  // render calls and is built only once when the workshop is created.
  function batchStatic(parent){
    parent.updateWorldMatrix(true,true);
    const inv=parent.matrixWorld.clone().invert(), byKey=new Map();
    parent.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh||o.children.length||Array.isArray(o.material)||o.material.transparent||o.material.alphaTest>0)return;
      const g=o.geometry;
      if(!g.index||!g.getAttribute('position')||!g.getAttribute('normal')||!g.getAttribute('uv'))return;
      const attrs=Object.keys(g.attributes).sort().join(',');
      const key=o.material.id+'_'+Number(o.castShadow)+'_'+Number(o.receiveShadow)+'_'+attrs;
      if(!byKey.has(key))byKey.set(key,[]);byKey.get(key).push(o);
    });
    const m=new THREE.Matrix4();
    for(const rows of byKey.values()){
      if(rows.length<2)continue;
      const parts=rows.map(o=>o.geometry.clone().applyMatrix4(m.multiplyMatrices(inv,o.matrixWorld)));
      const combined=mergeGeometries(parts,false);
      parts.forEach(g=>g.dispose());
      if(!combined)continue;
      combined.computeBoundingBox();combined.computeBoundingSphere();
      const first=rows[0], batch=new THREE.Mesh(combined,first.material);
      batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
      batch.name='Workshop static '+rows.length;
      rows.forEach(o=>o.removeFromParent());parent.add(batch);
    }
  }
  walls.forEach(batchStatic);batchStatic(pendants);
  if(holidaySeason())decorateHoliday(THREE,walls);
  // Broad realistic lighting: warm key, window fill, cool rim. Contact grounding is
  // retained by the existing per-wheel shadow planes even on lower-end devices.
  const hemi=new THREE.HemisphereLight(0xf6f0e2,0x8e8b83,.78),key=new THREE.DirectionalLight(0xffede0,1.75),fill=new THREE.DirectionalLight(0xe4efff,.72),rim=new THREE.DirectionalLight(0xfff3da,.68);
  key.position.set(5.8,10.5,1.8);fill.position.set(-4,4,-5.5);rim.position.set(3,5,-4);world.add(hemi,key,fill,rim);world.add(key.target);
  key.castShadow=true;const mobile=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<650;
  key.shadow.mapSize.set(mobile?1536:2048,mobile?1536:2048);key.shadow.camera.left=-8.0;key.shadow.camera.right=8.0;key.shadow.camera.top=8.0;key.shadow.camera.bottom=-8.0;key.shadow.camera.near=.1;key.shadow.camera.far=28;key.shadow.bias=-.00025;key.shadow.normalBias=.012;key.shadow.radius=3.5;key.shadow.intensity=.62;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  // A compact synthesized studio reflection environment, giving painted metal a
  // highlight without downloading a panoramic asset. It is generated once.
  let env=null;
  try{const envScene=new THREE.Scene();const room=new THREE.Mesh(new THREE.BoxGeometry(20,20,20),new THREE.MeshBasicMaterial({color:0x8e8d86,side:THREE.BackSide}));envScene.add(room);
    const softbox=(x,y,z,w,h,d,c)=>box(envScene,w,h,d,x,y,z,new THREE.MeshBasicMaterial({color:c}));
    softbox(-7,4,0,.1,5,8, new THREE.Color(0xffeed9).multiplyScalar(3.0));softbox(2,8,0,9,.1,5,new THREE.Color(0xfff6e8).multiplyScalar(2.2));softbox(5,2,-7,7,3,.1,new THREE.Color(0xd5ecff).multiplyScalar(1.7));
    const pmrem=new THREE.PMREMGenerator(renderer);env=pmrem.fromScene(envScene,.025,.1,30);world.environment=env.texture;world.environmentIntensity=.80;pmrem.dispose();room.geometry.dispose();envScene.traverse(o=>{if(o.isMesh)o.material.dispose()});
  }catch(e){console.warn('workshop reflections unavailable',e)}
  // Empty Workshop by Poly Haven, CC0. The HDR is only a lighting/reflections source:
  // geometry remains a real room and a moving camera never shows a pasted photograph.
  let actualEnvironment=false;
  new HDRLoader().load('./assets/workshop/empty_workshop_1k.hdr',hdr=>{
    try{hdr.mapping=THREE.EquirectangularReflectionMapping;const pmrem=new THREE.PMREMGenerator(renderer);const actual=pmrem.fromEquirectangular(hdr);world.environment=actual.texture;env?.dispose();env=actual;actualEnvironment=true;world.environmentIntensity=lastLights?.36:.85;pmrem.dispose();hdr.dispose();redraw();}
    catch(e){console.warn('real workshop reflection fallback',e);}
  },undefined,e=>console.warn('real workshop reflection fallback',e));
  let lastLights=null,lastCar=null;
  function update(lights,car){
    if(lights!==lastLights){lastLights=lights;hemi.intensity=lights?.28:.78;key.intensity=lights?.80:1.75;fill.intensity=lights?.20:.72;rim.intensity=lights?.28:.68;world.environmentIntensity=lights?.36:(actualEnvironment?.85:.80);
      plaster.emissiveIntensity=lights?.035:.12;
      baySign.material.emissiveIntensity=trackSign.material.emissiveIntensity=lights?.02:.10;
    }
    // New meshes (wheels, repaired doors, equipment) inherit suitable shadow flags.
    if(car){car.traverse(o=>{if(!o.isMesh||o.userData.workshopShadowChecked)return;o.userData.workshopShadowChecked=true;const mats=Array.isArray(o.material)?o.material:[o.material];const translucent=mats.every(m=>m.transparent&&m.opacity<.65||m.depthWrite===false);o.castShadow=!translucent;o.receiveShadow=!translucent;});lastCar=car;}
  }
  function frame(camera,{target,angle,elevation,h,aspect,depth=4}){
    // The existing fit computation supplies the desired central vertical span.
    // Perspective adds actual depth cues; extra distance accounts for the closer wheels.
    const fov=36;camera.fov=fov;camera.aspect=aspect;camera.near=.05;camera.far=140;
    const radius=h/(2*Math.tan(THREE.MathUtils.degToRad(fov*.5)))+Math.min(1.8,depth*.24),ce=Math.cos(elevation);
    camera.position.copy(target).add(new THREE.Vector3(-radius*Math.cos(angle)*ce,radius*Math.sin(elevation),radius*Math.sin(angle)*ce));camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    lastCamera=camera;camera.userData.aim=target.clone();
    follow(camera,elevation);
  }
  // The live workshop and mission clones use exactly the same cutaway
  // thresholds. Object3D.clone preserves these markers, unlike mesh positions
  // after static batching. Near-wall furniture must never hide the task.
  function follow(camera,elevation,room=group){
    for(const part of room.children){
      const rule=part.userData.workshopCutaway;
      if(rule?.kind==='roof')part.visible=elevation<.43&&camera.position.y<5.58;
      else if(rule?.kind==='wall'){
        const [nx,nz]=rule.normal;
        part.visible=(camera.position.x-part.position.x)*nx+(camera.position.z-part.position.z)*nz>rule.clearance;
      }
    }
  }
  return {group,backdrop,floor,bayMarks,background:bg,frame,follow,update};
}
