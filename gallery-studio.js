// A small inspection studio, sharing geometry and camera fit with the garage
// but omitting the HDR download, room meshes, and costly shadow-map passes.
export function setupGalleryStudio(THREE,world,renderer){
 const group=new THREE.Group();world.add(group);
 world.background=new THREE.Color(0xe6e1d4);
 const hemi=new THREE.HemisphereLight(0xfff8e9,0x899993,1.1),
 key=new THREE.DirectionalLight(0xfff0da,2.4),fill=new THREE.DirectionalLight(0xe3efff,.95),rim=new THREE.DirectionalLight(0xffffff,.75);
 key.position.set(-5,8,4);fill.position.set(-3,4,-6);rim.position.set(6,5,-2);world.add(hemi,key,fill,rim);
 // Small neutral gradient equirectangular reflection, procedural and local.
 try{
  const w=64,h=32,data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(y*w+x)*4,v=95+70*Math.sin(Math.PI*y/h),spot=40*Math.max(0,Math.cos(x/w*2*Math.PI))*Math.max(0,Math.sin(Math.PI*y/h));
   data[k]=Math.min(255,v+spot+6);data[k+1]=Math.min(255,v+spot+3);data[k+2]=Math.min(255,v+spot);data[k+3]=255;
  }
  const tex=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);tex.colorSpace=THREE.SRGBColorSpace;tex.mapping=THREE.EquirectangularReflectionMapping;tex.needsUpdate=true;
  const pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromEquirectangular(tex);world.environment=env.texture;world.environmentIntensity=.85;tex.dispose();pmrem.dispose();
 }catch{}
 function frame(camera,{target,angle,elevation,h,aspect,depth=4}){
  camera.fov=36;camera.aspect=aspect;camera.near=.05;camera.far=140;
  const radius=h/(2*Math.tan(THREE.MathUtils.degToRad(18)))+Math.min(1.8,depth*.24),ce=Math.cos(elevation);
  camera.position.copy(target).add(new THREE.Vector3(-radius*Math.cos(angle)*ce,radius*Math.sin(elevation),radius*Math.sin(angle)*ce));camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 }
 return {group,frame,update(){}};
}
