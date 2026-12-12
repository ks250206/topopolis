import { Train, Expedition, railX, trackHeight } from './transit.ts'
import { inTunnel, roofed, passageDepth, passageZ, westMouth, eastMouth } from './cavern.ts'
import { Ballistic, AxisTrip, weight } from './gravity.ts'
import { radius } from './ring.ts'
import {
  ports,
  stopIndex,
  nearestPort,
  portDistance,
  northLimit,
  portZ,
  quay,
  smooth,
} from './valley.ts'
import { Skiff } from './skiff.ts'
import { peakX, peakZ, mountainPath, summitView, ridge } from './peak.ts'
import { blocks, onDock, deckY } from './harbor.ts'
import { height, bank, riverBed } from './land.ts'
import { max, min, sin, cos, hypot, PI } from './mesh.ts'
import type { Soundscape } from './sound.ts'
import { arc, bridge, circumference, trail, wrap } from './ring.ts'
export const clamp = (v: number, a: number, b: number) => min(b, max(a, v))
export const stops = [
  { name: '風渡りの桟橋', en: 'Windward Pier', x: 0, z: 12, yaw: 0.075, pitch: 0.155 },
  { name: '水上の集落', en: 'Stilt Village', x: -15, z: -8, yaw: 1.39, pitch: 0.15 },
  { name: '風車の丘', en: 'Windmill Hill', x: -31, z: -28, yaw: 1.31, pitch: -0.153 },
  { name: '花の小径', en: 'Meadow Trail', x: -25, z: 18, yaw: 2.0, pitch: 0.04 },
  { name: '一周路の起点', en: 'Circuit Gate', x: 0, z: trail, yaw: PI / 2, pitch: 0.24 },
  { name: '琥珀の渡し', en: 'Amber Crossing', x: 200, z: trail, yaw: PI / 2, pitch: 0.18 },
  { name: '天球儀の丘', en: 'Celestial Hill', x: 400, z: trail, yaw: 2.79, pitch: 1.44 },
  { name: '翡翠の水門', en: 'Jade Locks', x: 600, z: trail, yaw: PI / 2, pitch: 0.18 },
  { name: '日輪岳 登山口', en: 'Sunspire Trail', ...mountainPath(0), yaw: PI / 2, pitch: 0.13 },
  { name: '日輪岳 山頂', en: 'Sunspire Peak', ...summitView },
  ...ports.slice(1).map((p, i) => ({
    name: i ? p.name : '茜岬の港',
    en: p.en,
    x: quay,
    z: p.z,
    yaw: [0.37, -0.82, -1.25, 0.54, -1.09, -0.58][i],
    pitch: [0.12, 0.23, 0.13, 0.51, 0.38, 0.45][i],
  })),
]
export const floor = (x: number, z: number) =>
  max(onDock(x, z) ? deckY : bridge(x, z) || -2, height(x, z), -0.88)
