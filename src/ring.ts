import { channel } from './valley.ts'
// X is arc length on the inner wall. Z follows the axis, and Y points inward.
// Keep the mesh seam in a forest, away from the village and the halfway vista.
export const circumference = 800,
  radius = circumference / (2 * Math.PI),
  seam = -72,
  trail = -30
export const wrap = (x: number) => x - Math.floor((x - seam) / circumference) * circumference
export const arc = (x: number) => x - circumference * Math.round(x / circumference)
export const degrees = (x: number) => ((x < 0 ? x + circumference : x) * 360) / circumference

export function cylinder(x: number, y: number, eye: number) {
  const a = (x - eye) / radius
  return [eye + (radius - y) * Math.sin(a), radius - (radius - y) * Math.cos(a)]
}

export const streams = [24, 210, 444, 613]
export function river(index: number, z: number) {
  if (index === 0 && z < -58) return { ...channel(z), flow: 1 }
  const t = z - trail
  const width = [29, 18, 21, 15][index] + 2 * Math.sin(0.154 * t)
  const center =
    streams[index] + 11 * Math.sin(t * 0.067) * Math.cos(index * 2.2) + 4 * Math.sin(0.124 * t)
  return { center, width, flow: index % 2 ? -1 : 1 }
}
export const bridges = [
  [9, 60],
  [184, 236],
  [416, 472],
  [590, 636],
]
export function bridge(x: number, z: number) {
  if (Math.abs(z - trail) > 1.68) return 0
  for (const [a, b] of bridges)
    if (x >= a && x <= b) return 1.04 + (a === 9 ? 5.2 : 1.48) * Math.sin((Math.PI * (x - a)) / (b - a))
  return 0
}
