export default class AudioEngine {
  constructor(settings = {}) {
    this.settings = { volume: 0.7, musicVolume: 0.58, sfxVolume: 0.8, muted: false, ...settings };
    this.ctx = null;
    this.started = false;
    this.musicTimer = null;
    this.pendingTimers = new Set();
    this.musicStep = 0;
    this.musicNext = 0;
    this.musicTrackIndex = 0;
    this.musicBars = 0;
    this.musicTrackName = "Apex Overdrive";
    this._pendingTrackIndex = null;
    this._shuffleBag = [];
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
    const rain = makeNoiseLayer("highpass", 2350, 0.55);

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
      wind, tire, road, scrape, rain, musicGain, noise, rivals,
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
    this.musicTimer = setInterval(() => this._scheduleMusic(), 80);
  }

  _musicTracks() {
    return [
      { name: "Apex Overdrive", style: "Hard Rock", bpm: 148, root: 82.41, riff: [0, 0, 7, 0, 10, 7, 3, 7, 0, 0, 12, 10, 7, 3, 5, 7], chords: [0, 3, 5, 7] },
      { name: "Redline Riot", style: "Punk Rock", bpm: 176, root: 73.42, riff: [0, 7, 10, 7, 0, 7, 12, 10, 5, 5, 12, 10, 7, 3, 5, 7], chords: [0, 5, 7, 3] },
      { name: "Full Throttle", style: "Metal Drive", bpm: 158, root: 65.41, riff: [0, 0, 3, 0, 7, 0, 10, 7, 0, 0, 5, 3, 7, 10, 7, 3], chords: [0, 3, 7, 5] },
      { name: "Victory Lane", style: "Arena Rock", bpm: 140, root: 87.31, riff: [0, 7, 12, 7, 10, 7, 5, 7, 0, 7, 14, 12, 10, 7, 5, 3], chords: [0, 7, 5, 3] },
    ];
  }

