import {
  Batch,
  type P,
  radial,
  offset,
  tau,
  rand,
  tint,
  pick,
  sin,
  cos,
  Bark,
  Light,
  Flag,
  Shingle,
  Wood,
} from './mesh.ts'
import { timber, dark, brass, copper, pennant, rope, block, blocks, lamp } from './harbor.ts'
import { height } from './land.ts'

const linen = 0xffe1ad
function roof(b: Batch, p: P, r: number, h: number, color: number) {
  const n = 24
  const pos = (a: number, t: number) =>
    radial(p, r * (1 - 0.9 * Math.pow(t, 0.61)), a, h * t + 0.06 * r * Math.sin(6 * a) * (1 - t) ** 4)
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      d = ((i + 1) * tau) / n
    const start = pos(a, 0),
      end = pos(d, 0)
    b.quad(start, end, offset(end, 0, -0.16, 0), offset(start, 0, -0.16, 0), dark)
    b.tube(start, end, 0.052, 0.052, brass, 5)
    b.tri(offset(start, 0, -0.16, 0), offset(end, 0, -0.16, 0), offset(p, 0, 0.24, 0), timber)
    for (let j = 0; j < 9; j++) {
      const t = j / 9,
        u = (j + 1) / 9
      const a0 = pos(a, t),
        a1 = pos(a, u),
        b0 = pos(d, t),
        b1 = pos(d, u)
      b.quad(a0, b0, b1, a1, tint(color, rand(0.89, 1.07)), Shingle)
      b.tube(a0, b0, 0.027, 0.027, tint(color, 0.68), 4, 0, false)
      if (i % 3 === 0) b.tube(a0, a1, 0.051, 0.039, j === 1 ? brass : tint(color, 0.69), 5, 0, false)
    }
  }
  const peak = offset(p, 0, h, 0)
  b.post(peak, 0.22, r * 0.129, r * 0.098, dark, 12)
  b.post(offset(peak, 0, 0.21, 0), 0.41, r * 0.145, 0.029, brass, 12)
  b.post(peak, 1.4, 0.058, 0.029, timber)
  b.blob(offset(peak, 0, 0.8, 0), 0.136, 0.16, 0.136, brass)
  pennant(b, offset(peak, 0, 1.4, 0), r * 0.56, 0.42, 0xed5026)
}

