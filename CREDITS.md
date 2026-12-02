# Asset credits

## Vehicle models

The models in `public/models/cars/` are original, procedural TULPAR assets
generated locally by `tools/create_tulpar_glb.py`. The generator produces the
garage families (Tulpar Prototip, supercar, GT, rally, classic) and seven
separately proportioned AI cars.

- External model files or textures: none.
- Third-party asset licenses: none apply to these generated vehicle meshes.
- Model budget: each generated GLB is kept below 1.5 MB and 60,000 triangles.
- Regenerate a model with `python3 tools/create_tulpar_glb.py --style <style> --output public/models/cars/<filename>.glb`.
- Add another model by adding its filename to `src/data/vehicleModels.ts` and its generator style to `MODEL_VARIANTS` in `tools/create_tulpar_glb.py`.
