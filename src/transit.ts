import { circumference, radius } from './ring.ts'
import { ports, smooth } from './valley.ts'

// Straight platforms connect smoothly to the helical guideway. Use unwrapped
// arc length for the train and the track so a section can pass across the seam.
export const trackHeight = 60
export function railX(z: number) {
  let x = 108
  for (let j = 1; j < ports.length; j++) {
    const length = ports[j - 1].z - ports[j].z
    const n = Math.max(1, Math.round(length / 2400))
    const t = (ports[j - 1].z - z - 55) / (length - 110)
    x += circumference * n * smooth(t)
    if (t < 1) break
  }
  return x
}
export function bearing(z: number) {
  return Math.atan(((railX(z - 1) - railX(z + 1)) * 0.5 * (radius - trackHeight)) / radius)
}
export class Train {
  z: number
  direction: number
  destination: number
  speed = 0
  dwell = 0
  rate = 1
  constructor(at: number, direction = at === ports.length - 1 ? -1 : 1) {
    this.z = ports[at].z
    this.direction = at === 0 ? 1 : at === ports.length - 1 ? -1 : direction
    this.destination = at + this.direction
  }
  get heading() {
    return bearing(this.z) + (this.direction === 1 ? 0 : Math.PI)
  }
  get remaining() {
    return Math.abs(this.z - ports[this.destination].z)
  }
  depart() {
    if (!this.dwell) return
    this.dwell = 0
    if (this.destination === ports.length - 1 || this.destination === 0) this.direction *= -1
    this.destination += this.direction
  }
  advance(dt: number, fast: boolean) {
    if (this.dwell) {
      if (this.dwell <= dt) this.depart()
      else this.dwell -= dt
      return
    }
    for (let i = 0; i < this.rate; i++) {
      const cruise = fast ? 92 : 52
      const remaining = this.remaining
      this.speed = Math.min(cruise, this.speed + dt * 5.2, Math.sqrt(11 * remaining) + 0.3)
      if (remaining <= dt * this.speed) {
        this.z = ports[this.destination].z
        this.speed = 0
        this.dwell = 12
        return
      }
      this.z -= this.direction * this.speed * dt
    }
  }
}

const limit = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))
export const coreZ = -10
export function walkway(x: number, z: number) {
  return Math.abs(x) < 6.3 && z < 5.6 && z > -25.5 && Math.hypot(x, z - coreZ) > 2.95
}
// Local coordinates in a pressure gallery, with +Y outwards in space. The
// inspection pod clears the outer hatch before it starts to climb.
export class Expedition {
  port: number
  outside = false
  shutter = 0
  open = false
  x = 0
  y = 1.62
  z = 4
  private vx = 0
  private vy = 0
  private vz = 0
  lift = 0
  stride = 0
  constructor(port: number) {
    this.port = port
  }
  get console() {
    return Math.hypot(this.x, this.z - coreZ) < 5.6
  }
  get lock() {
    return this.z < -20
  }
  launch() {
    this.outside = true
    this.shutter = 1
    this.open = true
    this.x = 0
    this.y = 2.2
    this.z = -26
    this.vx = this.vy = this.vz = this.lift = 0
  }
  dock() {
    this.outside = false
    this.x = 0
    this.y = 1.62
    this.z = -23.8
    this.vx = this.vy = this.vz = 0
  }
  step(
    dt: number,
    yaw: number,
    pitch: number,
    forward: number,
    right: number,
    up: number,
    run: boolean,
  ) {
    const drive = this.outside ? (run ? 148 : 45) : run ? 5.6 : 3
    const speed = drive / Math.max(1, Math.hypot(forward, right, up))
    const h = forward * (this.outside ? Math.cos(pitch) : 1)
    const gain = 1 - Math.exp(-dt * (this.outside ? 1.9 : 14))
    this.shutter += ((this.open ? 1 : 0) - this.shutter) * (1 - Math.exp(-dt * 1.32))
    if (this.outside && this.lift < 1) {
      this.lift = Math.min(1, this.lift + dt / 7)
      const a = smooth(this.lift)
      this.z = -26 - 112 * a
      this.x = 242 * a
      this.y = 2.2 + 242 * smooth((this.lift - 0.1) / 0.9)
      return
    }
    this.vx += ((Math.sin(yaw) * h + Math.cos(yaw) * right) * speed - this.vx) * gain
    this.vz += ((-Math.cos(yaw) * h + Math.sin(yaw) * right) * speed - this.vz) * gain
    if (this.outside) {
      this.vy += ((forward * Math.sin(pitch) + up) * speed - this.vy) * gain
      this.x = limit(this.x + dt * this.vx, -930, 930)
      this.y = limit(this.y + dt * this.vy, 34, 1150)
      this.z = limit(this.z + dt * this.vz, -2150, 1350)
    } else {
      const x = this.x,
        z = this.z
      if (walkway(x + dt * this.vx, z)) this.x += dt * this.vx
      if (walkway(this.x, z + dt * this.vz)) this.z += dt * this.vz
      if (this.lock) this.open = true
      this.stride += Math.hypot(this.x - x, this.z - z)
    }
  }
}
