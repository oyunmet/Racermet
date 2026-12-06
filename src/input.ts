import { useEffect } from 'react';

type InputKey = 'left' | 'right' | 'up' | 'down' | 'space' | 'shift';

export class InputStore {
  private keys = new Set<string>();
  public touch: Record<string, boolean> = {};

  public is(key: InputKey): boolean {
    if (this.touch[key]) return true;
    switch (key) {
      case 'left': return this.keys.has('arrowleft') || this.keys.has('a');
      case 'right': return this.keys.has('arrowright') || this.keys.has('d');
      case 'up': return this.keys.has('arrowup') || this.keys.has('w');
      case 'down': return this.keys.has('arrowdown') || this.keys.has('s');
      case 'space': return this.keys.has(' ');
      case 'shift': return this.keys.has('shift');
    }
    return false;
  }

  public setTouch(key: string, value: boolean) {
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
    const onKeyDown = (e: KeyboardEvent) => input.keys.add(e.key.toLowerCase());
    const onKeyUp = (e: KeyboardEvent) => input.keys.delete(e.key.toLowerCase());

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);
}
