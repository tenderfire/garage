// Shared 3D mission stage. It deliberately keeps the workshop renderer, local
// saves and private-model boundary unchanged. Physical objects own the gestures.
export function createMissionRuntime(T,{renderer,sceneElement,sourceWorld,workshop,loadModel,makeWheel,sound,onComplete,onExit,variant}){
 const scene=new T.Scene(),stage=new T.Group();scene.add(stage);scene.background=new T.Color(0xc8d4c3);
 const camera=new T.PerspectiveCamera(36,1,.03,160),raycaster=new T.Raycaster(),ndc=new T.Vector2();
 const hemi=new T.HemisphereLight(0xfff4e3,0x899487,.96),key=new T.DirectionalLight(0xfff1de,2.50),fill=new T.DirectionalLight(0xd9eaff,.72);
 key.position.set(-5,10,5);fill.position.set(6,5,-4);key.castShadow=true;
 const mobile=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<650;
 key.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);key.shadow.camera.left=-11;key.shadow.camera.right=11;key.shadow.camera.top=11;key.shadow.camera.bottom=-11;key.shadow.camera.near=.1;key.shadow.camera.far=45;key.shadow.bias=-.0003;key.shadow.normalBias=.018;key.shadow.radius=3;
 scene.add(hemi,key,fill,key.target);scene.environment=sourceWorld.environment;scene.environmentIntensity=.78;
 const input=document.querySelector('#mission-input'),hand=document.querySelector('#mission-hand'),finish=document.querySelector('#mission-finish'),progress=document.querySelector('#mission-progress'),loading=document.querySelector('#mission-loading');
 const game=document.querySelector('#game');let alive=true,active=false,loadingModel=true,scheduled=false,dirty=true,lastFrame=0,controller=null,workshopClone=null,targets=[],gesture=null,animations=[],cueTimer=0,cueSeen=new Set(),cueObject=null,done=false,viewGeneration=0;
 let view={center:[0,1.3,0],size:[8,4,8],angle:.45,elevation:.32,padding:1.13,duration:0},pose=null;
 const vec=a=>a?.isVector3?a.clone():new T.Vector3(...a);
 const rect=()=>sceneElement.getBoundingClientRect();
 const project=point=>{const r=rect(),p=vec(point).project(camera);return{x:(p.x+1)*r.width*.5,y:(1-p.y)*r.height*.5,z:p.z};};
 const isVisible=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true};
 const ancestry=(o,parent)=>{while(o){if(o===parent)return true;o=o.parent}return false};
 const materialSet=new Set(),geometrySet=new Set(),textureSet=new Set(),loadedScenes=new Set();
 const cleanupObject=o=>{o?.traverse(x=>{
  if(x.isLight){x.dispose?.();return;}
  if(!x.material)return;
  if(x.isInstancedMesh)x.dispose();
  if(x.geometry&&!geometrySet.has(x.geometry)){geometrySet.add(x.geometry);x.geometry.dispose();}
  for(let m of Array.isArray(x.material)?x.material:[x.material]){if(!m||materialSet.has(m))continue;materialSet.add(m);for(let value of Object.values(m)){if(value?.isTexture&&!textureSet.has(value)&&value!==sourceWorld.environment){textureSet.add(value);value.dispose();}}m.dispose();}
 });};
 function desired(v){
  const r=rect(),portrait=r.width<r.height*.80;
  return {center:vec(portrait&&v.portraitCenter?v.portraitCenter:v.center),size:vec(portrait&&v.portraitSize?v.portraitSize:v.size),angle:portrait&&v.portraitAngle!==undefined?v.portraitAngle:v.angle,elevation:portrait&&v.portraitElevation!==undefined?v.portraitElevation:v.elevation,padding:v.padding||1.13};
 }
 function applyCamera(){
  if(!pose){pose=desired(view)}
  const r=rect(),aspect=Math.max(.15,r.width/Math.max(1,r.height)),center=pose.center,size=pose.size,angle=pose.angle,el=T.MathUtils.clamp(pose.elevation,.06,1.29);
  const dir=new T.Vector3(-Math.cos(angle)*Math.cos(el),Math.sin(el),Math.sin(angle)*Math.cos(el)).normalize();
  const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),dir).normalize(),up=new T.Vector3().crossVectors(dir,right).normalize();
  const fovy=Math.tan(T.MathUtils.degToRad(camera.fov*.5)),fovx=fovy*aspect;let radius=1;
  for(let x of [-.5,.5])for(let y of [-.5,.5])for(let z of [-.5,.5]){
   const p=new T.Vector3(x*size.x,y*size.y,z*size.z),depth=p.dot(dir);
   radius=Math.max(radius,depth+Math.max(Math.abs(p.dot(right))*pose.padding/fovx,Math.abs(p.dot(up))*pose.padding/fovy));
  }
  camera.aspect=aspect;camera.position.copy(center).addScaledVector(dir,radius+.18);camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  if(workshopClone){workshopClone.children.forEach(w=>{
    if(!w.isGroup)return;
    if(Math.max(Math.abs(w.position.x),Math.abs(w.position.z))>8){const forward=new T.Vector3(0,0,1).applyQuaternion(w.quaternion);w.visible=camera.position.clone().sub(w.position).dot(forward)>-.06;}
    else if(w.children.some(c=>c.position.y>4.5))w.visible=el<.46;
   });}
  dirty=true;
 }
 function queue(){if(alive&&!scheduled){scheduled=true;requestAnimationFrame(frame);}}
 function draw(){dirty=true;queue()}
 function screenCue(now){
  if(!cueObject||!alive||!isVisible(cueObject)){hand.hidden=true;return;}
  const b=new T.Box3().setFromObject(cueObject),p=project(b.getCenter(new T.Vector3()));const r=rect();
  if(p.x<0||p.y<0||p.x>r.width||p.y>r.height||p.z< -1||p.z>1){hand.hidden=true;return;}
  hand.style.left=p.x+'px';hand.style.top=p.y+'px';hand.hidden=false;
 }
 function frame(now){
  scheduled=false;if(!alive)return;
  const dt=lastFrame?Math.min(.08,(now-lastFrame)/1000):0;lastFrame=now;
  let had=animations.length>0;
  animations=animations.filter(a=>{let p=Math.max(0,Math.min(1,(now-a.start)/a.ms));try{a.fn(p);}catch(e){console.warn('mission animation',e);p=1}if(p>=1){a.resolve();return false;}return true;});
  let continuous=false;if(controller?.update&&!loadingModel){try{continuous=controller.update(dt)===true;if(continuous)dirty=true}catch(e){console.warn('mission update',e);controller.update=null;}}
  if(cueObject)screenCue(now);
  if(dirty||had){scene.environment=sourceWorld.environment;renderer.shadowMap.autoUpdate=true;renderer.render(scene,camera);dirty=false;}
  if(animations.length||continuous)queue();else lastFrame=0;
 }
 function anim(ms,fn){
  if(!alive)return Promise.reject(new DOMException('Миссия закрыта','AbortError'));
  if(!Number.isFinite(ms)||ms<=0){fn(1);draw();return Promise.resolve()}
  return new Promise((resolve,reject)=>{animations.push({start:performance.now(),ms,fn,resolve,reject});draw()});
 }
 function setView(spec={}){
  const id=++viewGeneration;view={...view,...spec};const next=desired(view),prev=pose;
  if(!prev||!view.duration||loadingModel||matchMedia('(prefers-reduced-motion: reduce)').matches){pose=next;applyCamera();draw();return Promise.resolve();}
  const deltaAngle=Math.atan2(Math.sin(next.angle-prev.angle),Math.cos(next.angle-prev.angle));
  return anim(view.duration,p=>{if(id!==viewGeneration)return;let q=p*p*(3-2*p);pose={center:prev.center.clone().lerp(next.center,q),size:prev.size.clone().lerp(next.size,q),angle:prev.angle+deltaAngle*q,elevation:prev.elevation+(next.elevation-prev.elevation)*q,padding:prev.padding+(next.padding-prev.padding)*q};applyCamera();});
 }
 function resize(){if(!alive)return;const r=rect();renderer.setSize(Math.max(r.width,1),Math.max(r.height,1),false);pose=desired(view);applyCamera();draw();}
 function selectTargets(list){targets=(list||[]).filter(t=>t?.object&&(typeof t.onTap==='function'||typeof t.onDrag==='function'||typeof t.onDrop==='function'));hideCue();draw();}
 function pointerFrom(e,cancelled=false){
  const r=rect(),x=e.clientX-r.left,y=e.clientY-r.top;
  ndc.set(x/r.width*2-1,-y/r.height*2+1);raycaster.setFromCamera(ndc,camera);
  const ray=raycaster.ray.clone();
  return{x,y,clientX:e.clientX,clientY:e.clientY,ray,cancelled,project,near:(p,radius=48)=>{if(cancelled)return false;const a=project(p);return Math.hypot(a.x-x,a.y-y)<=radius;},
   planeY:height=>ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-height),new T.Vector3()),
   screenPointAt:point=>{const p=vec(point),n=new T.Vector3();camera.getWorldDirection(n);return ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(n,p),new T.Vector3())||p;},
  };
 }
 function targetAt(p){
  const candidates=targets.filter(t=>isVisible(t.object));
  raycaster.ray.copy(p.ray);let intersections=raycaster.intersectObjects(candidates.map(x=>x.object),true);
  for(let h of intersections){if(!isVisible(h.object))continue;let target=candidates.find(t=>ancestry(h.object,t.object));if(target)return target;}
  // Small forgiving screen-space pickup around a real object, not invisible answer buttons.
  let best=null,dist=Infinity;
  for(const t of candidates){const r=t.radius===undefined?24:t.radius;if(r<=0)continue;const b=new T.Box3().setFromObject(t.object);if(b.isEmpty())continue;const center=project(b.getCenter(new T.Vector3()));if(center.z< -1||center.z>1)continue;const d=Math.hypot(center.x-p.x,center.y-p.y);if(d<=r&&d<dist){best=t;dist=d;}}
  return best;
 }
 function safeCall(fn,p){try{const r=fn?.(p);if(r?.catch)r.catch(e=>{if(!alive&&e.name==='AbortError')return;console.warn('mission action failed',e);ctx.busy=false;draw()});}catch(e){console.warn('mission action failed',e);ctx.busy=false;}draw();}
 function down(e){if(!alive||loadingModel||done||ctx.busy||gesture||e.button!==0)return;e.preventDefault();hideCue();const p=pointerFrom(e),target=targetAt(p);
  gesture={id:e.pointerId,type:e.pointerType,start:p,last:p,target,drag:false,orbit:false,time:performance.now()};try{input.setPointerCapture(e.pointerId)}catch{};}
 function move(e){const g=gesture;if(!g||g.id!==e.pointerId||ctx.busy)return;e.preventDefault();const p=pointerFrom(e),d=Math.hypot(p.x-g.start.x,p.y-g.start.y);
  if(g.target){if(!g.drag&&d>18&&(g.target.onDrag||g.target.onDrop||g.target.onDragStart)){g.drag=true;safeCall(g.target.onDragStart,g.start);}if(g.drag)safeCall(g.target.onDrag,p);}
  else if(g.type==='mouse'||performance.now()-g.time>240){if(d>20)g.orbit=true;if(g.orbit){++viewGeneration;pose.angle+=(p.x-g.last.x)*.007;pose.elevation=T.MathUtils.clamp(pose.elevation+(p.y-g.last.y)*.005,.08,1.05);view={...view,angle:pose.angle,elevation:pose.elevation,portraitAngle:pose.angle,portraitElevation:pose.elevation};applyCamera();draw();}}
  g.last=p;
 }
 function up(e,cancelled=false){let g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;try{input.releasePointerCapture(e.pointerId)}catch{}
  const p=pointerFrom(e,cancelled);if(g.target&&!ctx.busy){if(g.drag)safeCall(g.target.onDrop,p);else if(!cancelled&&Math.hypot(p.x-g.start.x,p.y-g.start.y)<27)safeCall(g.target.onTap,p);}}
 const cancel=e=>up(e,true);
 function hideCue(){clearTimeout(cueTimer);cueTimer=0;cueObject=null;hand.hidden=true;}
 function cue({object,gesture:kind='tap'}={}){
  if(!object)return;
  // Demonstrate a new gesture early. At a later step allow independent
  // exploration before giving a single hint, anchored on the real part.
  const delay=cueSeen.has(kind)?4200:650;
  hideCue();
  cueTimer=setTimeout(()=>{
   if(!alive||ctx.busy||done||gesture)return;
   cueSeen.add(kind);
   cueObject=object;
   hand.dataset.gesture=kind;
   screenCue();draw();
   cueTimer=setTimeout(hideCue,2400);
  },delay);
 }
 function step(index,total){
  if(!alive)return;progress.replaceChildren();let n=Math.max(1,Math.min(12,total|0));
  for(let i=0;i<n;i++){let p=document.createElement('i');p.className=i<index?'done':i===index?'now':'';progress.append(p);}
  progress.setAttribute('aria-label','Этап '+Math.min(index+1,n)+' из '+n);
 }
 function complete(){if(done||!alive)return;done=true;ctx.busy=false;targets=[];hideCue();const n=progress.children.length||1;step(n,n);progress.setAttribute('aria-label','Задание выполнено');finish.hidden=false;onComplete?.();sound?.('done');draw();}
 function useWorkshop(){if(workshopClone)return workshopClone;workshopClone=workshop.group.clone(true);scene.add(workshopClone);scene.background=workshop.background;return workshopClone;}
 async function load(name){const asset=await loadModel(name);if(!alive){cleanupObject(asset.scene);throw new DOMException('Миссия закрыта','AbortError');}
  loadedScenes.add(asset.scene);asset.scene.traverse(o=>{if(o.isMesh){const mats=Array.isArray(o.material)?o.material:[o.material],glass=mats.every(m=>m.transparent&&m.opacity<.65||m.depthWrite===false);o.castShadow=!glass;o.receiveShadow=!glass;}});
  return asset;
 }
 const ctx={scene,stage,camera,lights:{hemi,key,fill},variant,loadModel:load,useWorkshop,view:setView,anim,targets:selectTargets,cue,step,sound,complete,makeWheel,redraw:draw,project,busy:false,get alive(){return alive},get width(){return rect().width},get height(){return rect().height},announce(t){document.querySelector('#announce').textContent=t;}};
 async function start(builder){game.classList.add('mission-active');document.querySelector('#mission-exit').hidden=false;input.hidden=false;finish.hidden=true;progress.hidden=false;loading.hidden=false;active=true;resize();input.addEventListener('pointerdown',down);input.addEventListener('pointermove',move);input.addEventListener('pointerup',up);input.addEventListener('pointercancel',cancel);input.addEventListener('lostpointercapture',cancel);finish.onclick=()=>onExit?.(true);document.querySelector('#mission-exit').onclick=()=>onExit?.(false);
  try{controller=await builder(T,ctx);if(!alive)return;loadingModel=false;loading.hidden=true;draw();}catch(e){if(alive)throw e;}
 }
 function dispose(){if(!alive)return;alive=false;active=false;hideCue();targets=[];gesture=null;for(let a of animations)a.reject(new DOMException('Миссия закрыта','AbortError'));animations=[];controller?.dispose?.();
  input.removeEventListener('pointerdown',down);input.removeEventListener('pointermove',move);input.removeEventListener('pointerup',up);input.removeEventListener('pointercancel',cancel);input.removeEventListener('lostpointercapture',cancel);input.hidden=true;finish.hidden=true;progress.hidden=true;loading.hidden=true;finish.onclick=null;document.querySelector('#mission-exit').onclick=null;document.querySelector('#mission-exit').hidden=true;game.classList.remove('mission-active');
  // Cloned workshop shares the existing workshop geometry/materials; do not dispose those.
  if(workshopClone)workshopClone.removeFromParent();cleanupObject(stage);for(let o of loadedScenes)if(!ancestry(o,stage))cleanupObject(o);stage.clear();scene.clear();key.shadow.map?.dispose();
 }
 return{start,dispose,resize,redraw:draw,ctx,get active(){return active;}};
}