export class Walker {
  x = 0
  z = 0
  y = 0
  yaw = 0
  pitch = 0
  jump = 0
  bob = 0
  touring = false
  climbing = false
  ascent = 0
  train?: Train
  visit?: Expedition
  get pier() {
    if (
      this.train ||
      this.visit ||
      this.flight ||
      this.depth ||
      this.aboard ||
      this.touring ||
      this.climbing
    )
      return -1
    const n = nearestPort(this.z)
    return Math.abs(this.x - (n ? quay : 0)) < 2 && Math.abs(this.z - ports[n].z) < 8 && this.y >= 0
      ? n
      : -1
  }
  station(port = nearestPort(this.z), outside = false) {
    this.travel(stopIndex(port), true)
    this.visit = new Expedition(port)
    this.yaw = 0
    this.pitch = 0.12
    if (outside) this.space()
  }
  returnPort() {
    if (!this.visit && !this.train?.dwell) return
    this.travel(stopIndex(nearestPort(this.z)), true)
  }
  space() {
    const v = this.visit
    if (!v) return
    this.freeLook = false
    if (v.outside) {
      v.dock()
      this.yaw = PI
      this.pitch = 0.12
    } else {
      v.launch()
      this.yaw = 0
      this.pitch = 0.06
    }
  }
  boardTrain(port = nearestPort(this.z), direction?: number) {
    this.travel(stopIndex(port))
    this.train = new Train(port, direction)
    this.z = this.train.z
    this.x = wrap(railX(this.z))
    this.y = trackHeight + 1.1
    this.yaw = this.train.heading
    this.pitch = -0.12
  }
  get transit() {
    return this.train || this.visit
  }
  flight?: AxisTrip
  depth = 0
  escaping = 0
  get underground() {
    return roofed(this.x, this.z, this.depth)
  }
  tunnel() {
    this.travel(0)
    this.x = westMouth - 4
    this.z = passageZ
    this.y = -0.88
    this.depth = passageDepth
    this.pitch = 0
    this.yaw = PI / 2
  }
  private air?: Ballistic
  get axisDistance() {
    return this.flight
      ? hypot(this.flight.side * this.flight.mix, radius - this.y - 1.64)
      : radius - this.y - this.jump
  }
  get gravity() {
    return this.flight ? this.axisDistance / radius : weight(this.y + this.jump, this.vx)
  }
  get canDive() {
    return (
      !this.transit && !this.aboard && !this.flight && this.y < -0.45 && riverBed(this.x, this.z) < -1.7
    )
  }
  dive() {
    if (this.underground) {
      this.escaping = this.escaping ? 0 : this.x < (westMouth + eastMouth) / 2 ? -1 : 1
      if (this.escaping) {
        this.yaw = (PI / 2) * this.escaping
        this.pitch = 0
      }
      return
    }
    if (this.depth) {
      this.escaping = this.depth = 0
      this.pitch = 0.02
      return
    }
    if (!this.canDive) return
    this.depth = min(2.6, -riverBed(this.x, this.z) - 1)
    this.pitch = -0.13
  }
  reef() {
    this.travel(0)
    this.x = 12
    this.z = 12
    this.y = -0.88
    this.yaw = 0.31
    this.dive()
  }
  ascend() {
    if (this.flight) {
      this.flight.descend()
      return
    }
    if (this.location !== 9 || this.jump) return
    this.travel(9)
    this.flight = new AxisTrip()
  }
  readonly boat = new Skiff()
  aboard = false
  get canBoard() {
    return (
      !this.transit &&
      !this.flight &&
      this.depth === 0 &&
      hypot(arc(this.x - this.boat.x), this.z - this.boat.z) < 3.7
    )
  }
  embark() {
    if (this.aboard) {
      this.aboard = false
      if (!this.boat.layover) this.boat.cancelTour()
      this.boat.speed = 0
      this.boat.pilot = 0
      const dock = this.boat.landing
      if (dock !== null) {
        this.x = dock + (this.x > dock ? 0.82 : -0.82)
        this.yaw = dock === quay ? 0.37 : 0.075
        this.pitch = 0.12
      } else {
        this.x -= 1.04 * cos(this.boat.yaw)
        this.z -= 1.04 * sin(this.boat.yaw)
      }
      this.y = floor(this.x, this.z)
      return
    }
    if (!this.canBoard) return
    this.stop()
    this.air = undefined
    this.aboard = true
    this.x = this.boat.x
    this.z = this.boat.z
    this.y = 0.02
    this.jump = this.vertical = this.bob = 0
    this.yaw = this.boat.yaw
    this.pitch = -0.08
  }
  allPorts() {
    this.travel(0)
    this.embark()
    this.boat.tour()
    this.pitch = 0.055
  }
  sail(north = false) {
    this.voyage(north ? 1 : 0, north ? 0 : 1)
  }
  voyage(from: number, to: number) {
    this.travel(stopIndex(from))
    this.boat.moor(from)
    this.embark()
    this.boat.start(to)
    this.yaw = this.boat.yaw
    this.pitch = 0.055
  }
  startAscent() {
    this.travel(8)
    this.ascent = 0
    this.climbing = true
  }
  private freeLook = false
  private viewing = 0
  private circuitDistance = 0
  laps = 0
  zoom = 0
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
  travel(index: number, shoreVisit = false) {
    const { x, z, yaw, pitch } = stops[index]
    this.stop()
    this.aboard = false
    // An excursion through the same port's lift leaves the moored boat waiting.
    if (!shoreVisit || !this.boat.layover || index !== stopIndex(this.boat.destination)) {
      this.boat.cancelTour()
      if (index >= 10 || index === 0) this.boat.moor(index ? index - 9 : 0)
    }
    this.x = x
    this.z = z
    this.y = floor(x, z)
    this.yaw = yaw
    this.pitch = pitch
    this.depth = this.escaping = 0
    this.air = undefined
    this.train = undefined
    this.visit = undefined
    this.flight = undefined
    this.jump = this.vertical = this.bob = this.circuitDistance = 0
  }
  stop(pausing = false) {
    this.climbing = this.touring = this.freeLook = false
    if (!pausing || !this.boat.circuit) this.boat.speed = this.boat.pilot = 0
    this.viewing = this.zoom = 0
    this.keys.clear()
    this.stickX = this.stickY = this.vx = this.vz = 0
  }
  look(dx: number, dy: number) {
    if (dx || dy) this.freeLook = true
    this.yaw += dx * this.sensitivity * 0.00223
    this.pitch = clamp(this.pitch - dy * this.sensitivity * 0.00223, -PI * 0.493, PI * 0.493)
  }
  leap() {
    if (!this.transit && !this.flight && !this.aboard && !this.air && this.y > -0.5) this.vertical = 4.6
  }
  startTour() {
    this.travel(4)
    this.touring = true
  }
  get location() {
    if (this.flight) return 9
    if (this.z < portZ + 76) {
      const town = nearestPort(this.z)
      if (portDistance(this.z) < 76) return stopIndex(town)
      return stops.length + 5 + town
    }
    if (this.z < -996) return stops.length + 4
    if (this.z < -720) return stops.length + 3
    if (this.z < -368) return stops.length + 2
    if (this.z < -78) return stops.length + 1
    if (this.aboard) return stops.length
    if (Math.abs(this.x - peakX) < 62 && Math.abs(this.z - peakZ) < 46) {
      const { r } = ridge(this.x, this.z)
      if (r < 8) return 9
      if (r < 50) return 8
    }
    if (Math.abs(this.z - trail) < 2 && Math.abs(this.x) < 10) return 4
    if (this.x >= 50 && this.x < 300) return 5
    if (this.x >= 300 && this.x < 513) return 6
    if (this.x >= 513 || this.x < -50) return 7
    if (this.x < -19) return this.z < 0 ? 2 : 3
    if (this.x < -3.5 && this.y > 0) return 1
    if (this.y < 0) return stops.length
    return 0
  }
  get near() {
    return clamp(1 - bank(this.x, this.z) / 20, 0, 1)
  }
  private guide(dt: number, fast: boolean) {
    const half = circumference / 2
    const ease = (f: number) => {
      const t = clamp(f, 0, 1)
      return t * t * (3 - 2 * t)
    }
    if (!this.freeLook && this.circuitDistance < half) {
      // Glance along the wall on the approach, then turn toward the brass sphere.
      const approach = ease(1 - (half - this.circuitDistance) / 26)
      this.yaw = PI / 2 + approach * (PI / 2)
      this.pitch = 0.24 + 0.56 * ease(1 - Math.abs(this.circuitDistance - 100) / 50)
    }
    if (this.circuitDistance === half && this.viewing < 12) {
      this.viewing += dt
      // Dwell at the antipode, then face the path again. Mouse look always wins.
      if (!this.freeLook) {
        const rise = ease((this.viewing - 1.65) / 3)
        const turn = ease((this.viewing - 9) / 3)
        const gaze = rise - turn
        this.pitch = 0.24 + gaze * 1.2
        this.yaw = PI * (1 - turn * 0.5) - (PI - 2.79) * gaze
        this.zoom = gaze * gaze
      }
      return 0
    }
    const next = this.circuitDistance < half ? half : circumference
    return min(next - this.circuitDistance, dt * (fast ? 14 : 6.5))
  }
  move(dt: number, audio: Soundscape) {
    const key = (k: string) => Number(this.keys.has(k))
    const turn = dt * 774
    this.look((key('ArrowRight') - key('ArrowLeft')) * turn, (key('ArrowDown') - key('ArrowUp')) * turn)
    const forward = key('KeyW') - key('KeyS') - this.stickY,
      right = key('KeyD') - key('KeyA') + this.stickX
    const run = key('ShiftLeft') || key('ShiftRight') || hypot(this.stickX, this.stickY) > 0.89
    if (this.train) {
      const r = this.train
      const prev = r.heading
      r.advance(dt, !!run)
      this.z = r.z
      this.x = wrap(railX(r.z))
      this.yaw += r.heading - prev
      if (!this.freeLook) {
        this.yaw = r.heading
        this.pitch = -0.12 - 0.17 * smooth(1 - r.remaining / 200)
      }
      return
    }
    if (this.visit) {
      const v = this.visit,
        step = Math.floor(v.stride / 1.2)
      v.step(dt, this.yaw, this.pitch, forward, right, key('Space') - key('KeyX'), !!run)
      if (Math.floor(v.stride / 1.2) > step) audio.step(true, false)
      if (v.outside && !this.freeLook) {
        this.yaw = -0.186 * smooth(v.lift)
        this.pitch = 0.06 - 0.3 * smooth(v.lift)
      }
      return
    }
    if (this.flight) {
      const f = this.flight
      f.step(dt, this.yaw, this.pitch, forward, right, key('Space') - key('KeyX'))
      this.x = wrap(summitView.x + f.rotation * radius)
      this.z = summitView.z + f.mix * (f.along - 6)
      this.y = 78 + (radius - 78 - 1.64 - 1.67 + f.rise) * f.mix
      if (!this.freeLook || f.returning) {
        this.yaw = PI + 0.24 * f.mix
        this.pitch = 1.18 * (1 - f.mix) + 0.11 * f.mix
      }
      if (f.returning && f.progress === 0) this.travel(9)
      return
    }
    if (this.depth) {
      if (forward || right) this.escaping = 0
      if (this.escaping) {
        this.x += dt * 5 * this.escaping
        const gain = 1 - Math.exp(-dt * 4)
        this.depth += (passageDepth - this.depth) * gain
        this.z += (passageZ - this.z) * gain
        if (this.x < westMouth - 1 || this.x > eastMouth + 1) this.dive()
        return
      }
      const speed = run ? 5 : 3.2
      const h = cos(this.pitch) * forward
      const nx = wrap(this.x + (h * sin(this.yaw) + right * cos(this.yaw)) * dt * speed)
      const nz = clamp(
        this.z + (-h * cos(this.yaw) + right * sin(this.yaw)) * dt * speed,
        northLimit,
        46,
      )
      const proposed = this.depth - (sin(this.pitch) * forward + key('Space')) * dt * speed
      if (inTunnel(nx, nz, proposed)) {
        this.x = nx
        this.z = nz
        this.depth = proposed
        return
      }
      if (this.underground) {
        if (inTunnel(nx, this.z, this.depth)) this.x = nx
        if (inTunnel(this.x, nz, this.depth)) this.z = nz
        if (inTunnel(this.x, this.z, proposed)) this.depth = proposed
        return
      }
      const bottom = -riverBed(nx, nz)
      if (bottom > 1.62 && bottom > this.depth + 0.48) {
        this.x = nx
        this.z = nz
      }
      this.depth = clamp(proposed, 0.45, -riverBed(this.x, this.z) - 0.58)
      if (this.depth <= 0.46 && key('Space')) this.dive()
      return
    }
    if (this.aboard) {
      const prev = this.boat.yaw
      this.boat.advance(dt, clamp(forward, -0.6, 1), right, !!run)
      this.yaw += this.boat.yaw - prev
      this.x = this.boat.x
      this.z = this.boat.z
      // Look up the falls, then along the axis over the broad lake. Looking
      // around manually takes priority for the remainder of the voyage.
      if (this.boat.circuit && !this.freeLook && this.boat.layover) {
        const gaze = smooth((12 - this.boat.layover) / 3) * smooth(this.boat.layover / 3)
        this.yaw = this.boat.yaw + gaze * 1.32
        this.pitch = 0.055 + 0.18 * gaze
      } else if (this.boat.pilot && !this.freeLook) {
        const north = this.boat.pilot
        const rise = (z: number, span: number) => smooth(1 - Math.abs(z - this.z) / span)
        const left = rise(-494 + 12 * north, 37),
          right = rise(-638 + 12 * north, 37)
        const lake = rise(-874, 113)
        this.pitch = 0.055 + 0.174 * (left + right) + 0.185 * lake + 0.082 * rise(-1140, 47)
        this.yaw = this.boat.yaw + north * (0.44 * (right - left) + 0.23 * lake)
        this.pitch +=
          0.23 * rise(-3000, 150) +
          0.24 * rise(-5250, 350) +
          0.36 * rise(-9600, 180) +
          0.43 * rise(-14400, 200) +
          0.41 * rise(-23950, 220)
        this.yaw += 0.32 * rise(-3000, 100) - 0.34 * rise(-5260, 245)
      }
      return
    }
    if (forward || right || key('Space')) this.climbing = this.touring = false
    if (this.freeLook || !this.touring) this.zoom = Math.max(0, this.zoom - dt * 3)
    const speed = (this.y < -0.38 ? 2 : run ? 5.85 : 2.87) / max(1, hypot(forward, right))
    const t = 1 - Math.exp(-13 * dt)
    this.vx += ((forward * sin(this.yaw) + right * cos(this.yaw)) * speed - this.vx) * t
    this.vz += ((-forward * cos(this.yaw) + right * sin(this.yaw)) * speed - this.vz) * t
    let x = this.x + dt * this.vx,
      z = this.z + dt * this.vz
    if (this.touring) {
      x = this.x + this.guide(dt, !!run)
      z = trail
    }
    if (this.climbing) {
      const a = mountainPath(this.ascent)
      const b = mountainPath(this.ascent + 0.0001)
      this.ascent = min(
        1,
        this.ascent + (dt * (run ? 8.2 : 3.85) * 0.0001) / hypot(b.x - a.x, b.z - a.z),
      )
      const next = mountainPath(this.ascent)
      x = next.x
      z = next.z
      if (!this.freeLook) {
        const blend = clamp((this.ascent - 0.934) / 0.066, 0, 1)
        const heading = Math.atan2(b.x - a.x, a.z - b.z)
        const view = heading + Math.atan2(sin(PI - heading), cos(PI - heading)) * blend
        this.yaw += Math.atan2(sin(view - this.yaw), cos(view - this.yaw)) * t
        this.pitch += (0.19 + 0.17 * sin(PI * this.ascent) + 0.94 * blend - this.pitch) * t
      }
      if (this.ascent === 1) {
        this.climbing = false
        if (!this.freeLook) {
          this.pitch = summitView.pitch
          this.yaw = summitView.yaw
        }
      }
    }
    if (this.vertical > 0 && !this.air) {
      this.air = new Ballistic(this.y, this.vx, this.vertical)
      this.vertical = 0
    }
    const arcStep = this.air?.step(dt)
    if (arcStep) x = this.x + arcStep.dx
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
      const dx = arc(x - o.x),
        dz = z - o.z,
        r = o.r + 0.18
      if (Math.abs(dx) > r || Math.abs(dz) > r) continue
      const d = hypot(dx, dz)
      if (d < r && d > 0.0001) {
        x += (dx * r) / d - dx
        z = o.z + (dz * r) / d
      }
    }
    const delta = x - this.x
    this.circuitDistance += delta
    if (this.touring && Math.abs(this.circuitDistance - circumference / 2) < 1e-6)
      this.circuitDistance = circumference / 2
    if (Math.abs(this.circuitDistance) >= circumference - 1e-6) {
      this.laps++
      this.circuitDistance -= Math.sign(this.circuitDistance) * circumference
      this.touring = false
    }
    z = clamp(z, northLimit, 46 + 18 * clamp((72 - Math.abs(x - peakX)) / 13, 0, 1))
    const ds = hypot(x - this.x, z - this.z)
    this.x = Math.abs(wrap(x)) < 1e-6 ? 0 : wrap(x)
    this.z = z
    // Keep a swimmer below the deck while crossing through a high arch.
    const ground =
      this.y < -0.3 && bridge(this.x, z) > 2.8 ? max(-0.88, height(this.x, z)) : floor(this.x, z)
    const lastY = this.y
    this.y = max(ground - 0.16, this.y + (ground - this.y) * t)
    if (!this.air && !this.climbing && !this.touring && lastY - ground > 0.64 && lastY > 0) {
      this.air = new Ballistic(lastY, this.vx, 0)
    }
    this.jump = this.air ? max(0, radius - this.air.r - this.y) : 0
    if (!this.jump) this.air = undefined
    if (!this.jump) {
      this.vertical = 0
      this.distance += ds
      if (this.distance > (run ? 1.48 : 1.16)) {
        this.distance = 0
        audio.step(onDock(this.x, z) || !!bridge(this.x, z), this.y < 0)
      }
    }
    this.phase += ds * (run ? 2.31 : 2.81)
    this.bob +=
      ((this.sway && this.jump === 0 ? 0.036 * sin(this.phase) * min(1, (ds / dt) * 0.48) : 0) -
        this.bob) *
      t
  }
}
