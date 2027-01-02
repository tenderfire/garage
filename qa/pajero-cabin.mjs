import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../assets/three/three.module.js';
import cabin from '../pajero/cabin.js';
import {prepareBase} from '../pajero/base.js';
import {prepareService} from '../service.js';

registerHooks({resolve(name,context,next) {
  return name==='three'
    ? {url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}
    : next(name,context);
}});
const {GLTFLoader} = await import('../assets/three/GLTFLoader.js');
const {MeshoptDecoder} = await import('../assets/three/meshopt_decoder.module.js');
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width:1,height:1,close(){}});

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function load(path) {
  const b = readFileSync(new URL(path,import.meta.url));
  return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
}

const [car,deckModel,caseModel] = await Promise.all([
  load('../assets/models/pajero-iv-adapted.glb'),
  load('../assets/pajero-workshop/L00.glb'),
  load('../assets/pajero-workshop/C00.glb')
]);
const bounds = o => new T.Box3().setFromObject(o,true);
const size = bounds(caseModel).getSize(new T.Vector3()).toArray();
size.forEach((value,i) => assert(Math.abs(value-[.770,.340,.360][i])<.001,'C00 external dimensions'));

const root = new T.Group();
root.add(car);
const base = prepareBase(T,car);
const rig = prepareService(T,car,undefined,'pajero-iv-adapted');
const rearSeat = car.getObjectByName('Service_RearSeat');
const cargo = new T.Group();
car.add(cargo);
cargo.position.set(.26,.65,-1.50);
const cargoSetup = cargo.position.clone();
const state = {extra:[],service:{cargoR:'case'}};
let samples = 0, commits = 0, animation = 0, abortAt = Infinity, onFrame = () => {};
let cargoMenu = false, rearOpened = false;
const ctx = {
  T,car,root,base,rig,rearSeat,state,
  ready:() => true, load:async () => {}, model:id => (id==='L00'?deckModel:caseModel).clone(),
  draw() {}, sound() {}, hit() {}, focus:async () => {},
  rearAccess:async open => {rearOpened=open;},
  cargo:() => {cargoMenu=true;},
  cargoParts:() => cargo.parent ? [cargo] : [],
  refreshCargo:() => {if (!state.service.cargoR) cargo.removeFromParent();},
  async anim(_,pose) {
    animation++;
    for (let i=0; i<=12; i++) {
      pose(i/12);
      root.updateMatrixWorld(true);
      onFrame();
      samples++;
      if (animation===abortAt && i===6) throw Error('aborted');
    }
  },
  commit({add=[],remove=[],service={}}) {
    commits++;
    state.extra = [...new Set([...state.extra,...add])].filter(id => !remove.includes(id));
    for (const [k,v] of Object.entries(service)) {
      if (v===null) delete state.service[k];
      else state.service[k]=v;
    }
  }
};
const workshop = cabin(ctx);
const deck = () => car.getObjectByName('Pajero sleeper L00');
const box = () => car.getObjectByName('Pajero expedition case C00');
const part = name => car.getObjectByName(name);
const action = id => {
  const a = workshop.actions().find(o => o.id===id);
  assert(a,id+' action availability');
  return a;
};
const run = id => action(id).run();
const xyz = o => o.getWorldPosition(new T.Vector3());
const approx = (x,y,tolerance=1e-5) => assert(Math.abs(x-y)<tolerance,`${x} ≉ ${y}`);

workshop.sync();
assert(!deck().visible);
await workshop.enter();
assert(rearOpened && rig.amount('tail')===1);
assert(workshop.contains(part('L01')));
assert(!workshop.contains(part('L10')));
await run('ordinary-cargo');
assert(cargoMenu);

abortAt=animation+2;
await assert.rejects(run('install-deck'), /aborted/);
workshop.exit();
assert.deepEqual(state,{extra:[],service:{cargoR:'case'}});
assert(cargo.position.equals(cargoSetup));
assert(!deck().visible && rig.amount('tail')===0);

abortAt=Infinity;
await workshop.enter();
await run('install-deck');
assert.deepEqual(state,{extra:['sleeper'],service:{deckPose:'travel'}});
assert(!cargo.parent);
assert(part('L16').visible && part('L17').visible);
approx(base.frontSeats.position.z,0);
const retracted = xyz(part('L08')).z;
assert(retracted < -.8);

await run('load-case');
assert.equal(state.service.underDeck,'box75');
const loaded = box().position.clone();
assert(box().visible && workshop.contains(part('C01')));
const frontAt = xyz(part('L08')).z;
assert.equal(frontAt,retracted);
assert(bounds(box()).max.z<bounds(part('L04')).min.z);
assert(bounds(box()).min.x>bounds(part('L23')).max.x);
for (let i=0; i<=20; i++) {
  rig.pose('tail',i/20);
  assert(!bounds(rig.parts.tail).intersectsBox(bounds(box())),'door and spare clearance');
  assert(!bounds(rig.parts.tail).intersectsBox(bounds(part('L23'))),'extinguisher clearance');
}

