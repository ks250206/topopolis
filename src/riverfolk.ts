import * as T from 'three'
import { Batch, type P, offset, cos, sin, tau, tint } from './mesh.ts'

const fur = 10,
  cloth = 11,
  metal = 12,
  glass = 13,
  gleam = 14
const honey = 0xffba4e,
  ink = 0x261b23,
  ivory = 0xffebbe,
  leather = 0x773c27
export type Outfit = 'traveler' | 'pilot' | 'reed' | 'diver' | 'keeper' | 'weaver' | 'scholar'
const styles: Record<Outfit, [number, number, number]> = {
  traveler: [0x8b4932, 0x295898, 0xffb129],
  pilot: [0xb36938, 0x128885, 0xf24926],
  reed: [0x855038, 0x275877, 0xf7a92c],
  diver: [0x785044, 0x157773, 0xf06627],
  keeper: [0xae6032, 0xb3361e, 0xffc453],
  weaver: [0xd0985b, 0x744782, 0x48c4b7],
  scholar: [0x735149, 0x343865, 0x69b8bf],
}

// A ring of shared vertices per section allows continuous fur and soft cloth folds.
class Sculpt extends Batch {
  profile(p: P, sections: [number, number, number, number?][], color: number, m = fur, n = 16) {
    const start = this.pos.length / 3
    for (let j = 0; j < sections.length; j++) {
      const [y, w, d, z = 0] = sections[j]
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        this.vertex(offset(p, w * sin(a), y, d * cos(a) + z), color, m, 0)
        if (j) {
          const u = start + j * n + i,
            v = start + j * n + ((i + 1) % n)
          this.index.push(u - n, v - n, u, v - n, v, u)
        }
      }
    }
  }
  oval(p: P, w: number, h: number, d: number, color: number, m = fur, n = 12) {
    const rows: [number, number, number][] = []
    const steps = Math.ceil(n * 0.66)
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps - 0.5) * Math.PI
      rows.push([sin(a) * h, cos(a) * w, cos(a) * d])
    }
    this.profile(p, rows, color, m, n)
  }
  hoop(p: P, w: number, h: number, r: number, color: number, m = metal, n = 22) {
    const pt = (i: number) => offset(p, w * cos((tau * i) / n), h * sin((tau * i) / n), 0)
    for (let i = 0; i < n; i++) this.tube(pt(i), pt(i + 1), r, r, color, 6, m, false)
  }
}

