import {
  Batch,
  type P,
  Wood,
  Board,
  Bark,
  Light,
  Flag,
  rand,
  offset,
  tint,
  abs,
  sin,
  cos,
  tau,
} from './mesh.ts'
import { timber, brass, dark, lamp, pennant, rope, deckY, block } from './harbor.ts'
import { portZ, quay } from './valley.ts'
import { tree } from './land.ts'
import { cottage } from './village.ts'
import { spire } from './circuit.ts'

const brick = 0xb83a1c
function lanterns(b: Batch, a: P, d: P, shade = brick) {
  const point = (u: number): P => [
    a[0] + (d[0] - a[0]) * u,
    a[1] + (d[1] - a[1]) * u - 5 * u * (1 - u),
    a[2] + (d[2] - a[2]) * u,
  ]
  rope(b, a, d, 1.25, 0.029, dark, 24)
  for (let i = 1; i < 16; i++) {
    const p = point(i / 16)
    if (i % 2 === 0) {
      b.post(offset(p, 0, -0.24, 0), 0.24, 0.014, 0.014, brass)
      b.blob(offset(p, 0, -0.47, 0), 0.22, 0.31, 0.22, i % 4 ? 0xff602c : 0xffbd69, 10, 5, 0.045, Light)
      for (const r of [-0.74, -0.22]) b.post(offset(p, 0, r, 0), 0.065, 0.128, 0.128, brass)
    } else
      b.tri(
        point((i - 0.3) / 16),
        point((i + 0.3) / 16),
        offset(p, 0, -0.43, 0),
        i % 4 === 1 ? 0xffc759 : shade,
        Flag,
      )
  }
}
export function portPier(b: Batch, z: number, shade = brick, lights = true) {
  const x = quay
  for (let i = -90; i < 90; i++)
    b.box(
      [x, deckY - 0.09, z + i * 0.3 + 0.15],
      3.72,
      0.18,
      0.289,
      tint(0xb4754b, rand(0.88, 1.1)),
      0,
      Wood,
    )
  for (const dz of [-21, 0, 21]) {
    for (let i = 6; i < 27; i++)
      b.box(
        [x + i * 0.3 + 0.15, deckY - 0.09, z + dz],
        0.291,
        0.18,
        3.2,
        tint(0xca9265, rand(0.86, 1.02)),
        0,
        Board,
      )
  }
  for (const s of [-1, 1]) {
    b.box([x + s * 1.47, 0.74, z], 0.26, 0.36, 54, timber)
    for (let i = -9; i <= 9; i++) {
      if ((s > 0 && [0, 7].includes(abs(i))) || (s < 0 && abs(i) < 2)) continue
      const p: P = [x + s * 1.66, -1.5, z + i * 3]
      b.post(p, 3.19, 0.132, 0.146, dark, 8, Bark)
      b.post(offset(p, 0, 3.05, 0), 0.118, 0.153, 0.154, brass)
      if (i % 2 === 0) lamp(b, offset(p, 0, 3.19, 0), 1.13)
    }
  }
  if (!lights) return
  for (const k of [-24, -5, 6, 24]) {
    for (const s of [0, 1]) {
      const p: P = [x + 1.57 + s * 11, 0, z + k]
      block(p[0], p[2], 0.13)
      b.post(p, 6.46, 0.137, 0.077, timber, 8, Bark)
      pennant(b, offset(p, 0, 6.36, 0), 2.3, 0.47, shade)
    }
    lanterns(b, [x + 1.57, 6, z + k], [x + 12.57, 6, z + k], shade)
  }
  lanterns(b, [x + 1.57, 5.9, z - 5], [x + 1.57, 5.9, z + 6], shade)
}
export function ember(b: Batch) {
  const z = portZ
  portPier(b, z)
  spire(b, 54, z - 33, 28, brick)
  for (const [i, [u, v, size, n]] of [
    [54, -14, 3.08, 2],
    [54, 12, 3.17, 1],
    [55, 28, 2.78, 2],
    [65, -26, 3, 2],
    [65, -9, 3.4, 3],
    [66, 9, 3.3, 2],
    [72, 18, 3, 2],
    [76, -12, 3, 3],
    [82, -23, 2.9, 2],
    [83, 9, 3.3, 2],
    [-3, 21, 3.6, 2],
    [-5, 10, 3.2, 2],
    [-9, -12, 3.4, 1],
  ].entries()) {
    cottage(b, u, z + v, size, n, [brick, 0xe3801e, 0x74454c][i % 3], u > 0 ? 5 : 0)
  }
  for (const [u, v, h] of [
    [56, -4, 8],
    [56, 5, 9],
    [56, -25, 9],
    [59, 34, 14],
    [62, 19, 11],
    [64, -17, 8],
    [67, 2, 10],
    [-6, 2, 13],
    [-7, 30, 11],
  ])
    tree(b, u, z + v, h, true)
  // A pair of timber paddle wheels stand out against the ochre roofs.
  for (const dz of [-14, 12]) {
    const p: P = [50, 1.96, z + dz]
    b.tube(offset(p, -0.61, 0, 0), offset(p, 1.58, 0, 0), 0.22, 0.22, dark, 12)
  }
}
export function paddleWheel(b: Batch) {
  for (let i = 0; i < 18; i++) {
    const at = (x: number, r: number, j: number): P => [
      x,
      r * sin((tau * j) / 18),
      r * cos((tau * j) / 18),
    ]
    for (const side of [-0.41, 0.41]) {
      b.tube(at(side, 0, i), at(side, 2, i), 0.054, 0.076, timber, 5)
      b.tube(at(side, 1.77, i), at(side, 1.77, i + 1), 0.118, 0.118, brick, 7)
      b.tube(at(side, 1.59, i), at(side, 1.59, i + 1), 0.035, 0.035, brass, 5)
    }
    b.quad(at(-0.48, 1.6, i), at(0.48, 1.6, i), at(0.48, 2.18, i), at(-0.48, 2.18, i), timber)
  }
}
