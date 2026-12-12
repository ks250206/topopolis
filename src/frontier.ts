import * as T from 'three'
import {
  Batch,
  type P,
  rand,
  pick,
  tint,
  abs,
  offset,
  radial,
  tau,
  sin,
  cos,
  seeded,
  Ground,
  Bark,
  Light,
  Leaf,
} from './mesh.ts'
import { cylinder, river, seam } from './ring.ts'
import { gorge, channel, ports, nearestPort, portDistance, junction, northLimit } from './valley.ts'
import { riverBed, height, pine } from './land.ts'
import { boat, block, blocks, brass, dark, lamp, rope } from './harbor.ts'
import { portPier } from './ember.ts'
import { cottage } from './village.ts'
import { spire } from './circuit.ts'

const length = 160
function surface(b: Batch, end: number) {
  let prev: number[] = []
  const area = nearestPort(end - 80)
  for (let z = end - length; z <= end; z += portDistance(z) < 58 ? 2 : 4) {
    const row: number[] = []
    for (let x = seam; x <= 728; x += x < 120 ? 2 : 4) {
      const y = riverBed(x, z)
      const i = row.length,
        k = b.pos.length / 3
      const dist = portDistance(z)
      const street =
        dist < 37 && x > 53 && x < 88 && (abs(x - 59) < 1.7 || dist < 2 || abs(dist - 21) < 1.7)
      const color = street
        ? 0xdda668
        : y < 0
          ? 0xbba774
          : y < 0.63
            ? 0xffcd85
            : y > 17
              ? 0x6d7272
              : [0, 0xa59a48, 0x507b67, 0x76a560, 0x548338, 0x969658, 0x8b836a][area]
      b.vertex([x, y, z], tint(color, rand(0.88, 1.04) + 0.06 * sin(z * 0.36 + x * 0.31)), Ground, 0)
      row.push(k)
      if (i && prev.length) b.index.push(prev[i - 1], k, prev[i], prev[i - 1], row[i - 1], k)
    }
    prev = row
  }
}

function woods(b: Batch, end: number) {
  for (let i = 0; i < 1470; i++) {
    const z = end - rand(0, length)
    const { center, width } = river(i % 4, z)
    const x = center + (width + rand(1, 70)) * (rand() > 0.5 ? 1 : -1)
    const city = nearestPort(z)
    if (portDistance(z) < 64 && (city === 5 || x < 95)) continue
    const y = height(x, z)
    if (y < 0.85) continue
    const h = rand(3, city === 4 ? 19 : 10)
    const p: P = [x, y - 0.47, z]
    if (i % 9 === 0 || (city === 6 && i % 3)) {
      const k = rand(0.8, 3.7)
      b.blob(p, k, k * rand(0.5, 1.38), k, pick([0x626a61, 0x9d8b6f, 0x858075]), 5, 3, 0.24, Ground)
    } else if (i % 3 === 0 || city === 4) {
      b.post(p, h * 0.79, h * 0.046, 0.1, 0x68442e, 5, Bark, false)
      b.blob(
        offset(p, 0, h * 0.81, 0),
        h * 0.32,
        h * 0.31,
        h * 0.27,
        pick(city === 6 ? [0x977533, 0xa54128, 0xcd8534] : [0x549235, 0x617e2c, 0x3a7249, 0x78a322]),
        5,
        3,
        0.28,
        Leaf,
      )
    } else pine(b, p, h, true)
  }
  // Stone beaches trace bends in the main channel.
  for (let i = 0; i < 260; i++) {
    const z = end - rand(0, length)
    if (portDistance(z) < 52) continue
    const { center, width } = channel(z)
    const x = center + (width + rand(0, 3.1)) * (i % 2 ? 1 : -1)
    const h = rand(0.36, 1.61) + gorge(z) * 1.84
    b.blob(
      [x, height(x, z) - 0.33 * h, z],
      h,
      h * rand(0.49, 1.11),
      h * 0.85,
      pick([0x96856d, 0x5e5752, 0x535960]),
      5,
      3,
      0.26,
      Ground,
    )
  }
}

