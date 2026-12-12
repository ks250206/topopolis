import { workPlan, routine, fishingRod, canopy, mailRun } from './life.ts'
import { hullGeometry } from './skiff.ts'
import { portZ, ports } from './valley.ts'
import * as T from 'three'
import { blocks, deckY, onDock } from './harbor.ts'
import { height } from './land.ts'
import { arc, bridge } from './ring.ts'
import { makeFolk, type Outfit } from './riverfolk.ts'
import { clamp } from './walk.ts'
import { cos, sin, PI, tau, hypot } from './mesh.ts'

type Route = { axis: 'x' | 'z'; range: number; pace: number }
export type Neighbor = {
  name: string
  job: string
  outfit: Outfit
  x: number
  z: number
  facing: number
  size: number
  route?: Route
  lines: [string, string]
  night: string
}
export const neighbors: Neighbor[] = [
  {
    name: 'ナギ',
    job: '水路案内人',
    outfit: 'pilot',
    x: -1.01,
    z: 7.48,
    facing: 0.39,
    size: 1.07,
    lines: [
      'ようこそ。見える？　頭の真上にある、金色の天球儀。',
      '桟橋の奥を右へ。四つの橋をたどれば、あの丘から今度はここが見えるよ。',
    ],
    night: 'ほら、頭の上で灯りが動いた。あれは夜の渡し舟……かな。',
  },
  {
    name: 'ロロ',
    job: '渡し守',
    outfit: 'reed',
    x: 0.86,
    z: -3,
    facing: 0,
    size: 1,
    route: { axis: 'z', range: 7.5, pace: 1.04 },
    lines: [
      '船が出るまでもう少しだ。濡れた板は滑るから、気をつけな。',
      '橋の下をくぐって北へ。二つの滝を過ぎたら、茜岬の赤い屋根を探してごらん。',
    ],
    night: '船はもう、もやってあるよ。明け方の水面は鏡みたいだぞ。',
  },
  {
    name: 'ミズキ',
    job: '染め職人',
    outfit: 'weaver',
    x: -12.78,
    z: -6.8,
    facing: 1.7,
    size: 0.97,
    lines: [
      'この紫、対岸の丘の花で染めたの。',
      'あっちの子たち、花びらを集めるときも、ずっと歌ってるんだって。',
    ],
    night: '夜の川の青を布に移したくてね。まだ、ぴったりの色が出ないの。',
  },
  {
    name: 'エン',
    job: '灯守',
    outfit: 'keeper',
    x: -11.36,
    z: -7.14,
    facing: -1.25,
    size: 1.04,
    lines: [
      '一本目の橋には一本、二本目には二本。橋の柱に灯りの帯をつけておいたよ。',
      '暗くなっても、これで帰り道がわかるだろう？',
    ],
    night: '今夜は風が強そうだ。橋の灯りをもう一度見に行かないと。',
  },
  {
    name: 'トワ',
    job: '風車番',
    outfit: 'reed',
    x: -27,
    z: -26,
    facing: -1.7,
    size: 1.12,
    lines: [
      '小麦粉をひいてるところだよ。ここなら、風の匂いで天気がわかる。',
      '花の小径にも風車がある。向こうの羽根が先に回ったら、雨のしるしさ。',
    ],
    night: '風車の音が途切れると、遠くの川の音まで届くんだ。',
  },
  {
    name: 'リリ',
    job: '花摘み',
    outfit: 'weaver',
    x: -22,
    z: 18,
    facing: -1.35,
    size: 0.91,
    lines: [
      'お花を一輪どうぞ。……あれ、さっきまでここにあったのに！',
      '小径が二つに分かれたら、風車のほうへ行ってみて。一面の花畑だよ。',
    ],
    night: '暗くなると花のあいだで小さな光が踊るの。そっと見てね。',
  },
  {
    name: 'ソウ',
    job: '星図師',
    outfit: 'scholar',
    x: 399,
    z: -27,
    facing: 2.97,
    size: 1.04,
    lines: [
      'きみがさっき歩いた桟橋、ここからなら指一本で隠せるよ。',
      '天球儀の真ん中の光と、頭上の光の筋。両方が重なる場所を探してごらん。',
    ],
    night: '空に浮かぶ灯りを数えていたら、ひとつ、またひとつと家に帰っていく。',
  },
  {
    name: 'アカネ',
    job: '郵便屋',
    outfit: 'keeper',
    x: 211,
    z: -31.04,
    facing: -PI / 2,
    size: 0.98,
    route: { axis: 'x', range: 16, pace: 1.37 },
    lines: [
      '急ぎの手紙なんだ。ぐるっと回って届けるより、空に放れたらいいのに。',
      'ここは二つ目の川。水の流れがひとつ前の川と逆になったでしょう？',
    ],
    night: '夜の配達は好きだよ。玄関の灯りが、待ってるよって言ってくれるから。',
  },
  {
    name: 'カイ',
    job: '橋大工',
    outfit: 'pilot',
    x: 614,
    z: -28.96,
    facing: -PI / 2,
    size: 1.1,
    route: { axis: 'x', range: 18, pace: 1.15 },
    lines: [
      'いちばん短い橋がいちばん手強かった。ここ、流れが速くてね。',
      'この先の針葉樹の森を抜けると風車が見える。港まであとひと息だ。',
    ],
    night: '足元の灯り、よく見えるかい？　暗いところがあったら教えてくれよ。',
  },
  {
    name: 'ユラ',
    job: '川の測量士',
    outfit: 'scholar',
    x: 24,
    z: -28.98,
    facing: -1.35,
    size: 0.99,
    lines: [
      'こちらは下流、隣は上流。またその次は下流。四本の川が交互に流れるんだ。',
      '地図の白い矢印は、ぼくが葉っぱを流して確かめた向きだよ。',
    ],
    night: '水面に映った光の筋が、流れに合わせてちぎれていくのが好きなんだ。',
  },
  {
    name: 'ヒナ',
    job: '茜岬の水車番',
    outfit: 'weaver',
    x: 49.02,
    z: portZ - 3.22,
    facing: -0.24,
    size: 1.06,
    lines: [
      '茜岬へようこそ！　峡谷の滝しぶき、冷たかったでしょう。',
      '水車小屋の前まで来たら、頭の上を見て。あの川も同じ方へ流れているの。',
    ],
    night: '水車の横の提灯、川からでも見えた？　夜の舟の目印なんだ。',
  },
  {
    name: 'セト',
    job: '果樹園の主',
    outfit: 'reed',
    x: 58.7,
    z: portZ + 4,
    facing: 0,
    size: 1.12,
    route: { axis: 'z', range: 13, pace: 0.92 },
    lines: [
      '今年は森じゅうの木がいっぺんに赤くなった。',
      '南の街へ戻るかい？　舟に乗れば、あの坂を下りる風より速いよ。',
    ],
    night: 'この辺の木の実は、夜になるとぱちんと弾けるんだよ。',
  },
  {
    name: 'ルカ',
    job: '川舟の船頭',
    outfit: 'keeper',
    x: 47.5,
    z: portZ - 19,
    facing: 0.19,
    size: 1,
    lines: [
      '川に映る日輪を見ながらここまで来たのかい。',
      '帰りは流れに乗って南へ。桟橋に舟をつけておいたよ。',
    ],
    night: 'もうじき南へ荷を出すよ。灯りの下で待ってておくれ。',
  },
]

