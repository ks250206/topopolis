// Longitudinal coordinates grow southwards. The two landings are tied to
// the same survey used by the height field, harbour and pilot.
export const portZ = -1200,
  quay = 48,
  northLimit = portZ - 60
export const fairwayStart = 12.5
export const smooth = (u: number) => {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
const { sin, cos } = Math
export const gorge = (z: number) => smooth((-z - 340) / 126) * smooth((z + 744) / 114)
export function channel(z: number) {
  const bend = smooth((-z - 58) / 99) * smooth((z + 1145) / 146)
  const ravine = gorge(z)
  const center = 25 + bend * (17 * sin(z * 0.019) + 8 * cos(z * 0.037) + 4 * sin(z * 0.049))
  const width =
    28 +
    bend *
      (4 * sin(z * 0.032) + 3 * cos(z * 0.061) + 9 * smooth(1 - Math.abs(z + 885) / 120) - ravine * 16)
  return { center, width }
}
// Hermite splines leave both quays parallel to the planks and pass between
// the third and fourth braces of the first bridge.
const course = [
  [12.5, 3.35, -0.13],
  [3, 7.2, -0.84],
  [-12, 26.8, -0.58],
  [-22, 29, -0.04],
  [-38, 29, 0],
  [-58, 25, 0],
]
export function courseX(z: number) {
  if (z <= -58) return channel(z).center + 19.6 * smooth((-z - 1120) / 76)
  if (z >= fairwayStart) return course[0][1]
  for (let i = 1; i < course.length; i++) {
    const [a, u, da] = course[i - 1],
      [b, v, db] = course[i]
    if (z < b) continue
    const t = (z - a) / (b - a)
    return u + (v - u) * smooth(t) + (b - a) * t * (1 - t) * ((1 - t) * da - t * db)
  }
  return 25
}
export const courseYaw = (z: number) => Math.atan2(courseX(z - 1) - courseX(z + 1), 2)
