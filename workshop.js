import { HDRLoader } from './assets/three/HDRLoader.js';

// The workshop uses CC0 real-world material scans and a workshop HDRI. All scenery shares the vehicle's camera and ground.
// Generated material textures are deterministic and stored entirely on-device.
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
  },true); concrete.repeat.set(28,28);
  const floorMat=new THREE.MeshStandardMaterial({map:concrete,roughness:.88,normalScale:new THREE.Vector2(.15,.15)});
  attachScan(floorMat,'normalMap','concrete_floor_worn_001_nor_gl.jpg',false,28,28);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=-.008;floor.receiveShadow=true;group.add(floor);
  const material=(color,rough=.7,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
  const plasterTex=tex(256,256,(c,w,h)=>{let im=c.createImageData(w,h);for(let i=0;i<w*h;i++){let d=(random()-.5)*6;im.data[4*i]=250+d;im.data[4*i+1]=237+d;im.data[4*i+2]=211+d;im.data[4*i+3]=255}c.putImageData(im,0,0)},true);plasterTex.repeat.set(8,4);
  const plaster=new THREE.MeshStandardMaterial({map:plasterTex,roughness:.94,emissive:0xd9c2a0,emissiveIntensity:.21,normalScale:new THREE.Vector2(.11,.11)});
  attachScan(plaster,'normalMap','beige_wall_001_nor_gl.jpg',false,8,4);
  const lower=material(0x628ca3,.74), rail=material(0x27495d,.58), accent=material(0xe6b653,.63);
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
  const halfRoom=8.5, span=halfRoom*2, wallHeight=16;
  const wallPost=material(0xe2ceb1,.84);
  function wallStructure(w){
    box(w,span,wallHeight,.20,0,wallHeight/2,-.12,plaster);
    box(w,span,1.30,.13,0,.65,.01,lower);
    box(w,span,.11,.15,0,1.31,.035,rail);
    box(w,span,.042,.154,0,1.385,.035,accent);
    box(w,span,.095,.19,0,.047,.09,rail);
    box(w,span,.18,.27,0,4.90,.08,wallPost);
    for(const x of [-8.38,8.38])box(w,.17,wallHeight,.17,x,wallHeight/2,.02,wallPost);
  }
  wallStructure(backdrop);
  const walls=[backdrop,...Array.from({length:3},()=>{let w=new THREE.Group();wallStructure(w);group.add(w);return w})];
  const directions=[[-1,0],[0,1],[1,0],[0,-1]];
  const wallClearance=[1.02,1.23,.42,1.02];
  walls.forEach((w,i)=>{const [nx,nz]=directions[i];w.position.set(-nx*halfRoom,0,-nz*halfRoom);w.rotation.y=Math.atan2(nx,nz);});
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
  box(windowGroup,4.15,2.42,.12,0,0,-.02,wallPost);
  box(windowGroup,4.0,2.32,.075,0,0,.06,charcoal);
  box(windowGroup,3.8,2.13,.035,0,0,.115,winMat);
  box(windowGroup,3.8,2.13,.012,0,0,.137,glazing);
  for(let i=0;i<=4;i++)box(windowGroup,.075,2.20,.095,-1.91+i*.955,0,.145,metal);
  for(let i=0;i<=2;i++)box(windowGroup,3.88,.075,.095,0,-1.08+i*1.08,.145,metal);
  box(windowGroup,4.17,.13,.31,0,-1.19,.12,wallPost);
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
  box(doorGroup,4.4,4.1,.10,0,2.05,0,metal);
  const slatMat=material(0x98b1be,.63,.1), darkSlat=material(0x6f8e9d,.72,.12);
  const shutterRows=(mat,height,depth,y,z)=>{
    const rows=new THREE.InstancedMesh(boxGeo,mat,19);
    const transform=new THREE.Matrix4().makeScale(4.14,height,depth);
    for(let i=0;i<rows.count;i++)rows.setMatrixAt(i,transform.setPosition(0,y+i*.207,z));
    rows.instanceMatrix.needsUpdate=true;
    rows.receiveShadow=true;doorGroup.add(rows);
  };
  shutterRows(slatMat,.186,.06,.14,.11);
  shutterRows(darkSlat,.022,.03,.233,.15);
  for(let x of [-2.18,2.18])box(doorGroup,.15,4.21,.20,x,2.10,.10,charcoal);
  box(doorGroup,4.50,.19,.25,0,4.15,.10,charcoal);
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
  const sideWindow=windowGroup.clone(true); sideWindow.position.set(4.0,2.65,.14);sideWindow.scale.set(.84,.9,1);walls[2].add(sideWindow);
  // Folded metal storage cabinet on the fourth wall, simple and quiet.
  const storage=new THREE.Group();storage.position.set(-3.2,0,.13);walls[3].add(storage);
  box(storage,1.35,2.2,.55,0,1.15,.30,metal,true);
  box(storage,.62,2.1,.07,-.32,1.15,.62,material(0x737b77,.48,.25));box(storage,.62,2.1,.07,.32,1.15,.62,material(0x737b77,.48,.25));
  for(let x of [-.12,.12])box(storage,.025,.17,.055,x,1.14,.68,silver);
  for(let x of [-.32,.32])for(let i=0;i<4;i++)box(storage,.43,.018,.012,x,1.96-i*.05,.666,charcoal);
  // Pendant lamps; they are attached to a distant high ceiling and never intrude into the bay.
  const shadeGeo=new THREE.CylinderGeometry(.20,.50,.31,36,1,true), emitter=new THREE.MeshBasicMaterial({color:new THREE.Color(0xfff1de).multiplyScalar(1.8),toneMapped:false});
  // Lamps remain on the stationary ceiling grid instead of sliding with the camera.
  const pendants=new THREE.Group();group.add(pendants);for(let x of [-4.3,1.8])for(let z of [-3.6,3.3]){let top=4.95;rod(pendants,[x,7,z],[x,top+.25,z],.018,charcoal);cyl(pendants,.13,.25,x,top+.1,z,charcoal);let s=new THREE.Mesh(shadeGeo,new THREE.MeshStandardMaterial({color:0x494b47,roughness:.40,metalness:.47,side:THREE.DoubleSide}));s.position.set(x,top-.12,z);pendants.add(s);cyl(pendants,.47,.018,x,top-.255,z,emitter);}
  // Real slab joints are much subtler than a high-contrast tiled grid.
  const seamMat=material(0x928879,.96);for(let k=-2;k<=2;k++){
    box(group,.010,.001,18,k*4.4,-.006,0,seamMat);box(group,18,.001,.010,0,-.006,k*4.4,seamMat);
  }
  // One painted floor decal, kept outside the contact patches of the work bay.
  const bayPaint=tex(1024,1024,(c,w,h)=>{
    c.translate(w/2,h/2);c.scale(w/10,h/10);
    c.strokeStyle='#e5b448';c.lineWidth=.11;c.lineCap='round';c.lineJoin='round';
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
  // Broad realistic lighting: warm key, window fill, cool rim. Contact grounding is
  // retained by the existing per-wheel shadow planes even on lower-end devices.
  const hemi=new THREE.HemisphereLight(0xf6f0e2,0x8e8b83,.78),key=new THREE.DirectionalLight(0xffede0,1.75),fill=new THREE.DirectionalLight(0xe4efff,.72),rim=new THREE.DirectionalLight(0xfff3da,.68);
  key.position.set(-2.2,11.0,2.25);fill.position.set(-2,4,-5.5);rim.position.set(4,5,-3);world.add(hemi,key,fill,rim);world.add(key.target);
  key.castShadow=true;const mobile=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<650;
  key.shadow.mapSize.set(mobile?1536:2048,mobile?1536:2048);key.shadow.camera.left=-8.0;key.shadow.camera.right=8.0;key.shadow.camera.top=8.0;key.shadow.camera.bottom=-8.0;key.shadow.camera.near=.1;key.shadow.camera.far=28;key.shadow.bias=-.00025;key.shadow.normalBias=.012;key.shadow.radius=3.5;key.shadow.intensity=.52;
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
      plaster.emissiveIntensity=lights?.045:.21;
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
  function follow(camera,elevation){
    // High inspection views cut away hanging fixtures, never hide the workpiece.
    pendants.visible=elevation<.43;
    // Include the depth of the wall fixtures so the camera never enters a drawer.
    // For ordinary 3/4 views two stationary walls form a plausible corner.
    walls.forEach((w,i)=>{
      const [nx,nz]=directions[i];
      w.visible=(camera.position.x-w.position.x)*nx+(camera.position.z-w.position.z)*nz>wallClearance[i];
    });

  }
  return {group,backdrop,floor,bayMarks,background:bg,frame,follow,update};
}