const portStories = [
  [
    'サギリ',
    '霧笛番',
    '霧を抜けてくる舟は、姿より先に櫂の音が聞こえるんだ。',
    '滝を二つ過ぎたら、灯台と同じ側に舟を寄せるといいよ。',
  ],
  [
    'ハク',
    '石工',
    '谷の石を磨くとね、霧みたいな白い筋が出るよ。',
    '南に少し戻った谷に、滝の見える石切り場があるんだ。',
  ],
  [
    'リオ',
    '湖の観測員',
    '南の水が広がるところ、見た？　岸が空の途中にあるの。',
    '水の下から見上げると、光の輪にずっと遠くの森が映るよ。',
  ],
  [
    'アオ',
    '船大工',
    '風が吹いたら、船底がとんとん鳴る。いい木を使った証拠さ。',
    '青い屋根の観測所には、ずっと昔の湖の絵があるんだ。',
  ],
  [
    'コノハ',
    '樹医',
    '太い幹の途中に灯りが見える？　あそこで樹液を集めるの。',
    '根っこを踏まないようにね。細いところは、見かけよりずっと脆いから。',
  ],
  [
    'セリ',
    '木の実売り',
    '今朝の収穫は、これでおしまい。',
    '朝市には、向こう岸の果樹園からも舟が来るんだよ。',
  ],
  [
    'サナ',
    '水都の案内人',
    '見上げてごらん。頭の上にも、ここと同じような通りがあるよ。',
    '夜、川の上から眺めると灯りがぐるりとつながるの。',
  ],
  [
    'ルリ',
    '時計師',
    'この塔の時計は、どこから見ても針の先が軸を向くんだ。',
    '夜になると、あちこちの家に灯りがともって、星図みたいになる。',
  ],
  [
    'シオ',
    '遺構の調査員',
    'この大きな輪が全部つながっていた頃を想像できる？',
    '崩れたところに若い木が根を張っているよ。',
  ],
  [
    'クウ',
    '渡し守',
    'ここから先は、舟を出してないんだ。',
    '南へ戻るなら、港の地図で行き先を選んでね。',
  ],
]
for (const [i, [name, job, one, two]] of portStories.entries()) {
  const town = ports[2 + Math.floor(i / 2)]
  neighbors.push({
    name,
    job,
    outfit: (['keeper', 'reed', 'weaver', 'pilot', 'scholar'] as const)[i % 5],
    x: i % 2 ? 47 : 49.04,
    z: town.z - (i % 2 ? 17 : 3.35),
    facing: i % 2 ? 0.48 : -0.25,
    size: i % 2 ? 1.09 : 1.03,
    lines: [one, two],
    night: [
      'こんな夜は水面に映る灯りが道しるべ。',
      '明日も早起きだ。薄明かりのうちに桟橋に来るといいよ。',
      '耳を澄ましてごらん。ほら、川の向こうで誰かが泳いでいるよ。',
    ][i % 3],
  })
}

