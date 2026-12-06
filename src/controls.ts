export type Controls = {
  steer: number
  throttle: number
  brake: number
  handbrake: boolean
  nitro: boolean
}

const keys = new Set<string>()

export function initControls() {
  window.addEventListener('keydown', (e) => keys.add(e.code))
  window.addEventListener('keyup', (e) => keys.delete(e.code))
}

export function getControls(): Controls {
  const steer =
    (keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0) +
    (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)

  return {
    steer: Math.max(-1, Math.min(1, steer)),
    throttle: keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0,
    brake: keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0,
    handbrake: keys.has('Space'),
    nitro: keys.has('ShiftLeft') || keys.has('ShiftRight'),
  }
}
