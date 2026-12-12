import { height } from './land.ts'
import { Batch, type P, offset, radial, rand, cos, sin, tau, Light, Bark, Ground } from './mesh.ts'
import { mountainPath, peakX, peakZ, top, ridge } from './peak.ts'
import { copper, brass, timber, lamp, pennant, rope } from './harbor.ts'

export function peakScenery(b: Batch) {
  // Stagger the cairns by arc length instead of polar angle.
  let last: P | undefined
  for (let i = 0; i < 600; i++) {
    const { x, z } = mountainPath(i / 600, -1.86)
    const base: P = [x, height(x, z), z]
    if (last && Math.hypot(x - last[0], z - last[2]) < 6.3) continue
    last = base
    b.post(offset(base, 0, -1, 0), 2.33, 0.13, 0.097, timber, 7, Bark)
    b.post(offset(base, 0, 0.78, 0), 0.24, 0.122, 0.12, 0xe65526)
    b.post(offset(base, 0, 1, 0), 0.064, 0.128, 0.128, 0xffd462, 8, Light)
    lamp(b, offset(base, 0, 1.31, 0), 0.88)
  }
  for (let i = 0; i < 720; i++) {
    const x = peakX + rand(-58, 58),
      z = peakZ + rand(-44, 44)
    const { r, off } = ridge(x, z)
    if (r < 8 || r > 47 || Math.abs(off) < 3.6) continue
    const y = height(x, z),
      w = rand(0.36, 1.76)
    b.blob(
      [x, y - w * 0.36, z],
      w,
      w * 1.6,
      w,
      y > 56 ? 0xd2e6ef : y > 24 ? 0x635968 : 0x807361,
      6,
      3,
      0.27,
      Ground,
    )
  }
  const at = (x: number, z: number): P => [peakX + x, top, peakZ + z]
  // The downslope edge of the observatory is open towards the valley.
  for (const s of [-1, 1]) {
    const base = at(s * 4, 1.8)
    b.post(offset(base, 0, -2, 0), 5.7, 0.21, 0.108, copper, 10)
    b.post(offset(base, 0, 3.68, 0), 0.45, 0.23, 0.01, brass)
    b.post(offset(base, 0, 0.81, 0), 0.36, 0.24, 0.22, brass, 12)
    pennant(b, offset(base, 0, 3.62, 0), 2.3, 0.69, 0xed5529)
  }
  const p = at(0, 0)
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    const s = radial(p, 3.1, a, 0.048),
      t = radial(p, 3.1, a + tau / 48, 0.048)
    b.tube(s, t, 0.041, 0.041, brass, 5)
    b.tube(
      s,
      radial(p, i % 6 === 0 ? 1.9 : 2.68, a, 0.052),
      0.038,
      0.011,
      i % 6 === 0 ? 0xffc05c : copper,
      6,
      i % 6 === 0 ? Light : 0,
    )
  }
  for (const side of [-1, 1]) {
    let previous = at(6 * side, -0.7)
    for (let i = 0; i <= 7; i++) {
      const a = i * 0.305
      const foot: P = [peakX + 6 * side * cos(a), top, peakZ + 4.6 * sin(a)]
      b.post(offset(foot, 0, -2, 0), 2.94, 0.14, 0.106, timber, 7, Bark)
      rope(b, offset(previous, 0, 0.7, 0), offset(foot, 0, 0.7, 0), 0.1, 0.03)
      previous = foot
    }
  }
}
