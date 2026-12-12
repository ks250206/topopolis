// Longitudinal coordinates grow southwards. The two landings are tied to
// the same survey used by the height field, harbour and pilot.
export const portZ = -1200,
  quay = 48,
  northLimit = -24120
export const fairwayStart = 12.5
export const junction = -1280
export const ports = [
  { name: '風渡り', en: 'Windward', z: fairwayStart, accent: 0x398375 },
  { name: '茜岬', en: 'Ember Cape', z: portZ, accent: 0xb43d29 },
  { name: '白霧峡', en: 'Mistfall', z: -3200, accent: 0x356079 },
  { name: '青玻璃湖', en: 'Azure Lake', z: -5600, accent: 0x128982 },
  { name: '千樹原', en: 'Thousand Trees', z: -9600, accent: 0x6a7340 },
  { name: '大水都', en: 'The Canal City', z: -14400, accent: 0xaa4325 },
  { name: '旧居住区', en: 'Old Habitat', z: -24000, accent: 0x636779 },
]
export function nearestPort(z: number) {
  let best = 0
  for (let i = 1; i < ports.length; i++)
    if (Math.abs(z - ports[i].z) < Math.abs(z - ports[best].z)) best = i
  return best
}
export const portDistance = (z: number) => Math.abs(z - ports[nearestPort(z)].z)
export const stopIndex = (n: number) => (n === 0 ? 0 : n + 9)
export const cuts = [-1900, -4100, -6800, -10700, -15000, -19400, -23400]
export function canal(z: number) {
  if (z > junction) return 1e4
  let d = 1e4
  for (const c of cuts) d = Math.min(d, Math.abs(z - c) - 10)
  return d
}
export const smooth = (u: number) => {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
const { sin, cos } = Math
export const gorge = (z: number) =>
  z > junction
    ? smooth((-z - 340) / 126) * smooth((z + 744) / 114)
    : smooth(1 - Math.abs(z + 2920) / 600) * smooth(portDistance(z) / 110)
export function channel(z: number) {
  if (z < junction) {
    const bend = smooth((portDistance(z) - 68) / 128)
    const center = 25 + bend * (20 * sin(z * 0.014) + 11 * cos(z * 0.022) + 6 * sin(z * 0.0321))
    const lake = smooth(1 - Math.abs(z + 5250) / 576) * 123
    const width = 28 + bend * (6 * sin(z * 0.012) + 3 * cos(z * 0.043) - gorge(z) * 11 + lake)
    return { center, width }
  }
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
  if (z < junction) return channel(z).center + 19.6 * smooth((80 - portDistance(z)) / 76)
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
