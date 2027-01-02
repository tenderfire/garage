import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire, registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Resolve the same vendored Three.js modules as the browser's import map.
const three = new URL('../../assets/three/three.module.js', import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === 'three' ? three : specifier, context);
  },
});
const { Box3, Vector3, Raycaster } = await import(three);
const { GLTFLoader } = await import('../../assets/three/GLTFLoader.js');

const [manifestPath, overrides, validatorPath] = process.argv.slice(2);
assert(manifestPath, 'Usage: node tools/pajero-workshop/check.mjs MANIFEST [GLB_DIRECTORY] [GLTF_VALIDATOR_MODULE]');
const directory = overrides
  ? pathToFileURL(`${resolve(overrides)}/`)
  : new URL('../../assets/pajero-workshop/', import.meta.url);
const require = createRequire(import.meta.url);
const { validateBytes } = require(validatorPath ? resolve(validatorPath) : 'gltf-validator');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const assemblies = manifest.items.filter((item) => item.type === 'assembly');
const partsByCode = new Map(manifest.items.filter((item) => item.type === 'part').map((item) => [item.code, item]));
assert.equal(assemblies.length, 16);
assert.deepEqual((await readdir(directory)).filter((file) => file.endsWith('.glb')).sort(),
  assemblies.map((item) => `${item.code}.glb`).sort());

const millimetre = .001;
const atlasPoint = ([x, y, z]) => [x * millimetre, z * millimetre, -y * millimetre];
const stable = (actual, expected, tolerance, message) => {
  assert.equal(actual.length, expected.length, message);
  actual.forEach((value, index) => {
    assert(Math.abs(value - expected[index]) <= tolerance, `${message}, axis ${index}: ${value} vs ${expected[index]}`);
  });
};
const ray = (part, position, direction) => new Raycaster(new Vector3(...position), new Vector3(...direction))
  .intersectObject(part, true);

function checkOpenings(assembly, scene) {
  // Compare a ray through the working opening with a ray into adjacent solid material.
  if (assembly === 'B00') {
    const fairlead = scene.getObjectByName('B14');
    assert.equal(ray(fairlead, [0, .043, .30], [0, 0, -1]).length, 0, 'B14 cable passage');
    assert(ray(fairlead, [0, .070, .30], [0, 0, -1]).length, 'B14 housing above passage');
  }
  if (assembly === 'C00' || assembly === 'R00') {
    const body = scene.getObjectByName(assembly === 'C00' ? 'C01' : 'R01');
    const floor = ray(body, [.055, .5, 0], [0, -1, 0])[0];
    assert(floor && floor.point.y < .030 && floor.point.y >= 0, `${body.name} interior floor`);
    const wall = ray(body, [.5, assembly === 'C00' ? .20 : .075, 0], [-1, 0, 0])[0];
    assert(wall && wall.point.x > .25, `${body.name} side wall`);
  }
}

const loader = new GLTFLoader();
const axes = { X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0] };
const designDimensions = { C00: [.770, .340, .360], R00: [.830, .420, 2.130] };
const tyreDiameters = { W00: .8028, W10: .7763 };

function checkWorkingDimensions(code, scene, size) {
  if (designDimensions[code]) stable(size, designDimensions[code], millimetre, `${code} design dimensions`);
  const diameter = tyreDiameters[code];
  if (diameter === undefined) return;
  const prefix = code.slice(0, 2);
  const tyre = scene.getObjectByName(`${prefix}1`);
  const bounds = new Box3().setFromObject(tyre, true);
  stable(bounds.getSize(new Vector3()).toArray(), [.265, diameter, diameter], millimetre, `${code} tyre dimensions`);
  stable(bounds.getCenter(new Vector3()).toArray(), [0, 0, 0], millimetre, `${code} tyre centre`);
  const nuts = Array.from({ length: 6 }, (_, index) => scene.getObjectByName(`${prefix}${index + 4}`).position);
  for (const [index, nut] of nuts.entries()) {
    assert(Math.abs(Math.hypot(nut.y, nut.z) - .06985) < .00001, `${code} lug pitch radius`);
    assert(Math.abs(nut.distanceTo(nuts[(index + 1) % 6]) - .06985) < .00001, `${code} lug pitch spacing`);
  }
}

