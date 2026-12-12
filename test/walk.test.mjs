import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, MeshBasicMaterial } from 'three'
import { Walker, stops } from '../src/walk.ts'
import { blocks, deckY, onDock } from '../src/harbor.ts'
import { buildWorld } from '../src/world.ts'
import { height } from '../src/land.ts'
import { arc, wrap, cylinder, radius, circumference, river, trail } from '../src/ring.ts'
import { portZ, quay, fairwayStart, courseX, channel } from '../src/valley.ts'
import { ridge, top } from '../src/peak.ts'
import { population } from '../src/people.ts'
import { avatar } from '../src/avatar.ts'
import { PerspectiveCamera, Vector3, Vector4 } from 'three'

const audio = { step() {} }
const tick = (player, n) => {
  for (let i = 0; i < n; i++) player.move(1 / 60, audio)
}
const scene = new Scene(),
  mat = new MeshBasicMaterial()
buildWorld(scene, mat)
const shadows = Array.from({ length: 8 }, () => new Vector4())
const wakes = Array.from({ length: 5 }, () => new Vector4())
const folk = population(scene, mat, shadows, wakes)
test('every map destination is on firm ground and clear of obstacles', () => {
  const player = new Walker()
  for (const [i, stop] of stops.entries()) {
    player.travel(i)
    assert.equal(player.location, i)
    assert.ok(player.y > 0)
    tick(player, 10)
    assert.equal(player.x, stop.x)
    assert.equal(player.z, stop.z)
  }
})
test('the pier connects to the village via its first westward branch', () => {
  const player = new Walker()
  player.yaw = 0
  player.keys.add('KeyW')
  tick(player, 443)
  player.stop()
  assert.ok(Math.abs(player.z + 9) < 0.2)
  player.keys.add('KeyA')
  tick(player, 280)
  assert.ok(player.x < -12)
  assert.equal(player.location, 1)
  assert.ok(height(player.x, player.z) > 0)
})
test('a railing stops the player unless they jump', () => {
  const player = new Walker()
  player.yaw = 0
  player.keys.add('KeyD')
  tick(player, 70)
  assert.ok(onDock(player.x, player.z))
  assert.equal(player.y, deckY)
  player.leap()
  tick(player, 110)
  assert.equal(player.location, stops.length)
  assert.equal(player.jump, 0)
})
test('buildings remain solid when moving quickly', () => {
  const player = new Walker()
  const home = blocks.find((o) => o.x === -8.6 && o.z === -16.7)
  player.x = -14
  player.z = home.z
  player.yaw = 0
  player.keys.add('KeyD')
  player.keys.add('ShiftLeft')
  tick(player, 150)
  assert.ok(Math.hypot(player.x - home.x, player.z - home.z) >= home.r)
  assert.ok(player.x > -13)
})
test('guided walk crosses the antipode on foot, wraps once, and ends on the pier', () => {
  const p = new Walker()
  p.startTour()
  let halfway = 0,
    peak = 0
  for (let i = 0; i < 9000 && p.touring; i++) {
    p.move(1 / 60, audio)
    if (Math.abs(p.x - 400) < 0.01) halfway++
    peak = Math.max(peak, p.zoom)
    assert.ok(p.y > 0.35, 'off the route at ' + p.x)
  }
  assert.ok(halfway > 500)
  assert.equal(peak, 1)
  assert.equal(p.laps, 1)
  assert.ok(Math.abs(p.x) < 0.001)
  assert.equal(p.z, -30)
})

for (const direction of [-1, 1]) {
  test('walk the entire circuit manually in direction ' + direction, () => {
    const p = new Walker()
    p.travel(4)
    p.keys.add(direction > 0 ? 'KeyW' : 'KeyS')
    p.keys.add('ShiftLeft')
    let moved = 0
    for (let i = 0; i < 1800 && !p.laps; i++) {
      const last = p.x
      p.move(1 / 12, audio)
      const dx = arc(p.x - last) * direction
      assert.ok(dx > 0 && dx < 0.5, 'obstruction or jump at ' + p.x)
      moved += dx
      assert.ok(p.y > 0.3)
    }
    assert.ok(Math.abs(moved - circumference) < 0.5)
    assert.ok(Math.abs(p.x) < 0.5)
    assert.equal(p.laps, 1)
    assert.equal(p.touring, false)
  })
}
test('the four main channels flow in alternating directions', () => {
  const flows = []
  for (let i = 0; i < 4; i++) {
    const r = river(i, trail)
    flows.push(r.flow)
    assert.ok(height(r.center, trail) < 0)
  }
  assert.deepEqual(flows, [1, -1, 1, -1])
})
test('wall and terrain join and the starting pier is overhead at 180 degrees', () => {
  const [x, y] = cylinder(0, 0, 400)
  assert.ok(Math.abs(x - 400) < 1e-9)
  assert.ok(Math.abs(y - 2 * radius) < 1e-9)
  assert.equal(wrap(800), 0)
  for (let z = -52; z <= 46; z++) {
    assert.ok(Math.abs(height(-72, z) - height(728 - 1e-5, z)) < 1e-4)
  }
})

