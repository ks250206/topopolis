import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, MeshBasicMaterial } from 'three'
import { Walker, stops } from '../src/walk.ts'
import { blocks, deckY, onDock } from '../src/harbor.ts'
import { buildWorld } from '../src/world.ts'
import { height } from '../src/land.ts'
const audio = { step() {} }
const tick = (player, n) => {
  for (let i = 0; i < n; i++) player.move(1 / 60, audio)
}
buildWorld(new Scene(), new MeshBasicMaterial())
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

import { arc, wrap, cylinder, radius, circumference, river, trail } from '../src/ring.ts'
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
