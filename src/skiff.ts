import { blocks, onDock, timber, dark, copper, brass, lamp } from './harbor.ts'
import { height } from './land.ts'
import { Batch, type P, offset, cos, sin, hypot, abs } from './mesh.ts'
import { bridge, trail, wrap, arc } from './ring.ts'
import {
  courseX,
  courseYaw,
  ports,
  nearestPort,
  portDistance,
  quay,
  northLimit,
  fairwayStart,
} from './valley.ts'

export class Skiff {
  x = courseX(fairwayStart)
  z = fairwayStart
  yaw = courseYaw(fairwayStart)
  speed = 0
  // 1 travels towards the northern port. -1 returns to Windward Pier.
  pilot = 0
  destination = 1
  circuit = false
  layover = 0
  rate = 1
  cancelTour() {
    this.circuit = false
    this.layover = 0
    this.rate = 1
  }
  tour() {
    this.start(1)
    this.circuit = true
  }
  nextPort() {
    if (!this.circuit || this.layover <= 0) return
    this.layover = 0
    this.start(this.destination + 1, true)
  }
  get goal() {
    return ports[this.destination]
  }
  get landing() {
    if (this.z < -100 && abs(this.x - quay) < 4.9 && portDistance(this.z) < 27) return quay
    if (abs(this.x) < 4.9 && this.z > -26 && this.z < 25.8) return 0
    return null
  }
  get onCourse() {
    return (
      this.z >= ports[ports.length - 1].z &&
      this.z <= fairwayStart &&
      abs(this.x - courseX(this.z)) < 0.08
    )
  }
  moor(at: number) {
    this.cancelTour()
    this.z = ports[at].z
    this.x = courseX(this.z)
    this.speed = this.pilot = 0
    this.destination = at ? at - 1 : 1
    this.yaw = courseYaw(this.z) + (at ? Math.PI : 0)
  }
  get homeward() {
    return cos(this.yaw) < 0
  }
  get next() {
    if (abs(this.z - this.goal.z) > 0.08) return this.destination
    const n = nearestPort(this.z)
    return n ? n - 1 : 1
  }
  start(to = this.next, continuing = false) {
    if (!this.onCourse || !ports[to] || abs(this.z - ports[to].z) < 0.001) return
    if (!continuing) this.cancelTour()
    this.destination = to
    this.pilot = this.z > this.goal.z ? 1 : -1
    this.yaw = courseYaw(this.z) + (this.pilot < 0 ? Math.PI : 0)
  }
  // Test the entire keel against banks, mooring posts, bridge and anchored hulls.
  clear(x: number, z: number, heading: number) {
    for (const i of [-1.55, -0.8, 0, 0.8, 1.55]) {
      const u = x + i * sin(heading),
        v = z - i * cos(heading)
      if (v > 46 || v < northLimit || onDock(u, v, 0.74) || height(u, v) > -0.22) return false
      if (abs(v - trail) < 2.45) {
        if (bridge(u, trail) < 2.84 || abs(u - 9 - 8 * Math.round((u - 9) / 8)) < 1.03) return false
      }
      for (const o of blocks) {
        if (abs(v - o.z) > o.r + 0.72 || abs(arc(u - o.x)) > o.r + 0.72) continue
        if (hypot(arc(o.x - u), o.z - v) < o.r + 0.72) return false
      }
    }
    return true
  }
  advance(dt: number, gas: number, helm: number, fast: boolean) {
    if (gas || helm) {
      this.cancelTour()
      this.pilot = 0
    }
    if (this.layover > 0) {
      if (this.layover <= dt) this.nextPort()
      else this.layover -= dt
      return
    }
    // Substep time acceleration to retain the entire collision-checked route.
    for (let step = 0; step < this.rate; step++) {
      this.navigate(dt, gas, helm, fast)
      if (!this.pilot && this.circuit) {
        if (Math.abs(this.goal.z - this.z) < 0.0001 && this.destination < ports.length - 1)
          this.layover = 12
        else this.cancelTour()
        break
      }
    }
  }
  private navigate(dt: number, gas: number, helm: number, fast: boolean) {
    if (this.pilot) {
      const end = this.goal.z
      const speed = Math.min(
        fast ? 21 : 8.5,
        this.z > -55 || portDistance(this.z) < 38 ? 5 : 99,
        1 + abs(end - this.z) * 0.8,
      )
      this.speed += (speed - this.speed) * (1 - Math.exp(-dt * 2.1))
      const dz = Math.min(abs(end - this.z), dt * this.speed * abs(cos(this.yaw)))
      const z = this.z - this.pilot * dz
      const x = courseX(z),
        a = courseYaw(z) + (this.pilot < 0 ? Math.PI : 0)
      if (!this.clear(x, z, a)) {
        this.pilot = this.speed = 0
        return
      }
      this.x = x
      this.z = z
      this.yaw = a
      if (abs(end - z) < 0.00001) this.pilot = this.speed = 0
      return
    }
    const heading = this.yaw + dt * helm * 1.55
    if (this.clear(this.x, this.z, heading)) this.yaw = heading
    this.speed += ((fast ? 14 : 6) * gas - this.speed) * (1 - Math.exp(-dt * 2.15))
    const x = wrap(this.x + dt * this.speed * sin(this.yaw))
    const z = this.z - dt * this.speed * cos(this.yaw)
    if (this.clear(x, z, this.yaw)) {
      this.x = x
      this.z = z
    } else this.speed = 0
  }
}

