export class RaceAudio {
  private context: AudioContext | null = null;
  private engine: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private tire: OscillatorNode | null = null;
  private tireGain: GainNode | null = null;
  private enabled = true;

  public async start(): Promise<void> {
    if (typeof window === 'undefined' || !window.AudioContext) return;
    if (!this.context) {
      this.context = new window.AudioContext();
      this.engine = this.context.createOscillator();
      this.engine.type = 'sawtooth';
      this.engineGain = this.context.createGain();
      this.engineGain.gain.value = 0.0001;
      this.engine.connect(this.engineGain).connect(this.context.destination);
      this.engine.start();

      this.tire = this.context.createOscillator();
      this.tire.type = 'triangle';
      this.tire.frequency.value = 420;
      this.tireGain = this.context.createGain();
      this.tireGain.gain.value = 0.0001;
      this.tire.connect(this.tireGain).connect(this.context.destination);
      this.tire.start();
    }
    if (this.context.state === 'suspended') await this.context.resume();
  }

  public update(speed: number, nitro: boolean, drifting: boolean, enabled: boolean): void {
    if (!this.context || !this.engine || !this.engineGain || !this.tire || !this.tireGain) return;
    this.enabled = enabled;
    const time = this.context.currentTime;
    const safeSpeed = Number.isFinite(speed) ? Math.max(0, Math.abs(speed)) : 0;
    const enginePitch = 52 + safeSpeed * 1.65 + (nitro ? 45 : 0);
    const engineVolume = enabled ? Math.min(0.1, 0.012 + safeSpeed / 1500) : 0.0001;
    const tireVolume = enabled && drifting && safeSpeed > 12 ? Math.min(0.07, safeSpeed / 1100) : 0.0001;
    this.engine.frequency.setTargetAtTime(enginePitch, time, 0.08);
    this.engineGain.gain.setTargetAtTime(engineVolume, time, 0.08);
    this.tireGain.gain.setTargetAtTime(tireVolume, time, 0.05);
  }

  public stop(): void {
    this.update(0, false, false, false);
  }

  public impact(): void {
    if (!this.context || !this.enabled) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(150, now);
    oscillator.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  }
}

export const raceAudio = new RaceAudio();