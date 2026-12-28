# Garage — original city utility fleet

- `city-midibus.glb`: original urban shuttle with independent passenger entry leaves.
- `municipal-sweeper.glb`: original municipal street sweeper with articulated brush assemblies.
- `utility-cherry-picker.glb`: original civilian access-lift vehicle with independent outriggers, level basket and telescoping boom.

Geometry, material palettes, interiors and service components were generated specifically for the Garage project in Blender. No downloaded or proprietary vehicle mesh, badge, photograph, or texture is included. Models are fictional and not represented as a reproduction of any manufacturer's machine. The exact authored GLBs survived the workspace restart; the original procedural generation files did not. The editable GLBs and node hierarchies are preserved as the authoring sources. Run `blender -b -P tools/special/edit-render.py -- . /tmp/garage-special blend` to recreate editable .blend files, or omit `blend` to render catalog thumbnails. `node tools/special/check.mjs` validates the actual geometry and reconstructed work controllers.
