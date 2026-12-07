import { useEffect } from 'react';

export type InputKey = 'left' | 'right' | 'up' | 'down' | 'space' | 'shift';

const KEY_CODES: Record<InputKey, string[]> = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  space: ['Space'],
  shift: ['ShiftLeft', 'ShiftRight'],
};

export class InputStore {
  public keys = new Set<string>();
  public touch: Record<string, boolean> = {};
  private touchSteer = 0;

  public is(key: InputKey): boolean {
    if (this.touch[key]) return true;
    return KEY_CODES[key].some((code) => this.keys.has(code));
  }

  public clearKeys(): void {
    this.keys.clear();
    this.touch = {};
    this.touchSteer = 0;
  }

  public setTouch(key: InputKey, value: boolean) {
    this.touch[key] = value;
  }

  public setTouchSteer(value: number): void {
    this.touchSteer = Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
  }

  public get steer(): number {
    const keyboard = Number(this.keys.has('ArrowRight') || this.keys.has('KeyD'))
      - Number(this.keys.has('ArrowLeft') || this.keys.has('KeyA'));
    const buttons = Number(this.touch.right === true) - Number(this.touch.left === true);
    return Math.max(-1, Math.min(1, keyboard + buttons + this.touchSteer));
  }

  public get throttle(): number {
    let v = 0;
    if (this.is('up')) v += 1;
    if (this.is('down')) v -= 1;
    return v;
  }

  public get handbrake(): boolean {
    return this.is('space');
  }

  public get nitro(): boolean {
    return this.is('shift');
  }
}

export const input = new InputStore();

export function useInputListeners() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => input.keys.add(e.code);
    const onKeyUp = (e: KeyboardEvent) => input.keys.delete(e.code);
    const onBlur = () => input.clearKeys();
    const onVisibilityChange = () => {
      if (document.hidden) input.clearKeys();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);
}
