import {
  Batch,
  type P,
  cos,
  sin,
  tau,
  abs,
  rand,
  pick,
  offset,
  radial,
  Light,
  Grass,
  Leaf,
  Board,
  Bark,
  Ground,
} from './mesh.ts'
import { lamp, block, blocks, brass, copper, dark, timber, pennant } from './harbor.ts'
import { bridges, bridge, trail, seam, circumference } from './ring.ts'
import { height, pine } from './land.ts'
import { cottage } from './village.ts'

function crossings(b: Batch) {
  for (const [i, [left, right]] of bridges.entries()) {
    const point = (x: number, s: number, h = 0): P => [x, bridge(x, trail) + h, trail + s * 1.56]
    const accent = [copper, 0xb34729, 0x426999, 0x327866][i]
    for (let x = left; x < right; x += 0.5) {
      const y = bridge(x + 0.25, trail)
      b.box(
        [x + 0.25, y - 0.119, trail],
        0.492,
        0.23,
        3.38,
        pick([0xbb9164, 0xb58962, 0xca9b6a]),
        0,
        Board,
      )
      for (const side of [-1, 1]) {
        b.tube(point(x, side, 0.81), point(x + 0.5, side, 0.81), 0.064, 0.064, accent, 5, 0, false)
        b.tube(point(x, side, 0.24), point(x + 0.5, side, 0.24), 0.038, 0.038, brass, 4, 0, false)
        if ((x - left) % 2 === 0) {
          b.post(point(x, side, -0.32), 1.24, 0.09, 0.082, dark, 6, Bark)
          b.post(point(x, side, 0.9), 0.09, 0.103, 0.104, brass)
          if ((x - left) % 8 === 0) {
            b.post(point(x, side, -4), 4, 0.19, 0.16, timber, 7, Bark)
            lamp(b, point(x, side, 0.99), 0.95)
          }
        }
      }
    }
    for (const x of [left, right]) {
      for (const side of [-1, 1]) {
        b.post(point(x, side, -2), 6, 0.13, 0.1, accent)
        b.post(point(x, side, 3.71), 0.39, 0.18, 0, brass)
        for (let j = 0; j <= i; j++)
          b.post(point(x, side, 1.49 + j * 0.21), 0.09, 0.115, 0.115, 0xffdb8b, 8, Light)
      }
      b.tube(point(x, -1, 3.39), point(x, 1, 3.39), 0.15, 0.15, dark, 8)
      pennant(b, point(x, 1, 3.93), 2.4, 0.6, accent)
    }
  }
}
function orrery(b: Batch, p: P, r: number) {
  block(p[0], p[2], r * 0.64)
  b.post(offset(p, 0, -2, 0), 2.52, r * 0.83, r * 0.77, 0xe5c699, 16)
  b.post(offset(p, 0, 0.48, 0), r * 0.82, r * 0.48, r * 0.28, copper, 12)
  b.post(offset(p, 0, r * 0.8, 0), 0.35, r * 0.42, r * 0.42, brass, 16)
  const center = offset(p, 0, r * 1.9, 0)
  b.blob(center, 0.28 * r, 0.28 * r, 0.28 * r, 0xffd05a, 12, 7, 0.04, Light)
  for (let j = 0; j < 3; j++) {
    const pos = (a: number) => radial(center, r * cos(a), j * 2.17, r * sin(a))
    for (let i = 0; i < 60; i++) {
      b.tube(
        pos((tau * i) / 60),
        pos((tau * (i + 1)) / 60),
        0.109,
        0.109,
        j === 1 ? copper : brass,
        6,
        0,
        false,
      )
      if (i % 10 === 0) b.blob(pos((tau * i) / 60), 0.23, 0.23, 0.23, 0xffdd80, 6, 3, 0, Light)
    }
  }
}
function spire(b: Batch, x: number, z: number, h: number, accent: number) {
  const p: P = [x, height(x, z), z]
  block(x, z, 3.05)
  for (let j = 0; j < 6; j++) {
    const start = offset(p, 0, (j * h) / 6, 0)
    const w = 3 - j * 0.3
    b.post(start, h / 6, w, w - 0.3, j % 2 ? accent : 0xffeec4, 12)
    b.post(start, 0.33, w + 0.16, w + 0.17, dark, 12)
    for (let i = 0; i < 8; i++)
      b.post(radial(start, w, (tau * i) / 8, h * 0.06), 1.15, 0.158, 0.155, brass, 5, Light)
  }
  b.post(offset(p, 0, -3, 0), 3, 3.5, 3, 0x766962, 12)
  b.post(offset(p, 0, h, 0), 0.62, 3, 3, dark, 12)
  b.post(offset(p, 0, h + 0.62, 0), 2.13, 1.56, 1.56, 0xffce62, 12, Light)
  for (let i = 0; i < 8; i++) b.post(radial(p, 1.6, (tau * i) / 8, h), 3, 0.1, 0.1, dark)
  b.post(offset(p, 0, h + 2.74, 0), 3.55, 2.68, 0.03, accent, 12)
  pennant(b, offset(p, 0, h + 6.29, 0), 4.6, 0.78, 0xe85c29)
}

