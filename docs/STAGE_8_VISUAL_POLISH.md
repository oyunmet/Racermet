# APEX Stage 8 — soundtrack and visual polish

## Soundtrack
- Four original procedural rock themes are generated with the Web Audio API.
- The playlist rotates after a complete 16-bar section.
- A shuffle bag prevents immediate repetition.
- The pause menu displays the active theme and can request the next track at the next bar boundary.
- Music gain is independent from engine and effects gain.
- These are synthesized original arrangements, not third-party recorded songs.

## Vehicle presentation
- The distant rival-car proxy now includes a hood, front bumper, grille, rear diffuser, rear wing, headlamps, tail lamps, and wheel hubs.
- Rival physical lamp lenses now follow the same high/low LOD visibility state as the lamp sprites, preventing detached bright lenses when the high-detail GLB is hidden.

## Trackside presentation
- Grandstands now include instanced head geometry for spectators and instanced seat/backrest rows.
- Roadside billboards now have a metal perimeter frame and rear diagonal braces.
- Existing safe placement offsets and track clearance checks are preserved.

## Verification status
- JavaScript syntax parsing passed for AssetManager.js, Environment.js, and Engine.js after the changes.
- Source-level wiring checks passed for the playlist controls.
- Vercel deployment is still pending at the time of this note.
- A full Vite production build, browser visual review, and Android tablet performance/audio test have not been run from this editing environment.
