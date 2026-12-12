import { radius } from './ring.ts'
import { smooth } from './valley.ts'
export const g0 = 9.81
export const spin = Math.sqrt(g0 / radius)
// x is arc length measured on the wall, including at altitude.
export const weight = (height: number, east = 0) =>
  ((radius - height) * (spin + east / radius) ** 2) / g0

// Ballistic motion is a straight line in the inertial frame. Resolve it in
// rotating polar coordinates after each step. No fictitious-force integrator
// is needed, even at the summit where a metre spans a much larger angle.
export class Ballistic {
  radial: number
  tangential: number
  r: number
  constructor(h: number, east: number, up: number) {
    this.r = radius - h
    this.radial = -up
    this.tangential = (spin + east / radius) * this.r
  }
  step(dt: number) {
    const a = this.r + this.radial * dt,
      b = this.tangential * dt
    const distance = Math.hypot(a, b)
    const angle = Math.atan2(b, a)
    this.radial = (a * this.radial + b * this.tangential) / distance
    this.tangential *= this.r / distance
    this.r = distance
    return { dx: (angle - spin * dt) * radius, height: radius - distance }
  }
}

// A guided ascent followed by a small free-flight area beside the lamp.
// The wall rotates below the visitor, whose lateral motion has inertia.
export class AxisTrip {
  progress = 0
  returning = false
  side = 2.7
  rise = -2.55
  along = 0
  rotation = 0
  private vx = 0
  private vy = 0
  private vz = 0
  private turn = 0
  get mix() {
    return smooth(this.progress)
  }
  step(dt: number, yaw: number, pitch: number, forward: number, right: number, lift: number) {
    if (this.returning) {
      this.progress = Math.max(0, this.progress - dt / 7)
      this.rotation = this.turn * this.mix
      return
    }
    this.progress = Math.min(1, this.progress + dt / 8)
    if (this.progress < 1) return
    this.rotation -= dt * spin
    const drag = Math.exp(-dt * 0.44)
    const drive = dt * 2.4
    this.vx =
      this.vx * drag + drive * (Math.sin(yaw) * Math.cos(pitch) * forward + Math.cos(yaw) * right)
    this.vy = this.vy * drag + drive * (lift + Math.sin(pitch) * forward)
    this.vz =
      this.vz * drag + drive * (-Math.cos(yaw) * Math.cos(pitch) * forward + Math.sin(yaw) * right)
    this.side = Math.min(7, Math.max(-7, this.side + this.vx * dt))
    this.rise = Math.min(0.72, Math.max(-6, this.rise + this.vy * dt))
    this.along = Math.min(6, Math.max(-17, this.along + this.vz * dt))
  }
  descend() {
    if (this.returning) return
    this.returning = true
    this.turn = Math.atan2(Math.sin(this.rotation), Math.cos(this.rotation))
  }
}
