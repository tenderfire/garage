// Playwright, a throwaway profile and files from this checkout. Only the test
// response carries a read-only projection probe. No calls to the game actions.
import assert from 'node:assert/strict';
import {readFile, mkdir, stat} from 'node:fs/promises';
import {resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const origin='https://garage.test',root=fileURLToPath(new URL('../',import.meta.url));
const dir=process.env.GARAGE_SHOTS;
if(dir) await mkdir(dir,{recursive:true});
const probe=`
window.artworkSurface=()=>{
 const r=sceneEl.getBoundingClientRect();
 for(const dy of [0,.08,-.06,.14,-.12])for(const dx of [-.12,.10,0,.20,-.20,.26]){
  const x=r.width*(.5+dx),y=r.height*(.5+dy),ray=stickerRay(x,y);
  if(mode==='paint'?sprayDataAt(panelHit(ray)):stickerRecord(stickerPick,ray))return {x:r.x+x,y:r.y+y};
 }
};
window.artworkVisible=()=>{
 let count=0;
 car.traverseVisible(o=>{if(o.userData.sprayOverlay&&o.geometry.attributes.position?.count>0)count++;});
 return {stickers:stickerMeshes.filter(isVisibleMesh).length,paint:count};
};
window.wrenchAtHub=fitting=>{
 const wrench=root.children.find(o=>o.name==='Трещотка с головкой');
 if(!wrench||wrench.position.y<lift)return null;
 // For the pair, wait for tightening on the new wheel, past the stock removal.
 if(fitting&&!root.children.some(o=>o.name==='PajeroWheel'&&o.position.x*wrench.position.x>0))return null;
 const tip=wrench.getWorldPosition(new THREE.Vector3()),p=tip.clone().project(camera);
 return {side:Math.sign(tip.x),camera:Math.sign(camera.position.x),x:p.x,y:p.y,z:p.z};
};
window.workshopView=()=>{
 const rect=sceneEl.getBoundingClientRect(),side=Math.sign(camera.position.x);
 const wheel=wheelGroups.front.find((w,i)=>Math.sign(wheelMeta.front[i].pos.x)===side);
 const p=project(new THREE.Box3().setFromObject(wheel).getCenter(new THREE.Vector3()));
 return {side, x:rect.x+p.x, y:rect.y+p.y, lift, working, mode, loaded, angle:camera.quaternion.toArray(),direction:camera.getWorldDirection(new THREE.Vector3()).toArray(),
   wheels:wheelGroups.front.concat(wheelGroups.rear).filter(o=>o.visible).length};
};
`;
const sizes=process.env.QA_SIZE?process.env.QA_SIZE.split(','):['320x568','390x844','844x390','820x1180','1180x820'];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
 args:process.env.QA_ANGLE?['--enable-gpu','--use-angle='+process.env.QA_ANGLE]:[]});
const stock={name:'pajero-iv-adapted',wheels:{front:'original',rear:'original'},service:{},extra:[]};

