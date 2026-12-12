import { portZ, quay, ports, nearestPort } from './valley.ts'
import {
  Batch,
  type P,
  offset,
  radial,
  tau,
  cos,
  sin,
  rand,
  tint,
  Wood,
  Bark,
  Light,
  Flag,
  Board,
  abs,
} from './mesh.ts'

export const timber = 0x76432b,
  dark = 0x482d26,
  brass = 0xcf8936,
  copper = 0x397b76
export const blocks: { x: number; z: number; r: number }[] = []
export function block(x: number, z: number, r: number) {
  blocks.push({ x, z, r })
}
export function lamp(b: Batch, p: P, s: number) {
  let y = 0
  for (const [bottom, top, h, col] of [
    [0.19, 0.19, 0.06, dark],
    [0.22, 0.14, 0.08, brass],
    [0.135, 0.15, 0.32, 0xffcb64],
    [0.24, 0.21, 0.05, dark],
    [0.22, 0.07, 0.15, copper],
    [0.045, 0, 0.11, brass],
  ]) {
    b.post(offset(p, 0, y, 0), h * s, bottom * s, top * s, col, 8, col === 0xffcb64 ? Light : 0)
    y += s * h
  }
  for (let i = 0; i < 4; i++)
    b.post(radial(p, 0.14 * s, (i * tau) / 4, 0.11 * s), 0.36 * s, 0.018 * s, 0.018 * s, dark, 5)
}
export function pennant(b: Batch, p: P, length: number, width: number, col: number) {
  for (let i = 0; i < 14; i++) {
    const f = i / 14,
      g = (i + 1) / 14
    const point = (t: number, side: number) =>
      offset(
        p,
        t * length,
        0.085 * sin(7 * t) + width * (side * (1 - 0.83 * t) - 0.33 * t),
        sin(t * 8) * 0.1 + t * 0.42,
      )
    b.quad(
      point(f, 0),
      point(f, -1),
      point(g, -1),
      point(g, 0),
      i === 2 || i === 4 ? 0xffdd99 : col,
      Flag,
      g,
      f,
    )
  }
}
export function rope(b: Batch, a: P, d: P, dip: number, r: number, color = 0xc0965f, steps = 10) {
  let start = a
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const next: P = [
      a[0] + t * (d[0] - a[0]),
      a[1] + t * (d[1] - a[1]) - 4 * t * (1 - t) * dip,
      a[2] + t * (d[2] - a[2]),
    ]
    b.tube(start, next, r, r, tint(color, i % 2 ? 0.96 : 1), 5, 0, false)
    start = next
  }
}
export const deckY = 1.04
export const links = [-30, -9, 21]
export function onDock(x: number, z: number, margin = 0) {
  const dockZ = z < portZ - 60 ? ports[nearestPort(z)].z : portZ
  return (
    (abs(x - quay) < 1.85 + margin && abs(z - dockZ) < 27 + margin) ||
    (x >= quay - margin &&
      x <= 56 + margin &&
      [0, -21, 21].some((k) => abs(z - dockZ - k) < 1.6 + margin)) ||
    (abs(x) < 1.85 + margin && z >= -34 - margin && z <= 26 + margin) ||
    links.some(
      (k) => abs(z - k) < 1.62 + margin && x >= -11 - margin && x <= (k === -30 ? 9 : 0) + margin,
    )
  )
}
export function pier(b: Batch) {
  for (let i = 0; i < 200; i++) {
    const z = i * 0.3 - 33.85
    b.box(
      [rand(-0.035, 0.035), deckY - 0.09 + rand(-0.008, 0.008), z],
      rand(3.67, 3.77),
      0.18,
      0.288,
      tint(0xba855d, rand(0.81, 1.12)),
      rand(-0.001, 0.001),
      Wood,
    )
    for (const x of [-1.44, 1.44]) b.post([x, deckY - 0.01, z], 0.023, 0.023, 0.019, 0x523c30, 5)
  }
  for (const x of [-1.42, 1.42]) b.box([x, 0.74, -4], 0.26, 0.3, 60, dark, 0, Bark)
  for (const k of links) {
    for (let i = -36; i < (k === -30 ? 30 : 0); i++)
      if (i < -6 || i >= 6)
        b.box(
          [i * 0.3 + 0.15, deckY - 0.093, k],
          0.292,
          0.18,
          3.24,
          tint(0xb28460, rand(0.84, 1.09)),
          0,
          Board,
        )
    for (let i = -10; i <= (k === -30 ? 8 : -4); i += 3)
      if (abs(i) > 2)
        for (const s of [-1, 1]) {
          b.post([i, -1, k + 1.47 * s], 2.22, 0.11, 0.13, timber, 8, Bark)
        }
  }
  for (const s of [-1, 1]) {
    let prev: P | undefined
    for (let i = 0; i <= 20; i++) {
      const z = 26 - i * 3,
        x = 1.71 * s
      if (links.some((k) => (s < 0 || k === -30) && abs(k - z) < 1.7)) {
        prev = undefined
        continue
      }
      const h = rand(1.88, 2.03)
      b.post([x, -1, z], 1 + h, 0.145, 0.128, tint(timber, rand(0.8, 1.1)), 10, Bark)
      b.post([x, h, z], 0.035, 0.144, 0.136, dark, 10)
      b.post([x, h + 0.035, z], 0.021, 0.13, 0.118, 0xd29b65, 10)
      for (const y of [1.16, h - 0.12]) b.post([x, y, z], 0.076, 0.135, 0.135, 0x493832, 10)
      for (let j = 0; j < 4; j++) b.post([x, 1.58 + j * 0.039, z], 0.038, 0.147, 0.147, 0xc59a62, 10)
      const point: P = [x, 1.67, z]
      if (prev) rope(b, prev, point, 0.24, 0.037)
      prev = point
      if (i % 4 === 2 || i === 20) lamp(b, [x, h + 0.055, z], 1.08)
    }
  }
  for (const z of [-33, 25]) {
    b.post([-1.61, 1.1, z], 5, 0.084, 0.039, timber)
    pennant(b, [-1.61, 6, z], 2.32, 0.58, 0xe55229)
  }
}