function face(b: Sculpt, coat: number, scarf: number, outfit: Outfit) {
  const dark = tint(coat, 0.56),
    light = tint(coat, 1.35)
  b.profile(
    [0, 0, 0],
    [
      [-0.253, 0, 0],
      [-0.228, 0.159, 0.144, 0.015],
      [-0.17, 0.265, 0.221, 0.016],
      [-0.103, 0.332, 0.263, 0.008],
      [-0.036, 0.341, 0.276],
      [0.055, 0.32, 0.271],
      [0.136, 0.282, 0.245],
      [0.208, 0.209, 0.18],
      [0.244, 0.13, 0.108],
      [0.26, 0, 0],
    ],
    coat,
    fur,
    28,
  )
  b.oval([0, -0.147, 0.134], 0.256, 0.124, 0.172, 0xf0be80, fur, 20)
  for (const s of [-1, 1]) {
    // Folded pinnae, inset pads, and the cream markings behind the muzzle.
    b.oval([s * 0.277, 0.137, -0.017], 0.102, 0.103, 0.063, dark)
    b.oval([s * 0.284, 0.143, 0.006], 0.09, 0.088, 0.059, light)
    b.oval([s * 0.291, 0.143, 0.035], 0.065, 0.064, 0.04, 0x63312a)
    b.oval([s * 0.283, 0.126, 0.056], 0.045, 0.041, 0.024, 0xd5795d)
    b.oval([s * 0.18, -0.105, 0.149], 0.125, 0.078, 0.096, 0xefbb75)
    b.oval([s * 0.094, -0.093, 0.253], 0.133, 0.089, 0.093, ivory, fur, 18)
    for (let j = 0; j < 3; j++) {
      const start: P = [s * (0.126 + j * 0.022), -0.078 - j * 0.017, 0.336 - j * 0.011]
      const mid = offset(start, 0.138 * s, 0.036 - j * 0.024, 0.006)
      b.oval(start, 0.006, 0.006, 0.006, 0x6c3824, fur, 6)
      b.tube(start, mid, 0.0038, 0.0027, 0xffedc9, 5, cloth)
      b.tube(
        mid,
        offset(mid, 0.151 * s, -0.005 - j * 0.024, -0.028),
        0.0027,
        0.0004,
        0xffedc9,
        5,
        cloth,
      )
    }
    b.tube([s * 0.091, 0.115, 0.239], [s * 0.184, 0.137, 0.196], 0.008, 0.017, 0xffcf8c, 8, fur)
    b.oval([s * 0.185, 0.137, 0.196], 0.017, 0.017, 0.017, 0xffcf8c)
    b.tube([0, -0.131, 0.334], [s * 0.042, -0.144, 0.332], 0.006, 0.005, ink)
    b.tube([s * 0.042, -0.144, 0.332], [s * 0.082, -0.139, 0.326], 0.005, 0.002, ink)
    for (let j = 0; j < 3; j++)
      b.oval(
        [s * (0.229 + 0.021 * j), -0.032 - 0.013 * j, 0.201 - 0.02 * j],
        0.011,
        0.007,
        0.01,
        0xffdc91,
        cloth,
        7,
      )
  }
  b.oval([0, -0.052, 0.339], 0.069, 0.041, 0.038, ink, glass, 16)
  b.oval([-0.017, -0.036, 0.371], 0.022, 0.006, 0.004, 0x957b75, cloth)
  b.tube([0, -0.067, 0.341], [0, -0.131, 0.334], 0.006, 0.005, ink)
  b.hoop([-0.337, 0.077, 0.05], 0.021, 0.036, 0.007, honey, metal, 12)
  b.oval([-0.337, 0.039, 0.051], 0.014, 0.019, 0.014, scarf, cloth, 8)
  if (outfit === 'traveler' || outfit === 'pilot' || outfit === 'diver') {
    b.profile(
      [0, 0, 0],
      [
        [0.133, 0.295, 0.259],
        [0.196, 0.251, 0.214],
      ],
      leather,
      cloth,
    )
    b.tube([-0.154, 0.211, 0.193], [0.154, 0.211, 0.193], 0.017, 0.017, leather)
    for (const s of [-1, 1]) {
      const lens: P = [s * 0.122, 0.214, 0.19]
      b.hoop(lens, 0.092, 0.087, 0.019, leather, cloth)
      b.hoop(offset(lens, 0, 0, 0.017), 0.081, 0.078, 0.011, honey)
      b.oval(offset(lens, 0, 0, 0.01), 0.08, 0.078, 0.024, 0x17576b, glass)
      b.tube(
        offset(lens, -0.052, 0.001, 0.033),
        offset(lens, -0.015, 0.049, 0.033),
        0.007,
        0.007,
        0x89e0e8,
        6,
        gleam,
      )
      b.oval(offset(lens, 0.037, -0.027, 0.033), 0.011, 0.01, 0.006, 0x69bcd0, glass)
    }
  } else if (outfit === 'reed') {
    b.post([0, 0.196, -0.014], 0.24, 0.48, 0.082, 0xe7ab51, 32, cloth)
    b.post([0, 0.186, -0.014], 0.021, 0.487, 0.477, 0x8a572c, 32)
    b.post([0, 0.27, -0.014], 0.03, 0.364, 0.314, scarf, 32, cloth)
    b.post([0, 0.434, -0.014], 0.038, 0.084, 0.056, leather)
  } else if (outfit === 'scholar') {
    for (const s of [-1, 1]) {
      b.hoop([s * 0.142, 0.024, 0.307], 0.104, 0.1, 0.008, honey)
      b.tube([s * 0.247, 0.036, 0.304], [s * 0.302, 0.067, 0.085], 0.007, 0.007, honey, 6, metal)
    }
    b.tube([-0.04, 0.03, 0.31], [0.04, 0.03, 0.31], 0.008, 0.008, honey, 6, metal)
    b.oval([0, 0.23, 0], 0.268, 0.09, 0.239, 0x353762, cloth)
    b.oval([0, 0.306, 0], 0.046, 0.032, 0.046, honey, metal)
  } else {
    b.profile(
      [0, 0, 0],
      [
        [0.16, 0.28, 0.242],
        [0.2, 0.265, 0.23],
        [0.253, 0.24, 0.203],
        [0.322, 0.121, 0.1],
        [0.327, 0, 0],
      ],
      scarf,
      cloth,
    )
    b.profile(
      [0, 0, 0],
      [
        [0.175, 0.283, 0.242],
        [0.192, 0.276, 0.24],
      ],
      ivory,
      cloth,
    )
    b.oval([-0.171, 0.265, 0], 0.118, 0.094, 0.105, scarf, cloth)
  }
}