async function run(size){
 const [width,height]=size.split('x').map(Number);
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];
 page.setDefaultTimeout(25000);
 page.on('pageerror',err=>errors.push(String(err)));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(current=>{
  if(!localStorage['garage-v1'])localStorage.setItem('garage-v1',JSON.stringify({current}));
 },stock);
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  const file=resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
  if(!file.startsWith(resolve(root)+sep)||!(await stat(file).catch(()=>null))?.isFile())return route.fulfill({status:404});
  if(url.pathname==='/game.js')return route.fulfill({body:await readFile(file,'utf8')+probe,contentType:'text/javascript'});
  return route.fulfill({path:file});
 });
 const button=id=>page.locator('[data-action="'+id+'"]');
 const tap=name=>page.getByRole('button',{name,exact:true}).tap();
 const view=()=>page.evaluate(()=>window.workshopView());
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage['garage-v2']||localStorage['garage-v1']).current);
 const shot=async label=>{if(dir)await page.screenshot({path:resolve(dir,size+'-'+label+'.png')});};
 const idle=async()=>{
  await page.waitForFunction(()=>window.workshopView?.().loaded==='pajero-iv-adapted'&&!window.workshopView().working&&document.querySelector('#tray[aria-busy=false]'));
  const invalid=await page.locator('#game[data-station] #pj-back:not([hidden]), #game[data-station] #finish, #game[data-station] [data-action]').evaluateAll(nodes=>nodes.filter(n=>{
   const r=n.getBoundingClientRect();
   return r.width<44||r.height<44||r.x<0||r.right>innerWidth+.1||r.y<0||r.bottom>innerHeight+.1||!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }).map(n=>n.dataset.action||n.id));
  assert.deepEqual(invalid,[],size+' covered or undersized targets');
  assert.deepEqual(errors,[]);
 };
 const act=async ids=>{for(const id of ids.split(' ')){await button(id).tap();await idle();}};
 const undo=async id=>{
  await page.locator('#pj-back').tap();await idle();
  assert.ok(await button(id).isVisible(),'undo restores '+id);
 };
 const spots=id=>page.locator('.pj-mark[data-for="'+id+'"]:visible');
 const beacon=async(id,count=1)=>{
  const marks=spots(id);
  assert.equal(await marks.count(),count,size+' '+id+' beacons');
  const b=await marks.first().boundingBox();
  await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
  await idle();
 };
 const close=async()=>{
  await page.locator('#finish').tap();await idle();
  assert.equal(await page.locator('.pj-mark,.pj-prompt').count(),0,'no stale hints');
 };
 const openWheel=async()=>{await tap('Колёса');await button('raise').waitFor();await idle();};
 const drag=async(x,y,abort=false)=>{
  const b=await button('raise').boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
  await page.mouse.move(x,y,{steps:5});
  if(abort)await button('raise').evaluate(el=>el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1})));
  await page.mouse.up();await idle();
 };
 try{
  await page.goto(origin);await page.locator('#library:enabled').waitFor();await idle();
  if(size==='1180x820'){
   for(const tool of ['paint','sticker']){
    await page.locator('[data-tool="'+tool+'"]').tap();
    await page.locator('#tray .work-part:enabled').first().tap();await idle();
    const point=await page.evaluate(()=>window.artworkSurface());assert(point,tool);
    await page.touchscreen.tap(point.x,point.y);await close();
   }
   const art=await saved();
   assert(art.spray.length>0&&art.stickers.length>0);
   await page.reload();await page.locator('#library:enabled').waitFor();await idle();
   assert.deepEqual(await saved(),art);
   const visible=await page.evaluate(()=>window.artworkVisible());
   assert(visible.stickers&&visible.paint,JSON.stringify(visible));
   await shot('paint');
  }
  await openWheel();
  const wheel=await view();
  await drag(1,1);assert.equal((await view()).lift,0);
  await drag(wheel.x,wheel.y,true);assert.equal((await view()).lift,0);
  await drag(wheel.x,wheel.y);assert.ok((await view()).lift>.1,'drag to car raises it');
  const first=await view();
  const turnAround=async()=>{
   await page.mouse.move(width*.21,height*.18);await page.mouse.down();
   await page.mouse.move(width*.71,height*.18,{steps:8});await page.mouse.up();
  };
  assert.equal(await spots('wheel-front').count(),1);
  assert.equal(await spots('wheel-rear').count(),1);
  await turnAround();
  assert.equal(await spots('wheel-front').count(),1,'front wheel after orbit');
  const turned=await view();
  assert.equal(turned.side,-first.side,'free orbit');
  await page.touchscreen.tap(turned.x,turned.y);await button('wheel-nuts').waitFor();await idle();
  await shot('opposite');
  await button('wheel-nuts').tap();await close();
  assert.equal((await view()).lift,0);assert.equal((await view()).wheels,4);
  if(size==='390x844'){
   // Select the other side by turning the car in the ordinary garage first.
   const scene=await page.locator('#scene').boundingBox();
   await page.mouse.move(scene.x+scene.width*.18,scene.y+scene.height*.12);await page.mouse.down();
   await page.mouse.move(scene.x+scene.width*.74,scene.y+scene.height*.12,{steps:10});await page.mouse.up();
   assert.equal((await view()).side,-first.side,'second approach');
  }
  await openWheel();await act('raise');
  assert.equal((await view()).lift,first.lift,'tap and drag agree');
  if(size==='844x390')await turnAround();
  await beacon('wheel-front');await act('wheel-nuts');await beacon('withdraw-wheel');await shot('arch');
  if(size==='390x844'){
   await act('strut-access strut-support strut-unfasten strut-out');await beacon('strut-press');await act('strut-top');
   await shot('spring');
   await act('strut-spring-lifted strut-release strut-in strut-fasten');
  }
  if(['390x844','844x390'].includes(size)||process.env.QA_FULL){
   await beacon('liner-access');await shot('clips');
   const clips=page.locator('.pj-mark[data-for^="clips-"]:visible');
   assert.equal(await clips.count(),6);
   await beacon('clips-0',3);assert.equal(await clips.count(),5);
   await undo('clips-0');
   assert.equal(await clips.count(),6);
   await act('clips-0 clips-1');
   await beacon('flap');await beacon('liner');
   await button('tyre-station').waitFor();
   assert.equal(await button('restore-liner').count(),0);
   await page.getByText('Есть место для шин M/T',{exact:true}).first().waitFor();
   assert.equal(await clips.count(),0);await shot('liner-removed');
   await act('tyre-station');
   await shot('machine');
   await beacon('tyre-clamp');await act('tyre-dismount');
   assert.ok(await button('tyre-rim-mt').evaluate(b=>b.classList.contains('pj-prompt')),'unmounted rim is offered on tray');
   await act('tyre-rim-road tyre-pajero-road');
   await undo('tyre-pajero-mt');await undo('tyre-rim-mt');
   await act('tyre-rim-mt tyre-pajero-mt tyre-fit tyre-inflate');
   await shot('air');await undo('tyre-inflate');await act('tyre-inflate tyre-release');
   const selected=await view();
   const workAcross=async id=>{
    await button(id).tap();
    // Sample the action itself. Both paths return to the first side when done.
    const sample=await page.waitForFunction(fit=>window.wrenchAtHub(fit),id==='fit-pair');
    const tip=await sample.jsonValue();
    await shot(id);
    assert.equal(tip.side,-selected.side,id+' works on the opposite hub');
    assert.equal(tip.camera,tip.side,id+' camera follows the wrench');
    assert.ok([tip.x,tip.y,tip.z].every(v=>Math.abs(v)<1),id+' wrench in frame');
    await idle();
    const back=await view();
    assert.equal(back.side,selected.side,id+' returns to the selected side');
    if(size==='844x390'){
     const dot=back.angle.reduce((sum,n,i)=>sum+n*selected.angle[i],0);
     assert.ok(Math.abs(dot)>.99999,id+' restores the manual camera angle');
    }
   };
   await workAcross('both-liners');
   await act('mount-wheel tighten-wheel');
   await workAcross('fit-pair');
   await shot('test');await act('test-travel test-steer accept-axle');
   if(size==='844x390'){await undo('accept-axle');await act('accept-axle');}
   await act('lower');
   assert.equal((await saved()).wheels.front,'pajero-mt');
   assert.equal((await saved()).service.linerL,'removed');
   assert.equal((await saved()).service.linerR,'removed');
  }else await close();
  await tap('Подъёмник и обслуживание');await tap('Открыть капот');await button('batteryB').waitFor();await idle();
  await shot('engine');
  if(size==='844x390'){
   await turnAround();
   assert.ok((await view()).direction[2]>.5,'looking at the back of the hood');
  }
  await act('batteryB');
  assert.ok((await view()).direction[2]<-.5,'work faces the open bay');
  if(size==='390x844'){
   await beacon('unplug',2);
   assert.equal(await spots('unplug').count(),1,'one battery still wired');
  }
  await act('swap-battery');await undo('swap-battery');await act('swap-battery');
  const stable=await saved();
  assert(stable.service.batteryB&&!stable.service.battery);
  await act('liquids');await beacon('washer');await beacon('prepare-liquid');await beacon('pour');await act('finish-liquid');
  assert.equal((await saved()).service.washerLevel,100);
  await close();
  if(size==='390x844'){
   await tap('Детали');await tap('Силовой бампер');
   await button('approach-stock').waitFor();await idle();
   await beacon('approach-stock');await beacon('stock-clips-off',4);
   assert.equal(await spots('stock-clips-off').count(),3);
   await undo('stock-clips-off');assert.equal(await spots('stock-clips-off').count(),4);
   await act('stock-clips-off stock-unplug stock-off mounts-on tray-on fit-winch winch-on winch-bolts-on');
   await shot('cart');
   await act('steel-on fairlead-on cable-thread hook-on fit-recovery lugs-on shackles-on pins-on right-edge');
   assert.equal((await view()).side,-1);
   await act('left-edge');assert.equal((await view()).side,1);
   await act('test-lights');
   const hook=await button('winch-payout').boundingBox();
   await page.mouse.move(hook.x+hook.width/2,hook.y+hook.height/2);await page.mouse.down();
   await page.mouse.move(hook.x+hook.width/2,hook.y-80,{steps:5});await page.mouse.up();await idle();
   await shot('hook');await act('winch-rewind');await close();
   assert.deepEqual((await saved()).extra,['steelbumper','winch','recovery']);
  }
  await tap('Детали');await tap('Верх машины');await tap('Большой чёрный бокс Аврора 560');
  await button('roof-fit-bars').waitFor();await idle();
  if(size==='844x390')await turnAround();
  await act('roof-fit-bars roof-fit-box roof-open-left');
  await beacon('roof-fit-clamps',4);
  assert.equal(await spots('roof-fit-clamps').count(),3,'one clamp fitted');
  assert.equal(await button('roof-close').count(),0);
  await undo('roof-fit-clamps');assert.equal(await spots('roof-fit-clamps').count(),4);
  await act('roof-fit-clamps');
  assert.equal((await view()).side,1);
  await shot('clamps');await act('roof-close roof-lock');
  if(size==='844x390'){
   await undo('roof-lock');assert.ok(!(await saved()).extra.includes('aurora560'));
   await act('roof-lock roof-check-tail roof-open-right');
   assert.equal((await view()).side,-1,'opposite lock');
   await act('roof-close roof-lock');
  }
  await shot('roof');
  assert.equal(await spots('roof-open-left').count(),0);
  if(size==='844x390'){
   await act('roof-open-left roof-start-removal roof-release-clamps roof-close roof-remove-box');
   await undo('roof-remove-box');await undo('roof-close');
   await undo('roof-release-clamps');await undo('roof-start-removal');
   await act('roof-close roof-lock');
  }
  await act('roof-done');assert.equal((await view()).mode,'home');
  await tap('Детали');await tap('Зад машины');await tap('Спальник в салон');
  await button('install-deck').waitFor();await idle();
  if(size==='844x390')await turnAround();
  await act('install-deck');assert.ok((await view()).direction[2]>.8,'deck through the rear door');
  await act('load-case unfold-deck');await undo('unfold-deck');
  await act('unfold-deck raise-panel');await shot('cabin');
  if(size==='844x390'){
   await beacon('unclip-shovel');await beacon('clip-shovel');
   await act('unload-case');await beacon('unlatch-case',3);
   assert.equal(await spots('unlatch-case').count(),2);
   await act('unlatch-case open-case');await beacon('case-tray-2');
   assert.ok((await view()).direction[2]<-.5,'organizers on the outside of the lid');
   await shot('organizer');await act('close-case load-case raise-panel');
  }
  const last=await saved();assert.equal(last.service.deckPose,'night');assert.equal(last.service.underDeck,'box75');
  assert.ok(last.extra.includes('aurora560'));
  // Interrupt a real transfer. A viewport change before reload can let the
  // reduced-motion transfer finish and legitimately save an empty compartment.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await button('unload-case').tap();
  assert.ok((await view()).working,'case transfer started');
  await page.reload();
  await page.setViewportSize({width:height,height:width});
  await page.locator('#library:enabled').waitFor();await idle();
  assert.deepEqual(await saved(),last);assert.equal((await view()).wheels,4);
  await shot('restored');await openWheel();await close();
  if(size==='1180x820'){
   const visible=await page.evaluate(()=>window.artworkVisible());
   assert(visible.stickers&&visible.paint,JSON.stringify(visible));
  }
  assert.deepEqual(errors,[]);console.log('PASS',size);
 }catch(e){
  await shot('failed');console.error(size,await view().catch(()=>null),errors,await page.locator('[data-action]').evaluateAll(nodes=>nodes.map(n=>n.dataset.action)));
  throw e;
 }finally{await page.context().close();}
}
try{for(const size of sizes)await run(size);}finally{await browser.close();}
