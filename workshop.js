// A small, physically coherent garage. All scenery shares the vehicle's camera and ground.
// Generated material textures are deterministic and stored entirely on-device.
export function setupWorkshop(THREE, world, renderer) {
  const group = new THREE.Group(); group.name='Workshop'; world.add(group);
  const backdrop = new THREE.Group(); backdrop.name='Workshop walls'; group.add(backdrop);
  const bg = new THREE.Color(0xdcd4c9); world.background=bg;
  let seed=1209;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296};
  const tex=(w,h,paint,repeat=false)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
  // Poured concrete: tiny aggregate, broad neutral mottling, a fine expansion joint.
  const concrete=tex(512,512,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=4*(y*w+x);const n=(random()-.5)*8+3*Math.sin(x*.043+y*.027)+1.4*Math.cos(x*.17-y*.09)+2*Math.sin(x*.018-y*.041);
      im.data[p]=173+n;im.data[p+1]=163+n;im.data[p+2]=151+n;im.data[p+3]=255;
    }ctx.putImageData(im,0,0);
    for(let i=0;i<120;i++){let x=random()*w,y=random()*h,r=4+random()*26;let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(57,48,41,${random()*.045})`);g.addColorStop(1,'rgba(57,48,41,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
  },true); concrete.repeat.set(28,28);
  const floorMat=new THREE.MeshStandardMaterial({map:concrete,color:0xb0a79b,roughness:.89,metalness:0});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=-.008;floor.receiveShadow=true;group.add(floor);
  const material=(color,rough=.7,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
  const plasterTex=tex(256,256,(c,w,h)=>{let im=c.createImageData(w,h);for(let i=0;i<w*h;i++){let d=(random()-.5)*8;im.data[4*i]=228+d;im.data[4*i+1]=219+d;im.data[4*i+2]=204+d;im.data[4*i+3]=255}c.putImageData(im,0,0)},true);plasterTex.repeat.set(8,4);
  const plaster=new THREE.MeshStandardMaterial({map:plasterTex,color:0xc2b6aa,roughness:.95});
  const lower=material(0x9ca39a,.84), rail=material(0x727d73), metal=material(0x555c58,.44,.38), charcoal=material(0x303935,.55,.16), silver=material(0xb5b7ad,.39,.61), red=material(0xb95138,.47,.12), yellow=material(0xe4b34d,.59,.1), wood=material(0xb98d5d,.78), glass=material(0xa6c8c0,.28,.05);
  const woodTex=tex(512,128,(c,w,h)=>{c.fillStyle='#be9260';c.fillRect(0,0,w,h);for(let i=0;i<240;i++){const y=random()*h;c.strokeStyle=`rgba(92,56,30,${.02+random()*.15})`;c.lineWidth=.5+random()*1.5;c.beginPath();c.moveTo(0,y);for(let x=0;x<=w;x+=16)c.lineTo(x,y+Math.sin(x*.015+i)*2+Math.cos(x*.045+i)*.5);c.stroke()}},true);wood.map=woodTex;wood.color.set(0xffffff);
  const boxGeo=new THREE.BoxGeometry(1,1,1);
  const box=(parent,w,h,d,x,y,z,mat,shadow=false)=>{let o=new THREE.Mesh(boxGeo,mat);o.scale.set(w,h,d);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=shadow;parent.add(o);return o};
  const cylinderGeo=new THREE.CylinderGeometry(1,1,1,20);
  const cyl=(parent,r,h,x,y,z,mat,shadow=false)=>{let o=new THREE.Mesh(cylinderGeo,mat);o.scale.set(r,h,r);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o};
  const rod=(parent,a,b,r,mat)=>{let av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),v=bv.clone().sub(av);let o=cyl(parent,r,v.length(),0,0,0,mat);o.position.copy(av.addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o};
  // Rear scene positioned behind the bay when the camera orbits, preventing clipped walls.
  // The concrete floor remains fixed in vehicle/world coordinates throughout.
  box(backdrop,90,28,.18,0,14,-.12,plaster);
  box(backdrop,90,1.12,.13,0,.56,.01,lower);
  box(backdrop,90,.075,.16,0,1.15,.06,rail);
  box(backdrop,90,.12,.19,0,.06,.09,charcoal);
  const wallPost=material(0xc8c0b4,.87);
  for(const x of [-38,-32,-26,-20,-15,-10.2,-5.7,1.2,7.6,11.8,17,23,29,35,41])box(backdrop,.24,28,.25,x,14,.03,wallPost);
  // Soft daylight through a real recessed window, with a subdued defocused woodland view.
  const windowView=tex(512,320,(c,w,h)=>{
    let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#c7e0e9');g.addColorStop(.64,'#dfe8cc');g.addColorStop(1,'#a4b39b');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.filter='blur(3px)';for(let i=0;i<90;i++){let x=random()*w,y=100+random()*h*.65,r=10+random()*50;const col=['#8caa80','#99b58a','#b3c9a1','#c8d7aa','#6f9175'][i%5];c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,r*.75,0,0,Math.PI*2);c.fill()}
    c.filter='none';let a=c.createLinearGradient(0,0,w,h);a.addColorStop(0,'rgba(255,255,255,.25)');a.addColorStop(.5,'rgba(255,255,255,.04)');a.addColorStop(1,'rgba(255,255,255,.16)');c.fillStyle=a;c.fillRect(0,0,w,h);
  });
  const winMat=new THREE.MeshBasicMaterial({map:windowView,toneMapped:true});
  const windowGroup=new THREE.Group();windowGroup.position.set(-2.8,2.85,.14);backdrop.add(windowGroup);
  box(windowGroup,4.0,2.32,.075,0,0,0,charcoal);
  box(windowGroup,3.8,2.13,.035,0,0,.055,winMat);
  for(let i=0;i<=4;i++)box(windowGroup,.075,2.20,.095,-1.91+i*.955,0,.082,metal);
  for(let i=0;i<=2;i++)box(windowGroup,3.88,.075,.095,0,-1.08+i*1.08,.085,metal);
  box(windowGroup,4.17,.13,.31,0,-1.19,.12,wallPost);
  // A low workshop cabinet with functional drawers, worktop and a peg board.
  const rack=new THREE.Group();rack.position.set(3.2,0,.08);backdrop.add(rack);
  box(rack,2.35,.95,.64,0,.535,.41,red,true);
  box(rack,2.53,.1,.76,0,1.06,.40,wood,true);
  box(rack,2.22,.10,.55,0,.06,.43,charcoal);
  for(let i=0;i<3;i++){box(rack,2.18,.23,.04,0,.26+i*.25,.75,red);box(rack,.92,.035,.065,0,.28+i*.25,.80,silver)}
  for(let x of [-.97,.97]){box(rack,.10,.14,.12,x,.065,.69,charcoal);box(rack,.10,.14,.12,x,.065,.14,charcoal)}
  const pegTex=tex(256,256,(c,w,h)=>{c.fillStyle='#be9b71';c.fillRect(0,0,w,h);for(let y=12;y<h;y+=18)for(let x=12;x<w;x+=18){c.fillStyle='#947c5c';c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill()}},true);
  const pegMat=new THREE.MeshStandardMaterial({map:pegTex,roughness:.85});
  box(rack,2.38,1.48,.06,0,2.22,.03,wood);
  box(rack,2.26,1.36,.055,0,2.22,.08,pegMat);
  // Recognisable hanging spanners, pliers and screwdrivers, restrained background detail.
  let tor=new THREE.TorusGeometry(1,.17,6,16,Math.PI*1.65);
  for(let i=0;i<4;i++){const x=-.82+i*.30,y=2.75;const o=new THREE.Mesh(tor,silver);o.scale.setScalar(.115+i*.009);o.position.set(x,y,.19);o.rotation.z=.55;rack.add(o);rod(rack,[x,y-.08,.19],[x,1.89+i*.12,.19],.034,silver);let t=new THREE.Mesh(new THREE.TorusGeometry(.065,.022,6,12),silver);t.position.set(x,1.91+i*.12,.19);rack.add(t)}
  for(let i=0;i<3;i++){const x=.42+i*.24;rod(rack,[x,2.78,.19],[x,2.26,.19],.029,silver);rod(rack,[x,2.31,.19],[x,2.02,.19],.058,i===1?yellow:red)}
  box(rack,.49,.28,.37,-.70,1.25,.42,charcoal);box(rack,.52,.07,.39,-.70,1.43,.42,red);box(rack,.18,.11,.08,-.70,1.5,.42,charcoal);
  // Roller shutter and jamb at the far side of the workshop.
  const doorGroup=new THREE.Group();doorGroup.position.set(7.7,0,.12);backdrop.add(doorGroup);
  box(doorGroup,4.4,4.1,.10,0,2.05,0,metal);
  let slatMat=material(0x88908e,.65,.11), darkSlat=material(0x646e6a,.75,.13);
  for(let i=0;i<19;i++){box(doorGroup,4.14,.186,.06,0,.14+i*.207,.11,slatMat);box(doorGroup,4.14,.022,.03,0,.233+i*.207,.15,darkSlat)}
  for(let x of [-2.18,2.18])box(doorGroup,.15,4.21,.20,x,2.10,.10,charcoal);
  box(doorGroup,4.50,.19,.25,0,4.15,.10,charcoal);
  // Pendant lamps; they are attached to a distant high ceiling and never intrude into the bay.
  const shadeGeo=new THREE.CylinderGeometry(.21,.49,.3,28,1,true), emitter=new THREE.MeshBasicMaterial({color:0xfff0cf});
  for(let x of [-3.6,.4,4.4]){let z=2.2,top=5.1;rod(backdrop,[x,7,z],[x,top+.25,z],.023,charcoal);cyl(backdrop,.16,.25,x,top+.1,z,charcoal);let s=new THREE.Mesh(shadeGeo,new THREE.MeshStandardMaterial({color:0x55574e,roughness:.53,metalness:.18,side:THREE.DoubleSide}));s.position.set(x,top-.12,z);backdrop.add(s);cyl(backdrop,.465,.025,x,top-.255,z,emitter);}
  // Subtle ground construction lines guide the eye without overlay graphics.
  const seamMat=material(0x8e8477,.96);for(let k=-10;k<=10;k++){
    box(group,.014,.002,65,k*3.2,-.006,0,seamMat);box(group,65,.002,.014,0,-.006,k*3.2,seamMat);
  }
  // Broad realistic lighting: warm key, window fill, cool rim. Contact grounding is
  // retained by the existing per-wheel shadow planes even on lower-end devices.
  const hemi=new THREE.HemisphereLight(0xfff4df,0x89928a,1.10),key=new THREE.DirectionalLight(0xffe6c6,2.05),fill=new THREE.DirectionalLight(0xdbeaf8,.72),rim=new THREE.DirectionalLight(0xfff3da,.78);
  key.position.set(-5.3,8.0,2.8);fill.position.set(-3,4,-5.5);rim.position.set(5,5,-2);world.add(hemi,key,fill,rim);world.add(key.target);
  key.castShadow=true;const mobile=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<650;
  key.shadow.mapSize.set(mobile?1024:1536,mobile?1024:1536);key.shadow.camera.left=-8;key.shadow.camera.right=8;key.shadow.camera.top=8;key.shadow.camera.bottom=-8;key.shadow.camera.near=.1;key.shadow.camera.far=28;key.shadow.bias=-.00035;key.shadow.normalBias=.048;key.shadow.radius=3;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  // A compact synthesized studio reflection environment, giving painted metal a
  // highlight without downloading a panoramic asset. It is generated once.
  let env=null;
  try{const envScene=new THREE.Scene();const room=new THREE.Mesh(new THREE.BoxGeometry(20,20,20),new THREE.MeshBasicMaterial({color:0x8e8d86,side:THREE.BackSide}));envScene.add(room);
    const softbox=(x,y,z,w,h,d,c)=>box(envScene,w,h,d,x,y,z,new THREE.MeshBasicMaterial({color:c}));
    softbox(-7,4,0,.1,5,8, new THREE.Color(0xffeed9).multiplyScalar(3.0));softbox(2,8,0,9,.1,5,new THREE.Color(0xfff6e8).multiplyScalar(2.2));softbox(5,2,-7,7,3,.1,new THREE.Color(0xd5ecff).multiplyScalar(1.7));
    const pmrem=new THREE.PMREMGenerator(renderer);env=pmrem.fromScene(envScene,.025,.1,30);world.environment=env.texture;world.environmentIntensity=.68;pmrem.dispose();room.geometry.dispose();envScene.traverse(o=>{if(o.isMesh)o.material.dispose()});
  }catch(e){console.warn('workshop reflections unavailable',e)}
  let lastLights=null,lastCar=null;
  function update(lights,car){
    if(lights!==lastLights){lastLights=lights;hemi.intensity=lights?.56:1.10;key.intensity=lights?.94:2.05;fill.intensity=lights?.32:.72;rim.intensity=lights?.38:.78;world.environmentIntensity=lights?.37:.68;}
    // New meshes (wheels, repaired doors, equipment) inherit suitable shadow flags.
    if(car){car.traverse(o=>{if(!o.isMesh||o.userData.workshopShadowChecked)return;o.userData.workshopShadowChecked=true;const mats=Array.isArray(o.material)?o.material:[o.material];const translucent=mats.every(m=>m.transparent&&m.opacity<.65||m.depthWrite===false);o.castShadow=!translucent;o.receiveShadow=!translucent;});lastCar=car;}
  }
  function frame(camera,{target,angle,elevation,h,aspect,depth=4}){
    // The existing fit computation supplies the desired central vertical span.
    // Perspective adds actual depth cues; extra distance accounts for the closer wheels.
    const fov=36;camera.fov=fov;camera.aspect=aspect;camera.near=.05;camera.far=140;
    const radius=h/(2*Math.tan(THREE.MathUtils.degToRad(fov*.5)))+Math.min(1.8,depth*.24),ce=Math.cos(elevation);
    camera.position.copy(target).add(new THREE.Vector3(-radius*Math.cos(angle)*ce,radius*Math.sin(elevation),radius*Math.sin(angle)*ce));camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    const yaw=Math.atan2(camera.position.x-target.x,camera.position.z-target.z);
    // Fixed floor with a generously sized back wall oriented toward the open camera side.
    // Place its closest face beyond the far end of large campers and trailers.
    const backDepth=Math.max(5.8,depth*.55+2.6);
    backdrop.rotation.y=yaw;backdrop.position.set(target.x-Math.sin(yaw)*backDepth,0,target.z-Math.cos(yaw)*backDepth);
  }
  return {group,backdrop,background:bg,frame,update};
}
