# Future civil machinery
Tunnel borer, field robot lab and cargo shuttle are original fictional civilian Garage assets with authored geometry and materials, no third-party assets. The procedural source is `tools/future/build.py` (uses the existing `tools/vehicle_geometry.py`); recreate in clean Blender using `blender -b --factory-startup --python-exit-code 1 --python tools/future/build.py -- tunnel-borer` (substitute other IDs). `tools/future/render.py` renders exported GLB previews, and `node tools/future/check.mjs` checks GLTFLoader scene hierarchy, service and moving nodes. 

Geometry clearance checks (Blender 4.3.2 and Node 24, from repo root):
```sh
node tools/future/check.mjs
node tools/future/wheel-check.mjs
node tools/future/cargo-check.mjs
for model in tunnel-borer field-robot-lab cargo-shuttle; do
  blender -b --python-exit-code 1 --python tools/future/clearance.py -- "$model"
done
```
Wheel-check uses the actual game's wheel geometry functions and serializes the fitted mesh triangles into temporary files; cargo-check uses production cargo route/parts. Clearance loads the exported GLBs and uses Blender BVH on actual triangles (workfront, obstacles, track adjacency, tyres and load paths; designed mechanical attachment contacts are excluded). Real physical-device performance is a separate check.
