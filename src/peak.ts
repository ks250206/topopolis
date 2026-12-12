import { hypot, sin, cos, tau, abs, PI, max, min } from './mesh.ts'
export const peakX = 330,
  peakZ = 16,
  top = 78
const run = 43,
  turns = 2
export function ridge(x: number, z: number) {
  const dx = (x - peakX) * 0.83,
    dz = (z - peakZ) * 1.13
  const r = hypot(dx, dz)
  const bearing = Math.atan2(dx, -dz)
  // Signed cross-trail distance to the nearest turn of the spiral.
  const gap = run / turns
  const f = (run + 6 - r) / gap - bearing / tau
  const off = (f - Math.round(f)) * gap
  return { r, off }
}
export function mountain(x: number, z: number, base: number) {
  if (abs(x - peakX) > 61 || abs(z - peakZ) > 45) return base
  const { r, off } = ridge(x, z)
  if (r > 49) return base
  // A gently banked walking surface cuts across steeper, craggy scree.
  const bench = off * Math.exp((-off * off) / 11) * Math.min(1, r / 8)
  const f = max(0, min(1, (49 - r - bench) / run))
  const mix = f * f * (3 - 2 * f)
  const rocks =
    (sin(x * 0.72 + z * 0.18) + 0.7 * cos(z * 0.97) + 0.42 * sin(x * 2 - z)) *
    min(1, (abs(off) / 5) ** 2)
  return base + (top - base) * mix + rocks * 4 * mix * (1 - mix)
}
export function mountainPath(u: number, edge = 0) {
  const a = u * tau * turns,
    r = 49 - u * run + edge
  return { x: peakX + (r * sin(a)) / 0.83, z: peakZ - (r * cos(a)) / 1.13 }
}
export function mountainTint(x: number, y: number, z: number, grass: number) {
  if (abs(x - peakX) > 61 || abs(z - peakZ) > 45) return grass
  const { r, off } = ridge(x, z)
  if (r > 49) return grass
  if (abs(off) < 1.63 && r >= 6) return y > 49 ? 0xac8d69 : 0xf0cb8f
  if (y > 55 + 3 * sin(x * 0.47 + z)) return 0xe3eff5
  if (y > 28 + 3 * sin(z * 0.32)) return sin(x + z) > 0 ? 0x796e6a : 0x666574
  return grass
}
export const summitView = { x: peakX, z: peakZ - 3, yaw: PI, pitch: 1.18 }
