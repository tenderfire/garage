import * as T from './vendor/three/three.module.min.js';
import {GLTFLoader} from './vendor/three/loaders/GLTFLoader.js';
import {SurfaceGate} from './ar-gate.mjs';

export const sessionOptions=overlay=>({
  requiredFeatures:['local','hit-test','anchors','dom-overlay'],
  domOverlay:{root:overlay}
});

export async function beginAnchoredAR(modelUrl){
  const overlay=document.querySelector('#xr-overlay');
  const hint=overlay.querySelector('#xr-hint');
  const close=overlay.querySelector('#xr-exit');
  const confirm=overlay.querySelector('#xr-confirm');
  const aim=overlay.querySelector('#xr-aim');
  // Call requestSession synchronously from the click handler; never on page load.
  const session=await navigator.xr.requestSession('immersive-ar',sessionOptions(overlay));
  let anchor, failed=false, ended=false, source, renderer, model, ring, ringMaterial, anchorError=false;
  let remoteReady=false, queued=false, placing=false;
  let finish;
  const done=new Promise(resolve=>{finish=resolve});
  const gate=new SurfaceGate();
  const ui=(message,{ready=false,placed=false,center=true}={})=>{
    if(hint.textContent!==message)hint.textContent=message;
    confirm.disabled=!ready;
    confirm.hidden=placed;
    aim.hidden=!center;
  };
  const dispose=node=>{
    const geometries=new Set(), materials=new Set(), textures=new Set();
    node?.traverse(o=>{
      if(o.geometry)geometries.add(o.geometry);
      for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){
        materials.add(m);
        for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
      }
    });
    for(const t of textures){ t.source?.data?.close?.(); t.dispose(); }
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
  };
  const cleanup=()=>{
    if(ended)return;
    ended=true;
    source?.cancel();
    anchor?.delete();
    renderer?.setAnimationLoop(null);
    dispose(model); dispose(ring);
    renderer?.dispose();
    if(renderer)renderer.domElement.remove();
    overlay.hidden=true;
    overlay.removeEventListener('beforexrselect',preventXR);
    confirm.removeEventListener('click',place);
    close.removeEventListener('click',end);
    finish({failed:failed||anchorError});
  };
  const end=()=>session.end().catch(cleanup);
  const preventXR=e=>e.preventDefault();
  const place=()=>{if(!confirm.disabled && !placing && !anchor)queued=true;};
  session.addEventListener('end',cleanup,{once:true});
  overlay.addEventListener('beforexrselect',preventXR);
  confirm.addEventListener('click',place);
  close.addEventListener('click',end);
  overlay.hidden=false;
  ui('Готовлю машинку…');
  try {
    if(!session.domOverlayState)throw new Error('DOM overlay unavailable');
    renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setClearColor(0,0);
    renderer.setSize(1,1);
    renderer.xr.enabled=true;
    renderer.xr.setReferenceSpaceType('local');
    const scene=new T.Scene();
    scene.add(new T.HemisphereLight(0xfff8ec,0x75859b,2.4));
    const key=new T.DirectionalLight(0xfff5e5,2.0);
    key.position.set(1,4,2); scene.add(key);
    const camera=new T.PerspectiveCamera();
    const fixed=new T.Group();
    fixed.matrixAutoUpdate=false; fixed.visible=false; scene.add(fixed);
    ringMaterial=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,side:T.DoubleSide});
    ring=new T.Group(); ring.matrixAutoUpdate=false; ring.visible=false;
    const mark=new T.Mesh(new T.RingGeometry(.07,.078,48),ringMaterial);
    mark.rotation.x=-Math.PI/2;mark.position.y=.003;ring.add(mark);scene.add(ring);
    await renderer.xr.setSession(session);
    if(ended)return done;
    const ref=renderer.xr.getReferenceSpace();
    const viewerSpace=await session.requestReferenceSpace('viewer');
    if(ended)return done;
    source=await session.requestHitTestSource({space:viewerSpace});
    if(ended){source.cancel();return done;}
    new GLTFLoader().loadAsync(modelUrl).then(gltf=>{
      if(ended){dispose(gltf.scene);return;}
      model=gltf.scene; fixed.add(model); remoteReady=true;
    }).catch(()=>{failed=true;if(!ended)end();});
    renderer.setAnimationLoop((time,frame)=>{
      if(ended||!frame)return;
      const view=frame.getViewerPose(ref);
      ring.visible=false;
      fixed.visible=false;
      if(!view||view.emulatedPosition){
        gate.reset(); queued=false;
        ui('Потерялась поверхность. Отведи телефон чуть дальше.',{placed:!!anchor,center:!anchor});
      }else if(anchor){
        const p=frame.getPose(anchor.anchorSpace,ref);
        if(p&&!p.emulatedPosition){
          fixed.matrix.fromArray(p.transform.matrix);fixed.matrixWorldNeedsUpdate=true;fixed.visible=true;
          ui('Стоит на месте · 20 см',{placed:true,center:false});
        }else ui('Отведи телефон чуть дальше: точка ещё восстанавливается.',{placed:true,center:false});
      }else if(anchorError){
        ui('Не удалось закрепить машинку. Закрой камеру и открой системный AR.',{center:false});
      }else if(placing){
        ui('Закрепляю машинку…');
      }else{
        const hit=frame.getHitTestResults(source).map(result=>({result,pose:result.getPose(ref)}))
          .find(x=>x.pose&&!x.pose.emulatedPosition&&x.pose.transform.matrix[5]>=gate.up);
        const matrix=hit?.pose.transform.matrix;
        const stable=gate.sample(time,matrix);
        if(matrix){
          ring.visible=true; ring.matrix.fromArray(matrix);ring.matrixWorldNeedsUpdate=true;
          ringMaterial.color.setHex(stable?0x9cffb1:0xffffff);
        }
        const ready=remoteReady&&stable;
        ui(ready?'Поверхность найдена. Нажми «Поставить здесь».':remoteReady?'Наведи на стол или пол и немного подвигай телефон.':'Готовлю машинку…',{ready});
        if(queued && ready){
          placing=true;confirm.disabled=true;
          // Use the hit on this very XRFrame; never reassign from later hits or touches.
          try{
            Promise.resolve(hit.result.createAnchor()).then(a=>{
              if(ended){a.delete();return;}
              anchor=a;
            }).catch(()=>{if(!ended)anchorError=true;}).finally(()=>{placing=false;});
          }catch{anchorError=true;placing=false;}
        }
        queued=false;
      }
      renderer.render(scene,camera);
    });
  }catch{
    failed=true;
    if(!ended)await end();
  }
  return done;
}
