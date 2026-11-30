const fs = require("node:fs");
const path = require("node:path");

const sampleRate = 22050;
const destination = path.join(__dirname, "assets");
fs.mkdirSync(destination, { recursive: true });

function writeWave(name, seconds, sample) {
  const frameCount = Math.floor(sampleRate * seconds);
  const data = Buffer.alloc(frameCount * 2);
  for (let frame = 0; frame < frameCount; frame += 1) {
    const time = frame / sampleRate;
    const value = Math.max(-0.98, Math.min(0.98, sample(time, frame, frameCount)));
    data.writeInt16LE(Math.round(value * 32767), frame * 2);
  }

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(destination, name), Buffer.concat([header, data]));
}

function pulse(time, frequency, duration, strength = 1) {
  const phase = (time % duration) / duration;
  const envelope = Math.exp(-phase * 8);
  return Math.sin(2 * Math.PI * frequency * time) * envelope * strength;
}

function deterministicNoise(frame) {
  let value = Math.imul(frame + 1, 0x45d9f3b);
  value = (value ^ (value >>> 16)) * 0x45d9f3b;
  value = (value ^ (value >>> 16)) >>> 0;
  return (value / 0xffffffff) * 2 - 1;
}

writeWave("engine-loop.wav", 2, (time) => {
  const base = 2 * Math.PI * 112 * time;
  const roughness = Math.sin(base) * 0.28 +
    Math.sin(base * 2) * 0.2 +
    Math.sin(base * 3) * 0.14 +
    Math.sin(base * 4) * 0.1 +
    Math.sin(base * 6) * 0.055;
  const combustion = Math.pow(Math.max(0, Math.sin(base * 1.5)), 7) * 0.18;
  return (roughness + combustion) * (0.82 + 0.18 * Math.sin(2 * Math.PI * 2 * time));
});

const scale = [146.83, 174.61, 196, 220, 261.63, 293.66, 329.63, 392];
writeWave("music-base.wav", 12, (time) => {
  const beat = time * 1.5;
  const bar = Math.floor(beat / 3) % 6;
  const root = [0, 3, 5, 0, 4, 3][bar];
  const chord = scale[root] ?? scale[0];
  const pad = Math.sin(2 * Math.PI * (chord / 2) * time) * 0.1 +
    Math.sin(2 * Math.PI * (chord * 1.5) * time) * 0.035 +
    Math.sin(2 * Math.PI * (chord * 2) * time) * 0.02;
  const step = Math.floor(beat * 2) % 4;
  const note = scale[[root + 4, root + 2, root + 5, root + 3][step] % scale.length] ?? scale[4];
  const notePhase = (beat * 2) % 1;
  const pluck = Math.sin(2 * Math.PI * note * time) * Math.exp(-notePhase * 7) * 0.14;
  return pad + pluck;
});

writeWave("music-rhythm.wav", 12, (time) => {
  const beat = time % (2 / 3);
  const kick = pulse(time, 62, 2 / 3, 0.4);
  const tapEnvelope = Math.exp(-beat * 22);
  const tap = deterministicNoise(Math.floor(time * sampleRate)) * tapEnvelope * 0.075;
  const rim = Math.sin(2 * Math.PI * 810 * time) * tapEnvelope * 0.035;
  return kick + tap + rim;
});

writeWave("tire-loop.wav", 1.5, (time) => {
  const tone = Math.sin(2 * Math.PI * 735 * time) * 0.2 +
    Math.sin(2 * Math.PI * 1100 * time) * 0.09;
  const grit = deterministicNoise(Math.floor(time * sampleRate)) * 0.17;
  return (tone + grit) * (0.72 + 0.28 * Math.sin(2 * Math.PI * 3 * time));
});

writeWave("wind-loop.wav", 4, (time) => {
  const low = Math.sin(2 * Math.PI * 37 * time) * 0.28 +
    Math.sin(2 * Math.PI * 61 * time) * 0.17 +
    Math.sin(2 * Math.PI * 83 * time) * 0.11;
  const airy = deterministicNoise(Math.floor(time * sampleRate)) * 0.16;
  return (low + airy) * (0.68 + 0.32 * Math.sin(2 * Math.PI * 0.5 * time));
});

writeWave("rain-loop.wav", 4, (time, frame) => {
  const noise = deterministicNoise(frame) * 0.26;
  const drops = Math.pow(Math.max(0, Math.sin(2 * Math.PI * 4.5 * time)), 12) * 0.14;
  return noise + drops;
});

writeWave("nitro.wav", 1.2, (time) => {
  const progress = time / 1.2;
  const envelope = Math.sin(Math.PI * progress) ** 0.8;
  const frequency = 410 - 270 * progress;
  return (Math.sin(2 * Math.PI * frequency * time) * 0.36 +
    deterministicNoise(Math.floor(time * sampleRate)) * 0.18) * envelope;
});

writeWave("collision.wav", 0.48, (time) => {
  const envelope = Math.exp(-time * 12);
  return (Math.sin(2 * Math.PI * (92 - 28 * time) * time) * 0.55 +
    deterministicNoise(Math.floor(time * sampleRate)) * 0.28) * envelope;
});

writeWave("countdown.wav", 0.28, (time) => {
  const envelope = Math.exp(-time * 13);
  return Math.sin(2 * Math.PI * 660 * time) * envelope * 0.38;
});

writeWave("start.wav", 0.68, (time) => {
  const envelope = Math.sin(Math.PI * time / 0.68) ** 0.8;
  return (Math.sin(2 * Math.PI * 440 * time) * 0.27 +
    Math.sin(2 * Math.PI * 550 * time) * 0.18) * envelope;
});

writeWave("ferry-horn.wav", 1.8, (time) => {
  const envelope = Math.sin(Math.PI * time / 1.8) ** 0.7;
  const note = time < 0.8 ? 164.81 : 196;
  return (Math.sin(2 * Math.PI * note * time) * 0.32 +
    Math.sin(2 * Math.PI * note * 2 * time) * 0.08) * envelope;
});

writeWave("gear-change.wav", 0.2, (time) => {
  const click = Math.exp(-time * 36);
  const sweep = Math.sin(2 * Math.PI * (210 - 480 * time) * time) * Math.exp(-time * 15);
  return (sweep * 0.42 + deterministicNoise(Math.floor(time * sampleRate)) * click * 0.2);
});

writeWave("near-miss.wav", 0.46, (time) => {
  const envelope = Math.exp(-time * 4.5);
  const first = Math.sin(2 * Math.PI * 660 * time) * (time < 0.18 ? 1 : 0);
  const secondTime = Math.max(0, time - 0.15);
  const second = Math.sin(2 * Math.PI * 990 * secondTime) * (time >= 0.15 ? 1 : 0);
  return (first + second) * envelope * 0.28;
});