export function cottage(
  b: Batch,
  x: number,
  z: number,
  r: number,
  levels: number,
  color: number,
  rotation = 0,
) {
  const y = Math.max(1.36, height(x, z) + 0.18)
  const p: P = [x, y, z]
  block(x, z, r + 0.35)
  const n = 12
  b.post(offset(p, 0, -0.29, 0), 0.29, r + 0.89, r + 0.89, timber, n, Bark)
  b.post(offset(p, 0, -0.34, 0), 0.073, r + 0.96, r + 0.96, dark, n)
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n
    b.post(radial(p, r + 0.49, a, -y - 2), y + 1.85, 0.158, 0.142, dark, 7, Bark)
    b.tube(radial(p, r + 0.49, a, -1.16), radial(p, r + 0.46, a + 0.42, -0.25), 0.091, 0.076, timber)
  }
  for (let j = 0; j < levels; j++) {
    const o = offset(p, 0, j * 2.87, 0)
    b.post(o, 2.87, r, r, linen, n)
    for (const [base, thick, col] of [
      [0, 0.32, dark],
      [0.35, 0.076, timber],
      [0.75, 0.116, timber],
      [2.19, 0.12, timber],
      [2.63, 0.26, dark],
    ]) {
      b.post(offset(o, 0, base, 0), thick, r + 0.074, r + 0.074, col, n, 0, false)
    }
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) * tau) / n
      const panel = (w: number, h: number, t: number, up: number, col: number, m = 0) =>
        b.box(radial(o, r * 0.966 + t, a, up), 0.075, h, w, col, a, m)
      b.post(radial(o, r, (i * tau) / n), 2.87, 0.108, 0.108, timber, 6, Bark)
      if (i === rotation && !j) {
        panel(1.32, 2.31, 0.045, 1.16, dark)
        panel(1.04, 2.12, 0.09, 1.09, copper, Bark)
        panel(0.53, 0.58, 0.145, 1.61, 0xffb343, Light)
      } else {
        const w = r * 0.33
        panel(w + 0.21, 1.38, 0.028, 1.51, dark)
        panel(
          w,
          1.18,
          0.073,
          1.52,
          (i + j) % 3 === 2 ? 0x386566 : 0xffb84a,
          (i + j) % 3 === 2 ? 0 : Light,
        )
        panel(w + 0.11, 0.071, 0.13, 1.52, timber)
        panel(0.063, 1.32, 0.14, 1.52, timber)
        panel(w + 0.24, 0.124, 0.17, 0.92, timber)
      }
      b.tube(radial(o, r, a, 2.14), radial(o, r + 0.69, a, 2.78), 0.084, 0.079, dark, 5)
      if (j > 0) {
        b.tube(radial(o, r + 0.58, a), radial(o, r + 0.58, a, 0.74), 0.052, 0.052, dark, 5)
        b.tube(
          radial(o, r + 0.58, a, 0.74),
          radial(o, r + 0.58, a + tau / n, 0.74),
          0.064,
          0.064,
          timber,
        )
      }
    }
    if (j) b.post(offset(o, 0, -0.14, 0), 0.156, r + 0.72, r + 0.72, timber, 12)
  }
  const eaves = offset(p, 0, levels * 2.87, 0)
  roof(b, eaves, r + 1.08, r * 1.13, color)
  for (let i = 0; i < 6; i++) {
    const base = radial(eaves, r + 0.76, (i * tau) / 6, -1.06)
    b.post(base, 1, 0.024, 0.024, dark)
    lamp(b, base, 0.88)
  }
  // Striped fabric sunshade over the entry
  const a = ((rotation + 0.5) * tau) / n
  for (let i = -4; i < 4; i++) {
    const pt = (k: number, d: number) =>
      radial(radial(p, r + d, a, 2.61 - d * 0.37), k * 0.36, a + tau / 4)
    const col = i % 2 ? 0xffe1a3 : 0xd84221
    b.quad(pt(i, 0), pt(i + 1, 0), pt(i + 1, 1.33), pt(i, 1.33), col, Flag)
    b.tri(pt(i, 1.33), pt(i + 1, 1.33), offset(pt(i + 0.5, 1.33), 0, -0.23, 0), col, Flag)
  }
}
function bunting(b: Batch, a: P, d: P) {
  const point = (f: number): P => [
    a[0] + f * (d[0] - a[0]),
    a[1] + f * (d[1] - a[1]) - 4 * f * (1 - f) * 1.35,
    a[2] + f * (d[2] - a[2]),
  ]
  rope(b, a, d, 1.35, 0.019, dark, 20)
  for (let i = 0; i < 20; i++) {
    b.tri(
      point((i + 0.1) / 20),
      point((i + 0.9) / 20),
      offset(point((i + 0.5) / 20), 0.14, -0.55, 0),
      [0xf15b26, linen, 0xffae28, copper][i % 4],
      Flag,
      1,
    )
  }
}
export function mill(b: Batch, x: number, z: number) {
  const y = height(x, z)
  const p: P = [x, y - 2, z]
  block(x, z, 3)
  b.post(p, 12, 3.42, 1.7, linen, 14)
  for (let j = 0; j < 6; j++)
    b.post(offset(p, 0, j * 2, 0), 0.24, 3.54 - j * 0.29, 3.52 - j * 0.29, timber, 14)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    b.box(radial(p, 2.35, a, 7.4), 0.36, 1.49, 0.68, dark, a)
    b.box(radial(p, 2.39, a, 7.4), 0.39, 1.31, 0.5, 0xffb533, a, Light)
  }
  roof(b, offset(p, 0, 12, 0), 2.74, 2.85, 0xb4432b)
  const center = offset(p, 3.37, 10.91, 0)
  b.tube(center, offset(center, -2, 0, 0), 0.36, 0.38, timber)
  const rotor = new Batch()
  rotor.blob([0, 0, 0], 0.47, 0.47, 0.47, brass)
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    const tip = (t: number, w: number): P => [w * 0.3, t * sin(a) - w * cos(a), t * cos(a) + w * sin(a)]
    rotor.tube([0, 0, 0], tip(6.91, 0), 0.126, 0.084, timber)
    for (let j = 0; j < 7; j++) {
      const t = 2 + j * 0.68
      rotor.quad(
        tip(t, 0),
        tip(t, 1.18),
        tip(t + 0.65, 1.18),
        tip(t + 0.65, 0),
        j === 5 ? 0xe65428 : linen,
        Flag,
      )
      rotor.tube(tip(t, 0), tip(t, 1.28), 0.03, 0.03, timber, 5)
    }
  }
  return { rotor, center }
}
export function village(b: Batch) {
  cottage(b, -6.8, -1, 2.65, 1, copper)
  cottage(b, -8.6, -16.7, 3.28, 2, 0x357580)
  cottage(b, -5.2, -23.2, 2.21, 1, 0xb24829)
  cottage(b, -11, -35.5, 2.64, 1, copper)
  cottage(b, -9, 15.83, 2.56, 1, 0xb65431)
  cottage(b, -9.4, 26, 3, 2, 0x28747b)
  cottage(b, -22, 12, 2.78, 1, copper, 1)
  cottage(b, -22, -4, 3.21, 2, 0xa23c25)
  cottage(b, -25, -20, 2.69, 1, copper)
  cottage(b, -27, 31, 2.35, 1, copper)
  cottage(b, 1.6, 37, 3.75, 2, 0xc34927)
  bunting(b, [-4, 4.32, -1], [-4.8, 6.92, -16.7])
  bunting(b, [-6, 4.52, 16], [-5.44, 6.88, 26])
  for (const [x, z] of [
    [-12, 21],
    [-13, -10.8],
    [-10, -31.7],
    [-22, -24.8],
    [-17, 4],
    [-28, 17],
    [-37, 19],
    [-14, 32],
  ]) {
    const y = height(x, z)
    b.post([x, y - 0.3, z], 3, 0.11, 0.084, timber, 8, Bark)
    b.post([x, y, z], 0.57, 0.22, 0.133, dark)
    lamp(b, [x, y + 2.7, z], 1.49)
    block(x, z, 0.23)
  }
  for (let i = 0; i < 20; i++) {
    const x = pick([-11.5, -5.2, -16]),
      z = rand(-36, 28),
      y = height(x, z)
    if (Math.abs(z + 30) < 2 || y < 0.8 || blocks.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1))
      continue
    b.post([x, y - 0.19, z], 1.09, 0.39, 0.39, timber, 11, Bark)
    for (const h of [0, 0.61, 0.83]) b.post([x, y + h, z], 0.053, 0.41, 0.41, dark, 11)
    b.post([x, y + 0.9, z], 0.021, 0.34, 0.34, 0xbf8754, 11, Wood)
    block(x, z, 0.45)
  }
  return [mill(b, -35, -25), mill(b, -33, 12)]
}