function tunic(b: Sculpt, coat: number, jacket: number, scarf: number, outfit: Outfit) {
  b.oval([0, 0.12, 0], 0.244, 0.21, 0.195, tint(coat, 0.81))
  b.profile(
    [0, 0, 0],
    [
      [0.043, 0, 0],
      [0.051, 0.278, 0.231],
      [0.105, 0.275, 0.23],
      [0.177, 0.25, 0.207],
      [0.255, 0.251, 0.215],
      [0.364, 0.252, 0.215],
      [0.472, 0.233, 0.179],
      [0.51, 0.151, 0.141],
      [0.522, 0, 0],
    ],
    jacket,
    cloth,
    24,
  )
  for (const y of [0.063, 0.091])
    b.profile(
      [0, 0, 0],
      [
        [y, 0.281, 0.235],
        [y + 0.012, 0.28, 0.234],
      ],
      y < 0.08 ? honey : ivory,
      cloth,
      24,
    )
  b.profile(
    [0, 0, 0],
    [
      [0.143, 0.274, 0.232],
      [0.2, 0.267, 0.225],
    ],
    leather,
    cloth,
  )
  b.box([0, 0.175, 0.229], 0.102, 0.067, 0.015, honey, 0, metal)
  b.box([0, 0.175, 0.241], 0.06, 0.032, 0.012, leather)
  b.tube([0, 0.19, 0.211], [0, 0.405, 0.212], 0.011, 0.009, ivory, 6, cloth)
  for (const y of [0.234, 0.29, 0.346]) b.oval([0.025, y, 0.216], 0.014, 0.014, 0.012, honey, metal, 8)
  // Embroidered neck wrap, trailing scarf and compass clasp.
  b.oval([0, 0.515, 0], 0.268, 0.099, 0.236, tint(scarf, 0.79), cloth, 20)
  b.oval([0.023, 0.54, 0.01], 0.255, 0.089, 0.24, scarf, cloth, 20)
  b.tri([-0.182, 0.52, 0.175], [0.153, 0.48, 0.212], [-0.034, 0.319, 0.243], scarf, cloth)
  b.tube([-0.034, 0.319, 0.243], [0.111, 0.443, 0.224], 0.007, 0.007, honey, 6, cloth)
  b.tube([-0.034, 0.319, 0.243], [-0.16, 0.49, 0.194], 0.007, 0.007, honey, 6, cloth)
  b.oval([0.167, 0.462, 0.178], 0.045, 0.049, 0.031, honey, metal)
  b.oval([0.17, 0.463, 0.204], 0.026, 0.027, 0.015, 0x38cbb6, glass)
  if (outfit === 'diver') return
  for (const s of [-1, 1]) {
    const x = s * 0.18
    b.tube([x, 0.46, 0.134], [x, 0.314, 0.159], 0.027, 0.025, leather, 8, cloth)
    b.tube([x, 0.314, 0.159], [x, 0.186, 0.168], 0.024, 0.025, leather, 8, cloth)
    b.box([x, 0.282, 0.155], 0.063, 0.039, 0.017, honey, 0, metal)
  }
  b.box([0, 0.297, -0.224], 0.379, 0.349, 0.179, leather, 0, cloth)
  b.box([0, 0.357, -0.318], 0.38, 0.143, 0.024, 0xc47635, 0, cloth)
  b.tube([-0.258, 0.438, -0.258], [0.258, 0.438, -0.258], 0.079, 0.079, 0xebc48a, 12, cloth)
  for (const s of [-1, 1])
    b.tube([0.119 * s, 0.438, -0.258], [0.161 * s, 0.438, -0.258], 0.084, 0.084, leather, 12, cloth)
  if (outfit === 'traveler') {
    b.oval([0, 0.281, -0.335], 0.089, 0.089, 0.019, honey, metal, 16)
    b.oval([0, 0.281, -0.353], 0.071, 0.071, 0.012, 0x204966, glass, 16)
    b.tri([-0.025, 0.275, -0.37], [0.023, 0.288, -0.37], [-0.014, 0.346, -0.37], ivory, cloth)
    b.tri([-0.025, 0.275, -0.37], [0.023, 0.288, -0.37], [0.012, 0.217, -0.37], scarf, cloth)
    for (const s of [-1, 1]) b.box([0.143 * s, 0.25, -0.334], 0.03, 0.183, 0.022, leather, 0, cloth)
  }
  b.box([-0.213, 0.152, 0.141], 0.159, 0.168, 0.137, 0x92481e, 0.55, cloth)
  b.box([-0.232, 0.181, 0.18], 0.165, 0.081, 0.084, 0xc97938, 0.55, cloth)
  b.oval([-0.25, 0.161, 0.219], 0.019, 0.021, 0.019, honey, metal)
}

