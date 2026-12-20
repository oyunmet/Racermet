export default class AudioEngine {
  constructor(settings = {}) {
    this.settings = { volume: 0.7, musicVolume: 0.42, sfxVolume: 0.8, muted: false, ...settings };
    this.ctx = null;
    this.started = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicNext = 0;
    this.nodes = {};
    this._lastGear = 1;
    this._lastNitro = false;
    this._lastThrottle = 0;
    this._lastState = "menu";
    this._hidden = false;
  }

  async start() {
    if (this.started) {
      if (this.ctx?.state === "suspended" && !this._hidden) await this.ctx.resume();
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
    this.sfxBus = ctx.createGain();
    this.musicBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.musicBus.connect(this.master);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 22;
    comp.ratio.value = 3;
    comp.attack.value = 0.006;
    comp.release.value = 0.22;
    this.master.connect(comp).connect(ctx.destination);
    this._applyGains();

    const engineBus = ctx.createGain();
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 1250;
    engineFilter.Q.value = 0.85;
    const engineSaturation = ctx.createWaveShaper();
    engineSaturation.curve = this._softClipCurve(256);
    engineSaturation.oversample = "2x";
    engineBus.connect(engineSaturation).connect(engineFilter).connect(this.sfxBus);

    const makeOsc = (type, gainValue, detune = 0) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = 45;
      osc.detune.value = detune;
      const gain = ctx.createGain();
      gain.gain.value = gainValue;
      osc.connect(gain).connect(engineBus);
      osc.start();
      return { osc, gain };
    };
    const fundamental = makeOsc("sawtooth", 0.24);
    const second = makeOsc("triangle", 0.16, 4);
    const third = makeOsc("sine", 0.22, -3);
    const high = makeOsc("sawtooth", 0.055, 7);

    const noise = this._noiseBuffer(2);
    const makeNoiseLayer = (type, freq, q, gainValue = 0) => {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = gainValue;
      src.connect(filter).connect(gain).connect(this.sfxBus);
      src.start();
      return { src, filter, gain };
    };
    const exhaust = makeNoiseLayer("lowpass", 260, 0.7);
    const wind = makeNoiseLayer("highpass", 520, 0.55);
    const tire = makeNoiseLayer("bandpass", 1850, 1.1);
    const road = makeNoiseLayer("lowpass", 190, 0.6);
    const scrape = makeNoiseLayer("bandpass", 1250, 2.2);

    const rivals = [0, 1].map(() => {
      const input = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 720;
      const pan = ctx.createStereoPanner();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = 65;
      osc.connect(input);
      input.connect(filter).connect(pan).connect(gain).connect(this.sfxBus);
      osc.start();
      return { osc, input, filter, pan, gain };
    });

    const musicGain = ctx.createGain();
    musicGain.connect(this.musicBus);
    this.nodes = {
      engineBus, engineFilter, fundamental, second, third, high, exhaust,
      wind, tire, road, scrape, musicGain, noise, rivals,
    };
    this.started = true;
    this._starting = null;
    this._startMusic();
    if (ctx.state === "suspended" && !this._hidden) await ctx.resume();
  }

  _softClipCurve(size) {
    const curve = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      const x = (i * 2) / (size - 1) - 1;
      curve[i] = Math.tanh(x * 1.7);
    }
    return curve;
  }

  _noiseBuffer(seconds) {
    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * seconds), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last * 2.2;
    }
    return buffer;
  }

  _applyGains() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const muted = this.settings.muted;
    const master = muted ? 0 : Math.max(0, Math.min(1, this.settings.volume ?? 0.7));
    this.master.gain.setTargetAtTime(master, now, 0.06);
    this.sfxBus.gain.setTargetAtTime(muted ? 0 : Math.max(0, Math.min(1, this.settings.sfxVolume ?? 0.8)), now, 0.06);
    this.musicBus.gain.setTargetAtTime(muted ? 0 : Math.max(0, Math.min(1, this.settings.musicVolume ?? 0.42)), now, 0.06);
  }

  _startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.musicNext = this.ctx.currentTime + 0.12;
    this.musicTimer = setInterval(() => this._scheduleMusic(), 120);
  }

  _scheduleMusic() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || this._hidden) return;
    const menuPattern = [0, 7, 12, 15, 10, 7, 3, 10];
    const racePattern = [0, 7, 12, 10, 15, 12, 7, 3];
    const pattern = this._lastState === "racing" ? racePattern : menuPattern;
    const bass = [0, 0, -5, -5, -2, -2, -7, -7];
    while (this.musicNext < ctx.currentTime + 0.42) {
      const step = this.musicStep % 8;
      const t = this.musicNext;
      const accent = this._lastState === "racing" ? 1 : 0.62;
      const bassOsc = ctx.createOscillator();
      bassOsc.type = "sine";
      bassOsc.frequency.value = 55 * Math.pow(2, bass[step] / 12);
      const bassGain = ctx.createGain();
      bassGain.gain.setValueAtTime(0.0001, t);
      bassGain.gain.exponentialRampToValueAtTime(0.28 * accent, t + 0.035);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      bassOsc.connect(bassGain).connect(this.nodes.musicGain);
      bassOsc.start(t); bassOsc.stop(t + 0.3);

      const arp = ctx.createOscillator();
      arp.type = "triangle";
      arp.frequency.value = 220 * Math.pow(2, pattern[step] / 12);
      const arpFilter = ctx.createBiquadFilter();
      arpFilter.type = "lowpass";
      arpFilter.frequency.value = this._lastState === "racing" ? 1800 : 1050;
      const arpGain = ctx.createGain();
      arpGain.gain.setValueAtTime(0.0001, t);
      arpGain.gain.exponentialRampToValueAtTime(0.105 * accent, t + 0.015);
      arpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      arp.connect(arpFilter).connect(arpGain).connect(this.nodes.musicGain);
      arp.start(t); arp.stop(t + 0.22);

      if (step % 2 === 0 && this._lastState === "racing") {
        const kick = ctx.createOscillator();
        kick.type = "sine";
        kick.frequency.setValueAtTime(135, t);
        kick.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        const kg = ctx.createGain();
        kg.gain.setValueAtTime(0.25, t);
        kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        kick.connect(kg).connect(this.nodes.musicGain);
        kick.start(t); kick.stop(t + 0.22);
      }
      this.musicStep++;
      this.musicNext += 0.28;
    }
  }

  setSettings(patch = {}) {
    Object.assign(this.settings, patch);
    if (patch.volume !== undefined && patch.sfxVolume === undefined) this.settings.sfxVolume = patch.volume;
    this._applyGains();
  }

  setPaused(paused) {
    this._paused = !!paused;
    if (!this.ctx) return;
    if (this._paused || this._hidden) this.ctx.suspend().catch(() => {});
    else this.ctx.resume().catch(() => {});
  }

  setHidden(hidden) {
    this._hidden = !!hidden;
    if (!this.ctx) return;
    if (this._hidden) this.ctx.suspend().catch(() => {});
    else if (!this._paused) this.ctx.resume().catch(() => {});
  }

  update(dt, state = {}) {
    if (!this.started || !this.ctx || this.ctx.state !== "running") return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const {
      rpm = 900, gear = 1, throttle = 0, speed = 0, drifting = false,
      offTrack = false, nitro = false, braking = false, gameState = "racing",
      rivals = [],
    } = state;
    const n = this.nodes;
    this._lastState = gameState;
    const normalizedRpm = Math.max(850, Math.min(8500, rpm));
    const baseHz = 27 + normalizedRpm / 8000 * 112;
    const load = Math.max(0, Math.min(1, throttle));
    const rpmRatio = normalizedRpm / 8500;
    n.fundamental.osc.frequency.setTargetAtTime(baseHz, now, 0.035);
    n.second.osc.frequency.setTargetAtTime(baseHz * 2.01, now, 0.045);
    n.third.osc.frequency.setTargetAtTime(baseHz * 0.5, now, 0.055);
    n.high.osc.frequency.setTargetAtTime(baseHz * 3.02, now, 0.04);
    n.engineFilter.frequency.setTargetAtTime(420 + load * 1250 + rpmRatio * 850, now, 0.08);
    n.engineBus.gain.setTargetAtTime(0.28 + load * 0.16 + rpmRatio * 0.08, now, 0.09);
    n.fundamental.gain.gain.setTargetAtTime(0.21 + load * 0.07, now, 0.08);
    n.second.gain.gain.setTargetAtTime(0.12 + load * 0.06, now, 0.08);
    n.third.gain.gain.setTargetAtTime(0.17 + (braking ? 0.035 : 0), now, 0.08);
    n.high.gain.gain.setTargetAtTime(0.025 + rpmRatio * 0.045, now, 0.08);
    n.exhaust.filter.frequency.setTargetAtTime(160 + rpmRatio * 430, now, 0.12);
    n.exhaust.gain.gain.setTargetAtTime((load > 0.08 ? load * 0.052 : rpmRatio * 0.025), now, 0.1);
    n.wind.filter.frequency.setTargetAtTime(380 + speed * 24, now, 0.16);
    n.wind.gain.gain.setTargetAtTime(Math.min(0.2, speed / 75 * 0.19), now, 0.14);
    n.tire.gain.gain.setTargetAtTime(drifting ? 0.105 : 0, now, 0.07);
    n.road.gain.gain.setTargetAtTime(offTrack && speed > 3 ? 0.085 : 0, now, 0.1);
    n.scrape.gain.gain.setTargetAtTime(offTrack && speed > 8 ? 0.055 : 0, now, 0.12);

    if (gear !== this._lastGear && speed > 3) {
      this.shift(gear < this._lastGear);
      this._lastGear = gear;
    }
    if (nitro && !this._lastNitro) this.nitroBurst();
    this._lastNitro = nitro;
    if (Math.abs(load - this._lastThrottle) > 0.62 && speed > 8) this._blip(105 + rpmRatio * 85, 0.075, "sawtooth", 0.045);
    if (rpmRatio > 0.96 && load > 0.8 && !this._limiter) {
      this._limiter = true;
      this._blip(125, 0.055, "square", 0.07);
    } else if (rpmRatio < 0.9) this._limiter = false;
    this._lastThrottle = load;

    n.rivals.forEach((voice, i) => {
      const rival = rivals[i];
      const amount = rival ? Math.max(0, 1 - rival.distance / 95) : 0;
      voice.gain.gain.setTargetAtTime(amount * 0.075, now, 0.22);
      if (rival) {
        voice.osc.frequency.setTargetAtTime(48 + Math.max(0, rival.speed || 0) * 1.8, now, 0.18);
        voice.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, rival.pan || 0)), now, 0.18);
        voice.filter.frequency.setTargetAtTime(420 + amount * 900, now, 0.2);
      }
    });
  }

  _blip(freq, duration, type = "square", gain = 0.2) {
    if (!this.started || !this.ctx || this.ctx.state !== "running") return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(this.sfxBus);
    osc.start(t); osc.stop(t + duration + 0.02);
  }

  beep(final = false) { this._blip(final ? 990 : 620, final ? 0.42 : 0.15, "sine", 0.16); }

  shift(down = false) {
    if (!this.started || !this.ctx || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(down ? 230 : 145, t);
    osc.frequency.exponentialRampToValueAtTime(down ? 85 : 95, t + 0.11);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(gain).connect(this.sfxBus);
    osc.start(t); osc.stop(t + 0.15);
  }

  crash(intensity = 0.5) {
    if (!this.started || !this.ctx || this.ctx.state !== "running") return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.nodes.noise;
    const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = 850;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25 * Math.max(0.2, intensity), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    src.connect(filter).connect(g).connect(this.sfxBus);
    src.start(t); src.stop(t + 0.36);
    const thump = ctx.createOscillator(), tg = ctx.createGain();
    thump.type = "sine"; thump.frequency.setValueAtTime(105, t);
    thump.frequency.exponentialRampToValueAtTime(34, t + 0.24);
    tg.gain.setValueAtTime(0.18 * intensity, t);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    thump.connect(tg).connect(this.sfxBus); thump.start(t); thump.stop(t + 0.3);
  }

  nitroBurst() {
    if (!this.started || !this.ctx || this.ctx.state !== "running") return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.nodes.noise;
    const filter = ctx.createBiquadFilter(); filter.type = "highpass"; filter.frequency.value = 950;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.15, t + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
    src.connect(filter).connect(gain).connect(this.sfxBus);
    src.start(t); src.stop(t + 0.65);
  }

  gold() { this._blip(1320, 0.12, "sine", 0.14); setTimeout(() => this._blip(1760, 0.1, "sine", 0.1), 65); }
  nearPass() { this._blip(420, 0.16, "triangle", 0.12); }
  wallScrape() { if (this.nodes.scrape) this.nodes.scrape.gain.gain.setTargetAtTime(0.12, this.ctx.currentTime, 0.04); }

  finish() {
    if (!this.started || !this.ctx || this.ctx.state !== "running") return;
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._blip(f, 0.34, "sine", 0.16), i * 125));
  }

  dispose() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
    try {
      this.nodes.fundamental?.osc.stop();
      this.nodes.second?.osc.stop();
      this.nodes.third?.osc.stop();
      this.nodes.high?.osc.stop();
      this.nodes.rivals?.forEach((v) => v.osc.stop());
      [this.nodes.wind, this.nodes.tire, this.nodes.road, this.nodes.exhaust, this.nodes.scrape].forEach((v) => v?.src.stop());
      this.ctx?.close();
    } catch { /* AudioContext zaten kapanmış olabilir */ }
    this.ctx = null;
    this.started = false;
    this.nodes = {};
  }
}