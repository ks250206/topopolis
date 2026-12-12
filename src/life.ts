import { courseX, courseYaw, ports, portZ, smooth } from './valley.ts'
import { Batch, type P, offset, rand, pick, Flag, Bark } from './mesh.ts'
import { lamp, timber, block } from './harbor.ts'
import { daySeconds } from './climate.ts'
import { height } from './land.ts'

type Place = [number, number]
type Activity =
  | '仕事中'
  | '帰宅中'
  | '移動中'
  | '釣り'
  | '朝市'
  | '休息中'
  | '買い物'
  | '雨宿り'
  | '配達中'
  | '夜番'
  | '遊泳中'
type Task = [number, Activity, ...Place[]]
type Position = { x: number; z: number; facing: number }
export type Routine = Position & { activity: Activity; speed: number; hidden: boolean }
const pier: Place = [-0.94, 21],
  square: Place = [-14, 2]
const plans: Record<number, Task[]> = {
  0: [
    [0, '休息中', [-9, 19.46]],
    [5.8, '朝市', [-13, 21], [-14, 4], square],
    [8, '仕事中', [-14, 21], pier, [-1.01, 7.48]],
    [17, '釣り', [-0.97, 16]],
    [19, '夜番', [-1.01, 7.48]],
    [21.6, '休息中', pier, [-9, 19.46]],
  ],
  1: [
    [0, '休息中', [-9, -13]],
    [4.8, '釣り', [-8, -9], [0.9, -9], [1.16, -4.6]],
    [8.5, '仕事中', [0.86, -3]],
    [12, '買い物', [0.84, -9], [-14, -9], square],
    [14, '釣り', [-14, -9], [1.22, -9], [1.21, -14]],
    [17.5, '仕事中', [0.86, -3]],
    [20, '休息中', [0.86, -9], [-9, -9], [-9, -13]],
  ],
  2: [
    [0, '休息中', [-17.9, -4]],
    [5.5, '朝市', [-16.6, 1]],
    [9, '仕事中', [-13, -4], [-12.78, -6.8]],
    [13, '買い物', [-13.6, 1.1]],
    [15, '仕事中', [-12.78, -6.8]],
    [19, '休息中', [-17.9, -4]],
  ],
  3: [
    [0, '夜番', [-11.36, -7.14]],
    [3, '休息中', [-9, -4]],
    [9, '仕事中', [-11.36, -7.14]],
    [16.4, '夜番', [-11.4, -9], [-0.93, -9], [-0.93, -21]],
    [21, '夜番', [-0.93, -9], [-11.36, -7.14]],
  ],
  4: [
    [0, '休息中', [-25, -23.7]],
    [6, '朝市', [-19, -23], [-15, -19], [-14, 0]],
    [8.75, '仕事中', [-15, -19], [-21, -25], [-27, -26]],
    [18.5, '休息中', [-25, -23.7]],
  ],
  5: [
    [0, '休息中', [-22, 16]],
    [6.1, '買い物', [-16, 18], [-14.3, 2.6]],
    [8.7, '仕事中', [-15.6, 18], [-22, 18]],
    [13.9, '遊泳中', [-14, 21], [-1, 21], [2.5, 20], [6, 18]],
    [16.5, '仕事中', [2.6, 20], [-1, 21], [-15, 21], [-22, 18]],
    [19.8, '休息中', [-22, 16]],
  ],
}
export function workPlan(index: number, person: Position): Task[] | undefined {
  if (plans[index]) return plans[index]
  if (index < 10) return
  const z = ports.find((p) => Math.abs(p.z - person.z) < 35)?.z ?? portZ
  const shop: Place = [59, z - 0.3],
    home: Place = [54, z + 7.9],
    job: Place = [person.x, person.z]
  const pierEnd: Place = [48.31, z]
  if (index === 11)
    return [
      [0, '休息中', [61, z + 8]],
      [5, '朝市', shop],
      [12, '仕事中', job],
      [16.7, '買い物', shop],
      [19, '休息中', [61, z + 8]],
    ]
  if (index === 10 || (index > 12 && index % 2 === 1))
    return [
      [0, '夜番', job],
      [1.4, '休息中', pierEnd, [58, z], home],
      [6.3, '買い物', [58, z + 3], shop],
      [8.3, '仕事中', pierEnd, job],
      [18.4, '夜番', job],
    ]
  return [
    [0, '休息中', home],
    [5.35, '釣り', [58, z], pierEnd, [46.85, z + 9]],
    [8.5, '朝市', pierEnd, shop],
    [11.4, '仕事中', pierEnd, job],
    [15, '釣り', [46.89, z - 12]],
    [18.5, '休息中', pierEnd, [58, z], home],
  ]
}

