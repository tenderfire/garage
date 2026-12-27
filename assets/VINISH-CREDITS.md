# Vehicle assets — Vinish.Dev

The three models are original designs published by **vinish.dev** under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). The creator explicitly permits personal/commercial use, modification, and redistribution with attribution. See its [Realistic Cars documentation](https://vinish.dev/free-3d-models/realistic-cars) and [Premium Vehicles documentation](https://vinish.dev/free-3d-models/premium-vehicles). Source files were downloaded directly from the creator's linked storage, without an account. Their embedded glTF asset copyright and license fields agree with the publication.

- **Boxy Off-Roader** by [vinish.dev](https://vinish.dev/free-3d-models/realistic-cars#boxy-off-roader), CC BY 4.0. [Source GLB](https://models.vinish.dev/realistic-cars/boxy-off-roader.glb).
- **Desert Performance Pickup** by [vinish.dev](https://vinish.dev/free-3d-models/premium-vehicles#desert-performance-pickup), CC BY 4.0. [Source GLB](https://vinish-characters.pages.dev/premium-vehicles/desert-performance-pickup.glb).
- **Luxury Seven-Seat SUV** by [vinish.dev](https://vinish.dev/free-3d-models/premium-vehicles#luxury-suv), CC BY 4.0. [Source GLB](https://vinish-characters.pages.dev/premium-vehicles/luxury-suv.glb).

Modifications for this game: reorganized the glTF nodes for separate wheel and hinge control, split exterior materials into named meshes, retained the original LOD0 geometry, removed unused LOD1/LOD2 and collision scenes and compacted the binary payload, renamed primary paint materials and the rear tailgate. The artwork is also shown in independently rendered transparent thumbnails. The game supports recolouring and attachment/part modifications. The boxy model's stock body doors are not physically independent in the source; the game must not simulate their removal as though they were.

All source GLBs and game adaptations retain Vinish.Dev's attribution in glTF asset metadata. Use the same attribution and license link in the game's public credits/about page and the GitHub project.

Garage service adaptation: runtime extraction of the authored coil and shock geometry into independently serviced suspension corners where present; model-specific measured lift contacts, articulated existing cargo doors and verified loading lanes in usable boot/bed spaces. Source textures, UVs and attribution retained.

Further service adaptation: separated the original Boxy rear gate's authored disconnected body, interior trim, glass, seal, hinges, ladder and spare mounting components into an actual articulated panel with preserved UVs; side doors without independent physical geometry were not altered.
