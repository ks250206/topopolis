import { market } from './life.ts'
import { frontier } from './frontier.ts'
import { ember, paddleWheel } from './ember.ts'
import { valley, falls } from './wilds.ts'
import { portZ, channel } from './valley.ts'
import { peakScenery } from './mountain.ts'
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
    [13, portZ + 12, 1.33, -0.3, 0xad2d29],
    [34, portZ - 24, 0.94, 0.62, 0xf38316],
    [38, portZ - 14, 0.8, 0.91, 0x16748a],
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
  peakScenery(b)
  scene.add(...b.cells(material, 56))
  meadow(b)
  roadside(b)
  const grass = b.cells(material, 24)
  for (const patch of grass) patch.layers.set(1)
  scene.add(...grass)
  ember(b)
  scene.add(...b.cells(material, 22))
  paddleWheel(b)
  const wheel = b.mesh(material)
  const wheels = [wheel, wheel.clone()]
  wheels.forEach((o, i) => o.position.set(50, 1.96, portZ + (i ? 12 : -14)))
  scene.add(...wheels)
  for (let z = -1270; z < -70; z += 200) {
    valley(b, z)
    scene.add(...b.cells(material, 69))
  }
  falls(b)
  scene.add(...b.cells(material, 50))
  market(b)
  scene.add(...b.cells(material, 18))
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
  const cells: { mesh: T.Mesh; src: T.Sphere; dst: T.Sphere }[] = []
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || obj.material !== material) return
    const src = obj.geometry.boundingSphere
    if (!src) {
      obj.frustumCulled = false
      return
    }
    const dst = src.clone()
    Object.assign(obj, { boundingSphere: dst })
    cells.push({ mesh: obj, src, dst })
  })
  const stream = frontier(scene, material)
  return (time: number, eye: T.Vector3) => {
    stream(eye)
    for (const { mesh, src, dst } of cells) {
      const { x, y, z } = src.center
      mesh.visible = Math.abs(z - eye.z) < 318 + src.radius
      if (!mesh.visible) continue
      const [u, v] = cylinder(x, y, eye.x)
      dst.center.set(u, v, z)
      dst.radius = src.radius * 1.08
    }
    for (const patch of grass) {
      const p = patch.geometry.boundingSphere!.center
      patch.visible = Math.hypot(arc(p.x - eye.x), p.z - eye.z) < 42
    }
    for (const wheel of wheels) {
      wheel.rotation.x = time * 0.49
      wheel.visible = Math.abs(eye.z - portZ) < 250
    }
    for (const hull of boats) {
      hull.visible = Math.abs(eye.z - hull.position.z) < 270
      const t = time + hull.position.z
      hull.rotation.x = 0.021 * sin(t * 0.76)
      hull.rotation.z = 0.011 * cos(t * 1.34)
      hull.position.y = 0.052 * sin(t * 1.13)
    }
    for (const mill of mills) {
      mill.rotation.x = time * 0.35
      mill.visible = Math.abs(eye.z) < 288
    }
    seeds.visible = Math.abs(eye.z) < 80
    seeds.position.set(1.7 * sin(time * 0.32), 0.42 * sin(time * 0.47), 2.6 * cos(time * 0.28))
    for (const [i, { bird, y, r, phase, speed }] of flock.entries()) {
      const a = phase + speed * time
      const z = -39 + Math.round((eye.z + 39 + ((i % 3) - 1) * 60) / 234) * 234
      const x = z === -39 ? 10 : channel(z).center
      bird.position.set(x + cos(a) * r, y + sin(a * 4) * 1.5, z + sin(a) * r)
      bird.rotation.y = Math.PI - a
      bird.rotation.z = 0.2 * cos(a)
      const wave = 0.16 + 0.52 * sin(time * 5 + phase) ** 3 * (0.5 + 0.5 * sin(time + a))
      bird.children[0].rotation.z = -wave
      bird.children[1].rotation.z = wave
    }
  }
}
