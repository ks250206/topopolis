import {
  Batch,
  type P,
  Ground,
  Grass,
  Leaf,
  Bark,
  Light,
  rand,
  pick,
  offset,
  tint,
  radial,
  abs,
  sin,
  tau,
} from './mesh.ts'
import { block } from './harbor.ts'
import { height, bank } from './land.ts'
import { channel, gorge, portZ } from './valley.ts'

// Colour and canopy shapes change along the river, from spruce to aspen to maple.
function grove(b: Batch, x: number, z: number, h: number, y: number) {
  const autumn = z < -1000
  const tree: P = [x, y - 0.43, z]
  const col = autumn
    ? pick([0xb53e17, 0xf9ae21, 0xb54116, 0x9a461c, 0xf47016])
    : pick([0x588623, 0xc9b835, 0x98ac29, 0xa3c248])
  b.post(tree, 0.74 * h, 0.039 * h, 0.018 * h, 0x62412b, 5, Bark)
  for (let i = 0; i < 5; i++) {
    const tip = radial(
      tree,
      i === 4 ? 0 : h * 0.18,
      i * 2.4,
      h * rand(0.57, 0.75) + (i === 4 ? 0.17 * h : 0),
    )
    b.tube(offset(tree, 0, 0.37 * h, 0), tip, 0.017 * h, 0.008 * h, 0x543834, 4, Bark, false)
    b.blob(tip, h * 0.18, h * rand(0.18, 0.29), h * 0.18, tint(col, rand(0.78, 1.25)), 5, 3, 0.26, Leaf)
  }
}
function spruce(b: Batch, x: number, z: number, h: number, y: number, detail: boolean) {
  const green = pick([0x37755d, 0x1e5041, 0x6c8b40, 0x175049, 0x24605b, 0x25483a])
  if (detail) b.post([x, y - 0.65, z], h * 0.77, h * 0.031, h * 0.012, 0x60402c, 5, Bark)
  const n = detail ? 4 : 2
  for (let k = 0; k < n; k++) {
    const s = k / n
    b.post(
      [x, y + h * (detail ? 0.13 : 0.01) + s * 0.63 * h, z],
      h * (detail ? 0.39 : 0.7),
      h * (0.21 - 0.146 * s),
      0,
      tint(green, 0.79 + s * 0.8),
      detail ? 7 : 5,
      Leaf,
      detail,
    )
  }
}

export function valley(b: Batch, start: number) {
  // Build in strips to keep peak memory bounded on mobile GPUs.
  for (let i = 0; i < 880; i++) {
    const z = rand(start, start + 200)
    const { center, width } = channel(z)
    const side = i % 2 ? 1 : -1
    const edge = center + side * width
    const x = edge + rand(2.7, 69) * side
    if ((abs(z - portZ) < 43 && x > 37 && x < 85) || z > -73) continue
    const y = height(x, z)
    if (y < 0.65) continue
    const h = rand(3.6, 15)
    if (x < 105 && x > -60) block(x, z, h * 0.028)
    if (z < -737 && i % 4 > 0) grove(b, x, z, h * 0.75, y)
    else spruce(b, x, z, h, y, abs(x - edge) < 27)
  }
  // Distant treelines on the other side of the tube.
  for (let i = 0; i < 1700; i++) {
    const x = rand(117, 690),
      z = rand(start, start + 200)
    const y = height(x, z)
    if (y > 1.5) spruce(b, x, z, rand(4, 12), y - 0.49, false)
  }
  for (let i = 0; i < 840; i++) {
    const z = rand(start, start + 200)
    const { center, width } = channel(z)
    const s = i % 2 ? 1 : -1
    const x = center + (width + rand(-1, 3.8)) * s
    if (abs(z - portZ) < 34 && s > 0) continue
    if ((s < 0 && abs(z + 494) < 8) || (s > 0 && abs(z + 638) < 8)) continue
    const cliff = gorge(z)
    const h = rand(0.19, 1.52) * (1 + cliff * 0.92)
    const p: P = [x, height(x, z) - 0.25 * h, z]
    const rock = pick([0x706761, 0x8a8277, 0x464f55, 0x514e4d, 0x9a876b])
    if (cliff > 0.5 && i % 3 === 0 && bank(x, z) > 0.75) {
      const size = rand(3, 13)
      b.post(offset(p, 0, -2, 0), size, 2.1, 1.45, rock, 6, Ground)
      b.post(offset(p, 0, size - 2, 0), 0.56, 1.51, 1.34, 0x62844b, 6, Leaf)
      block(x, z, 1.76)
    } else b.blob(p, h, h * rand(0.56, 1.27), h * 1.14, rock, 5, 3, 0.26, Ground)
    if (cliff < 0.3) {
      for (let j = 0; j < 6; j++) {
        const q = radial(p, rand(0.31, 1.6), j * 2.4)
        q[1] = height(q[0], q[2]) - 0.18
        b.tri(
          radial(q, 0.17, j),
          radial(q, -0.17, j),
          offset(q, 0.17, rand(0.7, 1.82), 0.14),
          pick([0xbfbd46, 0x697323, 0x4e9028]),
          Grass,
          0.18,
        )
      }
    }
  }
  // Sheltered red water lilies float along the shallows of the wide reach.
  if (start === -1070 || start === -870)
    for (let i = 0; i < 450; i++) {
      const z = rand(start, start + 200)
      if (z > -746) continue
      const { center, width } = channel(z)
      const x = center + (i % 2 ? 1 : -1) * (width - rand(0.9, 6.1)),
        r = rand(0.11, 0.41)
      b.post([x, -0.055, z], 0.081, r, r * 0.94, 0x719134, 7)
      if (i % 3 === 0)
        for (let j = 0; j < 7; j++) {
          const petal = (j / 7) * tau
          const p: P = [x, 0.044, z]
          b.tri(
            radial(p, 0.08, petal - 1),
            radial(p, 0.08, petal + 1),
            radial(p, 0.121, petal, 0.162),
            j % 2 ? 0xff6781 : 0xffdeb7,
            Light,
          )
        }
    }
}

// Water sheets follow the shape of the bank, with foam where they meet the river.
export function falls(b: Batch) {
  for (const [z, side] of [
    [-494, -1],
    [-638, 1],
    [-2990, 1],
    [-3070, -1],
  ]) {
    for (let i = -16; i < 16; i++) {
      const strand = (j: number, t: number): P => {
        const v = z + j * 0.38
        const { center, width } = channel(v)
        const a = height(center + side * (width + 10), v)
        return [center + side * (width + 10 - 13 * t), a * (1 - t * t) + sin(t * 10 + j) * 0.13, v]
      }
      for (let j = 0; j < 18; j++) {
        const m = j / 18,
          n = (j + 1) / 18
        b.quad(
          strand(i, m),
          strand(i + 1, m),
          strand(i + 1, n),
          strand(i, n),
          i % 4 ? 0x7ddde2 : 0xd4ffff,
          15,
        )
      }
      const p = strand(i, 1)
      b.blob(p, rand(0.67, 1.28), 0.45, 0.78, 0xd9fff5, 5, 3, 0.28, 15)
    }
  }
}