export const swimmers = [
  [4.4, 1.3, 3.6],
  [7.5, 5.7, 7.2],
  [38, portZ + 5, 6],
  [31, portZ - 2, 8],
  [204, -16, 8],
  [443, -15, 8],
  [610, -15, 7],
]
const ease = (v: number) => {
  const f = clamp(v, 0, 1)
  return f * f * (3 - 2 * f)
}
const angle = (n: number) => Math.atan2(sin(n), cos(n))

// Since motions happen in arc length coordinates, all joints can be posed in a
// local tangent frame before the cylinder projection and the reflection pass.
export function pose(
  rig: ReturnType<typeof makeFolk>,
  t: number,
  phase: number,
  stride: number,
  wave: number,
  swim: number,
  chat: number,
) {
  const { torso, head, mouth, limbs, tail } = rig
  const breath = sin(t * 2.37)
  torso.position.y = 0.47 + 0.009 * breath - 0.026 * stride * Math.abs(sin(phase))
  torso.rotation.set(
    0.04 + stride * 0.076 + swim * 1.13,
    0.102 * sin(phase) * stride,
    0.019 * sin(t * 1.98),
  )
  head.rotation.z = 0.033 * sin(1.68 * t) + 0.087 * wave
  mouth.scale.y = 0.14 + chat * (0.74 + 0.49 * sin(t * 17) + 0.26 * sin(t * 9))
  mouth.position.z = 0.323
  const blink = 1 - 0.973 * ease((Math.cos(t * 1.94) - 0.985) / 0.014)
  for (const { eye, s, arm, fore, thigh, calf, foot } of limbs) {
    eye.scale.y = blink
    const step = phase + (s > 0 ? PI : 0)
    const swing = sin(step) * stride
    const lift = Math.max(0, cos(step)) * stride
    // Two-link leg: keep the support paw flat as the knee bends.
    const knee = 0.26 + 0.82 * lift + 0.17 * stride
    thigh.rotation.x = -knee * 0.51 - 0.49 * swing + swim * (1.22 + 0.28 * cos(t * 6 + s))
    calf.rotation.x = knee + 0.34 * swim
    foot.rotation.x = -thigh.rotation.x - calf.rotation.x + 0.21 * lift + swim * 2
    const hello = s > 0 ? wave : 0
    arm.rotation.set(
      0.45 * swing - 0.14 - 0.18 * hello + swim * (0.1 + cos(t * 4)),
      0,
      s * (0.17 + 0.038 * breath + 0.99 * hello + 0.7 * swim),
    )
    fore.rotation.set(
      -0.27 - 0.08 * swing - 0.19 * chat,
      0.04,
      s * (hello * (1.68 + 0.34 * sin(t * 8.8)) - 0.07),
    )
  }
  for (const [i, part] of tail.entries()) {
    part.rotation.x = i === 0 ? -0.93 + swim * 0.92 : 0.179 + 0.036 * cos(t * 3 - i * 0.62)
    part.rotation.y = 0.125 * sin(t * 1.94 - i * 0.47) + 0.11 + swim * 0.23 * sin(t * 5 - i * 0.79)
  }
}

