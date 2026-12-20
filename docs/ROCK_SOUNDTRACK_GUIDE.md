# APEX rock soundtrack

## Soundtrack design
The current soundtrack is generated in real time with the Web Audio API. It is not a collection of third-party recordings or licensed commercial songs. This keeps the game self-contained and avoids remote audio downloads, codec issues, and unverified music rights.

## Playlist
The four original procedural themes are:
- Apex Overdrive — Hard Rock, 148 BPM
- Redline Riot — Punk Rock, 176 BPM
- Full Throttle — Metal Drive, 158 BPM
- Victory Lane — Arena Rock, 140 BPM

Each theme has its own tempo, root note, riff sequence, and chord progression. The arrangement layers distorted electric-guitar-like synth voices, bass, kick, snare, hi-hat, and cymbal accents.

## Rotation and controls
- Automatic rotation occurs after a complete 16-bar section.
- The shuffle bag avoids playing the same theme twice in a row.
- A manual next-track request is applied at the next bar boundary so the rhythm is not cut in the middle of a measure.
- The pause menu shows the current theme and exposes a Next button.
- Music volume remains separate from engine and effects volume.

## Verification
Static syntax parsing was performed for AudioEngine.js. UI wiring was checked at source level. A full Vite build, browser playback check, and Android tablet audio-quality check still need to be run in the project environment.
