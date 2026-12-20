# APEX Rock Soundtrack

The race soundtrack is synthesized locally with the Web Audio API; it does not download or redistribute commercial recordings.

## Rotating original tracks

The music scheduler rotates through four original, procedural arrangements after 16 bars:

- **Apex Overdrive** — hard-rock pulse, 148 BPM.
- **Redline Riot** — faster punk-rock energy, 176 BPM.
- **Full Throttle** — heavier metal-drive riff, 158 BPM.
- **Victory Lane** — arena-rock rhythm, 140 BPM.

Each arrangement combines a distorted, doubled sawtooth power-chord voice, a moving bass riff, kick, snare and hi-hat layers. The scheduler uses short look-ahead scheduling and changes arrangements on a bar boundary. Racing state raises the music intensity; menu/intro playback is quieter.

The existing music-volume setting controls the generated soundtrack independently of effects volume. No external music files, extra packages or third-party licenses are required.

## Validation notes

Static JavaScript parsing was performed after the implementation. A production Vite build and listening/performance checks on the target Android tablet still need to be run in the project environment.
