# Asset credits

## Vehicle models

Most models in `public/models/cars/` are original, procedural TULPAR assets
generated locally by `tools/create_tulpar_glb.py`. The generator produces the
garage families (Tulpar Prototip, supercar, GT, rally, classic) and seven
separately proportioned AI cars.

- `open-wheel-formula.glb`: generic open-wheel race car authored by Innerscene,
  downloaded from
  [Innerscene's 3D Parts Library](https://www.innerscene.com/tools/library/3d-parts/open-wheel-single-seat-race-car-with-halo-generic-formula-st-0b3a4561).
  Released under CC0 1.0; the GLB embeds its license metadata and all textures.
- `public/models/cc0/taxi.glb`, `poste-luz.glb`, and `banco-praca.glb`: Taxi,
  streetlight, and park bench from Kayquer's [Low Poly City Kit](https://github.com/kayquer/kit-cidade-lowpoly),
  downloaded from commit `54e61f6a26ab61f72dab6753ae66aa9b5da51a9e`. The complete
  upstream CC0 1.0 license is included beside the models in `public/models/cc0/LICENSE.txt`.
- Model budget: all GLBs stay below 1.5 MB and 60,000 triangles. Original TULPAR
  models use Meshopt compression; downloaded scenery models stay below 100 KB each.
- Regenerate an asset with `python3 tools/create_tulpar_glb.py --style <style> --output public/models/cars/<filename>.glb`, then run `npm run models:meshopt`.
- Add another model by adding its filename to `src/data/vehicleModels.ts` and its generator style to `MODEL_VARIANTS` in `tools/create_tulpar_glb.py`.
