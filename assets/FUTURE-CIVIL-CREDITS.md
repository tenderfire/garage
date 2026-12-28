# Future civilian fleet
Four original Garage-authored models, made with the existing parameterised Blender geometry module; no third-party geometry/texture assets. They are imaginary civilian vehicles, with wheeled ground movement in AR (not simulated flight or underwater swimming).

- Atlas: six-wheel exploration rover, working gripper and two sample docks.
- Aero: cargo ground transporter with independently tilting fan nacelles and rotating fans.
- Abyss: ocean field vehicle with observation capsule, propeller pods and sampling gripper.
- Canopy: rescue vehicle with protective equipment cages, real cargo transfer and two docks.

Source is in `tools/future-civil/build.py` and uses `tools/vehicle_geometry.py`. Run with Blender 4.3+ in the repository root:

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/future-civil/build.py -- atlas-planet-lab
# repeat for aero-cargo-lifter, abyss-ocean-lab, canopy-rescue-carrier
GARAGE_BASE="$PWD" node tools/future-civil/check.mjs
blender -b --factory-startup -P tools/future-civil/sweep.py -- assets/models/atlas-planet-lab.glb
blender -b --factory-startup -P tools/future-civil/render.py -- assets/models/atlas-planet-lab.glb preview.png
```

The check loads actual GLBs in Three.js, validates service and suspension joints, door/wheel sweep, service access and cargo approach rays, tool motion and payload grip/transfer and restoration. The separate sweep uses Blender BVH triangle tests to identify new moving/static intersections while preserving intended static mounting contacts.