export function boat(b: Batch, x: number, z: number, s: number, a: number, col: number) {
  for (let i = -3; i <= 3; i++)
    block(x + i * s * cos(a), z + i * s * sin(a), s * (1.29 - 0.085 * i * i))
  const pt = (u: number, v: number, w: number): P => [
    x + s * (cos(a) * u - sin(a) * w),
    v * s,
    z + s * (cos(a) * w + sin(a) * u),
  ]
  const hull = (u: number, f: number) =>
    pt(u, 0.64 + 0.043 * u * u + f * 0.81, (1 - (u * u) / 16) * 1.27 * (1 + f * 0.29))
  for (const side of [-1, 1]) {
    const point = (u: number, f: number) =>
      side === 1
        ? hull(u, f)
        : pt(u, 0.64 + 0.043 * u * u + f * 0.81, -(1 - (u * u) / 16) * 1.27 * (1 + f * 0.29))
    for (let i = -4; i < 4; i++) {
      for (let j = -5; j < 0; j++)
        b.quad(
          point(i, j * 0.24),
          point(i + 1, j * 0.24),
          point(i + 1, (j + 1) * 0.24),
          point(i, (j + 1) * 0.24),
          [dark, timber, 0x2c5458, 0xe8b56a, 0x4a3027][j + 5],
        )
      b.tube(point(i, 0), point(i + 1, 0), 0.075 * s, 0.075 * s, brass, 5)
    }
    rope(b, pt(3.95 * side, 1.27, 0), pt(0, 8.32, 0), 0.06 * s, 0.022 * s, dark)
  }
  b.box(pt(-0.4, 0.49, 0), 4.8 * s, 0.16 * s, 1.64 * s, timber, a)
  b.tube(pt(0, 0.38, 0), pt(0, 8.8, 0), 0.109 * s, 0.048 * s, timber)
  pennant(b, pt(0, 8.8, 0), 1.45 * s, 0.41 * s, col)
  for (const side of [-1, 1]) {
    const h = side < 0 ? 6.35 : 5.17
    const sail = (u: number, v: number) =>
      pt(
        side * (0.12 + u * (3.33 - v * 3.13)),
        1.47 + h * v + 0.42 * u * (1 - v),
        sin(u * 3.14) * 0.73 * (1 - v),
      )
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 14; j++) {
        const u = i / 7,
          v = j / 14
        b.quad(
          sail(u, v),
          sail(u + 1 / 7, v),
          sail(u + 1 / 7, v + 1 / 14),
          sail(u, v + 1 / 14),
          tint(j === 2 || j === 3 || j === 11 || (side > 0 && j > 4) ? 0xffe6ad : col, 1 - i * 0.021),
          Flag,
        )
      }
    b.tube(sail(0, 0), sail(1, 0), 0.05 * s, 0.054 * s, dark)
  }
}