export function population(
  scene: T.Scene,
  material: T.Material,
  shadows: T.Vector4[],
  wakes: T.Vector4[],
) {
  const create = (outfit: Outfit, size: number) => {
    const rig = makeFolk(material, outfit)
    rig.root.scale.setScalar(size)
    scene.add(rig.root)
    return rig
  }
  const rod = fishingRod().mesh(material),
    umbrella = canopy().mesh(material)
  for (const o of [rod, umbrella]) {
    o.layers.set(2)
    o.frustumCulled = false
  }
  const people = neighbors.map((person, i) => {
    const body = { x: person.x, z: person.z, r: 0.29 * person.size }
    blocks.push(body)
    const rig = create(person.outfit, person.size)
    const fishing = rod.clone(),
      shelter = umbrella.clone()
    rig.root.add(fishing, shelter)
    return {
      person,
      rig,
      fishing,
      shelter,
      plan: workPlan(i, person),
      activity: '仕事中',
      body,

      clock: i * 0.79,
      face: person.facing,
      step: 0,
      pace: 0,
      wave: i === 0 ? 0.92 : 0,
    }
  })
  const mail = hullGeometry().mesh(material)
  mail.layers.set(2)
  mail.frustumCulled = false
  scene.add(mail)
  const courier = create('reed', 1)
  const divers = swimmers.map(() => create('diver', 0.96))
  let active = -1,
    nearest = -1,
    talkTime = 0
  function update(
    time: number,
    dt: number,
    eye: T.Vector3,
    yaw: number,
    pitch: number,
    hour = 10.5,
    rain = 0,
    clockRunning = true,
  ) {
    let best = Infinity
    nearest = -1
    let footprint = 0,
      wake = 0
    for (const v of shadows) v.set(0, -999, 0, 0)
    for (const v of wakes) v.set(-999, -999, 0, 0)
    for (const [i, p] of people.entries()) {
      const { person, body, rig } = p
      const task = p.plan ? routine(p.plan, hour, person, rain > 0.36) : undefined
      if (task && active !== i) {
        if (task.hidden) {
          rig.root.visible = false
          body.z = Infinity
          continue
        }
        body.x = task.x
        body.z = task.z
        p.activity = task.activity
        p.pace = clockRunning ? task.speed * 0.77 : 0
        if (clockRunning) p.step += task.speed * dt * 7
      }
      p.fishing.visible = p.activity === '釣り' && active !== i
      p.shelter.visible = p.activity === '雨宿り'
      const dx = arc(eye.x - body.x),
        dz = eye.z - body.z
      const range = hypot(dx, dz)
      rig.root.visible = range < 57 || (range > 355 && Math.abs(dz) < 65)
      const { route } = person
      const attention = 1 - ease((range - 3.55) / 2.5)
      const smooth = 1 - Math.exp(-dt * 6)
      let facing = task?.facing ?? person.facing
      if (route && !task) {
        const distance = route.axis === 'z' ? dz : dx
        const closing = clamp(Math.abs(distance) / Math.max(range, 0.001), 0, 1)
        const pause = active === i || range < 1.55 || (range < 2.7 && closing > 0.6)
        p.pace += ((pause ? 0 : 1) - p.pace) * smooth
        p.clock += dt * p.pace
        const period = (route.range * 2) / route.pace + 1.35
        const leg = Math.floor(p.clock / period)
        const progress = p.clock % period
        const direction = (leg % 2 ? -1 : 1) * Math.sign(route.axis === 'z' ? cos(facing) : sin(facing))
        const d = Math.min(route.range * 2, progress * route.pace)
        body[route.axis] = person[route.axis] + direction * (d - route.range)
        facing += (leg + ease((progress - period + 1.35) / 1.35)) * PI
        p.step += (dt * route.pace * p.pace * tau) / 0.84
      }
      const swimming = i === 5 && body.x > 2.4
      const ground = swimming
        ? -0.64 + 0.044 * sin(time * 3)
        : Math.max(onDock(body.x, body.z) ? deckY : bridge(body.x, body.z), height(body.x, body.z))
      rig.root.position.set(body.x, ground, body.z)
      if (!rig.root.visible) continue
      if (swimming && wake < 3) wakes[wake++].set(body.x, body.z, facing, 1)
      const gaze = Math.atan2(dx, dz)
      p.face += angle(facing + attention * angle(gaze - facing) * 0.76 - p.face) * smooth
      rig.root.rotation.y = p.face
      const t = time + i * 2.5
      const chat = active === i ? 1 : 0
      const greeting =
        (p.fishing.visible || p.shelter.visible ? 0 : attention) *
        (chat ? 0.26 : 1 - ease((((t + 0.1) % 7.6) - 1.62) / 0.48))
      p.wave += (greeting - p.wave) * (1 - Math.exp(-dt * 9))
      pose(
        rig,
        t,
        p.step,
        active === i ? 0 : p.pace,
        p.wave,
        swimming ? 1 : 0,
        chat * clamp(1 - (time - talkTime - 1.7) * 2, 0, 1),
      )
      if (p.fishing.visible || p.shelter.visible) {
        rig.limbs[1].arm.rotation.x = -0.61
        rig.limbs[1].fore.rotation.x = -0.64
        p.fishing.rotation.x = 0.014 * sin(time * 3)
      }
      if (p.activity === '朝市' || p.activity === '買い物')
        rig.limbs[1].fore.rotation.x = -1.09 + 0.48 * sin(time * 2.1)
      const rise = eye.y - ground - 1.32 * person.size
      const targetPitch = Math.atan2(rise, range)
      rig.head.rotation.x =
        -attention * clamp(targetPitch, -0.46, 0.51) -
        0.05 +
        0.043 * sin(t * 2.1) +
        chat * 0.05 * sin(t * 7)
      if (swimming) rig.head.rotation.x = -1
      rig.head.rotation.y = attention * clamp(angle(gaze - p.face), -0.73, 0.73) + 0.084 * sin(t * 1.84)
      if (range < 14 && footprint < shadows.length - 1)
        shadows[footprint++].set(body.x, ground, body.z, person.size)
      const alignment =
        cos(angle(yaw - Math.atan2(-dx, dz))) * cos(pitch) * cos(targetPitch) -
        sin(pitch) * sin(targetPitch)
      const score = range + (1 - alignment) * 5
      if (range < 5 && alignment > 0.62 && score < best) {
        best = score
        nearest = i
      }
    }
    const route = mailRun(hour)
    courier.root.visible = mail.visible = Math.abs(eye.z - route.z) < 163
    if (mail.visible) {
      const y = 0.037 * sin(time * 1.84)
      mail.position.set(route.x, y, route.z)
      mail.rotation.y = PI - route.yaw
      courier.root.position.set(route.x, y + 0.49, route.z)
      courier.root.rotation.y = mail.rotation.y
      pose(courier, time, 0, 0, 0, 0, 0)
      courier.torso.position.y = 0.22
      for (const limb of courier.limbs) {
        limb.thigh.position.y = 0.26
        limb.thigh.rotation.x = -1.42
        limb.calf.rotation.x = 1.42
        limb.arm.rotation.x = -0.36 + 0.26 * sin(time * 3)
        limb.fore.rotation.x = -1.19
      }
      if (wake < 3) wakes[wake++].set(route.x, route.z, mail.rotation.y, route.sailing ? 1 : 0.24)
    }
    for (const [i, [x, z, length]] of swimmers.entries()) {
      const rig = divers[i]
      const t = time * 0.39 + i * 2.63
      const depth = ease((sin(t * 0.94 - 1) - 0.38) / 0.58)
      const u = x + 1.14 * cos(t),
        v = z + length * sin(t)
      rig.root.visible = hypot(arc(u - eye.x), v - eye.z) < 65
      if (!rig.root.visible) continue
      const turn = Math.atan2(-1.14 * sin(t), length * cos(t))
      rig.root.position.set(u, -0.655 + 0.048 * sin(t * 6) - depth * 0.85, v)
      rig.root.rotation.y = turn
      pose(rig, time + i, t, 0, 0, 1, 0)
      rig.head.rotation.x = -1 + 0.095 * sin(t * 7)
      if (wake < 3) wakes[wake++].set(u, v, turn, 1 - depth)
    }
  }
  return {
    update,
    activity: (i: number) => people[i].activity,
    get target() {
      return nearest
    },
    speak: (i: number, time: number) => {
      active = i
      talkTime = time
    },
  }
}
