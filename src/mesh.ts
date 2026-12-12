import * as T from 'three'
export type P = [number, number, number]
export const { sin, cos, PI, abs, max, min, hypot } = Math,
  tau = PI * 2
let seed = 2831
export function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return a + ((b - a) * seed) / 4294967296
}
export const pick = <V>(a: V[]) => a[Math.floor(rand(0, a.length))]
export const offset = ([x, y, z]: P, i: number, j: number, k: number): P => [x + i, y + j, z + k]
export const radial = (p: P, r: number, a: number, h = 0) => offset(p, r * cos(a), h, r * sin(a))
export function tint(c: number, f: number) {
  return (
    (min(255, ((c >> 16) & 255) * f) << 16) +
    (min(255, ((c >> 8) & 255) * f) << 8) +
    (min(255, (c & 255) * f) | 0)
  )
}
export const Wood = 1,
  Bark = 2,
  Leaf = 3,
  Light = 4,
  Flag = 5,
  Shingle = 6,
  Grass = 7,
  Ground = 8,
  Board = 9
// Pack static scenery into batches. Keep the material and wind weight per vertex.
export class Batch {
  pos: number[] = []
  color: number[] = []
  index: number[] = []
  info: number[] = []
  vertex([x, y, z]: P, c: number, m: number, w: number) {
    this.pos.push(x, y, z)
    this.color.push(c >> 16, (c >> 8) & 255, c & 255)
    this.info.push(m, Math.round(w * 255))
  }
  tri(a: P, b: P, c: P, col: number, m = 0, w = 0) {
    const i = this.pos.length / 3
    this.vertex(a, col, m, 0)
    this.vertex(b, col, m, 0)
    this.vertex(c, col, m, w)
    this.index.push(i, i + 1, i + 2)
  }
  quad(a: P, b: P, c: P, d: P, col: number, m = 0, w = 0, v = 0) {
    const i = this.pos.length / 3
    this.vertex(a, col, m, v)
    this.vertex(b, col, m, v)
    this.vertex(c, col, m, w)
    this.vertex(d, col, m, w)
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  box(p: P, width: number, height: number, depth: number, col: number, angle = 0, m = 0) {
    const u = (width / 2) * cos(angle),
      v = (width / 2) * sin(angle),
      s = (-depth / 2) * sin(angle),
      t = (depth / 2) * cos(angle)
    const corners = (h: number) => [
      offset(p, u + s, h, v + t),
      offset(p, -u + s, h, -v + t),
      offset(p, -u - s, h, -v - t),
      offset(p, u - s, h, v - t),
    ]
    const l = corners(-height / 2),
      r = corners(height / 2)
    this.quad(r[0], r[1], r[2], r[3], col, m)
    this.quad(l[0], l[1], l[2], l[3], col, m)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.quad(l[i], l[j], r[j], r[i], col, m)
    }
  }
  tube(a: P, b: P, r: number, s: number, col: number, n = 7, m = 0, cap = true) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u = new T.Vector3(...((abs(axis.y) < 0.95 ? [0, 1, 0] : [0, 0, 1]) as P))
        .cross(axis)
        .normalize(),
      v = axis.clone().cross(u)
    let l = a,
      h = b
    for (let i = 0; i <= n; i++) {
      const x = cos((tau * i) / n),
        y = sin((tau * i) / n)
      const point = (p: P, k: number) =>
        offset(p, k * (x * u.x + y * v.x), k * (x * u.y + y * v.y), k * (x * u.z + y * v.z))
      const j = point(a, r),
        k = point(b, s)
      if (i) {
        if (!s) this.tri(l, j, k, col, m)
        else this.quad(l, j, k, h, col, m)
        if (cap) {
          if (s) this.tri(h, k, b, col, m)
          this.tri(l, j, a, col, m)
        }
      }
      l = j
      h = k
    }
  }
  post(p: P, h: number, r: number, s: number, col: number, n = 8, m = 0, cap = true) {
    this.tube(p, offset(p, 0, h, 0), r, s, col, n, m, cap)
  }
  blob(p: P, w: number, h: number, d: number, col: number, n = 7, steps = 4, rough = 0.22, m = 0) {
    let last: P[] = []
    for (let j = 0; j <= steps; j++) {
      const ring: P[] = [],
        a = PI * (j / steps - 0.5)
      for (let i = 0; i < n; i++) {
        const b = ((i + 0.5 * (j % 2)) * tau) / n,
          r = cos(a) * rand(1 - rough, 1 + rough)
        ring.push(offset(p, w * cos(b) * r, h * (sin(a) + r * rand(-rough, rough)), d * sin(b) * r))
      }
      if (j)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n
          if (j > 1) this.tri(last[i], last[k], ring[i], tint(col, rand(0.93, 1.09)), m)
          if (j < steps) this.tri(last[k], ring[k], ring[i], tint(col, rand(0.93, 1.09)), m)
        }
      last = ring
    }
  }
  // Divide a batch into spatial cells for camera frustum culling.
  cells(material: T.Material, span: number) {
    const groups = new Map<string, number[]>()
    for (let i = 0; i < this.index.length; i += 3) {
      const a = this.index[i],
        b = this.index[i + 1],
        c = this.index[i + 2]
      const key = Math.floor(this.pos[a * 3] / span) + ',' + Math.floor(this.pos[a * 3 + 2] / span)
      let bucket = groups.get(key)
      if (!bucket) {
        bucket = []
        groups.set(key, bucket)
      }
      bucket.push(a, b, c)
    }
    const { geometry } = this.mesh(material)
    return Array.from(groups.values(), (indices) => {
      const g = new T.BufferGeometry()
      for (const [name, attr] of Object.entries(geometry.attributes)) g.setAttribute(name, attr)
      g.setIndex(indices)
      const bounds = new T.Box3(),
        point = new T.Vector3()
      for (const index of indices)
        bounds.expandByPoint(point.fromBufferAttribute(geometry.attributes.position, index))
      g.boundingSphere = bounds.expandByScalar(0.35).getBoundingSphere(new T.Sphere())
      return new T.Mesh(g, material)
    })
  }
  mesh(material: T.Material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('paint', new T.Uint8BufferAttribute(this.color, 3, true))
    g.setAttribute('info', new T.Uint8BufferAttribute(this.info, 2))
    g.setIndex(this.index)
    g.computeVertexNormals()
    // Store unit normals in normalized bytes. Position stays full precision along the axis.
    const n = g.getAttribute('normal').array
    const packed = new Int8Array(n.length)
    for (let i = 0; i < n.length; i++) packed[i] = Math.round(n[i] * 127)
    g.setAttribute('normal', new T.BufferAttribute(packed, 3, true))
    this.index = []
    this.pos = []
    this.color = []
    this.info = []
    return new T.Mesh(g, material)
  }
}

// Local seeds make streamed pieces independent of travel and loading order.
export function seeded<T>(value: number, build: () => T) {
  const old = seed
  seed = (Math.imul(value, 2654435761) + 72345) >>> 0
  try {
    return build()
  } finally {
    seed = old
  }
}
