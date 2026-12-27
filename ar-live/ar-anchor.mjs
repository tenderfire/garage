import * as T from '../assets/three/three.module.js';
import {cloneAssembled} from './assembled.mjs?v=44-ar-catalog';
import {drivingRig,screenToGround,routeMark,driveZone} from './ar-driving.mjs?v=44-ar-catalog';
import {RouteDraft} from './ar-drive-math.mjs?v=44-ar-catalog';
import {SurfaceGate} from './ar-gate.mjs';

export const sessionOptions=overlay=>({
  requiredFeatures:['local','hit-test','anchors','dom-overlay'],
  optionalFeatures:['plane-detection'],
  domOverlay:{root:overlay}
});

export async function beginAnchoredAR({renderer:mainRenderer,environment,assembly}){
  const overlay=document.querySelector('#xr-overlay');
  const game=document.querySelector('#game');
  const hint=overlay.querySelector('#xr-hint');
  const close=overlay.querySelector('#xr-exit');
  const confirm=overlay.querySelector('#xr-confirm');
  const aim=overlay.querySelector('#xr-aim');
  const scanCue=overlay.querySelector('#xr-scan-cue');
  const tools=overlay.querySelector('#xr-tools');
  const actions=[...tools.querySelectorAll('button')];
  const pad=overlay.querySelector('#xr-drive-pad');
  const scanButton=tools.querySelector('[data-part=scan]');scanButton.setAttribute('aria-pressed','false');
  const driveButton=tools.querySelector('[data-part=drive]');driveButton.setAttribute('aria-pressed','false');
  let mechanics, rig, marks, zone, onSelect, lastTime=0, driveMode=false, scanMode=false, drawing=null, lastView=null,lastAnchor=null,lastViewAt=0, pendingRoute=null, driveHint='', scanCueUntil=0, scanCueShown=false, expandedUntil=0;
  const clearDraw=()=>{
    const old=drawing;drawing=null;marks?.show([]);
    if(old&&pad.hasPointerCapture?.(old.id))try{pad.releasePointerCapture(old.id);}catch{}
  };
  const cancelDraw=e=>{
    if(!drawing||(e&&e.pointerId!==drawing.id))return;
    clearDraw();driveHint='Путь отменён. Нарисуй новый.';
  };
  function freshPose(){if(!tracked||!lastView||!lastAnchor||performance.now()-lastViewAt>250)return false;
    const r=pad.getBoundingClientRect();return Math.abs(r.width-lastView.width)<2&&Math.abs(r.height-lastView.height)<2;}
  function point(e,capture=false){
    if(!freshPose())return null;
    return screenToGround(e.clientX,e.clientY,pad.getBoundingClientRect(),lastView,lastAnchor,{capture});
  }
  function feedback(result){
    if(result==='surface')driveHint='Наклони камеру к поверхности. Путь сохранён.';
    else if(result==='edge')driveHint='Край игровой зоны — путь ограничен линией.';
    else if(result==='full')driveHint='Путь длинный! Отпусти палец.';
    else driveHint='';
  }
  function planned(d){return d.points.slice();}
  function preview(){
    const d=drawing?.draft;if(!d)return;
    const p=planned(d);
    marks.show([d.start,...(p.length?p:d.points)],{clipped:d.clipped||d.full});
  }
  function pointerDown(e){
    if(!driveMode||!tracked||!rig||drawing||e.button!==0)return;
    const p=point(e);if(!p){driveHint='Наклони камеру к поверхности.';return;}
    rig.driver.stop();pendingRoute=null;
    drawing={id:e.pointerId,draft:new RouteDraft(rig.driver.state,rig.zone)};
    feedback(drawing.draft.add(p));
    try{pad.setPointerCapture?.(e.pointerId);}catch{}
    preview();e.preventDefault();
  }
  function pointerMove(e){
    if(!drawing||drawing.id!==e.pointerId)return;
    const p=point(e,true);
    // Going outside or momentarily seeing no plane does not delete legal route samples.
    feedback(drawing.draft.add(p));preview();e.preventDefault();
  }
  function pointerUp(e){
    if(!drawing||drawing.id!==e.pointerId)return;
    const d=drawing.draft,p=point(e,true);
    const fresh=freshPose();
    if(p)feedback(d.add(p,{final:true}));
    const points=planned(d);
    clearDraw();
    if(!fresh){driveHint='Путь отменён: поверхность потеряна.';return;}
    if(!points.length){driveHint='Выбери место подальше от машинки.';return;}
    mechanics.closeAll();pendingRoute={points,waitFrames:1};e.preventDefault();
    // Let the planned-route hint render before a complex trailer manoeuvre
    // is calculated. Short taps still start within the next two XR frames.
    driveHint=hint.textContent='Подбираю путь…';
  }
  function setDrive(on){
    if(on)setScan(false);
    driveMode=on;driveButton.setAttribute('aria-pressed',String(on));
    pad.hidden=!(tracked&&driveMode);
    clearDraw();pendingRoute=null;driveHint='';
    if(on)mechanics.closeAll();else rig?.driver.stop();
  }
  const scanGate=new SurfaceGate({settle:240,radius:.075,up:.96});
  let chosenPlane=null;
  function setScan(on){
    scanMode=on;scanButton.setAttribute('aria-pressed',String(on));
    scanButton.setAttribute('aria-label',on?'Готово — ехать':'Расширить зону');
    scanButton.dataset.scanning=String(on);
    scanGate.reset();clearDraw();scanCue.hidden=true;expandedUntil=0;
    if(on&&!scanCueShown){scanCueShown=true;scanCueUntil=performance.now()+3200;scanCue.hidden=false;}
    if(on){driveMode=false;driveButton.setAttribute('aria-pressed','false');rig?.driver.stop();pendingRoute=null;driveHint='';}
  }
  function containsPlane(frame,plane,hitMatrix,ref){
    try{
      const p=frame.getPose(plane.planeSpace,ref);if(!p||plane.orientation==='vertical')return false;
      const local=new T.Vector3(hitMatrix[12],hitMatrix[13],hitMatrix[14]).applyMatrix4(new T.Matrix4().fromArray(p.transform.matrix).invert());
      if(Math.abs(local.y)>.045)return false;
      const poly=[...plane.polygon];let inside=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.z>local.z)!==(b.z>local.z)&&local.x<(b.x-a.x)*(local.z-a.z)/(b.z-a.z)+a.x)inside=!inside;}
      return inside;
    }catch{return false;}
  }
  function planeScan(frame,ref,anchorPose,now){
    let matched=null;
    const inv=new T.Matrix4().fromArray(anchorPose.transform.matrix).invert();
    for(const result of frame.getHitTestResults(source)){
      const pose=result.getPose(ref);if(!pose||pose.emulatedPosition)continue;
      const local=inv.clone().multiply(new T.Matrix4().fromArray(pose.transform.matrix)),m=local.elements;
      if(Math.abs(m[13])>.035||m[5]<.96||Math.hypot(m[12],m[14])>3)continue;
      let planes=null;try{planes=frame.detectedPlanes;}catch{}
      if(chosenPlane&&planes&&(!planes.has(chosenPlane)||!containsPlane(frame,chosenPlane,pose.transform.matrix,ref)))continue;
      matched={pose,m};break;
    }
    const stable=scanGate.sample(now,matched?.m);
    if(matched){
      ring.visible=true;ring.matrix.fromArray(matched.pose.transform.matrix);ring.matrixWorldNeedsUpdate=true;
      ringMaterial.color.setHex(stable?0x9cffac:0xffffff);
      const point={x:matched.m[12],z:matched.m[14]};
      if(stable&&!rig.zone.contains(point)&&rig.zone.observe(point)){zone.update(now,point);expandedUntil=now+1200;}
    }
    return now<expandedUntil?'Зона растёт! ✓ — ехать.':matched?'Медленно веди телефон дальше по столу или полу. ✓ — ехать.':'Наведи телефон на тот же стол или пол. ✓ — ехать.';
  }
  // Call requestSession synchronously from the click handler; never on page load.
  const session=await navigator.xr.requestSession('immersive-ar',sessionOptions(overlay));
  let snapshot,anchor, failed=false, ended=false, source, renderer, model, ring, ringMaterial, anchorError=false;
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
    try{source?.cancel();}catch{}
    try{anchor?.delete();}catch{}
    renderer?.setAnimationLoop(null);
    rig?.dispose?.();snapshot?.dispose();dispose(ring);dispose(marks?.group);dispose(zone?.group);
    scanCue.hidden=true;pad.hidden=true;pad.removeEventListener('pointerdown',pointerDown);pad.removeEventListener('pointermove',pointerMove);pad.removeEventListener('pointerup',pointerUp);pad.removeEventListener('pointercancel',cancelDraw);pad.removeEventListener('lostpointercapture',cancelDraw);
    if(renderer)renderer.xr.enabled=false;
    overlay.hidden=true;
    game.classList.remove('xr-engaged');
    overlay.removeEventListener('beforexrselect',preventXR);
    tools.hidden=true;tools.removeEventListener('click',selectAction);
    if(onSelect)session.removeEventListener('select',onSelect);
    confirm.removeEventListener('click',place);
    close.removeEventListener('click',end);
    finish({failed:failed||anchorError});
  };
  const end=()=>session.end().catch(cleanup);
  const preventXR=e=>{if(driveMode||scanMode||e.target.closest?.('button'))e.preventDefault();};
  let tracked=false;
  const selectAction=e=>{
    if(!tracked||!mechanics)return;
    const k=e.target.closest('button')?.dataset.part;
    if(k==='scan'&&rig){if(scanMode)setDrive(true);else setScan(true);return;}
    if(k==='drive'&&rig){setDrive(!driveMode);return;}
    if(driveMode||scanMode)return;
    if(k==='doors')mechanics.turnAllDoors();
    if(k==='hood')mechanics.toggleHood();
    if(k==='paint')mechanics.recolor();
    if(k==='lights')mechanics.headlights();
  };
  tools.addEventListener('click',selectAction);
  tools.hidden=true;
  pad.hidden=true;
  pad.addEventListener('pointerdown',pointerDown);
  pad.addEventListener('pointermove',pointerMove);
  pad.addEventListener('pointerup',pointerUp);
  pad.addEventListener('pointercancel',cancelDraw);pad.addEventListener('lostpointercapture',cancelDraw);
  const place=()=>{if(!confirm.disabled && !placing && !anchor)queued=true;};
  session.addEventListener('end',cleanup,{once:true});
  overlay.addEventListener('beforexrselect',preventXR);
  confirm.addEventListener('click',place);
  close.addEventListener('click',end);
  game.classList.add('xr-engaged');
  overlay.hidden=false;
  ui('Готовлю машинку…');
  try {
    if(!session.domOverlayState)throw new Error('DOM overlay unavailable');
    renderer=mainRenderer;
    renderer.xr.enabled=true;
    renderer.xr.setReferenceSpaceType('local');
    const scene=new T.Scene();scene.name='AR_Current_Workspace';scene.environment=environment||null;scene.environmentIntensity=.85;
    scene.add(new T.HemisphereLight(0xfff8ec,0x75859b,2.4));
    const key=new T.DirectionalLight(0xfff5e5,2.0);
    key.position.set(1,4,2); scene.add(key);
    const camera=new T.PerspectiveCamera();
    const fixed=new T.Group();fixed.name='AR_Anchor';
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
    try{source=await session.requestHitTestSource({space:viewerSpace,entityTypes:['plane']});}catch{source=await session.requestHitTestSource({space:viewerSpace});}
    if(ended){source.cancel();return done;}
    if(assembly.prepareLamps)await Promise.race([assembly.prepareLamps(),new Promise(resolve=>setTimeout(resolve,1500))]);
    if(ended)return done;
    snapshot=cloneAssembled(assembly);
    model=snapshot.model;mechanics=snapshot.mechanics;
    rig=drivingRig(model,snapshot.wheels,assembly.maxSteerDegrees,{vehicleId:assembly.vehicleId,bodyBounds:snapshot.bodyBounds,tow:snapshot.tow});
    if(rig){marks=routeMark();zone=driveZone(rig.zone);fixed.add(zone.group,marks.group);}
    for(const b of actions){
      const k=b.dataset.part;b.hidden=(k==='drive'||k==='scan')?!rig:!mechanics.capabilities[k];
    }
    fixed.add(model);remoteReady=true;
    onSelect=e=>{
      if(driveMode||scanMode||!anchor||!mechanics||!tracked||!e.frame)return;
      const frame=e.frame;
      const ap=frame.getPose(anchor.anchorSpace,ref), ray=frame.getPose(e.inputSource.targetRaySpace,ref);
      if(!ap||ap.emulatedPosition||!ray||ray.emulatedPosition)return;
      fixed.matrix.fromArray(ap.transform.matrix);fixed.matrixWorldNeedsUpdate=true;
      fixed.updateMatrixWorld(true);
      const t=ray.transform;
      const origin=new T.Vector3(t.position.x,t.position.y,t.position.z);
      const orientation=new T.Quaternion(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w);
      mechanics.tapRay(origin,new T.Vector3(0,0,-1).applyQuaternion(orientation));
    };
    session.addEventListener('select',onSelect);
    renderer.setAnimationLoop((time,frame)=>{
      if(ended||!frame)return;
      const view=frame.getViewerPose(ref);
      ring.visible=false;
      fixed.visible=false;tracked=false;
      if(!view||view.emulatedPosition){
        gate.reset(); queued=false;
        ui('Потерялась поверхность. Отведи телефон чуть дальше.',{placed:!!anchor,center:!anchor});
      }else if(anchor){
        const p=frame.getPose(anchor.anchorSpace,ref);
        if(p&&!p.emulatedPosition){
          fixed.matrix.fromArray(p.transform.matrix);fixed.matrixWorldNeedsUpdate=true;fixed.visible=true;
          tracked=true;
          // Cache immutable current pose values for touch event projection outside XRFrame.
          const mono=view.views?.[0];
          const rect=overlay.getBoundingClientRect();lastView=mono?{projectionMatrix:[...mono.projectionMatrix],transform:{matrix:[...mono.transform.matrix]},width:rect.width,height:rect.height}:null;
          lastAnchor=[...p.transform.matrix];lastViewAt=performance.now();
          const msg=scanMode?planeScan(frame,ref,p,time):driveMode?(driveHint|| (rig?.driver.path.length?'Машинка едет!':(rig?.kind==='rigid'?'Коснись или нарисуй путь. У этой модели колёса не отделены.':'Коснись или нарисуй путь. Линия — игровая зона, не край стола.'))):(actions.some(b=>!b.hidden)?'Машинка стоит! Коснись детали или кнопки.':'Машинка стоит! Осмотри её вокруг.');
          ui(mechanics?msg:'Стоит на месте · 20 см',{placed:true,center:scanMode});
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
          try{chosenPlane=[...(frame.detectedPlanes||[])].find(plane=>containsPlane(frame,plane,matrix,ref))||null;}catch{}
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
      tools.hidden=!(anchor&&mechanics&&actions.some(b=>!b.hidden));
      const dt=(time-lastTime)/1000;
      if(!tracked){
         // A lost pose invalidates an unfinished gesture or unplanned route. Do not
         // resume it automatically or leave the planning hint after reacquisition.
         if(drawing||pendingRoute)driveHint='Путь отменён: поверхность потеряна. Нарисуй новый.';
         clearDraw();pendingRoute=null;lastView=null;lastAnchor=null;scanGate.reset();
       }
      pad.hidden=!(tracked&&driveMode);if(zone){zone.group.visible=tracked&&(driveMode||scanMode);zone.showScan(scanMode,time);}
      scanCue.hidden=!(tracked&&scanMode&&performance.now()<scanCueUntil);
      actions.forEach(b=>b.disabled=!tracked||(driveMode&&b!==driveButton&&b!==scanButton)||(scanMode&&b!==scanButton&&b!==driveButton));
      mechanics?.update(dt);
      if(rig){
        if(tracked&&driveMode&&pendingRoute&&mechanics.closed()){
          if(pendingRoute.waitFrames>0)pendingRoute.waitFrames--;
          else{
            if(!rig.driver.route(pendingRoute.points))driveHint='Не удалось подъехать. Выбери место рядом с зоной.';
            else driveHint=rig.driver.approx?'Еду по возможному пути.':'';
            pendingRoute=null;
          }
        }
        rig.apply(dt,tracked&&driveMode);
        if(driveMode&&rig.driver.reason){driveHint=rig.driver.reason==='done'?'Приехали! Нарисуй новый путь.':rig.driver.reason==='partial'?'Приехали настолько близко, насколько позволяет поворот.':rig.driver.reason==='limit'?'Остановилась у края зоны.':'Выбери другое место.';rig.driver.reason='';}
      }
      lastTime=time;
      renderer.render(scene,camera);
    });
  }catch{
    failed=true;
    if(!ended)await end();
  }
  return done;
}
