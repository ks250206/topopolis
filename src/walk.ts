import { blocks, onDock, deckY } from './harbor.ts'
import { height, shore } from './land.ts'
import { max, min, sin, cos, hypot, PI } from './mesh.ts'
import type { Soundscape } from './sound.ts'
export const clamp = (v: number, a: number, b: number) => min(b, max(a, v))
export const stops = [
  { name: '風渡りの桟橋', en: 'Windward Pier', x: 0, z: 12, yaw: 0.075, pitch: 0.155 },
  { name: '水上の集落', en: 'Stilt Village', x: -15, z: -8, yaw: 1.39, pitch: 0.15 },
  { name: '風車の丘', en: 'Windmill Hill', x: -31, z: -28, yaw: 1.31, pitch: -0.153 },
  { name: '花の小径', en: 'Meadow Trail', x: -25, z: 18, yaw: 2.0, pitch: 0.04 },
]
const floor = (x: number, z: number) => max(onDock(x, z) ? deckY : -2, height(x, z), -0.88)
export class Walker {
  x = 0
  z = 0
  y = 0
  yaw = 0
  pitch = 0
  jump = 0
  bob = 0
  private vertical = 0
  private vx = 0
  private vz = 0
  private phase = 0
  private distance = 0
  keys = new Set<string>()
  stickX = 0
  stickY = 0
  sensitivity = 1
  sway = true
  constructor() {
    this.travel(0)
  }
  travel(index: number) {
    const { x, z, yaw, pitch } = stops[index]
    this.stop()
    this.x = x
    this.z = z
    this.y = floor(x, z)
    this.yaw = yaw
    this.pitch = pitch
    this.jump = this.vertical = this.bob = 0
  }
  stop() {
    this.keys.clear()
    this.stickX = this.stickY = this.vx = this.vz = 0
  }
  look(dx: number, dy: number) {
    this.yaw += dx * this.sensitivity * 0.00223
    this.pitch = clamp(this.pitch - dy * this.sensitivity * 0.00223, -PI * 0.493, PI * 0.493)
  }
  leap() {
    if (this.jump <= 0 && this.y > -0.5) this.vertical = 4.6
  }
  get location() {
    if (this.x < -19) return this.z < 0 ? 2 : 3
    if (this.x < -3.5 && this.y > 0) return 1
    if (this.y < 0) return 4
    return 0
  }
  get near() {
    return clamp((this.x - shore(this.z) + 18) / 20, 0, 1)
  }
  move(dt: number, audio: Soundscape) {
    const key = (k: string) => Number(this.keys.has(k))
    const turn = dt * 774
    this.look((key('ArrowRight') - key('ArrowLeft')) * turn, (key('ArrowDown') - key('ArrowUp')) * turn)
    const forward = key('KeyW') - key('KeyS') - this.stickY,
      right = key('KeyD') - key('KeyA') + this.stickX
    const run = key('ShiftLeft') || key('ShiftRight') || hypot(this.stickX, this.stickY) > 0.89
    const speed = (this.y < -0.38 ? 2 : run ? 5.85 : 2.87) / max(1, hypot(forward, right))
    const t = 1 - Math.exp(-13 * dt)
    this.vx += ((forward * sin(this.yaw) + right * cos(this.yaw)) * speed - this.vx) * t
    this.vz += ((-forward * cos(this.yaw) + right * sin(this.yaw)) * speed - this.vz) * t
    let x = this.x + dt * this.vx,
      z = this.z + dt * this.vz
    // Low railings can be jumped. Leave the branching docks open.
    if (
      this.jump < 0.61 &&
      Math.abs(x) > 1.48 &&
      Math.abs(this.x) < 1.68 &&
      z < 26 &&
      z > -33 &&
      Math.abs(z + 30) > 2.1 &&
      (x > 0 || (Math.abs(z + 9) > 2.1 && Math.abs(z - 21) > 2.1))
    ) {
      x = Math.sign(x) * 1.48
    }
    for (const o of blocks) {
      const dx = x - o.x,
        dz = z - o.z,
        r = o.r + 0.18
      if (Math.abs(dx) > r || Math.abs(dz) > r) continue
      const d = hypot(dx, dz)
      if (d < r && d > 0.0001) {
        x = o.x + (dx * r) / d
        z = o.z + (dz * r) / d
      }
    }
    x = clamp(x, -46, 32)
    z = clamp(z, -52, 46)
    const ds = hypot(x - this.x, z - this.z)
    this.x = x
    this.z = z
    this.y += (floor(x, z) - this.y) * t
    this.vertical -= 12 * dt
    this.jump = max(0, this.jump + dt * this.vertical)
    if (!this.jump) {
      this.vertical = 0
      this.distance += ds
      if (this.distance > (run ? 1.48 : 1.16)) {
        this.distance = 0
        audio.step(onDock(x, z), this.y < 0)
      }
    }
    this.phase += ds * (run ? 2.31 : 2.81)
    this.bob +=
      ((this.sway && this.jump === 0 ? 0.036 * sin(this.phase) * min(1, (ds / dt) * 0.48) : 0) -
        this.bob) *
      t
  }
}
