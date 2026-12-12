import * as T from 'three'
import { village } from './village.ts'
import { circuit, roadside } from './circuit.ts'
import { arc, cylinder } from './ring.ts'
import { garden, meadow, ground } from './land.ts'
import { Batch, cos, sin, tau, rand, Light } from './mesh.ts'
import { pier, boat } from './harbor.ts'
export function buildWorld(scene: T.Scene, material: T.ShaderMaterial) {
  const b = new Batch()
  pier(b)
  const mills = village(b).map(({ rotor, center }) => {
    const blades = rotor.mesh(material)
    blades.position.set(...center)
    scene.add(blades)
    return blades
  })
  scene.add(...b.cells(material, 20))
  const boats = [
    [18, -19, 1.14, 0.44, 0xe74e1a],
    [11, -57, 0.79, -0.62, 0xe48722],
    [33, 15, 0.95, -0.9, 0xeab845],
    [16, 21, 0.78, 0.53, 0xc34529],
  ].map(([x, z, s, a, color]) => {
    boat(b, x, z, s, a, color)
    const hull = b.mesh(material)
    hull.geometry.translate(-x, 0, -z)
    hull.position.set(x, 0, z)
    scene.add(hull)
    return hull
  })

  ground(b)
  scene.add(...b.cells(material, 84))
  garden(b)
  scene.add(...b.cells(material, 24))
  circuit(b)
  scene.add(...b.cells(material, 56))
  meadow(b)
  roadside(b)
  const grass = b.cells(material, 24)
  for (const patch of grass) patch.layers.set(1)
  scene.add(...grass)
  // Small silhouettes provide a familiar sense of scale below the cylinder.
  const flock = Array.from({ length: 19 }, (_, i) => {
    const bird = new T.Group()
    const col = i % 4 ? 0x373333 : 0xffedbb
    for (const s of [-1, 1]) {
      b.tri([0, 0, -0.19], [0, 0, 0.21], [0.54 * s, 0.18, 0], col)
      b.tri([0, 0, -0.11], [0.54 * s, 0.18, 0], [0.98 * s, 0.1, 0.35], col)
      bird.add(b.mesh(material))
    }
    scene.add(bird)
    return { bird, r: rand(11, 31), phase: rand(0, tau), y: rand(8, 22), speed: rand(0.076, 0.17) }
  })
  for (let i = 0; i < 510; i++) {
    const x = rand(-36, 17),
      z = rand(-42, 42),
      y = rand(0.4, 10)
    const r = rand(0.008, 0.034)
    b.tri([x, y - r, z], [x + r, y, z + 0.014], [x, y + r, z], 0xffdd84, Light)
  }
  const seeds = b.mesh(material)
  scene.add(seeds)
  // Three culls before our vertex shader runs. Transform cell bounds into
  // the same local tangent frame, retaining flat bounds for the shadow pass.
  const cells: { src: T.Sphere; dst: T.Sphere }[] = []
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || obj.material !== material) return
    const src = obj.geometry.boundingSphere
    if (!src) {
      obj.frustumCulled = false
      return
    }
    const dst = src.clone()
    Object.assign(obj, { boundingSphere: dst })
    cells.push({ src, dst })
  })
  return (time: number, eye: T.Vector3) => {
    for (const { src, dst } of cells) {
      const { x, y, z } = src.center
      const [u, v] = cylinder(x, y, eye.x)
      dst.center.set(u, v, z)
      dst.radius = src.radius * 1.08
    }
    for (const patch of grass) {
      const p = patch.geometry.boundingSphere!.center
      patch.visible = Math.hypot(arc(p.x - eye.x), p.z - eye.z) < 42
    }
    for (const hull of boats) {
      const t = time + hull.position.z
      hull.rotation.x = 0.021 * sin(t * 0.76)
      hull.rotation.z = 0.011 * cos(t * 1.34)
      hull.position.y = 0.052 * sin(t * 1.13)
    }
    for (const mill of mills) mill.rotation.x = time * 0.35
    seeds.position.set(1.7 * sin(time * 0.32), 0.42 * sin(time * 0.47), 2.6 * cos(time * 0.28))
    for (const { bird, y, r, phase, speed } of flock) {
      const a = phase + speed * time
      bird.position.set(10 + cos(a) * r, y + sin(a * 4) * 1.5, -39 + sin(a) * r)
      bird.rotation.y = Math.PI - a
      bird.rotation.z = 0.2 * cos(a)
      const wave = 0.16 + 0.52 * sin(time * 5 + phase) ** 3 * (0.5 + 0.5 * sin(time + a))
      bird.children[0].rotation.z = -wave
      bird.children[1].rotation.z = wave
    }
  }
}