// Reconstruct a resident's route from the local clock, even after a time jump
// or a visit to a town which was out of view for most of the day.
export function routine(plan: Task[], hour: number, base: Position, wet: boolean): Routine {
  let index = plan.length - 1
  while (index > 0 && plan[index][0] > hour) index--
  const [start, goal, ...stops] = plan[index]
  const prev = plan[(index + plan.length - 1) % plan.length]
  let [x, z] = prev[prev.length - 1] as Place
  const pace = 1.24
  let distance = (hour - start) * (daySeconds / 24) * pace
  for (const [u, v] of stops) {
    const len = Math.hypot(u - x, v - z)
    if (distance < len) {
      return {
        x: x + ((u - x) * distance) / len,
        z: z + ((v - z) * distance) / len,
        facing: Math.atan2(u - x, v - z),
        activity: goal === '休息中' ? '帰宅中' : '移動中',
        speed: pace,
        hidden: false,
      }
    }
    distance -= len
    x = u
    z = v
  }
  const activity = wet && goal === '釣り' ? '雨宿り' : goal
  return {
    x,
    z,
    facing:
      goal === '釣り'
        ? x < 0 || x > 40
          ? -Math.PI / 2
          : Math.PI / 2
        : goal === '買い物'
          ? -Math.PI / 2
          : base.facing,
    activity,
    hidden: goal === '休息中',
    speed: 0,
  }
}

// One mail boat makes a daily return trip on the first reach, offset from
// the centre of the channel so passengers can watch it pass their own hull.
export function mailRun(hour: number) {
  const leg = hour >= 14 ? (hour - 14) / 5 : (hour - 6) / 5
  const f = Math.min(1, Math.max(0, leg))
  const progress = hour >= 14 ? 1 - f : f
  const z = 4 - (4 - portZ) * progress
  const x = courseX(z) + 2.16 - 5.06 * smooth((-z - 49) / 42)
  const yaw = courseYaw(z) + (hour >= 14 ? Math.PI : 0)
  return { x, z, yaw, sailing: f > 0 && f < 1 }
}

export function market(b: Batch) {
  const x = -16,
    z = 1.42,
    y = height(x, z)
  const p: P = [x, y, z]
  b.box(offset(p, 0, 0.42, 0), 1.04, 0.82, 3.68, timber)
  for (const s of [-1, 1]) {
    block(x, z + 1.25 * s, 0.63)
    b.post(offset(p, -0.42, -0.3, 1.72 * s), 3.37, 0.071, 0.066, timber, 6, Bark)
    lamp(b, offset(p, 0, 0.89, 1.61 * s), 1.08)
  }
  for (let i = 0; i < 12; i++) {
    const a = -1.92 + i * 0.32,
      col = i % 2 ? 0xfadca7 : 0xcf3a19
    b.quad(
      offset(p, -0.89, 3.04, a),
      offset(p, -0.89, 3.04, a + 0.32),
      offset(p, 1.53, 2.42, a + 0.32),
      offset(p, 1.53, 2.42, a),
      col,
    )
    b.tri(
      offset(p, 1.53, 2.42, a),
      offset(p, 1.53, 2.42, a + 0.32),
      offset(p, 1.56, 2.09, a + 0.16),
      col,
      Flag,
      0.5,
    )
  }
  for (let i = 0; i < 4; i++) {
    const c = offset(p, 0, 0.88, -1.02 + i * 0.68)
    b.post(c, 0.12, 0.35, 0.36, 0xe8ad5d, 9)
    for (let j = 0; j < 13; j++)
      b.blob(
        offset(c, rand(-0.19, 0.19), rand(0.1, 0.33), rand(-0.21, 0.21)),
        0.105,
        0.121,
        0.103,
        pick([0xd94316, 0xffad17, 0x77bd39]),
        6,
        4,
        0.08,
      )
  }
}
export function fishingRod() {
  const b = new Batch()
  b.tube([0.33, 0.73, 0.36], [0.32, 1.76, 2.65], 0.023, 0.013, 0xb6843f)
  b.tube([0.32, 1.76, 2.65], [0.32, -1.09, 2.82], 0.006, 0.005, 0xf4e3bf, 4)
  b.blob([0.32, -1.01, 2.82], 0.043, 0.083, 0.05, 0xff4a20)
  return b
}
export function canopy() {
  const b = new Batch()
  b.post([0.29, 0.76, 0.24], 1.18, 0.017, 0.017, timber, 6)
  b.post([0.29, 1.91, 0.24], 0.29, 0.82, 0.04, 0xb23a1c, 12)
  b.post([0.29, 1.89, 0.24], 0.056, 0.83, 0.83, 0xffc050, 12)
  return b
}

export type Encounter = { count: number; last: string }
export function remember(key: string, activity: string, storage?: Storage): Encounter {
  let prev: Encounter = { count: 0, last: '' }
  try {
    const data = JSON.parse(storage?.getItem('topopolis.meet.' + key) ?? 'null')
    if (Number.isSafeInteger(data?.count) && typeof data?.last === 'string') prev = data
    storage?.setItem('topopolis.meet.' + key, JSON.stringify({ count: prev.count + 1, last: activity }))
  } catch {
    /* Storage can be disabled in private browsing. */
  }
  return prev
}
