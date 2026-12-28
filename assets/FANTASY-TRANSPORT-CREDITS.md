# Original Garage science-fiction transport

- `lunar-survey-rover.glb`: fictional civilian planetary survey rover with adjustable dish and detachable sample equipment.
- `amphibious-hydro-explorer.glb`: fictional amphibious explorer with flotation hull, working propellers and rescue equipment.
- `solar-city-pod.glb`: fictional compact solar city vehicle with gullwing doors and deployable photovoltaic panels.

The original geometry and materials were authored for Garage, without third-party meshes, logos, photographs or textures. The exact final GLBs were preserved in GitHub during a cloud workspace reset. The original procedural Blender generator was lost; the retained GLBs are the authoritative editable geometry, with material assignments, node hierarchy and authored joints intact. To reopen one in Blender and optionally save an editable .blend without changing the shipped GLB:

```sh
blender -b -P tools/fantasy/render.py -- assets/models/lunar-survey-rover.glb /tmp/lunar-preview.png --blend /tmp/lunar-source.blend
```

The same script reproduces the stock catalog views. `node tools/fantasy/check.mjs` verifies the exact exported assets and reconstructed service/operation controllers against Three.js. This check is not a physical-phone test.
