export default class AudioEngine {
  constructor(settings = {}) {
    this.settings = { volume: 0.7, muted: false, ...settings };
    this.ctx = null;
    this.started = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicNext = 0;
    this.nodes = {};
  }

  async start() {
    if (this.started) {
      if (this.ctx && this.ctx.state === "suspended") await this.ctx.resume();
      return;
    }
    if (this._starting) return this._starting;
    this._starting = this._build();
    return this._starting;
  }

  async _build() {
    const Ctx = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
    if (!Ctx) return;
    this.ctx = new Ctx();
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.settings.muted ? 0 : this.settings.volume;
    this.master.connect(ctx.destination);

    const engineBus = ctx.createGain();
    engineBus.gain.value = 0.16;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 900;
    engineFilter.Q.value = 4;
    engineBus.connect(engineFilter);
    engineFilter.connect(this.master);

    const oscA = ctx.createOscillator();
    oscA.type = "sawtooth";
    oscA.frequency.value = 60;
    const oscB = ctx.createOscillator();
    oscB.type = "square";
    oscB.frequency.value = 90;
    oscB.detune.value = 12;
    const oscGainA = ctx.createGain();
    oscGainA.gain.value = 0.5;
    const oscGainB = ctx.createGain();
    oscGainB.gain.value = 0.18;
    oscA.connect(oscGainA).connect(engineBus);
    oscB.connect(oscGainB).connect(engineBus);
    oscA.start();
    oscB.start();

    const noise = this._noiseBuffer(2.5);
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noise;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 700;
    windFilter.Q.value = 0.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter).connect(windGain).connect(this.master);
    windSrc.start();

    const tireSrc = ctx.createBufferSource();
    tireSrc.buffer = noise;
    tireSrc.loop = true;
    const tireFilter = ctx.createBiquadFilter();
    tireFilter.type = "bandpass";
    tireFilter.frequency.value = 2300;
    tireFilter.Q.value = 1.4;
    const tireGain = ctx.createGain();
    tireGain.gain.value = 0;
    tireSrc.connect(tireFilter).connect(tireGain).connect(this.master);
    tireSrc.start();

    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = noise;
    rumbleSrc.loop = true;
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = "lowpass";
    rumbleFilter.frequency.value = 220;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0;
    rumbleSrc.connect(rumbleFilter).connect(rumbleGain).connect(this.master);
    rumbleSrc.start();

    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.12;
    musicGain.connect(this.master);

    this.nodes = {
      oscA,
      oscB,
      engineFilter,
      engineBus,
      windGain,
      tireGain,
      rumbleGain,
      musicGain,
      noise,
    };
    this.started = true;
    this._starting = null;
    this._startMusic();
    if (ctx.state === "suspended") await ctx.resume();
  }

  _noiseBuffer(seconds) {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  _startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.musicNext = this.ctx.currentTime + 0.15;
    this.musicTimer = setInterval(() => this._scheduleMusic(), 140);
  }

  _scheduleMusic() {
    const ctx = this.ctx;
    if (!ctx) return;
    const pattern = [0, 7, 12, 3, 10, 7, 15, 10];
    const bass = [0, 0, -5, -5, -2, -2, -7, -7];
    while (this.musicNext < ctx.currentTime + 0.5) {
      const step = this.musicStep % 8;
      const t = this.musicNext;

      const bassOsc = ctx.createOscillator();
      bassOsc.type = "sine";
      bassOsc.frequency.value = 55 * Math.pow(2, bass[step] / 12);
      const bassGain = ctx.createGain();
      bassGain.gain.setValueAtTime(0.0001, t);
      bassGain.gain.exponentialRampToValueAtTime(0.5, t + 0.03);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      bassOsc.connect(bassGain).connect(this.nodes.musicGain);
      bassOsc.start(t);
      bassOsc.stop(t + 0.36);

      const arpOsc = ctx.createOscillator();
      arpOsc.type = "triangle";
      arpOsc.frequency.value = 220 * Math.pow(2, pattern[step] / 12);
      const arpGain = ctx.createGain();
      arpGain.gain.setValueAtTime(0.0001, t);
      arpGain.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
      arpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      arpOsc.connect(arpGain).connect(this.nodes.musicGain);
      arpOsc.start(t);
      arpOsc.stop(t + 0.24);

      this.musicStep++;
      this.musicNext += 0.28;
    }
  }

  setSettings({ volume, muted }) {
    if (volume !== undefined) this.settings.volume = volume;
    if (muted !== undefined) this.settings.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(
        this.settings.muted ? 0 : this.settings.volume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  update(dt, state) {
    if (!this.started || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const { rpm = 900, throttle = 0, speed = 0, drifting = false, offTrack = false, nitro = false } = state;
    const n = this.nodes;

    const freq = 34 + (rpm / 8000) * 128;
    n.oscA.frequency.setTargetAtTime(freq, now, 0.04);
    n.oscB.frequency.setTargetAtTime(freq * 1.505, now, 0.04);
    n.engineFilter.frequency.setTargetAtTime(420 + throttle * 1500 + (rpm / 8000) * 700, now, 0.06);
    n.engineBus.gain.setTargetAtTime(0.09 + throttle * 0.1 + Math.min(0.05, speed / 1400), now, 0.08);

    n.windGain.gain.setTargetAtTime(Math.min(0.16, (speed / 75) * 0.16), now, 0.15);
    n.tireGain.gain.setTargetAtTime(drifting ? 0.1 : 0, now, 0.08);
    n.rumbleGain.gain.setTargetAtTime(offTrack && speed > 3 ? 0.09 : 0, now, 0.1);
  }

  _blip(freq, duration, type = "square", gain = 0.2) {
    if (!this.started || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  beep(final = false) {
    this._blip(final ? 990 : 620, final ? 0.45 : 0.16, "square", 0.22);
  }

  shift() {
    this._blip(180, 0.05, "square", 0.08);
  }

  crash(intensity = 0.5) {
    if (!this.started || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.nodes.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 900 + Math.random() * 700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35 * intensity + 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.34);

    const thump = ctx.createOscillator();
    thump.type = "sine";
    thump.frequency.setValueAtTime(120, t);
    thump.frequency.exponentialRampToValueAtTime(40, t + 0.25);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.28 * intensity, t);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    thump.connect(tg).connect(this.master);
    thump.start(t);
    thump.stop(t + 0.32);
  }

  nitroBurst() {
    if (!this.started || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.nodes.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.75);
  }

  finish() {
    if (!this.started || !this.ctx) return;
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this._blip(f, 0.4, "triangle", 0.22), i * 130);
    });
  }

  dispose() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
    try {
      const n = this.nodes;
      n.oscA?.stop();
      n.oscB?.stop();
      this.ctx?.close();
    } catch {
      /* zaten kapalı */
    }
    this.ctx = null;
    this.started = false;
    this.nodes = {};
  }
}