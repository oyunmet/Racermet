function loop(R, harmonics, count = 18) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const r =
      R *
      (1 +
        harmonics.reduce((acc, [amp, freq, phase]) => acc + amp * Math.sin(freq * t + phase), 0));
    pts.push([Math.cos(t) * r, Math.sin(t) * r]);
  }
  return pts;
}

export const TRACKS = [
  {
    id: "istanbul",
    name: "İstanbul Boğaz Hattı",
    city: "İstanbul",
    subtitle: "Köprü, neon ve akşam ışığı",
    theme: "night",
    accent: "#ff3d7f",
    swatch: ["#5b7fc7", "#ff3d7f", "#2de1c2"],
    points: loop(172, [
      [0.2, 3, 0],
      [0.1, 5, 1.1],
    ]),
    width: 17,
    ramps: [0.14, 0.46, 0.79],
    groundColor: 0x5a6880,
    sky: { top: 0x2f63b0, bottom: 0xffd6a5 },
    fog: { color: 0xc4d6ee, near: 220, far: 1100 },
    lights: {
      ambient: { color: 0xc6d8f2, intensity: 1.55 },
      hemi: { sky: 0xdfeeff, ground: 0x5b6880, intensity: 1.05 },
      dir: { color: 0xffe2b8, intensity: 1.9, pos: [180, 240, 120] },
    },
    sun: { color: 0xffd8a8, size: 38, pos: [620, 300, 420] },
    decor: "night",
  },
  {
    id: "kapadokya",
    name: "Kapadokya Vadisi",
    city: "Nevşehir",
    subtitle: "Peribacaları, altın saat",
    theme: "sunset",
    accent: "#ff9d4d",
    swatch: ["#8fb2e0", "#ff9d4d", "#e0a06a"],
    points: loop(142, [
      [0.26, 2, 0.4],
      [0.12, 4, 0.9],
    ]),
    width: 18,
    ramps: [0.19, 0.52, 0.83],
    groundColor: 0xb07a4e,
    sky: { top: 0x2f6bb5, bottom: 0xffd9a8 },
    fog: { color: 0xe9c9a8, near: 220, far: 1150 },
    lights: {
      ambient: { color: 0xe8c9ae, intensity: 1.55 },
      hemi: { sky: 0xffd9b0, ground: 0x6b4227, intensity: 1.05 },
      dir: { color: 0xffc48c, intensity: 2.2, pos: [-220, 190, -120] },
    },
    sun: { color: 0xffb27a, size: 46, pos: [-720, 240, -390] },
    decor: "sunset",
  },
  {
    id: "ege",
    name: "Ege Sahil Yolu",
    city: "İzmir",
    subtitle: "Deniz, zeytinlik, gün ışığı",
    theme: "day",
    accent: "#12b3a0",
    swatch: ["#7fb6e8", "#12b3a0", "#f4e7c3"],
    points: loop(190, [
      [0.16, 3, 1.2],
      [0.09, 6, 0.2],
    ]),
    width: 19,
    ramps: [0.22, 0.58, 0.88],
    groundColor: 0x9aae6a,
    sky: { top: 0x2a86e0, bottom: 0xe8f6ff },
    fog: { color: 0xd3ecfa, near: 200, far: 1050 },
    lights: {
      ambient: { color: 0xdcecff, intensity: 1.6 },
      hemi: { sky: 0xcfe6ff, ground: 0x7d8f5c, intensity: 1.1 },
      dir: { color: 0xffffff, intensity: 2.1, pos: [180, 260, 120] },
    },
    sun: { color: 0xfff3c4, size: 34, pos: [700, 420, 460] },
    decor: "day",
  },
];

export const getTrack = (id) => TRACKS.find((t) => t.id === id) || TRACKS[0];