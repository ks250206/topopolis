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
  assert.equal(player.location, 4)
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