await run('unfold-deck');
assert.equal(state.service.deckPose,'night');
assert(box().position.equals(loaded));
approx(base.frontSeats.position.z,.20);
for (const back of base.seatBacks) approx(back.rotation.x,Math.PI/18);
approx(xyz(part('L08')).z-retracted,.970);
const bookBounds = ['L15','L16','L17'].map(id => bounds(part(id).children[0]));
approx(bookBounds[2].max.z-bounds(part('L10')).min.z,1.880,.004);
for (const b of bookBounds) approx(b.max.y,bounds(part('L12')).max.y,.005);

const shovelClosed = xyz(part('L20'));
const strutBase = xyz(part('L18'));
const raise = action('raise-panel');
raise.drag(.4);
assert(xyz(part('L20')).y>shovelClosed.y);
raise.cancelDrag();
approx(xyz(part('L20')).distanceTo(shovelClosed),0);
await raise.run();
assert(xyz(part('L20')).y>shovelClosed.y+.25);
approx(xyz(part('L18')).distanceTo(strutBase),0);
const rodTip = part('L10').localToWorld(new T.Vector3(.423,-.022,-.301));
approx(xyz(part('L19')).distanceTo(rodTip),0);
const attached = xyz(part('L20'));
await run('unclip-shovel');
assert(xyz(part('L20')).distanceTo(attached)>.3);
await run('clip-shovel');
approx(xyz(part('L20')).distanceTo(attached),0);
await run('lower-panel');
approx(xyz(part('L20')).distanceTo(shovelClosed),0);

const abortRecipe = structuredClone(state), abortCommits = commits;
abortAt=animation+11;
await assert.rejects(run('remove-deck'), /aborted/);
assert.equal(commits,abortCommits);
workshop.exit();
assert.deepEqual(state,abortRecipe);
assert(box().position.equals(loaded) && box().visible);
assert.equal(rig.amount('tail'),0);
workshop.travel(true);
const field=new T.Group();
const foldedSeat=new T.Group();
foldedSeat.name='Service_RearSeat';
field.add(foldedSeat);
workshop.fitTravelCabin(field);
approx(foldedSeat.rotation.x,Math.PI/2);
assert(field.getObjectByName(deck().name)&&field.getObjectByName(box().name));
const fieldPart=field.getObjectByName('L01');
assert.notEqual(fieldPart,part('L01'));
fieldPart.traverse(o=>{if(o.isMesh){
  const source=part('L01').getObjectByName(o.name);
  assert.notEqual(source.geometry,o.geometry);
  assert.notEqual(source.material,o.material);
}});
approx(base.frontSeats.position.z,0);
assert.deepEqual(state,abortRecipe);
workshop.travel(false);
approx(base.frontSeats.position.z,.20);

abortAt=Infinity;
await workshop.enter();
let sidewaysRoll = false, wheelAt = null;
onFrame = () => {
  const wheel = part('C09');
  const current = [box().position.x,box().position.z,wheel.rotation.z];
  if (wheelAt && Math.abs(current[1]-wheelAt[1])>1e-5) approx(current[2],wheelAt[2]);
  if (wheelAt && Math.abs(current[0]-wheelAt[0])>1e-5 && Math.abs(current[2]-wheelAt[2])>1e-5) sidewaysRoll=true;
  wheelAt=current;
};
await run('unload-case');
onFrame = () => {};
assert(sidewaysRoll);
assert(!state.service.underDeck && state.extra.includes('sleeper'));
assert(bounds(box()).max.z<bounds(part('L10')).min.z-.30);
const latches = action('unlatch-case');
await latches.individual(part('C06'));
assert(!workshop.actions().some(a => a.id==='open-case'));
await run('unlatch-case');
await run('open-case');
assert(xyz(part('C03')).y > xyz(part('C02')).y);
for (let i=1;i<=3;i++) {
  await run('case-tray-'+i);
  assert(action('case-tray-'+i).selected);
}
await run('close-case');
await run('load-case');
assert(box().position.equals(loaded));
assert.deepEqual(state,abortRecipe);
await run('remove-deck');
assert.deepEqual(state,{extra:[],service:{}});
workshop.exit();
assert(!deck().visible && !box().visible && rig.amount('tail')===0);

state.extra.push('sleeper');
workshop.sync();
const legacy = car.getObjectByName('Expedition sleeping platform');
assert(legacy.visible && !deck().visible && !box().visible);
workshop.travel(true);
assert(deck().visible && !legacy.visible);
assert.deepEqual(state,{extra:['sleeper'],service:{}});
workshop.travel(false);
assert(legacy.visible && !deck().visible);
console.log('PASS Pajero cabin', {samples, commits});
