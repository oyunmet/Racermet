---
name: Three.js vehicle paint conversion
description: Safe MeshStandardMaterial to MeshPhysicalMaterial conversion for car models.
---

Do not call `new THREE.MeshPhysicalMaterial().copy(standardMaterial)`. Three.js physical material copying reads physical-only values such as `sheenColor`, `attenuationColor`, and `specularColor`, which a standard material does not provide. Copy the generic `Material` fields and the standard-material fields explicitly, leaving physical-only settings at their new-material defaults.

**Why:** The project's GLB paint materials load as standard materials, and direct copying crashed the web driving scene when cloning the player vehicle.

**How to apply:** Reuse the shared vehicle-material conversion helper for standard car paint and skip conversion for materials that are already physical.
