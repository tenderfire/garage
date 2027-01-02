const titles={wheel:'Колёса',engine:'Под капотом',bumper:'Бампер',cabin:'Спальник',roof:'Аврора 560'};
const list=value=>(Array.isArray(value)?value:[value]).filter(Boolean);
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
const includes=(parent,node)=>{for(let o=node;o;o=o.parent)if(o===parent)return true;return false;};

export function makeControls(ctx,rotate,act,undo){
 const {T,scene,root,canvas,tray,camera,photo,hand}=ctx;
 const game=document.getElementById('game'),title=document.getElementById('finish');
 const back=document.createElement('button');
 back.type='button';back.id='pj-back';back.title='Шаг назад';
 back.setAttribute('aria-label',back.title);
 back.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13 5 4 14l9 9M5 14h12q10 0 10 12" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 back.onclick=()=>{if(!locked&&!gesture)undo();};
 const bench=document.createElement('div'),cue=document.createElement('i');
 bench.className='work-parts';cue.className='pj-contact';
 const center=o=>new T.Box3().setFromObject(o).getCenter(new T.Vector3());
 const hints=new Set(),pictures=new Map();
 let choices=[],gesture=null,locked=false,timer,hide;
 // Each spot belongs to the same action and, for individual fasteners,
 // the same target as a direct tap. Only controls without a clear spot
 // on the model need a prompt in the tray.
 const marks=[];
 function clearMarks(){
  for(const m of marks)m.el.remove();
  marks.length=0;
  for(const b of bench.children)b.classList.remove('pj-prompt');
 }
 function projectMarks(){
  if(locked||!choices.length)return;
  // Do not raycast the whole vehicle on every pointermove. Recheck
  // occlusion once the player stops orbiting the model.
  if(gesture?.moved&&!gesture.action){
   for(const m of marks)m.el.hidden=true;
   return;
  }
  const w=scene.clientWidth,h=scene.clientHeight,rect=scene.getBoundingClientRect();
  const buttons=[title,back,document.getElementById('sound'),...bench.children].map(b=>b.getBoundingClientRect());
  const shown=[],prompted=new Set(),surfaces=[];
  if(marks.length)root.traverseVisible(o=>{
   if(o.isMesh&&!o.userData.sprayOverlay)surfaces.push(o);
  });
  const caster=new T.Raycaster();
  for(const m of marks){
   const {point,target,action,el}=m;
   el.hidden=true;
   if(!action.individual&&prompted.has(action))continue;
   if(action.side&&(camera.position.x-point.x)*action.side<=0)continue;
   const ndc=point.clone().project(camera),x=(ndc.x+1)*w/2,y=(1-ndc.y)*h/2;
   if(Math.abs(ndc.z)>1||x<12||x>w-12||y<12||y>h-12)continue;
   if(buttons.some(b=>x+rect.left>b.left-12&&x+rect.left<b.right+12&&y+rect.top>b.top-12&&y+rect.top<b.bottom+12))continue;
   if(shown.some(other=>Math.hypot(x-other.x,y-other.y)<22))continue;
   // Small recessed fittings can sit just underneath a cover. Do not
   // invite a tap through the body or a piece of foreground equipment.
   caster.setFromCamera(ndc,camera);
   caster.far=camera.position.distanceTo(point)-(action.side ? .23 : .075);
   const hit=caster.intersectObjects(surfaces,false)[0];
   if(hit&&!includes(target,hit.object))continue;
   m.x=x;m.y=y;
   el.style.left=x+'px';el.style.top=y+'px';el.hidden=false;
   shown.push(m);prompted.add(action);
  }
  // Neighbouring fasteners need smaller halos, not smaller touch targets.
  for(const m of shown){
   let size=Math.min(68,Math.max(46,Math.min(w,h)*.13));
   for(const other of shown)if(m!==other)size=Math.min(size,Math.hypot(m.x-other.x,m.y-other.y)*1.12);
   m.el.style.setProperty('--beacon',Math.round(size)+'px');
  }
  choices.forEach((action,i)=>{
   bench.children[i].classList.toggle('pj-prompt',!action.disabled&&action.mark!==false&&!prompted.has(action));
  });
 }
 function showMarks(){
  clearMarks();
  for(const action of choices){
   if(action.disabled||action.mark===false)continue;
   const targets=action.mark??(action.individual ? action.target : [...list(action.target),...list(action.source)]);
   for(const target of new Set(list(targets))){
    if(!target.isObject3D||!visible(target)||!includes(root,target))continue;
    const box=new T.Box3().setFromObject(target);
    if(box.isEmpty())continue;
    const point=action.markPoint?.(target,box)??box.getCenter(new T.Vector3());
    if(action.arch)point.y=box.max.y-.045;
    const el=document.createElement('i');
    el.className='pj-mark';el.dataset.for=action.id;
    el.setAttribute('aria-hidden','true');
    scene.append(el);
    marks.push({action,target,point,el});
   }
  }
  projectMarks();
 }
 function clearHint(){
  hand(null);clearTimeout(timer);clearTimeout(hide);cue.remove();
 }
 function position(o){
  if(!o?.isObject3D||!visible(o)||!includes(root,o))return null;
  const point=center(o),ndc=point.clone().project(camera);
  if(Math.abs(ndc.z)>1||Math.abs(ndc.x)>1||Math.abs(ndc.y)>1)return null;
  return {point,x:(ndc.x+1)*scene.clientWidth/2,y:(1-ndc.y)*scene.clientHeight/2};
 }
 function flash(obj){
  const pos=list(obj).map(position).find(Boolean);
  if(!pos)return;
  cue.style.left=pos.x+'px';cue.style.top=pos.y+'px';
  scene.append(cue);cue.getAnimations().forEach(a=>a.cancel());
  cue.animate([{opacity:1,transform:'scale(.64)'},{opacity:0,transform:'scale(1.48)'}],{duration:720,iterations:2});
 }
 function image(action){
  const o=action.icon;
  const art=ctx.art(action.id);
  if(art)return art;
  if(!o?.isObject3D)return typeof o==='string'?o:'🔧';
  const key=action.id+'-'+o.name+'-'+!!action.installed;
  if(!pictures.has(key)){
   const copy=o.clone(true);
   copy.visible=true;
   copy.position.set(0,0,0);
   copy.updateMatrixWorld(true);
   let shown=false;
   copy.traverseVisible(node=>{if(node.isMesh)shown=true;});
   if(!shown)copy.traverse(node=>node.visible=true);
   const angle=/^Wheel_(?:FL|RL)$/.test(o.name)||o.name==='PajeroWheel'&&o.children[0]?.scale.x<0?.45:2.66;
   pictures.set(key,photo(copy,angle,true,.30,null,true));
  }
  return '<img draggable="false" alt="" src="'+pictures.get(key)+'">';
 }
 function axleMarker(front){
  const frontColor=front?'#ff8b16':'#8c9697',backColor=front?'#8c9697':'#ff8b16';
  return '<svg class="pj-axle" viewBox="0 0 90 44" aria-hidden="true"><path fill="#28505a" d="M5 33V14Q5 9 10 9H52L64 19L80 22Q85 24 85 33Z"/><path fill="#d0eeea" d="M12 12H33V19H12ZM36 12H51L59 19H36Z"/><g stroke="#fff9ef" stroke-width="2.5"><circle cx="21" cy="33" r="10" fill="'+frontColor+'"/><circle cx="69" cy="33" r="10" fill="'+backColor+'"/></g></svg>';
 }
 function clipMarker(action){
  const left=action.frontHalf===(action.side>0);
  return '<svg class="pj-axle" viewBox="0 0 90 44" aria-hidden="true"><g transform="'+(left?'':'translate(90 0) scale(-1 1)')+'"><path d="M10 40 A35 35 0 0 1 80 40" fill="none" stroke="#293940" stroke-width="9"/><g fill="#ffb222" stroke="#813e09" stroke-width="2"><circle cx="11" cy="33" r="6"/><circle cx="20" cy="16" r="6"/><circle cx="36" cy="6" r="6"/></g></g></svg>';
 }
 function mount(name){
  game.dataset.station=name;
  back.hidden=true;game.append(back);
  title.dataset.mode='pajero';
  title.innerHTML='<span></span>'+ctx.closeIcon;
  title.firstChild.textContent=titles[name];
  title.setAttribute('aria-label','В гараж');
  title.setAttribute('aria-description',titles[name]+' — закрыть инструмент');
  title.disabled=false;title.hidden=false;
  tray.hidden=false;tray.dataset.mode='pajero';tray.replaceChildren(bench);
  document.getElementById('tabs').replaceChildren();
  document.getElementById('sceneAction').hidden=true;
  game.classList.remove('workbench-empty');
  ctx.resize();
 }
 function render(name,actions,customTitle,canUndo){
  back.hidden=!canUndo;
  clearHint();
  title.firstChild.textContent=customTitle||titles[name];
  choices=actions.filter(Boolean);
  bench.replaceChildren();
  bench.style.setProperty('--count',choices.length);
  for(const a of choices){
   const b=document.createElement('button');
   b.className='work-part';
   b.dataset.action=a.id;
   b.type='button';b.title=a.label;
   b.setAttribute('aria-label',a.label);
   b.setAttribute('aria-pressed',String(!!a.selected));
   if(a.installed)b.classList.add('installed');
   b.innerHTML=image(a);
   if(a.frontHalf!==undefined){
    b.insertAdjacentHTML('beforeend',clipMarker(a));
   }else if(['wheel-front','wheel-rear'].includes(a.id)){
    b.insertAdjacentHTML('beforeend',axleMarker(a.id==='wheel-front'));
   }
   // A button that closes the tray must consume the native click before
   // removing itself, or mobile browsers can tap the home tool underneath.
   if(a.id==='roof-done'){
    b.onclick=()=>{if(!locked)act(a);};
    bench.appendChild(b);
    continue;
   }
   b.onpointerdown=e=>down(e,a);
   b.onpointermove=move;
   b.onpointerup=e=>up(e);
   b.onpointercancel=b.onlostpointercapture=e=>up(e,true);
   b.onclick=e=>{if(!e.detail&&!locked)act(a);};
   bench.appendChild(b);
  }
  const action=choices.find(a=>a.mark!==false&&a.hint!==false&&a.target&&!a.disabled);
  if(action&&!hints.has(action.id)){
   timer=setTimeout(()=>{
    if(gesture||locked||marks.some(m=>m.action===action&&!m.el.hidden))return;
    const pos=list(action.target).map(position).find(p=>p&&pick(p.x,p.y,[action])?.action===action);
    if(!pos)return;
    hints.add(action.id);hand(pos.point);
    hide=setTimeout(clearHint,1500);
   },3200);
  }
 }
 function lock(value){
  locked=value;back.disabled=value;
  if(value){clearHint();clearMarks();}else showMarks();
  tray.setAttribute('aria-busy',String(value));
  [...bench.children].forEach((b,i)=>b.disabled=value||!!choices[i]?.disabled);
 }
 function ray(x,y,ignore=[]){
  const caster=new T.Raycaster();
  caster.setFromCamera(new T.Vector2(2*x/scene.clientWidth-1,1-2*y/scene.clientHeight),camera);
  return caster.intersectObject(root,true).find(h=>h.object.isMesh&&visible(h.object)&&!h.object.userData.sprayOverlay&&!ignore.some(o=>includes(o,h.object)));
 }
 // Test the front surface first. Small fittings get a fingertip-sized halo
 // only when there is a clear line of sight to the fitting itself.
 function pick(x,y,actions=choices,destination=false){
  if(x<0||y<0||x>scene.clientWidth||y>scene.clientHeight)return;
  let marked,range=23;
  for(const m of marks){
   if(m.el.hidden||!actions.includes(m.action)||destination&&!list(m.action.target).includes(m.target))continue;
   const distance=Math.hypot(m.x-x,m.y-y);
   if(distance<range){range=distance;marked=m;}
  }
  if(marked)return {action:marked.action,target:marked.target};
  const ignore=destination?actions.flatMap(a=>list(a.source).filter(o=>!list(a.target).includes(o))):[];
  const hit=ray(x,y,ignore);
  let nearest,dist=29;
  for(const action of actions){
   if(action.disabled)continue;
   for(const target of [...list(action.target),...destination?[]:list(action.source)]){
    if(!target.isObject3D)continue;
    if(hit&&includes(target,hit.object))return {action,target};
    const p=position(target);
    if(!p)continue;
    const d=Math.hypot(p.x-x,p.y-y);
    if(d>=dist)continue;
    const front=ray(p.x,p.y,ignore);
    if(front&&!includes(target,front.object)&&front.distance+.018<camera.position.distanceTo(p.point))continue;
    nearest={action,target};dist=d;
   }
  }
  return nearest;
 }
 function down(e,action){
  if(locked||gesture||e.button!==0||!e.isPrimary)return;
  clearHint();e.preventDefault();
  const r=scene.getBoundingClientRect();
  const hit=action?{action}:pick(e.clientX-r.left,e.clientY-r.top);
  const el=action?e.currentTarget:canvas;
  el.setPointerCapture(e.pointerId);
  gesture={...hit,id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,el};
  if(action)el.classList.add('chosen');
 }
 function update(e,g){
  const dx=e.clientX-g.x,dy=e.clientY-g.y,d=Math.hypot(dx,dy),a=g.action;
  if(d<10&&!g.moved)return;
  g.moved=true;
  if(a){
   const r=scene.getBoundingClientRect();
   g.valid=!!pick(e.clientX-r.left,e.clientY-r.top,[a],true);
   if(a.drag){
    g.preview=[Math.min(1,d/120),dx,dy,g.valid];a.drag(...g.preview);ctx.draw();
   }else{
    if(!g.ghost){
     const icon=document.createElement('div');
     icon.className='pj-drag';
     icon.innerHTML=image(a);document.body.append(icon);g.ghost=icon;
    }
    g.ghost.style.left=e.clientX+'px';g.ghost.style.top=e.clientY+'px';
    g.ghost.classList.toggle('ready',g.valid);
   }
  }else rotate(e.clientX-g.lastX,e.clientY-g.lastY);
  g.lastX=e.clientX;g.lastY=e.clientY;
 }
 function move(e){if(gesture?.id===e.pointerId)update(e,gesture);}
 function up(e,abort=false){
  const g=gesture;
  if(!g||e.pointerId!==g.id)return;
  gesture=null;
  if(!abort&&(e.clientX!==g.lastX||e.clientY!==g.lastY))update(e,g);
  const a=g.action;
  if(!a&&g.moved)projectMarks();
  g.el.classList.remove('chosen');
  if(g.el.hasPointerCapture(g.id))g.el.releasePointerCapture(g.id);
  if(abort||locked||!a||g.moved&&!(g.valid||a.drag&&!a.requiresTarget)){
   if(g.ghost){
    const ghost=g.ghost;
    ghost.animate([{}, {left:g.x+'px',top:g.y+'px',opacity:.1}],{duration:200}).onfinish=()=>ghost.remove();
   }
   a?.cancelDrag?.();ctx.draw(false);
   if(!abort&&g.moved&&a)flash(a.target);
   if(!abort&&!g.moved&&!a){
    const r=scene.getBoundingClientRect();
    if(ctx.clearFloor(g.x-r.left,g.y-r.top))ctx.close();
   }
   return;
  }
  g.ghost?.remove();
  act(a,a.individual&&!g.moved?list(a.target).indexOf(g.target):-1,g.preview);
 }
 function cancel(){if(gesture)up({pointerId:gesture.id},true);}
 function reset(){
  cancel();clearHint();clearMarks();bench.replaceChildren();choices=[];locked=false;
  back.remove();delete game.dataset.station;
 }
 return {mount,render,flash,lock,projectMarks,down,move,up,cancel,reset};
}
