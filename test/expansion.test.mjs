import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, MeshBasicMaterial } from 'three'
import { Walker, stops } from '../src/walk.ts'
import { riverBed, height } from '../src/land.ts'
import { Climate, daySeconds } from '../src/climate.ts'
import { Ballistic, weight } from '../src/gravity.ts'
import { ports, stopIndex, cuts, quay, northLimit, portZ } from '../src/valley.ts'
import { river, radius } from '../src/ring.ts'
import { blocks, onDock } from '../src/harbor.ts'
import { frontier } from '../src/frontier.ts'
import { workPlan, routine, remember, mailRun } from '../src/life.ts'
import { neighbors } from '../src/people.ts'
const audio = { step() {} }
const advance = (p, n) => {
  for (let i = 0; i < n; i++) p.move(0.05, audio)
}

test('the clock wraps, freezes, and blends sunlight and weather at dawn and dusk', () => {
  const c = new Climate()
  c.hour = 12
  c.advance(daySeconds, 0, 12)
  assert.equal(c.hour, 12)
  c.running = false
  c.advance(4, 0, 12)
  assert.equal(c.hour, 12)
  for (const [hour, dusk, night] of [
    [12, 0, 0],
    [18, 1, 0],
    [1, 0, 1],
    [6, 1, 0],
  ]) {
    c.hour = hour
    c.advance(0, 0, 0)
    assert.equal(c.dusk, dusk)
    assert.equal(c.night, night)
  }
  for (let i = 1; i < 4; i++) {
    c.weather = i
    c.advance(0.1, 0, 0)
    assert.equal(c.rain, i === 3 ? 1 : 0)
    assert.equal(c.mist === 1, i === 2)
  }
  c.weather = 0
  c.hour = 12
  c.elapsed = 0
  c.advance(0, 0, 12)
  assert.equal(c.rain, 0)
  c.advance(0, 0, -3200)
  assert.ok(c.mist > 0.7)
})
test('ballistic trajectories conserve angular momentum and drift in the direction of rotation', () => {
  assert.ok(Math.abs(weight(0) - 1) < 1e-6)
  assert.ok(weight(78) > 0.38 && weight(78) < 0.4)
  assert.ok(weight(0, 6) > weight(0) && weight(0) > weight(0, -6))
  assert.equal(weight(radius), 0)
  function jump(h) {
    const path = new Ballistic(h, 0, 4.6)
    const momentum = path.r * path.tangential
    let displacement = 0,
      apex = 0
    for (let i = 0; i < 350; i++) {
      const step = path.step(0.01)
      assert.ok(Math.abs(path.r * path.tangential - momentum) < 1e-7)
      displacement += step.dx
      apex = Math.max(apex, step.height - h)
      if (step.height < h) break
    }
    return { displacement, apex }
  }
  const a = jump(0),
    b = jump(78)
  assert.ok(a.displacement > 0.2)
  assert.ok(b.apex > 2 * a.apex && b.displacement > a.displacement)
})
test('a 3D jump lands on the pier, and axial drift coasts until the return trip', () => {
  const p = new Walker()
  p.leap()
  advance(p, 25)
  assert.ok(p.x > 0.2 && p.jump === 0)
  p.travel(9)
  p.ascend()
  advance(p, 171)
  assert.ok(p.axisDistance < 6 && p.gravity < 0.05)
  p.keys.add('KeyW')
  advance(p, 6)
  p.keys.clear()
  const z = p.z
  advance(p, 5)
  assert.ok(p.z > z)
  p.ascend()
  advance(p, 160)
  assert.ok(!p.flight)
  assert.equal(p.location, 9)
  assert.ok(p.gravity > 0.37)
})
test('diving follows the gaze with bottom clearance, surfaces, and resets on map travel', () => {
  const p = new Walker()
  p.dive()
  assert.equal(p.depth, 0)
  p.reef()
  assert.ok(p.depth > 2)
  const start = p.z
  p.pitch = -0.54
  p.keys.add('KeyW')
  for (let i = 0; i < 100; i++) {
    p.move(0.05, audio)
    assert.ok(p.depth < -riverBed(p.x, p.z) - 0.4)
  }
  assert.ok(p.z < start && p.depth > 3)
  p.keys.clear()
  p.keys.add('Space')
  advance(p, 80)
  assert.equal(p.depth, 0)
  p.reef()
  p.travel(9)
  assert.equal(p.depth, 0)
})
test('every cross canal and each of the four northern channels is navigable', () => {
  const p = new Walker()
  for (const z of cuts) {
    for (let x = 0; x < 800; x += 2)
      assert.ok(p.boat.clear(x, z, Math.PI / 2), 'canal barrier ' + x + ',' + z)
  }
  for (let z = -1282; z >= northLimit + 4; z -= 6)
    for (let k = 0; k < 4; k++) {
      const x = river(k, z).center
      assert.ok(height(x, z) < -0.3 && p.boat.clear(x, z, 0), 'channel barrier ' + k + ' at ' + z)
    }
})
test('all seven ports support a continuous 24 km journey and chunk eviction releases meshes and colliders', () => {
  const p = new Walker(),
    scene = new Scene(),
    eye = new Vector3()
  const stream = frontier(scene, new MeshBasicMaterial())
  const before = blocks.length
  for (let n = 1; n < ports.length; n++) {
    p.voyage(n - 1, n)
    p.keys.add('ShiftLeft')
    for (let i = 0; i < 6800 && p.boat.pilot; i++) {
      if (!(i % 42)) assert.ok(stream(eye.set(p.x, 1, p.z)) <= 7)
      p.move(0.1, audio)
    }
    assert.equal(p.z, ports[n].z)
    assert.equal(p.boat.landing, quay)
    p.embark()
    assert.equal(p.location, stopIndex(n))
    assert.ok(onDock(p.x, p.z) && p.canBoard)
    const { x, z } = stops[stopIndex(n)]
    assert.ok(blocks.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + 0.18))
  }
  assert.ok(blocks.length > before)
  assert.equal(stream(eye.set(0, 0, 0)), 0)
  assert.equal(scene.children.length, 0)
  assert.equal(blocks.length, before)
  p.voyage(6, 0)
  p.keys.add('ShiftLeft')
  for (let i = 0; i < 15000 && p.boat.pilot; i++) p.move(0.1, audio)
  assert.equal(p.boat.landing, 0)
})
test('residents visit the market, shelter, fish, and return home, while a courier connects both piers', () => {
  const nagi = neighbors[0]
  const plan = workPlan(0, nagi)
  const at = (hour, rain = false) => routine(plan, hour, nagi, rain)
  assert.ok(at(3).hidden)
  assert.ok(at(6).speed > 0)
  assert.equal(at(7.8).activity, '朝市')
  assert.equal(at(11).z, nagi.z)
  assert.equal(at(18).activity, '釣り')
  assert.equal(at(18, true).activity, '雨宿り')
  assert.equal(at(20).activity, '夜番')
  assert.ok(mailRun(9).sailing)
  assert.equal(mailRun(12).z, portZ)
  assert.equal(mailRun(19).z, mailRun(5).z)
  assert.equal(neighbors.length, 23)
})
test('conversations remember the last encounter per resident and work without storage', () => {
  const storage = new Map()
  const api = { setItem: (k, v) => storage.set(k, v), getItem: (k) => storage.get(k) }
  assert.equal(remember('ナギ', '朝市', api).count, 0)
  assert.deepEqual(remember('ナギ', '仕事中', api), { count: 1, last: '朝市' })
  assert.equal(remember('ヒナ', '仕事中', api).count, 0)
  assert.equal(remember('ナギ', '朝市').count, 0)
})