const totals = { bytes: 0, parts: 0, uniqueTriangles: 0, visibleTriangles: 0, primitives: 0 };
let maximumBoundsDrift = 0;
for (const item of assemblies) {
  const file = `${item.code}.glb`;
  const data = await readFile(new URL(file, directory));
  const result = await validateBytes(data, { uri: file, maxIssues: 0 });
  assert.equal(result.issues.numErrors, 0, JSON.stringify(result.issues.messages));
  assert.equal(result.issues.numWarnings, 0, JSON.stringify(result.issues.messages));

  const { scene, parser } = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
  scene.updateMatrixWorld(true);
  const json = parser.json;
  assert.deepEqual(scene.children.map(({ name }) => name).sort(), [...item.parts].sort(), item.code);
  assert.equal(json.scenes.length, 1, file);
  assert.equal(json.animations?.length ?? 0, 0, file);
  assert.equal(json.images?.length ?? 0, 0, file);
  const stats = { bytes: data.length, parts: item.parts.length, uniqueTriangles: 0, visibleTriangles: 0, primitives: 0 };
  const checkedGeometry = new Set();
  for (const code of item.parts) {
    const target = partsByCode.get(code);
    const part = scene.getObjectByName(code);
    assert(part, code);
    assert.equal(part.userData.ref_id, code);
    assert.equal(part.userData.ref_group, item.code);
    assert.equal(part.userData.ref_axis, target.axis ?? '');
    assert.equal(part.userData.ref_template, target.ref ?? '');
    assert.deepEqual(part.userData.axis, axes[target.axis], `${code} axis`);
    stable(part.position.toArray(), atlasPoint(target.pivot_mm), .00001, `${code} pivot`);
    stable(part.scale.toArray(), [1, 1, 1], 0, `${code} scale`);
    stable(part.quaternion.toArray(), [0, 0, 0, 1], 0, `${code} orientation`);

    const bounds = new Box3().setFromObject(part, true);
    const actual = [...bounds.min.toArray(), ...bounds.max.toArray()];
    const [x0, y0, z0] = target.min_mm;
    const [x1, y1, z1] = target.max_mm;
    const expected = [...atlasPoint([x0, y1, z0]), ...atlasPoint([x1, y0, z1])];
    stable(actual, expected, millimetre, `${code} bounds`);
    maximumBoundsDrift = Math.max(maximumBoundsDrift, ...actual.map((axis, index) => Math.abs(axis - expected[index])));

    const initialPrimitives = stats.primitives;
    part.traverse((object) => {
      if (!object.isMesh) return;
      const { geometry, material } = object;
      assert(geometry.index && geometry.index.count % 3 === 0, `${code} indexed triangles`);
      assert(geometry.attributes.normal?.count === geometry.attributes.position.count, `${code} normals`);
      assert(material.isMeshStandardMaterial && !material.map, `${code} PBR`);
      assert(material.roughness > 0 && material.roughness <= 1, `${code} roughness`);
      assert(material.metalness >= 0 && material.metalness <= 1, `${code} metalness`);
      const triangles = geometry.index.count / 3;
      if (!checkedGeometry.has(geometry)) {
        checkedGeometry.add(geometry);
        stats.uniqueTriangles += triangles;
      }
      stats.visibleTriangles += triangles;
      stats.primitives += 1;
    });
    assert(stats.primitives > initialPrimitives, `${code} visible part geometry`);
  }
  // Size checks explicitly exercise assembly/world bounds after loading.
  const size = new Box3().setFromObject(scene, true).getSize(new Vector3()).toArray();
  stable(size, atlasPoint(item.size_mm).map(Math.abs), millimetre, `${item.code} dimensions`);
  checkWorkingDimensions(item.code, scene, size);
  checkOpenings(item.code, scene);
  assert(stats.visibleTriangles <= item.triangles, `${item.code} triangle budget`);
  for (const [key, count] of Object.entries(stats)) totals[key] += count;
  console.log(item.code, stats);
}
console.log('Totals', totals, 'maximum part bounds drift (mm)', (maximumBoundsDrift / millimetre).toFixed(3));