  _playRockGuitar(frequency, time, duration, accent) {
    const ctx = this.ctx;
    const voice = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const drive = ctx.createWaveShaper();
    if (!this._rockDriveCurve) {
      this._rockDriveCurve = new Float32Array(256);
      for (let i = 0; i < this._rockDriveCurve.length; i++) {
        const x = (i * 2) / (this._rockDriveCurve.length - 1) - 1;
        this._rockDriveCurve[i] = Math.tanh(x * 3.8);
      }
    }
    drive.curve = this._rockDriveCurve;
    drive.oversample = "2x";
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, time);
    filter.Q.value = 0.8;
    voice.gain.setValueAtTime(0.0001, time);
    voice.gain.exponentialRampToValueAtTime(0.17 * accent, time + 0.012);
    voice.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    drive.connect(filter).connect(voice).connect(this.nodes.musicGain);
    [1, 1.006].forEach((detune) => {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(frequency * detune, time);
      osc.connect(drive);
      osc.start(time);
      osc.stop(time + duration + 0.025);
    });
  }

  _playRockDrum(kind, time, accent) {
    const ctx = this.ctx;
    if (kind === "kick") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);
      gain.gain.setValueAtTime(0.32 * accent, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.19);
      osc.connect(gain).connect(this.nodes.musicGain);
      osc.start(time); osc.stop(time + 0.2);
      return;
    }
    const source = ctx.createBufferSource();
    source.buffer = this.nodes.noise;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    if (kind === "snare") {
      filter.type = "bandpass";
      filter.frequency.value = 1850;
      filter.Q.value = 0.7;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.19 * accent, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
      source.connect(filter).connect(gain).connect(this.nodes.musicGain);
      source.start(time); source.stop(time + 0.14);
      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(190, time);
      body.frequency.exponentialRampToValueAtTime(95, time + 0.08);
      bodyGain.gain.setValueAtTime(0.12 * accent, time);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
      body.connect(bodyGain).connect(this.nodes.musicGain);
      body.start(time); body.stop(time + 0.1);
    } else if (kind === "crash") {
      filter.type = "highpass";
      filter.frequency.value = 5200;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.11 * accent, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.42);
      source.connect(filter).connect(gain).connect(this.nodes.musicGain);
      source.start(time); source.stop(time + 0.44);
    } else {
      filter.type = "highpass";
      filter.frequency.value = 7200;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.055 * accent, time + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
      source.connect(filter).connect(gain).connect(this.nodes.musicGain);
      source.start(time); source.stop(time + 0.05);
    }
  }

  _pickNextTrack() {
    const tracks = this._musicTracks();
    if (!this._shuffleBag.length) {
      this._shuffleBag = tracks.map((_, index) => index).filter((index) => index !== this.musicTrackIndex);
      for (let i = this._shuffleBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this._shuffleBag[i], this._shuffleBag[j]] = [this._shuffleBag[j], this._shuffleBag[i]];
      }
    }
    return this._shuffleBag.pop() ?? (this.musicTrackIndex + 1) % tracks.length;
  }

  _advanceMusicTrack() {
    const tracks = this._musicTracks();
    this.musicTrackIndex = this._pendingTrackIndex ?? this._pickNextTrack();
    this._pendingTrackIndex = null;
    this.musicTrackName = tracks[this.musicTrackIndex].name;
    this.musicTrackStyle = tracks[this.musicTrackIndex].style;
    this.musicBars = 0;
  }

  nextTrack() {
    if (!this.started) return;
    this._pendingTrackIndex = this._pickNextTrack();
  }

  getMusicInfo() {
    const tracks = this._musicTracks();
    const track = tracks[this.musicTrackIndex] || tracks[0];
    return { name: this.musicTrackName || track.name, style: track.style, index: this.musicTrackIndex + 1, total: tracks.length };
  }

  _scheduleMusic() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || this._hidden || this._paused) return;
    const tracks = this._musicTracks();
    while (this.musicNext < ctx.currentTime + 0.32) {
      if (this.musicStep > 0 && this.musicStep % 16 === 0 && this._pendingTrackIndex !== null) {
        this._advanceMusicTrack();
      }
      const track = tracks[this.musicTrackIndex % tracks.length];
      const step = this.musicStep % 16;
      const time = this.musicNext;
      const racing = this._lastState === "racing";
      const accent = racing ? 1.12 : 0.76;
      const beat = 60 / track.bpm;
      const root = track.root;
      const riffNote = track.riff[step];
      const bassFrequency = root * Math.pow(2, riffNote / 12);
      const bass = ctx.createOscillator();
      const bassFilter = ctx.createBiquadFilter();
      const bassGain = ctx.createGain();
      bass.type = "sawtooth";
      bass.frequency.setValueAtTime(bassFrequency * 0.5, time);
      bassFilter.type = "lowpass";
      bassFilter.frequency.value = 520;
      bassGain.gain.setValueAtTime(0.0001, time);
      bassGain.gain.exponentialRampToValueAtTime(0.15 * accent, time + 0.008);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, time + beat * 0.82);
      bass.connect(bassFilter).connect(bassGain).connect(this.nodes.musicGain);
      bass.start(time); bass.stop(time + beat * 0.86);

      if ([0, 4, 8, 12].includes(step)) {
        const chordRoot = root * Math.pow(2, track.chords[Math.floor(step / 4)] / 12);
        this._playRockGuitar(chordRoot, time, beat * 0.78, accent);
        this._playRockGuitar(chordRoot * 1.5, time, beat * 0.78, accent * 0.86);
      } else if ([2, 6, 10, 14].includes(step)) {
        this._playRockGuitar(bassFrequency * 2, time, beat * 0.24, accent * 0.82);
      }

      if ([0, 3, 7, 8, 11, 14].includes(step)) this._playRockDrum("kick", time, accent);
      if (step === 4 || step === 12) this._playRockDrum("snare", time, accent);
      if (step === 0) this._playRockDrum("crash", time, accent);
      if (step % 2 === 0) this._playRockDrum("hat", time, accent);

      this.musicStep++;
      if (this.musicStep % 16 === 0) {
        this.musicBars++;
        if (this.musicBars >= 16) this._advanceMusicTrack();
      }
      this.musicNext += beat / 4;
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
      offTrack = false, rain = false, nitro = false, braking = false, gameState = "racing",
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
    n.rain.filter.frequency.setTargetAtTime(1850 + Math.min(speed, 90) * 9, now, 0.2);
    n.rain.gain.gain.setTargetAtTime(rain ? 0.028 + Math.min(speed, 90) * 0.00032 : 0, now, 0.28);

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

  _scheduleSfx(callback, delay) {
    if (!this.started) return;
    const timer = setTimeout(() => {
      this.pendingTimers.delete(timer);
      if (this.started) callback();
    }, delay);
    this.pendingTimers.add(timer);
  }

  gold() {
    this._blip(1320, 0.12, "sine", 0.14);
    this._scheduleSfx(() => this._blip(1760, 0.1, "sine", 0.1), 65);
  }
  nearPass() { this._blip(420, 0.16, "triangle", 0.12); }
  wallScrape() { if (this.nodes.scrape) this.nodes.scrape.gain.gain.setTargetAtTime(0.12, this.ctx.currentTime, 0.04); }

  finish() {
    if (!this.started || !this.ctx || this.ctx.state !== "running") return;
    [523, 659, 784, 1046].forEach((f, i) => {
      this._scheduleSfx(() => this._blip(f, 0.34, "sine", 0.16), i * 125);
    });
  }

  dispose() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.pendingTimers.forEach((timer) => clearTimeout(timer));
    this.pendingTimers.clear();
    try {
      this.nodes.fundamental?.osc.stop();
      this.nodes.second?.osc.stop();
      this.nodes.third?.osc.stop();
      this.nodes.high?.osc.stop();
      this.nodes.rivals?.forEach((v) => v.osc.stop());
      [this.nodes.wind, this.nodes.tire, this.nodes.road, this.nodes.exhaust, this.nodes.scrape, this.nodes.rain].forEach((v) => v?.src.stop());
      this.ctx?.close();
    } catch { /* AudioContext zaten kapanmış olabilir */ }
    this.ctx = null;
    this.started = false;
    this.nodes = {};
  }
}