export function circuit(b: Batch) {
  crossings(b)
  spire(b, 72, -51, 21, 0xa43b29)
  spire(b, 188, -14, 26, 0xbb512a)
  spire(b, 640, -8, 24, copper)
  orrery(b, [400, height(400, -10), -10], 6)
  orrery(b, [394, height(394, -45), -45], 3.6)
  for (const [x, z] of [
    [80, 18],
    [86, 9],
    [172, -6],
    [165, -14],
    [253, 29],
    [256, 17],
    [413, 13],
    [408, 19],
    [476, -43],
    [576, 35],
    [646, 8],
    [658, 16],
  ]) {
    cottage(b, x, z, rand(2.4, 3.5), pick([1, 2]), pick([0xbe4929, copper, 0x355676]))
  }
  for (let i = 0; i < 2100; i++) {
    const x = rand(59, seam + circumference),
      z = rand(-65, 65),
      y = height(x, z)
    if (abs(x - 400) < 7 && z > trail && z < -4) continue
    if (y < 1.45 || abs(z - trail) < 5 || blocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1.5))
      continue
    const h = rand(2.8, 10)
    if (x > 530 || i % 3 === 0) pine(b, [x, y - 0.3, z], h)
    else {
      block(x, z, 0.37)
      b.post([x, y - 0.55, z], h * 0.72, 0.29, 0.13, timber, 5, Bark)
      const col =
        x < 320
          ? pick([0xf19627, 0xf5b432, 0xe75825, 0xb09727])
          : pick([0xcc6688, 0xf69c9a, 0x9a70a2, 0xad5363])
      b.blob([x, y + 0.7 * h, z], h * 0.28, h * 0.35, h * 0.28, col, 6, 4, 0.21, Leaf)
    }
  }
  // Mountain belts mark the ends of the walkable section along the axis.
  for (const sign of [-1, 1])
    for (let i = 0; i < 156; i++) {
      const x = rand(seam, seam + circumference),
        z = sign * rand(95, 178)
      const h = rand(10, 35) * Math.min(1, Math.abs(x - 18) / 49 + 0.04)
      if (h < 5) continue
      b.blob(
        [x, -2, z],
        rand(15, 34),
        h,
        rand(13, 27),
        pick([0x356757, 0x455956, 0x5b715b]),
        9,
        5,
        0.28,
        Ground,
      )
      for (let j = 0; j < 9; j++) {
        const p: P = [x + rand(-12, 12), 0, z - sign * rand(18, 32)]
        pine(b, p, rand(6, 14), true)
      }
    }
  for (let x = 68; x < 720; x += 12) {
    if (bridge(x, trail)) continue
    const z = trail + 2.43,
      y = height(x, z)
    if (y < 0.4) continue
    b.post([x, y - 0.28, z], 1.36, 0.11, 0.09, timber)
    lamp(b, [x, y + 1.08, z], 0.92)
  }
}
export function roadside(b: Batch) {
  for (let i = 0; i < 33000; i++) {
    const x = rand(55, 726),
      z = i % 4 ? trail + rand(-9, 9) : rand(-48, 47),
      y = height(x, z)
    if (y < 0.28 || abs(z - trail) < 1.57) continue
    const col = x < 320 ? 0xdfaa49 : x < 520 ? 0xba76ab : 0x8dbd53
    for (let j = 0; j < 3; j++) {
      const p: P = [x, y - 0.16, z],
        tip = radial(p, 0.21, j * 2.1, rand(0.41, 0.91))
      b.tri(radial(p, -0.095, j), radial(p, 0.095, j), tip, j ? 0x829c35 : col, Grass, 0.15)
      if (!j)
        b.tri(
          offset(tip, 0.09, -0.03, 0),
          offset(tip, -0.09, -0.09, 0),
          offset(tip, 0, 0.08, 0.078),
          col,
          Leaf,
        )
    }
  }
}