function baobab(b: Batch, x: number, z: number, h: number) {
  const root: P = [x, height(x, z) - 1, z]
  block(x, z, 2.41)
  b.post(root, h * 0.83, 2.61, 1.06, 0x75452b, 11, Bark)
  for (let j = 0; j < 9; j++) {
    b.tube(radial(root, 5, j), offset(root, 0, 6, 0), 0.43, 0.83, 0x523022, 6, Bark)
    const end = radial(root, rand(5, 13), j * 2.4, h * rand(0.74, 1))
    b.tube(offset(root, 0, h * 0.53, 0), end, 1.06, 0.31, 0x73432a, 7, Bark)
    b.blob(end, rand(6, 10), 6, 7, pick([0x729d2b, 0x427632, 0x67a93c]), 8, 5, 0.24, Leaf)
  }
  b.post(offset(root, 0, 14, 0), 0.71, 4.9, 5.2, 0x84421d, 16)
  for (let j = 0; j < 10; j++) lamp(b, radial(root, 4.87, (j * tau) / 10, 14.71), 1.89)
}
function tower(b: Batch, x: number, z: number, r: number, h: number, col: number) {
  const p: P = [x, height(x, z), z]
  block(x, z, r)
  b.post(offset(p, 0, -1.7, 0), h + 1.7, r, r * 0.84, col, 8)
  for (let y = 1.25; y < h - 1; y += 3.06) {
    const w = r * (1 - (0.16 * y) / h)
    b.post(offset(p, 0, y + 0.9, 0), 0.39, w + 0.38, w + 0.32, dark, 8)
    for (let j = 0; j < 8; j++) {
      const a = ((j + 0.5) * tau) / 8
      b.box(
        radial(p, w * 0.927 + 0.04, a, y),
        0.086,
        1.01,
        w * 0.46,
        rand() < 0.77 ? 0xffac48 : 0x19556a,
        a,
        Light,
      )
    }
  }
  b.post(offset(p, 0, h, 0), 0.28, r + 0.48, r + 0.54, brass, 8)
  b.post(offset(p, 0, h + 0.27, 0), r * 1.81, r + 0.5, 0.09, 0x246379, 8)
}
function metropolis(b: Batch, z: number) {
  // Blocks continue around the wall so the skyline appears inverted overhead.
  for (let j = 0; j < 240; j++) {
    const x = rand(-65, 727),
      v = z + rand(-112, 112),
      y = height(x, v)
    if (y < 1.6 || (x < 86 && x > -14 && abs(v - z) < 67)) continue
    const r = rand(2.4, 5.3)
    if (blocks.some((o) => abs(o.z - v) < o.r + r && abs(o.x - x) < o.r + r)) continue
    tower(b, x, v, r, rand(9, 39), pick([0xe5b379, 0xc36a45, 0x8f5647, 0xc88564]))
  }
  for (const [x, v, h] of [
    [68, -34, 43],
    [82, -11, 52],
    [70, 28, 31],
    [-9, 4, 32],
    [-23, 12, 53],
  ]) {
    tower(b, x, z + v, 5.92, h, 0xf1c597)
  }
}
function relics(b: Batch, z: number) {
  // Partial vaults and overgrown service pylons of the old district.
  for (let i = 0; i < 8; i++) {
    const v = z - 76 + 24 * i
    const at = (a: number, r: number): P => [25 + cos(a) * r, 8 + sin(a) * r, v]
    for (let j = 0; j < 30; j++) {
      if (i % 3 === 1 && j > 10 && j < 21) continue
      const a = (j * Math.PI) / 30,
        d = ((j + 1) * Math.PI) / 30
      b.tube(at(a, 42), at(d, 42), 1.78, 1.78, 0x655c56, 6)
      b.tube(at(a, 40.32), at(d, 40.32), 0.11, 0.11, 0x5be4de, 5, Light)
      if (j % 3 === 0) b.tube(at(a, 43), at(a, 38), 0.43, 0.61, 0xc49053, 6)
      if (j > 3 && j < 27) {
        const p = at(a, 40)
        b.tube(p, offset(p, 0.3, -rand(1, 11), 0), 0.33, 0.039, 0x55752f, 5, Leaf)
      }
    }
    for (const x of [-17, 67]) {
      b.post([x, -2, v], 13, 3.63, 2.26, 0x737977, 8)
      block(x, v, 2.84)
    }
  }
}
function port(b: Batch, i: number) {
  const { z, accent } = ports[i]
  portPier(b, z, accent, i !== 6 && i !== 4)
  if (i === 5) spire(b, 55, z - 32, 38, accent)
  if (i === 2 || i === 3 || i === 5) boat(b, 19, z - 24, 1.27, 0.45, accent)
  if (i === 3 || i === 5) boat(b, 8, z + 7, 1.5, -0.14, 0xf27816)
  for (const [x, v, r] of [
    [54, -13, 3.1],
    [54, 12, 3.15],
    [64, -6, 3.36],
    [64, 7, 3.22],
    [-4, -13, 3.2],
    [-4, 5, 3.9],
    [73, 19, 3.8],
  ]) {
    if (i === 6 && (x < 0 || (x === 54 && v < 0) || x > 64)) continue
    if (i === 4 && x === 54 && v < 0) continue
    cottage(b, x, z + v, r, i === 5 ? 3 : 1 + Math.round(rand()), accent, x < 0 ? 0 : 5)
  }
  if (i === 4) {
    for (const [x, v, h] of [
      [54, -23, 33],
      [54, 23, 32],
      [70, -17, 41],
      [-9, 21, 44],
      [-7, -24, 36],
    ]) {
      baobab(b, x, z + v, h)
    }
    for (const x of [54, -7]) {
      for (let j = 0; j < 88; j++) {
        const f = j / 87
        b.box(
          [x, 15 - 8 * f * (1 - f), z - 23 + 46 * f],
          2.14,
          0.2,
          0.51,
          tint(0x915733, rand(0.77, 1.2)),
        )
        if (j % 6 === 0) lamp(b, [x + 1, 15 - 8 * f * (1 - f), z - 23 + 46 * f], 1.11)
      }
    }
    for (const y of [15, 16]) rope(b, [54, y, z - 23], [54, y, z + 23], 2, 0.1, brass, 34)
  }
  if (i === 5) {
    metropolis(b, z)
    for (const [x, v] of [
      [6, -33],
      [9, 20],
      [-15, -29],
      [-18, -5],
    ]) {
      tower(b, x, z + v, 3.9, rand(14, 32), 0xc97747)
    }
    for (let j = 0; j < 3; j++) {
      const a: P = [7, 13 + j * 1.5, z - 33],
        end: P = [9, 13 + j * 1.5, z + 20]
      rope(b, a, end, 3.4, 0.077, brass, 42)
      for (let k = 0; k < 20; k++) {
        const u = k / 20
        b.blob(
          offset(a, 2 * u, -13.6 * u * (1 - u) - 0.17, 53 * u),
          0.22,
          0.44,
          0.22,
          j % 2 ? 0xff4433 : 0xffe58b,
          7,
          4,
          0,
          Light,
        )
      }
    }
  }
  if (i === 6) relics(b, z)
  if (i === 3) {
    // Lake observatory with open ribs and a blue glass core.
    for (const x of [-10, 69]) {
      const p: P = [x, 0, z - 23]
      b.post(p, 10, 4.3, 3, 0xffeca4, 12)
      b.blob(offset(p, 0, 14, 0), 4.32, 5.37, 4.32, 0x13cde6, 18, 10, 0.03, Light)
      for (let j = 0; j < 54; j++) {
        const point = (u: number): P =>
          offset(p, 6 * cos((u * tau) / 54), 14 + 6 * sin((u * tau) / 54), 0.8)
        b.tube(point(j), point(j + 1), 0.16, 0.16, brass)
      }
      for (let j = 0; j < 12; j++) {
        b.tube(radial(p, 4.9, (j * tau) / 12, 10), offset(p, 0, 22, 0), 0.19, 0.084, brass, 7)
      }
      b.post(offset(p, 0, 21, 0), 2, 0.33, 0.1, 0x76ffff, 9, Light)
      block(x, p[2], 4)
    }
  }
  if (i === 2) {
    // Split falls flow over the western cliff, with a stepped hill sanctuary.
    for (const v of [-43, -31]) {
      b.post([-9, -2, z + v], 31, 9, 8.4, 0x535d5d, 9, Ground)
      for (let j = -9; j < 9; j++) {
        const pos = (u: number, t: number): P => [-6 + 13 * t, 29 * (1 - t * t), z + v + u * 0.56]
        for (let a = 0; a < 13; a++) {
          const k = a / 13,
            q = (a + 1) / 13
          b.quad(pos(j, k), pos(j + 1, k), pos(j + 1, q), pos(j, q), j % 4 ? 0x8ad6dc : 0xd4ffff, 15)
        }
        b.blob(pos(j, 1), 1.46, rand(0.33, 1.1), 1.18, 0xb6ffff, 5, 3, 0.24, 15)
      }
      for (let j = 0; j < 3; j++) {
        b.post([-10, 29 + j * 3, z + v], 3, 3.9 - j * 0.87, 3.8 - j * 0.87, 0xffd7a2, 8)
        b.post([-10, 31.8 + j * 3, z + v], 2, 5.6 - j * 0.91, 1.7, accent, 8)
      }
    }
    for (const side of [-1, 1]) {
      const x = side > 0 ? 77 : -18
      for (let j = -4; j <= 4; j++) {
        const h = rand(14, 39)
        b.post([x, 0, z + j * 12], h, 8.6, 7.9, 0x5a6263, 7, Ground)
        pine(b, [x, h, z + j * 12], 10, true)
      }
    }
  }
}

