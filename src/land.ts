import { canal, gorge, junction, portDistance, portZ, smooth } from './valley.ts'
import { mountain, mountainTint } from './peak.ts'
import {
  Batch,
  type P,
  abs,
  sin,
  cos,
  tau,
  min,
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
import { seam, wrap, river, trail, circumference } from './ring.ts'
export function shore(z: number) {
  return (
    -5.9 +
    1.75 * sin(z * 0.28) +
    1.25 * cos(z * 0.56) +
    10 * smooth((-z - 31) / 14) +
    23 * smooth((z - 23) / 12)
  )
}
function villageHeight(x: number, z: number) {
  const d = shore(z) - x
  const inland = smooth((-x - 10) / 16),
    hill = smooth((d - 9) / 26)
  const base = 1.25 + sin(x * 0.74 + z * 0.35) * 0.14 + sin(z * 0.78) * 0.083
  const slope =
    3.2 + 2 * sin(z * 0.174 + x * 0.084) + 2.3 * cos(x * 0.194 - z * 0.052) + sin(x * 0.41) * 0.4
  const knoll = 6 * smooth(1 - hypot(x + 34, z + 25) / 19)
  return min(base + inland * slope * hill + knoll, d * 0.52 + 0.18) + 0.38 * smooth((z - 26) / 10)
}
// The terrain, the player's ground contact, and the map use the same river banks.
export function bank(x: number, z: number) {
  if (z < junction) {
    let d = canal(z)
    for (let i = 0; i < 4; i++) {
      const r = river(i, z)
      const delta = Math.abs(x - r.center)
      d = Math.min(d, Math.min(delta, circumference - delta) - r.width)
    }
    return d
  }
  const k = x < 120 ? 0 : x < 330 ? 1 : x < 533 ? 2 : 3
  const { center, width } = river(k, z)
  let d = Math.abs(x - center) - width
  if (k === 0 && z > -85) {
    const original =
      x < 10
        ? x < shore(z)
          ? shore(z) - x
          : Math.max(shore(z) - x, -12)
        : x - (56 + 5 * sin((z + 30) * 0.077) + 4 * sin((z + 30) * 0.17))
    d += (original - d) * smooth((z + 85) / 27)
  }
  // Side channels branch off downstream and meet their main river again.
  if (k > 0 && z > -8 && z < 80) {
    const fork = sin(((z + 8) * Math.PI) / 88)
    d = min(d, abs(x - center - width - 19 * fork) - 3.2 * fork)
  }
  return d
}
function plain(x: number, z: number) {
  if (x <= 20) return villageHeight(x, z)
  const d = bank(x, z)
  const rough =
    sin(x * 0.093 + z * 0.048) + 0.62 * cos(z * 0.16 - x * 0.044) + 0.26 * sin(z * 0.28 + x * 0.34)
  const hill = 4.7 + 2.35 * rough + 5 * smooth((abs(z) - 50) / 60)
  const crest = 9 * smooth(1 - hypot(x - 400, z + 23) / 36)
  const h = min(0.17 + 0.39 * d, 1.18 + 0.11 * sin(x + z) + hill * smooth((d - 6) / 27) + crest)
  const blend = smooth((x - (circumference - 108)) / 36)
  return mountain(x, z, h * (1 - blend) + villageHeight(x - circumference, z) * blend)
}
// Mountains on either bank rise out of the same continuous, walkable surface.
// Use periodic terms at the seam, including the roughness of the ridge.
export function height(x: number, z: number) {
  x = wrap(x)
  if (z >= -58) return plain(x, z)
  const u = x > 650 ? x - circumference : x
  const d = bank(x, z)
  const a = (x * Math.PI) / 400
  const crag = gorge(z) * smooth((105 - Math.abs(u - 25)) / 30)
  const hills = sin(a * 9 + z * 0.028) + 0.53 * sin(a * 21 - z * 0.057) + 0.31 * cos(a * 29 + z * 0.133)
  const terrace = z < junction && x > 45 && x < 107 ? smooth((portDistance(z) - 39) / 36) : 1
  const rise = (9 + 5 * hills + 9 * crag) * smooth((d - 5) / 34)
  const cliff = crag * (17 + 6 * hills + 2 * cos(z * 0.49 + a * 48)) * smooth((d - 1) / 9)
  const inland = 1.31 + rise * terrace + cliff + 0.16 * sin(56 * a + z * 0.38)
  const y = Math.min(inland, 0.16 + d * (0.49 + crag * smooth(d / 4) * 2.5))
  if (z <= -85) return y
  const f = smooth((-z - 58) / 27)
  return plain(x, z) * (1 - f) + y * f
}
function lane(z: number) {
  return -15 + 1.84 * sin(z * 0.18)
}
export function path(x: number, z: number) {
  let d = min(abs(x - lane(z)), abs(z - trail))
  if (x >= lane(z) - 0.4) for (const k of links) d = min(d, abs(z - k))
  if (x < lane(z) + 0.3) d = min(d, abs(z + 27 + 2 * sin(x * 0.22)), abs(z - 19 - 3 * sin(x * 0.16)))
  return d
}
export function riverBed(x: number, z: number) {
  const h = height(x, z)
  if (h >= 0) return h
  const deep = 7.8 + 1.64 * sin(x * 0.19 + z * 0.15) + 1.3 * cos(z * 0.18 - x * 0.11)
  return Math.max(-deep, Math.min(h, bank(wrap(x), z) * 0.72))
}
export function ground(b: Batch) {
  // Use a finer grid at the walking surface and a coarser one along the axis.
  let last: number[] = []
  for (
    let z = junction;
    z <= 320;
    z += z < portZ - 100 || z >= 65 ? 5 : z < -70 && Math.abs(z - portZ) > 50 ? 2 : 1
  ) {
    const row: number[] = []
    for (let x = seam; x <= seam + circumference; x += x < 20 || (x >= 268 && x < 392) ? 1 : 2) {
      const i = row.length,
        y = riverBed(x, z)
      const grass = tint(
        x > 515 ? 0x70ae61 : x > 310 ? 0xaaaf67 : x > 110 ? 0xbcb64a : 0x91ae42,
        0.92 + 0.13 * sin(x * 0.43 + z * 0.47) + 0.08 * cos(z * 1.45),
      )
      const north = z < -80 && (x < 132 || x > 698)
      const hue =
        y < 0.5
          ? 0xedc990
          : y > 6 && gorge(z) > 0.42 && north
            ? y > 26
              ? 0x8b9785
              : 0x776d65
            : north
              ? z < -990
                ? 0xb1a249
                : z < -752
                  ? 0x9dbf52
                  : 0x609057
              : grass
      const walkway =
        Math.abs(z - portZ) < 34 &&
        x > 52 &&
        x < 74 &&
        (abs(x - 59) < 1.6 || abs(z - portZ) < 1.43 || abs(z - portZ + 21) < 1.42)
      const color =
        z < -80
          ? tint(walkway ? 0xddac72 : hue, 0.96 + 0.065 * sin(x * 0.46 + z * 0.21))
          : mountainTint(x, y, z, y < 0.4 || (abs(z) < 55 && path(x, z) < 1.26) ? 0xdbaf72 : grass)
      const v = b.pos.length / 3
      b.vertex([x, y, z], tint(color, rand(0.94, 1.055)), Ground, 0)
      row.push(v)
      if (i && last.length) b.index.push(last[i - 1], v, last[i], last[i - 1], row[i - 1], v)
    }
    last = row
  }
}
export function pine(b: Batch, p: P, h: number, far = false) {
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
  for (let i = 0; i < 580; i++) {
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
