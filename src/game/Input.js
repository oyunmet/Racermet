import { damp } from "./utils";

export default class Input {
  constructor(element, { onCamera, onPause } = {}) {
    this.element = element;
    this.keys = new Set();
    this.touch = { throttle: 0, brake: 0, left: 0, right: 0, handbrake: false, nitro: false };
    this.steer = 0;
    this.onCamera = onCamera;
    this.onPause = onPause;

    this._down = (event) => this._onKey(event, true);
    this._up = (event) => this._onKey(event, false);
    this._blur = () => this.reset();
    this._noScroll = (event) => {
      if (event.target === element) event.preventDefault();
    };

    window.addEventListener("keydown", this._down);
    window.addEventListener("keyup", this._up);
    window.addEventListener("blur", this._blur);
    if (element) {
      element.addEventListener("touchstart", this._noScroll, { passive: false });
      element.addEventListener("touchmove", this._noScroll, { passive: false });
    }
  }

  _onKey(event, down) {
    const code = event.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      event.preventDefault();
    }
    // Key-up must always clear a previously held key, even if focus moved to a form control.
    if (!down) {
      this.keys.delete(code);
      return;
    }
    const tag = event.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || event.target?.isContentEditable) return;
    if (event.repeat) return;
    if (code === "KeyC") {
      this.onCamera?.();
      return;
    }
    if (code === "Escape") {
      this.onPause?.();
      return;
    }
    this.keys.add(code);
  }

  setTouch(key, value) {
    if (key in this.touch) this.touch[key] = value;
  }

  reset() {
    this.keys.clear();
    Object.keys(this.touch).forEach((key) => {
      this.touch[key] = typeof this.touch[key] === "boolean" ? false : 0;
    });
    this.steer = 0;
  }

  update(dt) {
    const left = this.keys.has("KeyA") || this.keys.has("ArrowLeft") ? 1 : this.touch.left;
    const right = this.keys.has("KeyD") || this.keys.has("ArrowRight") ? 1 : this.touch.right;
    const target = (right ? 1 : 0) - (left ? 1 : 0);
    this.steer = damp(this.steer, target, 12, dt);
  }

  get state() {
    const k = this.keys;
    return {
      throttle: k.has("KeyW") || k.has("ArrowUp") ? 1 : this.touch.throttle,
      brake: k.has("KeyS") || k.has("ArrowDown") ? 1 : this.touch.brake,
      steer: this.steer,
      handbrake: k.has("Space") || this.touch.handbrake,
      nitro: k.has("ShiftLeft") || k.has("ShiftRight") || this.touch.nitro,
    };
  }

  dispose() {
    window.removeEventListener("keydown", this._down);
    window.removeEventListener("keyup", this._up);
    window.removeEventListener("blur", this._blur);
    if (this.element) {
      this.element.removeEventListener("touchstart", this._noScroll);
      this.element.removeEventListener("touchmove", this._noScroll);
    }
    this.reset();
  }
}