// Stream by distance from the current camera. Every generated collider
// belongs to its chunk and is released with it, including after map jumps.
export function frontier(scene: T.Scene, material: T.Material) {
  function load(key: number) {
    const end = junction - key * length
    const first = blocks.length
    const cells = seeded(key, () => {
      const b = new Batch()
      surface(b, end)
      woods(b, end)
      const meshes = b.cells(material, 82)
      const town = ports.findIndex((p, i) => i > 1 && p.z <= end && p.z > end - length)
      if (town !== -1) {
        port(b, town)
        meshes.push(...b.cells(material, 51))
      }
      return meshes.map((mesh) => {
        const src = mesh.geometry.boundingSphere!
        const dst = src.clone()
        Object.assign(mesh, { boundingSphere: dst })
        scene.add(mesh)
        return { src, dst, mesh }
      })
    })
    const owned = new Set(blocks.slice(first))
    return {
      cells,
      dispose() {
        for (const { mesh } of cells) {
          scene.remove(mesh)
          mesh.geometry.dispose()
        }
        if (owned.size)
          for (let i = blocks.length - 1; i >= 0; i--) if (owned.has(blocks[i])) blocks.splice(i, 1)
      },
    }
  }
  const chunks = new Map<number, ReturnType<typeof load>>()
  return (eye: T.Vector3) => {
    const center = Math.floor((junction - eye.z) / length)
    for (const [key, chunk] of chunks) {
      if (Math.abs(key - center) > 3) {
        chunk.dispose()
        chunks.delete(key)
      }
    }
    for (let key = Math.max(0, center - 3); key <= center + 3; key++) {
      if (junction - key * length < northLimit - 370) continue
      if (!chunks.has(key)) chunks.set(key, load(key))
      for (const { mesh, src, dst } of chunks.get(key)!.cells) {
        mesh.visible = abs(eye.z - src.center.z) < 318 + src.radius
        if (!mesh.visible) continue
        const [u, v] = cylinder(src.center.x, src.center.y, eye.x)
        dst.center.set(u, v, src.center.z)
        dst.radius = src.radius * 1.12
      }
    }
    return chunks.size
  }
}
