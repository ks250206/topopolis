import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Walker } from '../src/walk.ts'
import { railX, Train, walkway, trackHeight, bearing } from '../src/transit.ts'
import { ports, stopIndex } from '../src/valley.ts'
import { circumference, wrap } from '../src/ring.ts'
const audio = { step() {} }
function steps(p, count, dt = 0.1) {
  for (let i = 0; i < count; i++) p.move(dt, audio)
}
test('the all-town voyage visits every pier in order, dwells and finishes at the seventh', () => {
  const p = new Walker()
  p.allPorts()
  const b = p.boat
  b.rate = 6
  const stops = [0]
  for (let tick = 0; tick < 9000 && b.circuit; tick++) {
    const before = p.z
    p.move(0.1, audio)
    assert.ok(p.z <= before && before - p.z <= 5.11)
    if (!b.pilot) {
      assert.equal(b.destination, stops.length)
      assert.equal(p.z, ports[stops.length].z)
      stops.push(b.destination)
      if (!b.circuit) break
      assert.equal(b.layover, 12)
      assert.equal(b.speed, 0)
      steps(p, 119)
      assert.ok(!b.pilot && b.layover > 0)
      steps(p, 2)
      assert.ok(b.pilot)
    }
  }
  assert.deepEqual(stops, [0, 1, 2, 3, 4, 5, 6])
  assert.equal(b.rate, 1)
  assert.equal(b.layover, 0)
  p.embark()
  assert.equal(p.pier, 6)
})
test('pausing, going ashore, reboarding and early departure keep the itinerary, steering cancels it', () => {
  const p = new Walker()
  p.allPorts()
  p.boat.rate = 6
  steps(p, 40)
  p.stop(true)
  assert.equal(p.boat.pilot, 1)
  for (let i = 0; i < 600 && !p.boat.layover; i++) p.move(0.1, audio)
  p.embark()
  assert.equal(p.pier, 1)
  steps(p, 180)
  assert.equal(p.boat.layover, 12)
  p.embark()
  p.boat.nextPort()
  steps(p, 12)
  assert.equal(p.boat.destination, 2)
  assert.ok(p.boat.pilot && p.boat.circuit)
  p.keys.add('KeyD')
  steps(p, 1)
  assert.ok(!p.boat.pilot && !p.boat.circuit && p.boat.rate === 1)
  p.allPorts()
  p.travel(0)
  assert.ok(!p.boat.circuit && !p.boat.layover && !p.aboard)
})
test('every train platform is level, all six legs wind around the axis and stop both ways', () => {
  const r = new Train(0)
  r.rate = 6
  let last = 0
  for (const i of [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0]) {
    for (let tick = 0; tick < 500 && !r.dwell; tick++) r.advance(0.1, false)
    assert.equal(r.z, ports[i].z)
    assert.equal(r.speed, 0)
    assert.equal(r.dwell, 12)
    assert.equal(wrap(railX(r.z)), 108)
    assert.equal(bearing(r.z), 0)
    assert.ok(Math.abs(railX(r.z) - railX(ports[last].z)) >= circumference)
    for (let j = 0; j < 122; j++) r.advance(0.1, false)
    assert.ok(!r.dwell)
    last = i
  }
})
test('transfers preserve port identity and clear incompatible movement states', () => {
  const p = new Walker()
  for (let i = 0; i < ports.length; i++) {
    p.travel(stopIndex(i))
    assert.equal(p.pier, i)
    p.station()
    assert.equal(p.visit.port, i)
    assert.ok(!p.canBoard && !p.canDive && p.pier === -1)
    p.boardTrain()
    assert.equal(p.train.z, ports[i].z)
    assert.ok(!p.visit && !p.aboard && !p.flight && p.y > trackHeight)
  }
  p.tunnel()
  assert.ok(!p.transit && p.depth > 0)
  p.station(2, true)
  assert.ok(!p.depth && p.visit.outside)
  p.allPorts()
  assert.ok(!p.visit && p.aboard)
})
test('the gallery blocks the spinning core and allows a walk around either side to the airlock', () => {
  for (const side of ['KeyA', 'KeyD']) {
    const p = new Walker()
    p.station(2)
    const v = p.visit
    p.keys.add('KeyW')
    steps(p, 92)
    assert.ok(v.console && walkway(v.x, v.z) && v.z > -10)
    p.keys.clear()
    p.keys.add(side)
    steps(p, 14)
    p.keys.clear()
    p.keys.add('KeyW')
    steps(p, 100)
    assert.ok(v.open && v.lock && v.z > -26)
    p.keys.clear()
    p.space()
    steps(p, 76)
    assert.ok(v.outside && v.lift === 1 && v.y > 200)
    const z = v.z
    p.keys.add('KeyW')
    steps(p, 18)
    assert.ok(v.z < z - 20)
    p.space()
    assert.ok(!v.outside && v.lock && v.port === 2)
  }
})
test('a shore visit through the local gallery and beyond the hull does not strand a tour', () => {
  const p = new Walker()
  p.allPorts()
  p.boat.rate = 6
  for (let tick = 0; tick < 600 && !p.boat.layover; tick++) p.move(0.1, audio)
  p.embark()
  p.station()
  p.space()
  steps(p, 180)
  p.space()
  p.returnPort()
  assert.ok(p.canBoard && p.pier === 1)
  assert.ok(p.boat.circuit && p.boat.layover === 12 && p.boat.rate === 6)
  p.embark()
  steps(p, 130)
  assert.ok(p.aboard && p.boat.pilot && p.boat.destination === 2)
})
