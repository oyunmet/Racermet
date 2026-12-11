// Prosedürel motor sesi — harici ses dosyası gerektirmez (Web Audio).

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export default class RaceAudio {
  constructor(settings = {}) {
    this.settings = settings;
    this.muted = settings.sound === false;
    this.volume = typeof settings.sfx === "number" ? settings.sfx : 0.7;
    this.ctx = null;
    this.ready = false;
    this.nodes = null;
  }

  _noiseBuffer(ctx) {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  start() {
    if (this.ctx) {
      this.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume * 0.55;
      master.connect(ctx.destination);

      const engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 1200;
      lowpass.Q.value = 5;

      const osc1 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc1.frequency.value = 60;
      const osc2 = ctx.createOscillator();
      osc2.type = "square";
      osc2.frequency.value = 30;
      const sub = ctx.createGain();
      sub.gain.value = 0.45;

      osc1.connect(lowpass);
      osc2.connect(sub);
      sub.connect(lowpass);
      lowpass.connect(engineGain);
      engineGain.connect(master);
      osc1.start();
      osc2.start();

      const noiseBuf = this._noiseBuffer(ctx);
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "lowpass";
      windFilter.frequency.value = 760;
      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);

      const tireFilter = ctx.createBiquadFilter();
      tireFilter.type = "bandpass";
      tireFilter.frequency.value = 2100;
      tireFilter.Q.value = 2.4;
      const tireGain = ctx.createGain();
      tireGain.gain.value = 0;
      noise.connect(tireFilter);
      tireFilter.connect(tireGain);
      tireGain.connect(master);
      noise.start();

      this.ctx = ctx;
      this.master = master;
      this.noiseBuf = noiseBuf;
      this.nodes = { osc1, osc2, lowpass, engineGain, windGain, tireGain };
      this.ready = true;
      this.resume();
    } catch {
      this.ready = false;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) {
      this.master.gain.setTargetAtTime(muted ? 0 : this.volume * 0.55, this.ctx.currentTime, 0.05);
    }
  }

  update(state) {
    if (!this.ready || !this.ctx) return;
    const t = this.ctx.currentTime;
    const ratio = clamp(state.speed / Math.max(1, state.maxSpeed), 0, 1);
    const freq = 44 + state.rpm * 150 + ratio * 95;

    this.nodes.osc1.frequency.setTargetAtTime(freq, t, 0.06);
    this.nodes.osc2.frequency.setTargetAtTime(freq * 0.5, t, 0.06);
    this.nodes.lowpass.frequency.setTargetAtTime(
      700 + ratio * 2400 + (state.nitro ? 900 : 0),
      t,
      0.1
    );
    this.nodes.engineGain.gain.setTargetAtTime(
      0.055 + ratio * 0.085 + (state.throttle ? 0.05 : 0),
      t,
      0.12
    );
    this.nodes.windGain.gain.setTargetAtTime(ratio * 0.05, t, 0.2);
    this.nodes.tireGain.gain.setTargetAtTime(
      state.drifting || state.offTrack ? 0.085 : 0,
      t,
      0.08
    );
  }

  _burst(freq, peak, duration, q = 1.1) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.min(0.6, peak), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.master);
    src.start(t);
    src.stop(t + duration + 0.05);
  }

  impact(strength = 0.5) {
    this._burst(170, 0.14 + strength * 0.4, 0.34, 1.2);
  }

  land(force = 1) {
    this._burst(110, 0.1 + Math.min(0.25, force * 0.03), 0.22, 0.9);
  }

  dispose() {
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {
        /* zaten kapalı */
      }
    }
    this.ctx = null;
    this.ready = false;
  }
}