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
- Model budget: all GLBs stay below 1.5 MB and 60,000 triangles. Original TULPAR
  models use Meshopt compression; the external model is kept as a self-contained GLB.
- Regenerate an asset with `python3 tools/create_tulpar_glb.py --style <style> --output public/models/cars/<filename>.glb`, then run `npm run models:meshopt`.
- Add another model by adding its filename to `src/data/vehicleModels.ts` and its generator style to `MODEL_VARIANTS` in `tools/create_tulpar_glb.py`.
