import { CONFIG } from './config'
import type { Controls } from './controls'

export class Vehicle {
  x = 0
  y = 0.5
  z = 0
  rotation = 0
  speed = 0

  update(dt: number, input: Controls) {
    const { maxSpeed, acceleration, brakeDeceleration, turnSpeed, driftTurnSpeed } = CONFIG.vehicle

    if (input.throttle) {
      this.speed += acceleration * dt
    } else if (input.brake) {
      this.speed -= brakeDeceleration * dt
    } else {
      this.speed *= 1 - 2 * dt
    }

    if (input.handbrake) {
      this.speed *= 1 - 5 * dt
    }

    this.speed = Math.max(-maxSpeed * 0.4, Math.min(maxSpeed, this.speed))

    const speedRatio = Math.abs(this.speed) / maxSpeed
    const turn = input.handbrake ? driftTurnSpeed : turnSpeed
    const turnFactor = turn * (1 - speedRatio * 0.85) * dt

    this.rotation += input.steer * turnFactor * Math.sign(this.speed || 1)

    const move = this.speed * dt
    this.x += Math.sin(this.rotation) * move
    this.z += Math.cos(this.rotation) * move
  }
}
