import { buildCavern } from './cavern.ts'
import * as T from 'three'
import {
  Batch,
  type P,
  cos,
  sin,
  tau,
  offset,
  radial,
  rand,
  tint,
  pick,
  seeded,
  Ground,
} from './mesh.ts'
import { riverBed } from './land.ts'
import { arc } from './ring.ts'

function kelp(b: Batch, p: P, h: number) {
  const col = pick([0x56852d, 0x39955c, 0x37b58e, 0x9ead24, 0x3b9083])
  for (let j = 0; j < 7; j++) {
    const k = rand(0.4, 1) * h
    const point = (t: number, s: number) => {
      const q = radial(p, t * 0.45, j * 2.4, t * k)
      return offset(q, s * 0.09 * sin(t * Math.PI) + 0.149 * sin(t * 7 + j), 0, 0.2 * t * t + s * 0.052)
    }
    for (let i = 0; i < 7; i++) {
      const a = i / 7,
        d = (i + 1) / 7
      b.quad(point(a, -1), point(a, 1), point(d, 1), point(d, -1), tint(col, 0.71 + a * 0.53), 16, d, a)
    }
  }
}
function garden(x: number, z: number) {
  const b = new Batch()
  for (let i = 0; i < 710; i++) {
    const u = x + rand(-24, 24),
      v = z + rand(-24, 24),
      y = riverBed(u, v)
    if (y > -1.3) continue
    const p: P = [u, y - 0.19, v]
    if (u > 26 && u < 211 && Math.abs(v + 11) < 4) continue
    if (i % 3 === 0) kelp(b, p, Math.min(-y - 0.4, rand(0.71, 3.9)))
    else if (i % 5) {
      const size = rand(0.28, 1.43)
      b.blob(
        p,
        size,
        size * 0.67,
        size * 0.85,
        pick([0x525763, 0x6d8473, 0x887462, 0x92826d]),
        6,
        3,
        0.25,
        Ground,
      )
    } else {
      const col = pick([0x3affdf, 0x74ccff, 0xff8f5a, 0xff669d])
      for (let j = 0; j < 7; j++) {
        const end = radial(p, rand(0.07, 0.64), j * 2.4, rand(0.55, 1.39))
        b.tube(p, end, 0.068, 0.042, 0x327870, 5)
        b.blob(end, 0.14, 0.22, 0.14, col, 6, 4, 0.11, 17)
      }
    }
  }
  return b
}
function grotto(b: Batch) {
  // An old submerged arcade, large enough to swim beneath.
  for (let i = 0; i < 5; i++) {
    const x = 16 + i * 0.87,
      z = 2 - i * 4.1
    for (const side of [-1, 1]) {
      b.post([x + side * 3, -11, z], 6.5, 0.66, 0.53, 0x545650, 8, Ground)
      for (const y of [-5.1, -4.73]) b.post([x + side * 3, y, z], 0.21, 0.79, 0.79, 0xa9a177, 8, Ground)
      for (const a of [-1, 1])
        b.blob([x + side * 3, -4.61, z + a * 0.78], 0.157, 0.157, 0.174, 0x52ffde, 8, 4, 0, 17)
    }
    for (let j = 0; j < 16; j++) {
      const point = (t: number, r: number, v: number): P => [
        x + r * cos((t * Math.PI) / 16),
        -4.52 + 0.82 * r * sin((t * Math.PI) / 16),
        z + v * 0.51,
      ]
      const col = j % 2 ? 0x879580 : 0x717564
      for (const v of [-1, 1]) {
        const t = j + 0.968
        b.quad(point(j, 2.6, v), point(t, 2.6, v), point(t, 3.46, v), point(j, 3.46, v), col, Ground)
        const r = v > 0 ? 3.46 : 2.6
        b.quad(point(j, r, -1), point(t, r, -1), point(t, r, 1), point(j, r, 1), col, Ground)
      }
    }
  }
}
function shoal(b: Batch, col: number) {
  for (let j = 0; j < 13; j++) {
    const p: P = [rand(-1.15, 1.15), rand(-0.65, 0.65), rand(-2.1, 2.1)]
    const at = (x: number, y: number, z: number) => offset(p, x, y, z)
    const scale = rand(0.72, 1.36)
    for (const s of [-1, 1]) {
      b.tri(
        at(0, 0, -0.26 * scale),
        at(0, 0.13, 0.05),
        at(0, 0.184, -0.36 * scale),
        tint(col, 0.75),
        18,
      )
      b.tri(at(0, 0, -0.24 * scale), at(0, s * 0.17, -0.49 * scale), at(0, 0, -0.394 * scale), col, 18)
      b.tri(at(0, 0, 0.062), at(s * 0.17, -0.126, -0.121), at(0, 0, -0.129), 0xffd871, 18)
      b.blob(at(0.071 * s, 0.04, 0.171 * scale), 0.024, 0.033, 0.03, 0x1b2546, 6, 3, 0, 18)
    }
    b.blob(p, 0.1, 0.128, 0.32 * scale, col, 9, 5, 0.04, 18)
    b.blob(at(0, -0.037, 0.018), 0.094, 0.1, 0.286 * scale, 0xffeca9, 8, 4, 0.02, 18)
  }
}
export function underWater(scene: T.Scene, mat: T.Material) {
  const b = new Batch()
  grotto(b)
  const hall = b.mesh(mat)
  const passage = buildCavern().mesh(mat)
  const bubbles = new Batch()
  for (let i = 0; i < 270; i++) {
    const r = rand(0.009, 0.045)
    const h = rand(0.1, 0.97)
    const start = bubbles.info.length
    bubbles.blob([rand(-10, 10), 0, rand(-10, 10)], r, r * 1.31, r, 0xa8edff, 5, 3, 0.04, 19)
    for (let k = start + 1; k < bubbles.info.length; k += 2) bubbles.info[k] = Math.round(h * 255)
  }
  const foam = bubbles.mesh(mat)
  const schools = [0xf79123, 0x3cd5bf, 0x6ba7ff, 0xe35338].map((col) => {
    shoal(b, col)
    return b.mesh(mat)
  })
  for (const o of [passage, hall, foam, ...schools]) {
    o.frustumCulled = false
    o.layers.set(1)
    scene.add(o)
  }
  const tiles = new Map<string, T.Mesh>()
  return (time: number, eye: T.Vector3) => {
    const wet = eye.y < -0.05
    passage.visible = wet && eye.x > 0 && eye.x < 243 && Math.abs(eye.z + 11) < 48
    hall.visible = wet && Math.hypot(arc(eye.x - 18), eye.z) < 59
    foam.visible = wet
    foam.position.set(eye.x, 0, eye.z)
    const baseX = Math.round(eye.x / 24) * 24,
      baseZ = Math.round(eye.z / 24) * 24
    for (const [i, o] of schools.entries()) {
      o.visible = wet
      if (!wet) continue
      const a = time * (0.19 + i * 0.043) + (i * tau) / 4
      const x = baseX + cos(a) * (5 + i * 1.81),
        z = baseZ + sin(a) * (7 + i * 1.33)
      const h = riverBed(x, z)
      o.visible = h < -3.3
      o.position.set(x, Math.max(h + 1.35, -2.24 - 0.89 * i + 0.47 * sin(time + i)), z)
      o.rotation.y = -a
    }
    // Keep only the beds intersecting the current visibility range.
    const used = new Set<string>()
    if (wet)
      for (let a = -1; a <= 1; a++)
        for (let d = -1; d <= 1; d++) {
          const x = 48 * (Math.round(eye.x / 48) + a),
            z = 48 * (Math.round(eye.z / 48) + d)
          const key = x + ',' + z
          used.add(key)
          if (tiles.has(key)) continue
          const patch = seeded(x * 101 + z, () => garden(x, z)).mesh(mat)
          patch.layers.set(1)
          patch.frustumCulled = false
          tiles.set(key, patch)
          scene.add(patch)
        }
    for (const [k, o] of tiles)
      if (!used.has(k)) {
        scene.remove(o)
        o.geometry.dispose()
        tiles.delete(k)
      }
  }
}
