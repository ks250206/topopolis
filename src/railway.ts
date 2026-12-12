import { makeFolk } from './riverfolk.ts'
import { pose } from './people.ts'
import * as T from 'three'
import { Batch, Light, type P, sin, cos, PI, tau } from './mesh.ts'
import { ports } from './valley.ts'
import { radius, wrap } from './ring.ts'
import { railX, trackHeight as y, Train, bearing } from './transit.ts'
import { deckY } from './harbor.ts'
const midnight = 0x183745,
  teal = 0x0b727d,
  gold = 0xedac4e,
  ivory = 0xf7ebce,
  ice = 0x8ffeff
const stretch = radius / (radius - y)
const span = 100
// Coordinates on the elevated beam use the same rotating reference frame
// as pedestrians on the inner wall.
function section(k: number) {
  const b = new Batch()
  const start = k * span
  for (let z = start; z < start + span; z += 5) {
    if (z > 30 || z < -24030) continue
    const a = railX(z),
      d = railX(z + 5)
    const p = (h: number, w: number): P => [a + w * stretch, y + h, z]
    const q = (h: number, w: number): P => [d + w * stretch, y + h, z + 5]
    for (const s of [-1, 1]) {
      b.quad(p(-0.06, 0.49 * s), q(-0.06, 0.49 * s), q(-1.02, 0.33 * s), p(-1.02, 0.33 * s), midnight)
      b.quad(p(-0.24, 0.52 * s), q(-0.24, 0.52 * s), q(-0.37, 0.52 * s), p(-0.37, 0.52 * s), ice, Light)
    }
    b.quad(p(-1.02, -0.34), q(-1.02, -0.34), q(-1.02, 0.34), p(-1.02, 0.34), gold)
    b.quad(p(-0.05, -0.55), q(-0.05, -0.55), q(-0.05, 0.55), p(-0.05, 0.55), 0x748984)
    b.box(p(-0.44, 0), 2.4, 1, 0.21, teal)
    b.box(p(-0.036, 0), 1.83, 0.025, 0.16, gold, 0, Light)
    if (z % 100 === 0) {
      // Short stays brace the suspended beam without obstructing rivers.
      b.post([a, y - 4, z], 3.2, 0.31, 0.43, ivory)
      for (const s of [-1, 1]) {
        b.tube([a, y - 4, z], [railX(z + s * 13), y - 0.76, z + s * 13], 0.21, 0.14, gold)
        b.tube([a, y - 3.33, z], p(0.1, s * 2.82), 0.21, 0.19, teal)
        b.post(p(0.1, s * 2.82), 0.46, 0.21, 0.21, ice, 6, Light)
      }
    }
  }
  return b
}
function station(i: number) {
  const { z } = ports[i],
    x = 108
  const b = new Batch()
  const p = (dx: number, h: number, v: number): P => [x + stretch * dx, y + h, z + v]
  b.post([x + 9, -1, z], y + 2, 2.5, 1.85, midnight, 10)
  b.post([x + 9, -1, z], y + 1, 2.68, 2.01, 0x266063, 5)
  for (let j = 0; j < y; j += 8) b.post([x + 9, j, z], 0.37, 2.85, 2.85, gold, 10)
  b.box(p(4, 0.21, 0), 9.3, 1.44, 28, midnight)
  b.box(p(4, 0.98, 0), 9.6, 0.12, 28, ivory)
  b.box(p(1.94, 1.06, 0), 0.45, 0.04, 28, gold, 0, Light)
  b.box(p(5, 5.2, 0), 14, 0.5, 29, teal)
  for (const v of [-12, -6, 0, 6, 12]) {
    b.post(p(5.6, 1, v), 4.25, 0.34, 0.21, midnight)
    b.tube(p(5.6, 3, v), p(1.8, 5, v), 0.12, 0.23, gold)
    b.box(p(3.3, 4.85, v), 6, 0.13, 0.23, ice, 0, Light)
    b.tube(p(4, -0.18, v), p(4, -12, 0), 0.38, 0.51, teal)
  }
  for (let v = -8; v < 10; v += 8) {
    b.box(p(3.9, 1.29, v), 2.1, 0.47, 3.15, 0x974c2f)
    b.box(p(4.3, 1.94, v), 0.28, 1.24, 3.15, gold)
  }
  for (let n = 0; n <= i; n++)
    b.box(p(1.64, 4.04, n * 0.44 - i * 0.22), 0.32, 0.85, 0.21, ice, 0, Light)
  // Surface call point, marked by the same luminous circles as the lift in the gallery.
  const u = i ? 49.54 : -1.57,
    v = z + 4.7
  b.post([u, deckY, v], 1.68, 0.154, 0.119, teal)
  for (const s of [0, 1]) {
    const ring = (a: number): P => [
      u,
      deckY + 2.12 + cos(a) * (0.47 - 0.1 * s),
      v + sin(a) * (0.47 - 0.1 * s),
    ]
    for (let j = 0; j < 16; j++)
      b.tube(ring((j * tau) / 16), ring(((j + 1) * tau) / 16), 0.041, 0.041, s ? ice : gold, 5, Light)
  }
  b.box([u, deckY + 2.12, v], 0.16, 0.33, 0.15, gold, 0, Light)
  return b
}
function cabin() {
  const b = new Batch()
  // Riveted shell with a panoramic end window and brass instrument shelf.
  for (const [height, width, length, tone] of [
    [0.25, 1.36, 4.5, midnight],
    [0.52, 2.14, 5.16, teal],
    [0.94, 2.48, 5.72, ivory],
    [1.14, 2.56, 5.9, gold],
    [1.36, 2.56, 5.76, teal],
  ]) {
    b.box([0, height, 0.76], width, 0.27, length, tone)
  }
  b.box([0, 1.13, 0.78], 2.46, 0.13, 5.76, midnight)
  for (const s of [-1, 1]) {
    b.box([s * 1.225, 1.62, 0.76], 0.105, 0.46, 5.13, ivory)
    b.box([s * 1.29, 1.6, 0.76], 0.03, 0.12, 5.25, ice, 0, Light)
    for (const n of [-1.8, 0.65, 3.31]) {
      const p: P = [1.22 * s, 1.71, n]
      b.tube(p, [1.04 * s, 3.6, n < 0 ? n + 0.48 : n], 0.088, 0.107, midnight, 8)
      b.tube([1.27 * s, 1.71, n], [1.12 * s, 3.6, n < 0 ? n + 0.48 : n], 0.032, 0.047, gold, 6)
    }
    b.box([0.88 * s, 3.49, 0.66], 0.078, 0.055, 4.28, 0xffecb0, 0, Light)
    b.box([0.72 * s, 1.47, 2.4], 0.73, 0.39, 1.35, 0x754934)
    b.box([0.72 * s, 2, 2.93], 0.75, 0.91, 0.25, 0xbd632b)
    for (const sign of [-1, 1]) {
      const z = sign * 2.96 + 0.76
      b.tube(
        [s * 0.84, 1.09, z],
        [s * 0.84, 1.09, z + 0.08 * sign],
        0.14,
        0.16,
        sign < 0 ? ice : 0xff4522,
        10,
        Light,
      )
    }
  }
  b.box([0, 3.62, 0.9], 2.28, 0.29, 5.17, teal)
  b.box([0, 3.85, 0.9], 1.86, 0.23, 4.63, ivory)
  b.box([0, 3.98, 0.9], 1.48, 0.11, 2.83, midnight)
  for (let i = 0; i < 9; i++) b.box([0, 4.09, -0.17 + i * 0.255], 1.29, 0.11, 0.1, gold)
  b.box([0, 1.89, -1.7], 2.47, 0.37, 0.62, midnight)
  b.box([0, 2.085, -1.7], 2.5, 0.045, 0.65, gold)
  b.box([0, 2.12, -1.7], 2.33, 0.043, 0.58, teal)
  for (let i = 0; i < 19; i++)
    b.box([-0.969 + i * 0.108, 2.16, -1.59], 0.069, 0.051, 0.16, i % 4 ? ice : gold, 0, Light)
  for (let i = 0; i < 3; i++) {
    const p: P = [(i - 1) * 0.4, 2.21, -1.72]
    b.tube(p, [p[0], 2.21, -1.61], 0.181, 0.169, gold, 16)
    b.tube([p[0], 2.21, -1.61], [p[0], 2.21, -1.59], 0.143, 0.143, midnight, 16)
    for (let j = 0; j < 10; j++) {
      const a = j * 0.5 - 2.3
      b.box([p[0] + sin(a) * 0.118, 2.21 + cos(a) * 0.118, -1.57], 0.016, 0.018, 0.012, ivory, 0, Light)
    }
    b.tube(
      [p[0], 2.21, -1.56],
      [p[0] + 0.092 * sin(i * 1.5 - 1), 2.29, -1.56],
      0.012,
      0.007,
      ice,
      5,
      Light,
    )
  }
  return b
}
export function railway(scene: T.Scene, material: T.Material) {
  function add(b: Batch) {
    const mesh = b.mesh(material)
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }
  const stations = ports.map((_, i) => add(station(i)))
  const parts = new Map<number, T.Mesh>()
  const car = add(cabin()),
    tail = car.clone()
  car.matrixAutoUpdate = tail.matrixAutoUpdate = false
  car.layers.set(2)
  tail.layers.set(2)
  scene.add(tail)
  const driver = makeFolk(material, 'traveler'),
    passenger = makeFolk(material, 'scholar')
  car.add(driver.root)
  tail.add(passenger.root)
  driver.root.rotation.y = PI
  driver.root.position.set(0, 1.19, -0.18)
  passenger.root.rotation.y = PI + 0.84
  passenger.root.position.set(0.68, 1.42, 2.13)
  let local = new Train(0)
  const turn = new T.Matrix4()
  return (z: number, train: Train | undefined, dt: number, time: number, external: boolean) => {
    driver.root.visible = !train || external
    for (const rig of [driver, passenger]) {
      pose(rig, time, 0, 0, 0, 0, 0)
      rig.head.rotation.y = sin(time * 0.84) * 0.31
      if (rig === passenger) {
        rig.torso.position.y = 0.24
        for (const limb of rig.limbs) {
          limb.thigh.position.y = 0.27
          limb.thigh.rotation.x = -1.45
          limb.calf.rotation.x = 1.44
        }
      }
    }
    if (train) local = train
    else local.advance(dt, false)
    const cell = Math.floor(z / span)
    for (const [id, mesh] of parts)
      if (Math.abs(id - cell) > 4) {
        scene.remove(mesh)
        mesh.geometry.dispose()
        parts.delete(id)
      }
    for (let k = Math.max(-241, cell - 4); k <= Math.min(0, cell + 4); k++)
      if (!parts.has(k)) parts.set(k, add(section(k)))
    stations.forEach((m, i) => (m.visible = Math.abs(z - ports[i].z) < 355))
    for (const m of [car, tail]) {
      const at = local.z + (m === tail ? 6.22 * local.direction : 0)
      m.visible = Math.abs(at - z) < 305
      if (!m.visible) continue
      const angle = bearing(at) + (local.direction < 0 ? PI : 0)
      m.matrix.makeScale(stretch, 1, 1).multiply(turn.makeRotationY(-angle))
      m.matrix.setPosition(wrap(railX(at)), y, at)
      m.matrixWorldNeedsUpdate = true
    }
  }
}