test('the submerged gallery connects two open rivers, in both directions', () => {
  const p = new Walker()
  p.tunnel()
  const start = p.x
  p.keys.add('KeyW')
  advance(p, 540)
  assert.ok(p.underground)
  advance(p, 610)
  assert.ok(!p.underground && p.depth > 4)
  assert.ok(Math.abs(p.x - river(1, p.z).center) < river(1, p.z).width)
  p.yaw = -Math.PI / 2
  advance(p, 1150)
  assert.ok(!p.underground && Math.abs(p.x - start) < 0.01)
  p.dive()
  assert.equal(p.depth, 0)
})
test('swimmers cannot surface through the cave roof and can use either exit automatically', () => {
  for (const [frames, direction] of [
    [280, -1],
    [930, 1],
  ]) {
    const p = new Walker()
    p.tunnel()
    p.keys.add('KeyW')
    advance(p, frames)
    p.keys.clear()
    p.keys.add('Space')
    advance(p, 40)
    assert.ok(p.underground && p.depth > 1.5)
    p.keys.clear()
    p.dive()
    assert.equal(p.escaping, direction)
    advance(p, 300)
    assert.ok(!p.underground && p.depth === 0 && p.escaping === 0)
    assert.ok(p.canDive)
    assert.equal(p.x < 100, direction === -1)
  }
})
