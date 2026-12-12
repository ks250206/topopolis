import { inTunnel } from './cavern.ts'
import * as T from 'three'
import { pose } from './people.ts'
import { makeFolk } from './riverfolk.ts'
import { hullGeometry, oarGeometry } from './skiff.ts'
import { arc, radius, bridge } from './ring.ts'
import { clamp, floor, type Walker } from './walk.ts'
import { riverBed } from './land.ts'
import { blocks } from './harbor.ts'
import { sin, cos, hypot, PI, tau } from './mesh.ts'

export function avatar(scene: T.Scene, material: T.Material) {
  const rig = makeFolk(material, 'traveler')
  const skiff = hullGeometry().mesh(material)
  skiff.layers.set(2)
  skiff.frustumCulled = false
  const oars = [-1, 1].map((s) => {
    const oar = oarGeometry(s).mesh(material)
    oar.position.set(0.68 * s, 0.735, 0.34)
    oar.layers.set(2)
    oar.frustumCulled = false
    skiff.add(oar)
    return { oar, s }
  })
  scene.add(skiff, rig.root)
  let stroke = 0
  let lastX = 0,
    lastZ = 0,
    facing = PI,
    phase = 0,
    stride = 0,
    initialized = false
  return (
    p: Walker,
    camera: T.PerspectiveCamera,
    t: number,
    dt: number,
    third: boolean,
    shadow: T.Vector4,
    wakes: T.Vector4[],
  ) => {
    const { boat } = p
    if (p.train) {
      rig.root.visible = skiff.visible = false
      shadow.w = 0
      const external = third && camera.zoom < 1.4
      const back = external ? 18 : 0
      const angle = p.yaw + (external ? 0.59 : 0)
      const view = external ? clamp(p.pitch - 0.19, -1.34, -0.025) : p.pitch
      camera.position.set(
        p.x - (back * sin(angle) * cos(view) * radius) / (radius - p.y),
        p.y + 1.64 - back * sin(view),
        p.z + back * cos(angle) * cos(view),
      )
      camera.rotation.set(view, -angle, 0, 'YXZ')
      return
    }
    if (p.flight) {
      rig.root.visible = skiff.visible = false
      camera.position.set(p.x + p.flight.side * p.flight.mix, p.y + 1.64, p.z)
      camera.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
      return
    }
    const dx = arc(p.x - lastX),
      dz = p.z - lastZ,
      ds = hypot(dx, dz)
    lastX = p.x
    lastZ = p.z
    const swim = !p.aboard && p.y < -0.4
    const moved = ds > 0.001 && ds < 1.8
    if (!initialized || ds >= 1.8) facing = PI - p.yaw
    initialized = true
    if (moved) {
      const desired = Math.atan2(dx, dz)
      facing += Math.atan2(sin(desired - facing), cos(desired - facing)) * (1 - Math.exp(-dt * 14))
      phase += (ds * tau) / (ds / dt > 4 ? 1.44 : 1.01)
    }
    stride += ((moved ? 1 : 0) - stride) * (1 - Math.exp(-dt * 18))
    skiff.position.set(boat.x, 0.035 * sin(t * 2.47), boat.z)
    skiff.rotation.set(0.019 * sin(t * 1.78), PI - boat.yaw, 0.024 * cos(t * 2.1), 'YXZ')
    const rowing = Math.min(1, Math.abs(boat.speed) * 0.38)
    stroke += dt * (3.1 + Math.abs(boat.speed) * 0.17) * Math.sign(boat.speed)
    skiff.visible = Math.abs(p.z - boat.z) < 230
    for (const { oar, s } of oars) {
      oar.rotation.set(
        0,
        s * 0.53 * rowing * sin(stroke),
        s * (0.038 - rowing * 0.19 * cos(stroke)),
        'YXZ',
      )
    }
    wakes[3].set(
      boat.x,
      boat.z,
      (boat.speed < 0 ? 0 : PI) - boat.yaw,
      0.22 + Math.abs(boat.speed) * 0.15,
    )
    wakes[4].set(p.x, p.z, facing, swim && !p.depth ? 1 : 0)
    shadow.set(p.x, p.y, p.z, p.aboard || swim || p.jump > 0.38 ? 0 : 1)
    // At high elevations a metre spans a larger angle on the compressed inner arc.
    const scale = radius / (radius - Math.max(0, p.y))
    const actor = rig.root
    actor.position.set(
      p.x,
      p.aboard ? 0.47 + skiff.position.y : swim ? -0.66 + 0.043 * sin(3 * t) : p.y + p.jump,
      p.z,
    )
    if (p.depth) actor.position.y = -p.depth - 0.65
    actor.rotation.y = p.depth ? PI - p.yaw : p.aboard ? PI - boat.yaw : facing
    pose(rig, t, phase, stride, 0, swim ? 1 : 0, 0)
    if (p.aboard) {
      rig.torso.position.y = 0.22
      rig.torso.rotation.set(0.025 + rowing * 0.112 * sin(stroke), 0, 0)
      rig.tail[0].rotation.x = -0.38
      for (const limb of rig.limbs) {
        limb.thigh.position.y = 0.27
        limb.thigh.rotation.x = -1.45
        limb.calf.rotation.x = 1.44
        limb.foot.rotation.x = 0
        limb.arm.rotation.x = -0.41 - rowing * 0.41 * sin(stroke)
        limb.fore.rotation.x = -0.94 + rowing * 0.32 * sin(stroke)
        limb.arm.rotation.z = 0.29 * limb.s
      }
    } else for (const limb of rig.limbs) limb.thigh.position.y = 0.535
    rig.head.rotation.x = swim ? -0.97 : -p.pitch * 0.35
    if (p.depth) {
      rig.torso.rotation.x -= p.pitch * 0.58
      rig.head.rotation.x -= p.pitch * 0.39
      actor.visible = third && camera.zoom < 1.4
      const a = p.pitch - 0.08
      let d = 0
      if (actor.visible)
        for (let i = 0.15; i < 3.85; i += 0.15) {
          const x = p.x - i * sin(p.yaw) * cos(a),
            z = p.z + i * cos(p.yaw) * cos(a)
          if (
            !inTunnel(x, z, p.depth + i * sin(a)) &&
            (riverBed(x, z) + 0.36 > -p.depth - i * sin(a) || -p.depth - i * sin(a) > -0.23)
          )
            break
          d = i
        }
      if (d < 1.18) {
        d = 0
        actor.visible = false
      }
      camera.position.set(
        p.x - d * sin(p.yaw) * cos(a),
        -p.depth - d * sin(a),
        p.z + d * cos(p.yaw) * cos(a),
      )
      camera.rotation.set(d ? a : p.pitch, -p.yaw, 0, 'YXZ')
      return
    }
    const show = third && camera.zoom < 1.4 && p.pitch < 1.04
    actor.visible = show
    const pivot = p.y + (swim ? 1.42 : p.aboard ? 1.61 : 1.36) + p.jump
    if (!show) {
      camera.position.set(p.x, p.y + 1.64 + p.jump + p.bob, p.z)
      camera.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
      return
    }
    const pitch = clamp(p.pitch - (p.aboard ? 0.226 : 0.32), -1.29, 1.22)
    const target = p.aboard ? 5.86 : 3.47
    const fx = -sin(p.yaw) * cos(pitch) * scale,
      fz = cos(p.yaw) * cos(pitch)
    let limit = target
    // Shorten the boom before entering a hill, post, resident or house.
    for (let d = 0.45; d <= target; d += 0.16) {
      const u = p.x + fx * d,
        v = p.z + fz * d
      const belowBridge = (p.aboard || swim) && pivot - d * sin(pitch) + 0.46 < bridge(u, v)
      if (!belowBridge && floor(u, v) + 0.25 > pivot - d * sin(pitch)) {
        limit = Math.max(0.4, d - 0.28)
        break
      }
    }
    for (const o of blocks) {
      const x = arc(o.x - p.x),
        z = o.z - p.z
      if (Math.abs(x) > target * scale + o.r || Math.abs(z) > target + o.r) continue
      const along = clamp((x * fx + z * fz) / (fx * fx + fz * fz), 0, limit)
      const off = hypot(x - along * fx, z - along * fz)
      if (off < o.r + 0.11 && along > 0.1)
        limit = Math.min(
          limit,
          Math.max(0.46, along - Math.sqrt((o.r + 0.11) ** 2 - off ** 2) / hypot(fx, fz)),
        )
    }
    if (limit < 0.88) actor.visible = false
    camera.position.set(p.x + limit * fx, Math.max(0.26, pivot - limit * sin(pitch)), p.z + limit * fz)
    camera.rotation.set(pitch, -p.yaw, 0, 'YXZ')
  }
}