test('starting resident is in view and answers, turning away dismisses the prompt', () => {
  const p = new Walker()
  const eye = new Vector3(p.x, p.y + 1.64, p.z)
  folk.update(0.1, 0.1, eye, p.yaw, p.pitch)
  assert.equal(folk.target, 0)
  folk.speak(0, 0.1)
  folk.update(0.2, 0.1, eye, p.yaw + Math.PI, p.pitch)
  assert.equal(folk.target, -1)
  folk.speak(-1, 0.2)
})

test('the spiral trail is continuous up to the sun, including with the chase camera', () => {
  const p = new Walker()
  p.startAscent()
  const cam = new PerspectiveCamera()
  const follow = avatar(scene, mat)
  let lastHeight = p.y
  for (let i = 0; i < 2300 && p.climbing; i++) {
    p.move(0.05, audio)
    const { off } = ridge(p.x, p.z)
    assert.ok(Math.abs(off) < 0.5, 'left the trail at ' + p.ascent)
    assert.ok(Math.abs(p.y - lastHeight) < 1)
    lastHeight = p.y
    follow(p, cam, i * 0.05, 0.05, true, shadows[7], wakes)
    assert.ok(Number.isFinite(cam.position.length()))
  }
  assert.equal(p.ascent, 1)
  assert.equal(p.location, 9)
  assert.ok(p.y > top - 0.4 && radius - p.y < 50)
  assert.ok(p.pitch > 1.1)
  p.startAscent()
  p.keys.add('KeyW')
  tick(p, 1)
  assert.ok(!p.climbing)
})

test('northern valley has four continuous channels and no seam in the terrain', () => {
  for (let z = -80; z >= portZ - 60; z -= 2) {
    assert.ok(height(courseX(z), z) < -0.3)
    assert.ok(Math.abs(height(-72, z) - height(728 - 1e-6, z)) < 0.0001)
    for (let k = 0; k < 4; k++) {
      const { center } = river(k, z)
      assert.ok(height(center, z) < -0.25, 'missing channel at ' + z)
    }
  }
})

test('the entire river journey is navigable both ways, with walkable landings', () => {
  const p = new Walker()
  assert.ok(p.canBoard)
  p.embark()
  assert.ok(p.aboard)
  for (const outbound of [true, false]) {
    p.boat.start()
    assert.equal(p.boat.pilot, outbound ? 1 : -1)
    let travel = 0
    for (let i = 0; i < 4000 && p.boat.pilot; i++) {
      const x = p.x,
        z = p.z
      p.move(0.05, audio)
      const delta = Math.hypot(p.x - x, p.z - z)
      assert.ok(delta < 0.6 && delta > 0, 'stuck at ' + p.z)
      travel += delta
      assert.ok(height(p.x, p.z) < 0)
    }
    assert.ok(travel > 1200)
    assert.equal(p.z, outbound ? portZ : fairwayStart)
    assert.equal(p.boat.landing, outbound ? quay : 0)
    p.embark()
    assert.ok(!p.aboard && p.canBoard && onDock(p.x, p.z))
    assert.equal(p.y, deckY)
    if (outbound) {
      folk.update(2, 0.1, new Vector3(p.x, p.y + 1.64, p.z), p.yaw, p.pitch)
      assert.ok(folk.target >= 0)
      p.embark()
    }
  }
})
test('steering overrides pilot and stops at the bank, with swimming and reboarding', () => {
  const p = new Walker()
  p.sail()
  tick(p, 1500)
  assert.ok(p.z < -100)
  p.keys.add('KeyD')
  const yaw = p.boat.yaw
  tick(p, 12)
  assert.equal(p.boat.pilot, 0)
  assert.ok(p.boat.yaw > yaw)
  p.keys.clear()
  p.boat.yaw = Math.PI / 2
  p.keys.add('KeyW')
  tick(p, 600)
  assert.ok(p.x > channel(p.z).center)
  assert.ok(height(p.x, p.z) < 0)
  assert.equal(p.boat.speed, 0)
  p.embark()
  assert.ok(p.y < 0 && p.canBoard)
  p.embark()
  assert.ok(p.aboard)
})

test('fast pilot maintains the course while the passenger looks around', () => {
  const p = new Walker()
  p.sail()
  p.keys.add('ShiftLeft')
  p.look(110, -77)
  const angle = p.yaw - p.boat.yaw,
    pitch = p.pitch
  for (let i = 0; i < 1050 && p.boat.pilot; i++) {
    p.move(0.1, audio)
    assert.ok(Math.abs(p.yaw - p.boat.yaw - angle) < 1e-5)
    assert.equal(p.pitch, pitch)
  }
  assert.equal(p.boat.landing, quay)
  assert.equal(p.z, portZ)
})