export function hullGeometry() {
  const b = new Batch()
  const point = (i: number, j: number, s: number): P => {
    const t = i / 9
    return [s * (1 - t * t) * (0.5 + j * 0.047), 0.17 * j - 0.27 + 0.23 * t * t, t * 2.14]
  }
  for (const s of [-1, 1]) {
    for (let i = -9; i < 9; i++) {
      for (let j = 0; j < 5; j++)
        b.quad(
          point(i, j, s),
          point(i + 1, j, s),
          point(i + 1, j + 1, s),
          point(i, j + 1, s),
          [dark, copper, 0xa02f1b, 0xd44926, 0xffc665][j],
        )
      b.tube(point(i, 5, s), point(i + 1, 5, s), 0.054, 0.054, timber, 7)
      b.tube(point(i, 4, s), point(i + 1, 4, s), 0.025, 0.025, brass, 5)
      const a = point(i, 3, s),
        c = point(i + 1, 3, s)
      b.quad(a, c, [0, c[1], c[2]], [0, a[1], a[2]], i % 2 ? 0xb7794a : 0xc28959)
    }
  }
  for (const z of [-0.89, 0.37, 1.08]) b.box([0, 0.46, z], z === 0.37 ? 1.27 : 0.98, 0.11, 0.29, timber)
  for (const s of [-1, 1]) {
    b.post([s * 0.68, 0.56, 0.34], 0.19, 0.052, 0.071, brass, 8)
    b.post([s * 0.68, 0.745, 0.34], 0.065, 0.082, 0.072, dark, 8)
  }
  lamp(b, [0, 0.72, 1.87], 0.72)
  b.post([0, 0.55, -1.86], 0.52, 0.072, 0.07, dark)
  b.post([0, 1.06, -1.86], 0.15, 0.108, 0, brass)
  return b
}

export function oarGeometry(s: number) {
  const b = new Batch()
  const p: P = [0, 0, 0]
  b.tube(offset(p, -0.36 * s, 0.149, 0), offset(p, 1.01 * s, -0.49, 0), 0.036, 0.043, timber, 8)
  b.tube(offset(p, 0.04 * s, -0.019, 0), offset(p, 0.21 * s, -0.1, 0), 0.04, 0.04, brass, 8)
  const blade = (t: number, u: number): P => [
    s * (0.83 + t * 0.62),
    -0.39 - 0.38 * t,
    u * (0.08 + t * 0.144),
  ]
  for (const k of [-1, 1]) {
    b.quad(blade(0, 0), blade(0, k), blade(1, k), blade(1, 0), copper)
    b.quad(blade(0.85, 0), blade(0.85, k), blade(0.94, k), blade(0.94, 0), brass)
    b.tube(blade(0, k), blade(1, k), 0.025, 0.02, dark, 5)
  }
  b.tube(blade(1, -1), blade(1, 1), 0.034, 0.034, brass)
  return b
}
