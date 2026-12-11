// Kare hızına göre çözünürlüğü kendiliğinden ayarlar (mobil ısınmasını önler).

export default class AdaptiveRes {
  constructor(renderer, { min = 0.62, max = 1, target = 56 } = {}) {
    this.renderer = renderer;
    this.min = min;
    this.max = max;
    this.target = target;
    this.factor = 1;
    this.base = 1;
    this.acc = 0;
    this.frames = 0;
    this.cooldown = 0;
  }

  setBase(base) {
    this.base = base;
    this.apply();
  }

  apply() {
    if (!this.renderer) return;
    this.renderer.setPixelRatio(Math.max(0.5, this.base * this.factor));
  }

  update(dt) {
    this.acc += dt;
    this.frames += 1;
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.acc < 1.5) return;

    const fps = this.frames / this.acc;
    this.acc = 0;
    this.frames = 0;
    if (this.cooldown > 0) return;

    if (fps < this.target - 12 && this.factor > this.min) {
      this.factor = Math.max(this.min, this.factor - 0.12);
      this.apply();
      this.cooldown = 2;
    } else if (fps > this.target + 4 && this.factor < this.max) {
      this.factor = Math.min(this.max, this.factor + 0.08);
      this.apply();
      this.cooldown = 3;
    }
  }
}