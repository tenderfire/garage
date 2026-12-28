# Original civilian engineering fleet

The Atlas mobile crane, robotic port container lifter and rescue engineering
rover are original Garage models. All mesh geometry, materials and articulation
were generated locally without importing external models or textures.

Reproduce each from the repository root with Blender 4.3+:

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/future-special/build.py -- atlas-crane
blender -b --factory-startup --python-exit-code 1 -P tools/future-special/build.py -- port-container-lifter
blender -b --factory-startup --python-exit-code 1 -P tools/future-special/build.py -- rescue-engineering-rover
node tools/future-special/check.mjs
```

The generated .blend files in .tmp are editable copies; the original parametric
Python source remains authoritative. Node's pose-render-data script serializes
the exact runtime transformations from GLTFLoader. render-poses.py visualizes
those transforms in Blender for geometry inspection; render.py generates
catalogue previews. The load demonstrations manipulate real articulated meshes
and use no external animation resources. 
