import {
  Batch,
  type P,
  abs,
  sin,
  cos,
  tau,
  min,
  max,
  hypot,
  offset,
  radial,
  rand,
  pick,
  tint,
  Ground,
  Bark,
  Leaf,
  Grass,
} from './mesh.ts'
import { links, onDock, block, blocks } from './harbor.ts'
const saturate = (v: number) => max(0, min(1, v))
function smooth(v: number) {
  v = saturate(v)
  return v * v * (3 - 2 * v)
}
export function shore(z: number) {
  return (
    -5.9 +
    1.75 * sin(z * 0.28) +
    1.25 * cos(z * 0.56) +
    10 * smooth((-z - 31) / 14) +
    23 * smooth((z - 23) / 12)
  )
}
export function height(x: number, z: number) {
  const d = shore(z) - x
  const inland = smooth((-x - 10) / 16),
    hill = smooth((d - 9) / 26)
  const base = 1.25 + sin(x * 0.74 + z * 0.35) * 0.14 + sin(z * 0.78) * 0.083
  const slope =
    3.2 + 2 * sin(z * 0.174 + x * 0.084) + 2.3 * cos(x * 0.194 - z * 0.052) + sin(x * 0.41) * 0.4
  const knoll = 6 * smooth(1 - hypot(x + 34, z + 25) / 19)
  return min(base + inland * slope * hill + knoll, d * 0.52 + 0.18) + 0.38 * smooth((z - 26) / 10)
}
function lane(z: number) {
  return -15 + 1.84 * sin(z * 0.18)
}
export function path(x: number, z: number) {
  let d = abs(x - lane(z))
  if (x >= lane(z) - 0.4) for (const k of links) d = min(d, abs(z - k))
  if (x < lane(z) + 0.3) d = min(d, abs(z + 27 + 2 * sin(x * 0.22)), abs(z - 19 - 3 * sin(x * 0.16)))
  return d
}
function ground(b: Batch) {
  const step = 0.65
  let last: P[] = []
  for (let z = -70; z <= 71; z += step) {
    const row: P[] = []
    for (let x = -76; x < 20; x += step) {
      const i = row.length
      const u = x + rand(-0.14, 0.14),
        v = z + rand(-0.14, 0.14)
      const p: P = [u, height(u, v), v]
      row.push(p)
      if (i && last.length && p[1] > -1.6) {
        const color = (a: P, c: P, d: P) => {
          const xx = (a[0] + c[0] + d[0]) / 3,
            zz = (a[2] + c[2] + d[2]) / 3
          const grass = tint(0x91ae42, 0.9 + 0.16 * sin(xx * 0.43 + zz * 0.47) + 0.08 * cos(zz * 1.45))
          return tint(
            p[1] < 0.35 || path(xx, zz) < rand(0.91, 1.36) ? 0xdbaf72 : grass,
            rand(0.94, 1.055),
          )
        }
        b.tri(last[i - 1], last[i], p, color(last[i - 1], last[i], p), Ground)
        b.tri(last[i - 1], row[i - 1], p, color(last[i - 1], row[i - 1], p), Ground)
      }
    }
    last = row
  }
}
function pine(b: Batch, p: P, h: number, far = false) {
  const green = pick([0x286453, 0x32725d, 0x1e5249, 0x44765a, 0x547c49, 0x235547])
  if (!far) {
    b.post(p, h * 0.86, h * 0.035, h * 0.009, 0x624231, 5)
    block(p[0], p[2], 0.16 + h * 0.03)
  }
  for (let j = 0; j < (far ? 2 : 5); j++) {
    const k = far ? j * 0.29 : j * 0.14
    b.post(
      offset(p, 0, h * (k + (far ? 0 : 0.16)), 0),
      (far ? 0.73 : 0.33) * h,
      h * (0.235 - k * 0.22),
      0,
      tint(green, 0.76 + 0.7 * k),
      far ? 5 : 8,
      0,
      !far,
    )
  }
}
export function tree(b: Batch, x: number, z: number, h: number, amber = false) {
  const p: P = [x, height(x, z) - 0.19, z]
  block(x, z, h * 0.052)
  const center = offset(p, -h * 0.073, h * 0.385, 0)
  b.tube(p, center, h * 0.058, h * 0.035, 0x5a3829, 8, Bark)
  for (let i = 0; i < 8; i++) {
    b.tube(offset(p, 0, 0.8, 0), radial(p, rand(0.5, 1.1), i), 0.24, 0.12, 0x593125, 6, Bark)
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      e = i / 9
    const elbow = radial(center, h * (1 - e) * 0.19, a, h * (0.12 + 0.18 * e))
    const crown = radial(elbow, h * (1 - e) * 0.21, a, h * (0.16 + 0.24 * e))
    b.tube(center, elbow, h * 0.031, h * 0.021, 0x58372b, 6, Bark)
    b.tube(elbow, crown, h * 0.021, h * 0.008, 0x75412c, 6, Bark)
    const color = amber
      ? pick([0xee8c23, 0xf8ba2b, 0xd6641c])
      : pick([0x9abc38, 0x6fa52f, 0x94b332, 0x447e2f, 0x609533])
    b.blob(crown, h * 0.209, h * 0.156, h * 0.195, tint(color, 0.77), 8, 5, 0.23, Leaf)
    for (let j = 0; j < 16; j++) {
      const r = rand(0.09, 0.265)
      const end = radial(crown, h * r, j * 2.4, h * (rand(0.095, 0.24) - r * 0.55))
      b.blob(end, h * 0.113, h * 0.098, h * 0.108, tint(color, rand(0.9, 1.18)), 5, 3, 0.32, Leaf)
      for (let k = 0; k < 7; k++) {
        const tip = radial(end, h * 0.122, k * 2.4, rand(-0.63, 0.63))
        b.tri(
          radial(tip, 0.2, k),
          radial(tip, -0.22, k),
          offset(tip, 0.16, 0.26, 0.18),
          tint(color, rand(0.81, 1.24)),
          Leaf,
        )
      }
    }
  }
}
export function garden(b: Batch) {
  ground(b)
  for (let i = 0; i < 670; i++) {
    const z = rand(-69, 70),
      x = rand(-65, -8)
    if (
      (x < -41 || abs(z) > 48 || rand() < 0.06) &&
      !(z < -18 && z > -37 && x > -36) &&
      path(x, z) > 2.4 &&
      height(x, z) > 1 &&
      !blocks.some((o) => hypot(x - o.x, z - o.z) < o.r + 1)
    )
      pine(b, [x, height(x, z) - 0.17, z], rand(3, 14))
  }
  for (const [x, z, h] of [
    [-8, 8, 9],
    [-12, -4, 8],
    [-10, -25, 8],
    [-13, 14, 9],
    [-20, -12, 12],
    [-9, 30, 8],
    [7, 37, 10],
    [-26, 25, 9],
    [-32, -17, 8],
    [-21, -38, 7],
    [-24, 3, 10],
    [-40, 6, 11],
  ]) {
    tree(b, x, z, h, z === 14 || x === -32 || x === -21)
  }
  for (let i = 0; i < 560; i++) {
    const z = rand(-52, 49),
      x = shore(z) + rand(-2.2, 1.6)
    if (onDock(x, z, 0.8)) continue
    const s = rand(0.13, 1.25)
    b.blob(
      [x, height(x, z) - s * 0.28, z],
      s,
      s * rand(0.6, 1.25),
      s * 0.85,
      pick([0x756862, 0x676058, 0x9c8a73, 0x777975, 0x7d7666]),
      6,
      3,
      0.29,
      Ground,
    )
  }
  for (let i = 0; i < 1550; i++) {
    const x = rand(-40, -1),
      z = rand(-43, 41)
    if (path(x, z) > 1.32 || height(x, z) < 0 || onDock(x, z, 0.3)) continue
    b.blob([x, height(x, z), z], 0.18, 0.055, 0.128, pick([0xc19368, 0xf0cc8e, 0x99795a]), 4, 2)
  }
}
export function meadow(b: Batch) {
  for (let i = 0; i < 28000; i++) {
    const z = rand(-48, 46),
      x = rand(-42, 8),
      y = height(x, z)
    if (y < 0.05 || path(x, z) < rand(0.86, 1.39) || onDock(x, z, 0.1)) continue
    const p: P = [x, y - 0.095, z]
    const h = rand(0.18, 0.62) * (0.84 + 0.32 * sin(z * 0.73 + x * 0.56))
    const grass = pick([0x769522, 0x8cab24, 0xb6c634, 0x55852b, 0x659632, 0xc4c545, 0x57803b])
    for (let j = 0; j < 5; j++) {
      const q = radial(p, rand(0.06, 0.31), j * 2.4)
      b.tri(
        radial(q, 0.064, j),
        radial(q, -0.064, j),
        radial(q, 0.155, j * 2.4, rand(0.55, 1.32) * h),
        tint(grass, rand(0.84, 1.19)),
        Grass,
        h * 0.33,
      )
    }
    if (i % 9 === 0) {
      const col = pick([0xffbc21, 0xffd237, 0xfff8da, 0xfff7d5, 0xf55829, 0xb29cff])
      for (let j = 0; j < 3; j++) {
        const q = radial(p, 0.186, j * 2.1, h + rand(0.04, 0.39))
        b.tri(p, offset(p, 0.045, 0, 0.032), q, 0x43612a, Grass, 0.136)
        for (let k = 0; k < 5; k++)
          b.tri(
            radial(q, 0.103, (k * tau) / 5, 0.06),
            radial(q, 0.09, ((k + 0.83) * tau) / 5, 0.077),
            q,
            col,
            Leaf,
          )
      }
    }
  }
}
export function distant(b: Batch) {
  // Receding ranges on both sides of the estuary.
  for (let layer = 0; layer < 4; layer++) {
    const radius = 158 + layer * 138
    for (let j = 0; j < 86; j++) {
      const a = (j * tau) / 86
      if (abs(cos(a)) < 0.17 && layer < 3) continue
      const h =
        (16 + layer * 13) *
        (1.19 + cos(a * 9 + layer) * 0.35 + cos(a * 14) * 0.15) *
        rand(0.63, 1.52) *
        (0.22 + 0.78 * smooth(abs(cos(a)) / 0.58))
      const x = cos(a) * radius,
        z = sin(a) * radius
      const w = rand(13, 30) + layer * 14
      const color = pick([0x36705c, 0x426457, 0x345c56, 0x456a5a])
      b.blob([x, -4, z], w, h, w, color, 10, 6, 0.29, Ground)
      if (layer === 0 && h > 10)
        for (let k = 0; k < 34; k++) {
          const f = rand(-0.81, 0.81)
          const base = h * (0.62 - 0.37 * f * f) * rand(0.66, 1.06)
          b.post([x - w * 0.61, -1, z + w * f], base + 1, 3.1, 1.12, color, 5, 0, false)
          pine(b, [x - w * 0.61, base, z + w * f], rand(2, 7), true)
        }
    }
  }
  for (const [x, z, w, h] of [
    [64, -65, 18, 8],
    [84, -7, 16, 10],
    [36, 64, 23, 15],
    [-48, -83, 33, 17],
    [-70, 53, 33, 33],
    [110, -49, 29, 28],
    [-95, -8, 44, 48],
  ]) {
    b.blob([x, -3, z], w, h + 3, w * 0.72, 0x646557, 13, 6, 0.17, Ground)
    for (let j = 0; j < 52; j++) {
      const a = rand(0, tau),
        r = rand(0.21, 1.06)
      const p: P = [x + w * r * cos(a), -0.8, z + w * r * sin(a) * 0.72]
      const top = h * (1.16 - r * 0.73) * rand(0.71, 1.15)
      b.post(p, top, 5, 3.1, pick([0x726a5c, 0x555753, 0x716862]), 7, Ground)
      b.blob(offset(p, 0, top, 0), 3.35, 1.77, 3.35, 0x73903c, 7, 3, 0.16, Leaf)
      for (let k = 0; k < 3; k++) pine(b, radial(p, 1.82, k * 2.1, top), rand(2, 7), true)
    }
  }
}
