# Stage 81 — Bosphorus Water Shading

## Changes
- Reworked the procedural sea shader in `src/game/Environment.js`.
- Combined three animated wave directions to avoid the previous simple two-sine pattern.
- Derived a lightweight wave-normal approximation in the fragment shader.
- Added view-angle Fresnel response and a directional specular highlight for more convincing water reflections.
- Retained the existing time, fog-color, and fog-density uniforms so day/sunset/night presets continue to control atmospheric blending.
- Kept the sea as a single plane and a single ShaderMaterial; no new package, texture download, or per-frame geometry allocation was introduced.

## Validation
- JavaScript syntax check passed after stripping module import/export declarations.
- Shader compilation and in-game visual appearance have not been verified in a browser or on a device.
- This is a procedural material improvement, not a replacement GLB asset.
