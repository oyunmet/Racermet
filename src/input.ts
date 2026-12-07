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

  public is(key: InputKey): boolean {
    if (this.touch[key]) return true;
    return KEY_CODES[key].some((code) => this.keys.has(code));
  }

  public clearKeys(): void {
    this.keys.clear();
    this.touch = {};
  }

  public setTouch(key: InputKey, value: boolean) {
    this.touch[key] = value;
  }

  public get steer(): number {
    let v = 0;
    if (this.is('left')) v -= 1;
    if (this.is('right')) v += 1;
    return v;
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
