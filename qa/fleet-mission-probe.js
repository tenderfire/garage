 // QA-only runtime interception. Discover actual pointer hit targets; never invoke
 // target callbacks directly, nor modify progress or mission state.
 window.__fleetMissionIdle=()=>({ready:active&&!loadingModel,done,busy:ctx.busy,animating:animations.length});
 window.__fleetMission=()=>{const r=rect(),out=[];for(const t of targets.filter(t=>isVisible(t.object))){
 const b=new T.Box3().setFromObject(t.object),c=b.getCenter(new T.Vector3()),points=[c];for(let x of [.2,.5,.8])for(let y of [.2,.5,.8])for(let z of [.2,.5,.8])points.push(new T.Vector3(T.MathUtils.lerp(b.min.x,b.max.x,x),T.MathUtils.lerp(b.min.y,b.max.y,y),T.MathUtils.lerp(b.min.z,b.max.z,z)));
 let point=null,occlusions=[];for(const w of points){const q=project(w);if(q.x<7||q.y<7||q.x>r.width-7||q.y>r.height-7)continue;const p=pointerFrom({clientX:q.x+r.left,clientY:q.y+r.top});if(targetAt(p)!==t)continue;if(document.elementFromPoint(p.clientX,p.clientY)!==input)continue;
 // A forgiving target hit alone is insufficient: a child cannot tap a pump
 // hidden behind an opaque workshop wall. Compare against the actually rendered
 // scene along the same pointer ray while permitting transparent glazing.
 const probeRay=new T.Raycaster();probeRay.ray.copy(p.ray);const visibleHit=h=>isVisible(h.object)&&(Array.isArray(h.object.material)?h.object.material:[h.object.material]).some(m=>m&&m.visible!==false&&(!m.transparent||m.opacity>=.7));
 const th=probeRay.intersectObject(t.object,true).find(visibleHit),targetDistance=th?.distance??w.clone().sub(p.ray.origin).dot(p.ray.direction);const nearest=probeRay.intersectObject(scene,true).find(visibleHit);
 if(nearest&&!ancestry(nearest.object,t.object)&&nearest.distance<targetDistance-.09){occlusions.push({mesh:nearest.object.name||String(nearest.object.id),gap:targetDistance-nearest.distance});continue;}
 point={x:p.clientX,y:p.clientY};break;
 }out.push({id:t.object.name||String(t.object.id),point,occlusions:occlusions.slice(0,4),draggable:!!t.onDrag});}
 return{ready:active&&!loadingModel,done,busy:ctx.busy,animating:animations.length,progress:progress.getAttribute('aria-label'),targets:out};};
 let qaFrames=[],qaImages=[],qaCapture=false,qaLast=0,qaPhase=0;
 window.__fleetMissionBegin=()=>{qaFrames=[];qaImages=[];qaCapture=true;qaLast=0;qaPhase=0;};
 window.__fleetMissionEnd=()=>{qaCapture=false;return{frames:qaFrames,images:qaImages};};
 window.__fleetMissionFrame=()=>{if(!qaCapture||performance.now()-qaLast<75)return;qaLast=performance.now();stage.updateMatrixWorld(true);const nodes=[];stage.traverse(o=>{if(!o.isMesh||o.name)nodes.push({id:o.id,name:o.name,visible:o.visible,p:o.getWorldPosition(new T.Vector3()).toArray(),q:o.getWorldQuaternion(new T.Quaternion()).toArray()});});qaFrames.push({time:qaLast,nodes,progress:progress.getAttribute('aria-label'),animations:animations.length});
 if(animations.length&&qaFrames.length%5===2&&qaImages.length<5){try{const c=document.createElement('canvas'),src=renderer.domElement;c.width=640;c.height=Math.max(260,Math.round(640*src.height/src.width));c.getContext('2d').drawImage(src,0,0,c.width,c.height);qaImages.push(c.toDataURL('image/jpeg',.68));}catch{}}};
