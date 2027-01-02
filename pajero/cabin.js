import {makeSleeper} from '../sleeper.js';

const segments = (prefix, from, to) => Array.from({length:to-from+1}, (_, i) =>
  prefix + String(from+i).padStart(2, '0'));
const radians = degrees => degrees * Math.PI / 180;

export default function cabin(ctx) {
  const {T, car, root, rig, base, rearSeat, state} = ctx;
  const vec = (x,y,z) => new T.Vector3(x,y,z);
  const xAxis = vec(1,0,0);
  const deckOrigin = vec(0,.631,-.900);
  const cargoHome = vec(0,.629,-1.502);
  const cargoThreshold = vec(0,.676,-2.004);
  const cargoAboveHome = cargoHome.clone().setY(cargoThreshold.y);
  const cargoOutside = vec(0,.680,-2.510);
  const cargoParkingZ = -2.760;
  const cargoParkingX = -1.02;
  const stagedZ = -2.82;
  const stagedX = -.05;
  const rearRest = rearSeat?.quaternion.clone();
  const frontRest = base.frontSeats?.position.clone();
  const seatBacks = base.seatBacks || [];
  const backRest = seatBacks.map(o => o.quaternion.clone());
  const frameIds = segments('L',1,8);
  const panelIds = ['L10','L11','L18','L19','L20','L21','L22'];
  const covers = ['L13','L14'];
  const shelves = ['L12','L15','L23'];
  let deck, crate, legacy, L, C, original, hatchCarrier, rodTube, bodyDirection, rodDirection;
  const eyes = [];
  let entered = false, driving = false, openPanel = false, looseShovel = false;
  let unloaded = false, lidOpen = false;
  const trays = [0,0,0], latches = [0,0,0];
  const movedCargo = new Map();

  const ownsDeck = () => state.extra.includes('sleeper');
  const ownsCrate = () => ownsDeck() && state.service.underDeck === 'box75';
  const save = patch => { ctx.commit(patch); ctx.sound('done'); };
  const setAngle = (object, rest, angle) => object.quaternion.copy(rest)
    .multiply(new T.Quaternion().setFromAxisAngle(xAxis,angle));

  function placeSeats(rear, front) {
    if (rearSeat) setAngle(rearSeat,rearRest,rear*Math.PI/2);
    if (frontRest) {
      base.frontSeats.position.copy(frontRest);
      base.frontSeats.position.z += front*.20;
    }
    seatBacks.forEach((seat,i) => setAngle(seat,backRest[i],front*radians(10)));
  }

  function buildDeck() {
    deck = ctx.model('L00');
    deck.name = 'Pajero sleeper L00';
    deck.position.copy(deckOrigin);
    car.add(deck);
    L = Object.fromEntries(segments('L',1,23).map(id => [id, deck.getObjectByName(id)]));
    // Match the measured compound cargo floor without moving the rail plane.
    for (const [id,gap] of [['L02',.001],['L03',.001],['L04',.010],['L05',.010]]) {
      L[id].position.y -= gap;
      L[id].scale.y = (.470+gap)/.470;
    }
    const eyeGeometry = new T.TorusGeometry(.012,.003,8,24);
    const eyeMaterial = new T.MeshStandardMaterial({color:0x505b64,metalness:.65,roughness:.5});
    for (const id of ['L02','L03']) {
      const eye = new T.Mesh(eyeGeometry,eyeMaterial);
      eye.name = id + ' floor eye';
      eye.position.set(0,.012,-.017);
      eye.rotation.x = Math.PI/2;
      L[id].add(eye);
      eyes.push(eye);
    }
    for (const [parent, children] of [
      ['L10',['L20','L21','L22']], ['L15',['L16']], ['L16',['L17']]
    ]) for (const id of children) L[parent].attach(L[id]);
    hatchCarrier = new T.Group();
    hatchCarrier.name = 'Hatch installation carrier';
    deck.add(hatchCarrier);
    for (const id of ['L10','L11','L18','L19']) hatchCarrier.attach(L[id]);
    original = Object.fromEntries(Object.entries(L).map(([id,node]) =>
      [id, {position:node.position.clone(), quaternion:node.quaternion.clone()}]));
    bodyDirection = L.L19.position.clone().sub(L.L18.position).normalize();
    rodDirection = bodyDirection.clone().negate();
    // Stretch along the shaft only. Joint hardware keeps its exported size.
    rodTube = L.L19.children.find(o => o.name === 'L19_geometry');
    const shaftGeometry = rodTube.geometry.clone();
    const inverseAlignment = new T.Quaternion().setFromUnitVectors(rodDirection,vec(0,1,0));
    const alignment = inverseAlignment.clone().invert();
    shaftGeometry.applyQuaternion(inverseAlignment);
    rodTube.geometry = shaftGeometry;
    rodTube.quaternion.copy(alignment);
    deck.visible = false;
  }

  function resetDeck() {
    for (const [id,node] of Object.entries(L)) {
      node.visible = true;
      node.position.copy(original[id].position);
      node.quaternion.copy(original[id].quaternion);
    }
    deck.position.copy(deckOrigin);
    hatchCarrier.position.set(0,0,0);
    poseEyes(0);
    openPanel = looseShovel = false;
    poseHatch(0);
  }

  function poseHatch(fraction) {
    const angle = radians(58)*fraction;
    setAngle(L.L10,original.L10.quaternion,angle);
    const a = original.L18.position;
    const b = original.L19.position.clone().sub(original.L10.position)
      .applyAxisAngle(xAxis,angle).add(original.L10.position);
    const line = b.clone().sub(a);
    const direction = line.clone().normalize();
    L.L18.quaternion.setFromUnitVectors(bodyDirection,direction).multiply(original.L18.quaternion);
    L.L19.position.copy(b);
    L.L19.quaternion.setFromUnitVectors(rodDirection,direction.clone().negate())
      .multiply(original.L19.quaternion);
    // The closed shaft projects 98 mm. Retain 12 mm of overlap with the cylinder.
    rodTube.scale.y = (line.length()-.192) / .098;
  }

  function poseRails(first, second) {
    for (const id of ['L06','L07']) L[id].position.z = original[id].position.z-.500*(1-first);
    L.L08.position.z = original.L08.position.z-.500*(1-first)-.470*(1-second);
  }

  const barStowed = vec(0,.406,-.082);
  function poseEyes(released) {
    for (const eye of eyes) eye.position.y = .012+.034*released;
  }

  function poseBar(mounted) {
    L.L09.position.copy(mounted ? original.L09.position : barStowed);
  }

  function poseBook(angles) {
    ['L15','L16','L17'].forEach((id,i) =>
      setAngle(L[id],original[id].quaternion,radians(angles[i])));
  }

  // The middle panel's lower hinge cannot flip while the adjacent panels rest
  // on the rails. Raise the stack, fan out both hinged joints, then lower it.
  const bookAngles = [[-180,180,-180],[-105,180,-180],[-72,90,-63],[-32,30,-35],[0,0,0]];
  async function moveBook(from, to) {
    await ctx.anim(420,p => poseBook(bookAngles[from].map((angle,i) =>
      T.MathUtils.lerp(angle,bookAngles[to][i],p))));
  }

  function configureDeck(night) {
    resetDeck();
    deck.visible = true;
    placeSeats(1,night ? 1 : 0);
    poseRails(night ? 1 : 0,night ? 1 : 0);
    poseBar(night);
    poseBook(bookAngles[night ? 4 : 0]);
  }

  function buildCrate() {
    crate = ctx.model('C00');
    crate.name = 'Pajero expedition case C00';
    car.add(crate);
    C = Object.fromEntries(segments('C',1,11).map(id => [id,crate.getObjectByName(id)]));
    for (const id of segments('C',3,8)) C.C02.attach(C[id]);
    // The original handle node also contains two stationary yellow end caps.
    const handleTube = C.C11.children.find(o => o.material?.name === 'paper');
    if (handleTube) {
      const movingHandle = new T.Group();
      movingHandle.name = 'C11';
      C.C11.name = 'C11 end caps';
      movingHandle.position.copy(C.C11.position);
      crate.add(movingHandle);
      movingHandle.attach(handleTube);
      C.C11 = movingHandle;
    }
    for (const object of Object.values(C)) object.userData.closedRotation = object.quaternion.clone();
    crate.visible = false;
  }

  function poseOrganizer(i, f) {
    const tray = C['C0'+(3+i)];
    setAngle(tray,tray.userData.closedRotation,radians(30)*f);
  }

  function poseLatch(i, f) {
    const latch = C['C0'+(6+i)];
    setAngle(latch,latch.userData.closedRotation,radians(66)*f);
  }

  function poseLid(f) {
    setAngle(C.C02,C.C02.userData.closedRotation,radians(78)*f);
  }

  function resetCrate() {
    crate.position.copy(cargoHome);
    crate.rotation.set(0,0,0);
    for (const node of Object.values(C)) node.quaternion.copy(node.userData.closedRotation);
    unloaded = lidOpen = false;
    trays.fill(0);
    latches.fill(0);
  }

  function sync() {
    if (ctx.ready('L00') && !deck) buildDeck();
    if (ctx.ready('C00') && !crate) buildCrate();
    const installed = ownsDeck();
    const old = installed && !entered && !driving && !state.service.deckPose && !ownsCrate();
    if (old && !legacy) {
      legacy = makeSleeper(T);
      car.add(legacy);
    }
    if (legacy) legacy.visible = old;
    if (deck) {
      deck.visible = installed && !old;
      if (deck.visible) configureDeck(!driving && state.service.deckPose === 'night');
    }
    if (!deck?.visible) placeSeats(installed ? 1 : 0,0);
    if (crate) {
      resetCrate();
      crate.visible = ownsCrate();
      if (installed && entered && !ownsCrate()) stageCase();
    }
    ctx.draw();
  }

  function travel(enabled) {
    driving = enabled;
    sync();
  }

  const localFocus = (x,y,z,offset,span) => ctx.focus(car.localToWorld(vec(x,y,z)),offset,span);
  const focusDeck = () => localFocus(0,1.10,-1.49,[-.10,.28,-1],2.65);
  const focusTransfer = () => localFocus(-.35,.76,-2.14,[-.10,.32,-1],2.94);
  const focusCase = () => ctx.focus(crate,[-.55,.65,-1],1.7);
  const carFloor = () => car.worldToLocal(root.localToWorld(vec(0,0,0))).y;

  async function enter() {
    await ctx.load('L00','C00');
    entered = true;
    sync();
    await ctx.rearAccess(true);
    const start = rig.amount('tail');
    await Promise.all([ctx.anim(570,p => rig.pose('tail',T.MathUtils.lerp(start,1,p))), ownsDeck() ? focusDeck() : focusTransfer()]);
    if (!ownsDeck()) {
      // The staged frame is also the pick-up surface for direct interaction.
      stageFrame();
    }
  }

  function exit() {
    entered = false;
    for (const [object, position] of movedCargo) object.position.copy(position);
    movedCargo.clear();
    rig.pose('tail',0);
    sync();
  }

  function stageFrame() {
    resetDeck();
    deck.visible = true;
    deck.position.set(stagedX,carFloor(),stagedZ);
    for (const [id,node] of Object.entries(L)) node.visible = frameIds.includes(id);
    poseRails(0,0);
    poseEyes(1);
  }

  function stageCase() {
    crate.position.set(cargoParkingX,carFloor(),cargoParkingZ);
    crate.visible = true;
  }

  async function move(object, to, duration=360) {
    const from = object.position.clone();
    await ctx.anim(duration,p => object.position.lerpVectors(from,to,p));
  }

  async function mountFrame(install) {
    const ground = vec(stagedX,carFloor(),stagedZ);
    // Lift clear of the sill before moving the front pair of feet across it.
    const passage = vec(0,.70,stagedZ);
    const settled = deckOrigin.clone().setY(passage.y);
    const points = [ground, passage, settled, deckOrigin];
    const path = install ? points.slice(1) : points.slice(0,-1).reverse();
    for (const target of path) await move(deck,target,430);
  }

  async function carryPanel(node, install, x=0, height=.120) {
    const rest = original[node.name].position;
    const at = rest.clone().add(vec(x,height,0));
    const portal = at.clone().add(vec(0,0,-1.60));
    const points = [portal,at,rest];
    node.visible = true;
    if (install) node.position.copy(portal);
    for (const position of install ? points.slice(1) : [at,portal]) await move(node,position,380);
    if (!install) node.visible = false;
  }

  async function carryWings(install) {
    for (const [i,id] of (install ? covers : [...covers].reverse()).entries()) {
      const side = i===0 ? 1 : -1;
      await carryPanel(L[id],install,(install ? -side : side)*.47,.07);
    }
  }

  async function carryHatch(install) {
    const outside = vec(0,.045,-1.10);
    panelIds.forEach(id => L[id].visible = true);
    if (install) hatchCarrier.position.copy(outside);
    await move(hatchCarrier,install ? vec(0,0,0) : outside,610);
    panelIds.forEach(id => L[id].visible = install);
    poseHatch(0);
  }

  async function carryShelves(install) {
    if (install) {
      await carryPanel(L.L12,true);
      poseBook(bookAngles[0]);
      L.L16.visible = L.L17.visible = true;
      await carryPanel(L.L15,true,0,.13);
      await carryPanel(L.L23,true,.25,.03);
      poseBar(false);
      L.L09.visible = true;
    } else {
      L.L09.visible = false;
      L.L23.visible = false;
      await carryPanel(L.L15,false,0,.13);
      await carryPanel(L.L12,false);
    }
  }

  async function clearOrdinaryCargo() {
    for (const [i,object] of (ctx.cargoParts?.() || []).entries()) {
      const at = object.position.clone();
      movedCargo.set(object,at);
      const above = at.clone().add(vec(0,.10,0));
      const outside = above.clone();
      outside.z = -2.55-i*.45;
      await move(object,above,230);
      await move(object,outside,520);
      await move(object,outside.clone().setY(carFloor()+.06),320);
    }
  }

  async function installDeck() {
    await clearOrdinaryCargo();
    await ctx.anim(550,p => placeSeats(p,0));
    await mountFrame(true);
    await ctx.anim(320,p => poseEyes(1-p));
    ctx.sound('click');
    await carryWings(true);
    await carryShelves(true);
    await carryHatch(true);
    save({add:['sleeper'],service:{deckPose:'travel',cargoL:null,cargoR:null}});
    movedCargo.clear();
    ctx.refreshCargo();
    stageCase();
    await focusDeck();
  }

  async function changeBar(mount) {
    const clearance = vec(0,.590,.048);
    const high = original.L09.position.clone().setY(clearance.y);
    const points = mount ? [clearance,high,original.L09.position] : [high,clearance,barStowed];
    for (const point of points) await move(L.L09,point,210);
  }

  async function setNight(night, persist=true) {
    await localFocus(0,1.13,-.70,[-.05,.17,-1],1.52);
    if (night) {
      await ctx.anim(550,p => placeSeats(1,p));
      await ctx.anim(520,p => poseRails(p,0));
      await ctx.anim(520,p => poseRails(1,p));
      await changeBar(true);
      for (let i=0; i<4; i++) await moveBook(i,i+1);
    } else {
      for (let i=4; i>0; i--) await moveBook(i,i-1);
      await changeBar(false);
      await ctx.anim(520,p => poseRails(1,1-p));
      await ctx.anim(520,p => poseRails(1-p,0));
      await ctx.anim(550,p => placeSeats(1,1-p));
    }
    if (persist) save({service:{deckPose:night ? 'night' : 'travel'}});
    await focusDeck();
  }

  async function setHatch(open, start=open ? 0 : 1) {
    await ctx.anim(520,p => poseHatch(T.MathUtils.lerp(start,Number(open),p)));
    openPanel = open;
    ctx.sound('click');
  }

  function rollPose(x, y, angle, initialX) {
    // Place the tilted box relative to its wheel axle, so the tyres stay on
    // the floor as the handle lifts. Their axles point along the car length.
    const pivot = vec(-.310,.039,0);
    const shift = pivot.clone().sub(pivot.clone().applyAxisAngle(vec(0,0,1),angle));
    crate.position.set(x+shift.x,y+shift.y,cargoParkingZ);
    crate.rotation.z = angle;
    for (const id of ['C09','C10']) C[id].rotation.z = -(x-initialX)/.039-angle;
  }

  async function rollCase(load) {
    const y = carFloor();
    const first = load ? cargoParkingX : 0;
    const last = load ? 0 : cargoParkingX;
    await ctx.anim(220,p => {
      C.C11.rotation.z = radians(102)*p;
      rollPose(first,y,p*.16,first);
    });
    await ctx.anim(610,p => rollPose(T.MathUtils.lerp(first,last,p),y,.16,first));
    await ctx.anim(220,p => {
      C.C11.rotation.z = radians(102)*(1-p);
      rollPose(last,y,.16*(1-p),first);
    });
  }

  async function transferCase(load) {
    const ground = vec(0,carFloor(),cargoParkingZ);
    const parked = ground.clone().setX(cargoParkingX);
    const above = cargoOutside.clone().setZ(cargoParkingZ);
    crate.visible = true;
    if (load) {
      crate.position.copy(parked);
      await rollCase(true);
      for (const to of [above,cargoOutside,cargoThreshold,cargoAboveHome,cargoHome]) await move(crate,to,390);
    } else {
      for (const to of [cargoAboveHome,cargoThreshold,cargoOutside,above,ground]) await move(crate,to,390);
      await rollCase(false);
    }
  }

  async function loadCase() {
    if (lidOpen) await setLid(false);
    await closeLatches();
    await focusTransfer();
    if (!openPanel) await setHatch(true);
    await transferCase(true);
    unloaded = false;
    await setHatch(false);
    save({service:{deckPose:state.service.deckPose || 'travel',underDeck:'box75'}});
    await focusDeck();
  }

  async function unloadCase(persist=true) {
    if (!openPanel) await setHatch(true);
    await focusTransfer();
    await transferCase(false);
    unloaded = true;
    if (persist) {
      save({service:{underDeck:null}});
      await focusCase();
    }
  }

  async function setShovel(detach) {
    const node = L.L20;
    const rest = original.L20.position;
    const outside = rest.clone().add(vec(0,-.285,-.200));
    const extracted = rest.clone().add(vec(0,-.045,0));
    await move(node,extracted,240);
    await move(node,detach ? outside : rest,390);
    looseShovel = detach;
    ctx.sound('click');
  }

  async function setLatches(indices, open) {
    await ctx.anim(300,p => {
      for (const i of indices) poseLatch(i,T.MathUtils.lerp(latches[i],Number(open),p));
    });
    for (const i of indices) latches[i] = Number(open);
    ctx.sound('click');
  }
  async function closeLatches() {
    if (latches.some(Boolean)) await setLatches([0,1,2],false);
  }

  async function setLid(open) {
    if (!unloaded) return;
    if (open && latches.some(f => f!==1)) return;
    if (!open && trays.some(Boolean)) {
      await ctx.anim(300,p => trays.forEach((f,i) => poseOrganizer(i,f*(1-p))));
      trays.fill(0);
    }
    if(!open) await focusCase();
    await ctx.anim(490,p => poseLid(open ? p : 1-p));
    // The organizers live on the outside of the open lid.
    if(open) await ctx.focus(C.C02,[-.78,.76,1],1.22);
    lidOpen = open;
    ctx.sound('click');
  }

  async function liftOrganizer(i) {
    const before = trays[i];
    await ctx.anim(370,p => poseOrganizer(i,T.MathUtils.lerp(before,1-before,p)));
    trays[i] = 1-before;
    ctx.sound('click');
  }

  async function removeDeck() {
    if (looseShovel) await setShovel(false);
    if (ownsCrate()) await unloadCase(false);
    if (openPanel) await setHatch(false);
    if (state.service.deckPose === 'night') await setNight(false,false);
    await focusTransfer();
    await carryHatch(false);
    await carryShelves(false);
    await carryWings(false);
    await ctx.anim(320,poseEyes);
    ctx.sound('click');
    await mountFrame(false);
    await ctx.anim(550,p => placeSeats(1-p,0));
    save({remove:['sleeper'],service:{deckPose:null,underDeck:null}});
    if (crate) crate.visible = false;
    unloaded = false;
    ctx.refreshCargo();
  }

  const action = (id,label,icon,target,run,options) => ({id,label,icon,target,run,...options});

  function organizerActions() {
    if (lidOpen) return [
      ...[0,1,2].map(i => {
        const part = C['C0'+(i+3)];
        return action('case-tray-'+(i+1),'Секция '+(i+1),part,part,() => liftOrganizer(i),{selected:!!trays[i]});
      }),
      action('close-case','Закрыть крышку',C.C02,C.C02,() => setLid(false),{mark:C.C07})
    ];
    const latchParts = segments('C',6,8).map(id => C[id]);
    if (latches.some(f => !f)) return [
      action('unlatch-case','Открыть защёлки',C.C06,latchParts,() => setLatches([0,1,2],true),{
        mark: latchParts.filter((_,i) => !latches[i]), individual: hit => setLatches([latchParts.indexOf(hit)],true)
      }),
      action('load-case','Вернуть бокс',crate,C.C11,loadCase,{mark:C.C01})
    ];
    return [
      action('open-case','Открыть крышку',C.C02,C.C02,() => setLid(true)),
      action('load-case','Вернуть бокс',crate,C.C11,loadCase,{mark:C.C01})
    ];
  }

  function actions() {
    if (!entered || !deck || !crate) return [];
    if (!ownsDeck()) {
      const hasCargo = state.service.cargoL || state.service.cargoR;
      return [
        action('install-deck',hasCargo ? 'Убрать багаж и установить спальник' : 'Установить спальник',
          deck,car.getObjectByName('Pajero_Body_Cabin_Charcoal'),installDeck,{source:L.L01}),
        action('ordinary-cargo','Обычный багаж','🧳',null,() => ctx.cargo(),{mark:false})
      ];
    }
    if (unloaded) return organizerActions();
    const night = state.service.deckPose === 'night';
    const panel = action(openPanel ? 'lower-panel' : 'raise-panel',
      openPanel ? 'Опустить панель' : 'Поднять панель',L.L10,L.L10,
      () => setHatch(!openPanel,preview),{
        // The shovel is clipped across the middle of the open panel.
        markPoint:openPanel ? (_,box) => box.getCenter(vec()).setX(box.min.x + .08) : null,
        drag:f => {preview = openPanel ? 1-f : f; poseHatch(preview);},
        cancelDrag:() => {preview = Number(openPanel); poseHatch(preview);}
      });
    let preview = Number(openPanel);
    const caseAction = ownsCrate()
      ? action('unload-case','Вынуть бокс',crate,[C.C11,C.C01],unloadCase)
      : action('load-case','Загрузить бокс',crate,[L.L02,L.L03,C.C01],loadCase,{source:C.C11,hint:false,mark:[C.C01,L.L02,L.L03]});
    if (openPanel) {
      const shovel = action(looseShovel ? 'clip-shovel' : 'unclip-shovel',
        looseShovel ? 'Закрепить лопату' : 'Снять лопату',L.L20,L.L20,
        () => setShovel(!looseShovel));
      return looseShovel ? [shovel] : [panel,shovel,caseAction];
    }
    return [
      action(night ? 'fold-deck' : 'unfold-deck',night ? 'Сложить настил' : 'Разложить настил',
        L.L15,L.L15,() => setNight(!night)),
      panel,
      caseAction,
      action('remove-deck','Снять спальник','↩️',null,removeDeck,{installed:true,mark:false})
    ];
  }

  function contains(object) {
    for (let o=object; o && o!==car; o=o.parent) {
      if (!o.visible) return false;
      if (o===deck || o===crate || o===legacy) return true;
    }
    return false;
  }

  // The field mission loads its own unmodified GLB and disposes it on exit.
  // Never give that scene ownership of garage geometry or materials.
  function fitTravelCabin(vehicle) {
    const seat = vehicle.getObjectByName('Service_RearSeat');
    if (!driving || !seat || !ownsDeck() || !deck?.visible) return;
    seat.quaternion.copy(rearSeat.quaternion);
    const geometry = new Map(), materials = new Map();
    const clone = (map,src) => {
      if (!map.has(src)) map.set(src,src.clone());
      return map.get(src);
    };
    for (const assembly of [deck,crate]) {
      if (!assembly?.visible) continue;
      const copy=assembly.clone(true);
      copy.traverse(node => {
        if (!node.isMesh) return;
        node.geometry=clone(geometry,node.geometry);
        node.material=Array.isArray(node.material)
          ? node.material.map(m=>clone(materials,m)) : clone(materials,node.material);
      });
      vehicle.add(copy);
    }
  }

  return {sync,enter,exit,actions,contains,travel,fitTravelCabin};
}
