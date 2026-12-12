import { Batch, type P, cos, sin, tau, offset, rand, pick, seeded, Light } from './mesh.ts'
import { riverBed } from './land.ts'

// The submerged passage runs beneath the dry ridge between the two rivers.
// Use the same elliptical sections for walls and swimmer clearance.
export const westMouth = 32,
  eastMouth = 206,
  passageZ = -11,
  passageDepth = 5.1
export function section(x: number) {
  const hall = Math.exp(-(((x - 115) / 11) ** 2))
  return { w: 3.86 + 0.39 * cos(x * 0.36) + 4.62 * hall, h: 2.68 + 0.18 * sin(x * 0.51) + 1.05 * hall }
}
export function inTunnel(x: number, z: number, depth: number) {
  if (x < westMouth || x > eastMouth) return false
  const { w, h } = section(x)
  return ((z - passageZ) / (w - 0.38)) ** 2 + ((depth - passageDepth) / (h - 0.37)) ** 2 < 1
}
export function roofed(x: number, z: number, depth: number) {
  return (
    depth > 0 &&
    inTunnel(x, z, depth) &&
    (-riverBed(x, z) < depth + 0.72 || (x > westMouth + 3 && x < eastMouth - 3))
  )
}

export function cavern() {
  const b = new Batch()
  const vertex = (x: number, j: number): P => {
    const { w, h } = section(x)
    const a = (j * tau) / 20
    const scale = 1 + 0.046 * sin(j * 2.14 + x * 1.9)
    return [x, -passageDepth + h * scale * sin(a), passageZ + w * scale * cos(a)]
  }
  for (let x = westMouth; x < eastMouth; x++) {
    for (let j = 0; j < 20; j++) {
      const color = pick([0x586561, 0x657178, 0x437372, 0x405c62, 0x697579])
      b.quad(vertex(x, j), vertex(x + 1, j), vertex(x + 1, j + 1), vertex(x, j + 1), color, 20)
      if (x % 14 === 4) {
        b.tube(vertex(x, j), vertex(x, j + 1), 0.093, 0.093, 0xb18554, 5)
        if (j % 5 === 0) b.blob(vertex(x, j), 0.21, 0.23, 0.25, 0x71ffdf, 7, 4, 0.06, 17)
      }
      if (rand() < 0.067) {
        const p = vertex(x, j)
        b.tube(
          p,
          [x + 0.21, -passageDepth + (p[1] + passageDepth) * 0.78, passageZ + (p[2] - passageZ) * 0.8],
          0.19,
          0.02,
          pick([0x91fff0, 0x5497db, 0x6e8bdb]),
          6,
          17,
        )
      }
    }
  }
  // Amber lamps and the little windows along both sides of the hollow.
  for (const x of [110, 115, 120])
    for (const s of [-1, 1]) {
      const p: P = [x, -7.96, passageZ + 5.37 * s]
      b.post(p, 3.02, 1.86, 1.7, 0x28746b, 12)
      b.post(offset(p, 0, 3, 0), 0.21, 2.21, 2.21, 0xb58250, 12)
      b.blob(offset(p, 0, 3.19, 0), 2.19, 1.2, 2.19, 0x44928b, 16, 6, 0.04)
      for (const dx of [-0.92, 0, 0.92]) {
        const q = offset(p, dx, 1.96, -1.57 * s)
        b.box(q, 0.64, 0.94, 0.44, 0xffbd4c, 0, 17)
        b.box(offset(q, 0, 0, -0.24 * s), 0.68, 0.056, 0.06, 0x4a413c)
      }
    }
  for (const x of [westMouth, eastMouth]) {
    for (const s of [-1, 1]) {
      const p: P = [x, -9.7, passageZ + s * 4.17]
      b.post(p, 6, 0.52, 0.31, 0x557780, 8)
      b.post(offset(p, 0, 6, 0), 0.71, 0.33, 0.33, 0xffda5e, 8, Light)
      b.post(offset(p, 0, 6.72, 0), 0.4, 0.56, 0, 0xa98a37, 8)
    }
  }
  return b
}
export const buildCavern = () => seeded(4247, cavern)