export function makeFolk(material: T.Material, outfit: Outfit) {
  const [coat, jacket, scarf] = styles[outfit]
  const paw = tint(coat, 0.46)
  const b = new Sculpt()
  const root = new T.Group()
  const joint = (parent: T.Object3D, x: number, y: number, z: number) => {
    const mesh = b.mesh(material)
    mesh.position.set(x, y, z)
    mesh.layers.set(2) // Moving figures are excluded from the baked shadow atlas.
    mesh.frustumCulled = false
    parent.add(mesh)
    return mesh
  }
  tunic(b, coat, jacket, scarf, outfit)
  const torso = joint(root, 0, 0.47, 0)
  face(b, coat, scarf, outfit)
  const head = joint(torso, 0, 0.824, 0.049)
  b.oval([0, 0, 0], 0.069, 0.022, 0.018, ink, cloth)
  b.oval([0, -0.004, 0.014], 0.043, 0.012, 0.01, 0xde7162, cloth)
  const mouth = joint(head, 0, -0.157, 0.299)
  const limbs = [-1, 1].map((s) => {
    b.oval([0, 0, 0], 0.061, 0.073, 0.044, ink, glass)
    b.oval([0, -0.005, 0.009], 0.054, 0.059, 0.042, 0xb76a24, glass)
    b.oval([0, 0.006, 0.021], 0.045, 0.053, 0.036, 0x16141c, glass)
    b.oval([-0.013, 0.028, 0.056], 0.014, 0.016, 0.007, 0xfffbe3, gleam, 8)
    b.oval([0.017, -0.013, 0.054], 0.006, 0.006, 0.004, 0xcee8ef, gleam, 7)
    const eye = joint(head, s * 0.143, 0.024, 0.237)
    eye.rotation.y = 0.31 * s
    b.oval([0, -0.089, 0], 0.1, 0.153, 0.093, jacket, cloth)
    b.post([0, -0.191, 0], 0.036, 0.094, 0.095, tint(jacket, 0.72), 12, cloth)
    b.post([0, -0.178, 0], 0.012, 0.096, 0.096, honey, 12, cloth)
    b.oval([0, -0.206, 0], 0.077, 0.101, 0.07, coat)
    const arm = joint(torso, s * 0.233, 0.403, 0)
    b.oval([0, -0.093, 0], 0.068, 0.141, 0.068, coat)
    b.post([0, -0.197, 0], 0.048, 0.069, 0.065, leather, 10, cloth)
    b.post([0, -0.166, 0], 0.014, 0.071, 0.071, honey, 10, metal)
    b.oval([0, -0.244, 0], 0.075, 0.082, 0.055, paw)
    for (let j = -1; j <= 1; j++) b.oval([j * 0.043, -0.298, 0.01], 0.024, 0.052, 0.028, paw, fur, 8)
    b.oval([-s * 0.073, -0.228, 0.034], 0.032, 0.047, 0.03, paw)
    const fore = joint(arm, 0, -0.235, 0)
    b.oval([0, -0.117, 0], 0.119, 0.179, 0.118, coat)
    const thigh = joint(root, s * 0.125, 0.535, 0)
    b.oval([0, -0.099, 0], 0.081, 0.16, 0.081, tint(coat, 0.84))
    b.post([0, -0.19, 0], 0.061, 0.082, 0.086, tint(jacket, 0.81), 12, cloth)
    const calf = joint(thigh, 0, -0.235, 0)
    b.oval([0, -0.009, 0.052], 0.102, 0.074, 0.144, paw)
    for (let j = -1; j <= 1; j++) b.oval([0.051 * j, -0.034, 0.159], 0.037, 0.044, 0.075, paw, fur, 8)
    const foot = joint(calf, 0, -0.23, 0)
    return { s, eye, arm, fore, thigh, calf, foot }
  })
  const tail: T.Mesh[] = []
  for (let i = 0; i < 6; i++) {
    const r = 0.128 - i * 0.017
    b.tube([0, 0, 0], [0, 0, -0.142], r, r - 0.016, tint(coat, 0.78 + 0.025 * i), 12, fur, false)
    b.oval([0, 0, -0.142], r - 0.016, r - 0.016, r - 0.016, tint(coat, 0.79 + 0.025 * i), fur, 10)
    tail.push(joint(i ? tail[i - 1] : torso, 0, i ? 0 : 0.08, i ? -0.142 : -0.118))
  }
  return { root, torso, head, mouth, limbs, tail }
}
