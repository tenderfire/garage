// Print a reviewable draft for single-material Garage panels. Does not write
// either catalogue. Confirm paths in GLTFLoader after the game's preparation.
import {measureVehicle} from './check-vehicle.mjs';
import {newVehicles} from '../vehicles-v12.js';

const id=process.argv[2];
if(!id)throw Error('Usage: node tools/measure-vehicle.mjs MODEL-ID');
const {nodes,paint,gltf,bytes,stored,visible}=measureVehicle(id);
const model=newVehicles[id];
const choices=model&&{wheels:model.wheelChoices,extra:model.extras,door:['original']};
const wheels=Object.fromEntries([...nodes].filter(([n])=>/^Wheel_[FR]\d?[LR]$/.test(n))
  .map(([n,o])=>[n,o.translation]));
console.log(JSON.stringify({id,bytes,stored,visible,materials:gltf.materials.length,
  nodes:nodes.size,wheels,choices,surfaces:paint,meshes:Object.keys(paint)},null,2));
