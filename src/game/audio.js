// Basit sentez motoru sesi — dosya gerektirmez, WebAudio ile üretilir.
export function createEngineAudio() {
  let ctx = null;
  let osc = null;
  let sub = null;
  let gain = null;
  let filter = null;
  let noiseSrc = null;
  let noiseGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;

    gain = ctx.createGain();
    gain.gain.value = 0;

    osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 70;

    sub = ctx.createOscillator();
    sub.type = "square";
    sub.frequency.value = 35;

    const subGain = ctx.createGain();
    subGain.gain.value = 0.35;

    osc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    sub.start();

    // rüzgâr gürültüsü
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
    noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    noiseSrc.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = "bandpass";
    nf.frequency.value = 1100;
    nf.Q.value = 0.6;
    noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noiseSrc.connect(nf);
    nf.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start();

    started = true;
    return true;
  }

  return {
    start() {
      if (!ensure()) return;
      if (ctx.state === "suspended") ctx.resume();
      gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.4);
    },
    setSpeed(ratio, nitro) {
      if (!started || muted) return;
      const r = Math.max(0, Math.min(1.2, ratio));
      const f = 62 + r * 190 + (nitro ? 60 : 0);
      osc.frequency.setTargetAtTime(f, ctx.currentTime, 0.08);
      sub.frequency.setTargetAtTime(f * 0.5, ctx.currentTime, 0.08);
      filter.frequency.setTargetAtTime(620 + r * 2100, ctx.currentTime, 0.1);
      noiseGain.gain.setTargetAtTime(0.012 + r * 0.05, ctx.currentTime, 0.15);
      gain.gain.setTargetAtTime(muted ? 0 : 0.07, ctx.currentTime, 0.2);
    },
    hit(strength = 1) {
      if (!started || muted) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "square";
      o.frequency.setValueAtTime(180 * strength, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.28);
      g.gain.setValueAtTime(0.16 * strength, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.34);
    },
    jump() {
      if (!started || muted) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(320, t);
      o.frequency.exponentialRampToValueAtTime(720, t + 0.22);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.28);
    },
    pickup() {
      if (!started || muted) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(880, t);
      o.frequency.setValueAtTime(1320, t + 0.06);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.22);
    },
    setMuted(v) {
      muted = v;
      if (gain) gain.gain.setTargetAtTime(v ? 0 : 0.07, ctx.currentTime, 0.1);
      if (noiseGain) noiseGain.gain.setTargetAtTime(v ? 0 : 0.03, ctx.currentTime, 0.1);
    },
    stop() {
      try {
        if (osc) osc.stop();
        if (sub) sub.stop();
        if (noiseSrc) noiseSrc.stop();
        if (ctx) ctx.close();
      } catch {
        /* yok say */
      }
      ctx = null;
      started = false;
    },
  };
}