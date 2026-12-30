import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRace, fields, driverFields, rivalCount } from './simulation.js'
import { length, curvature, frame, routes, selectRoute, bounds, mapPoints } from './track.js'
const wasm = readFileSync(new URL('./race.wasm', import.meta.url))

test('Grid, acceleration, edge slowdown, brakes and reset', () => {
  const r = createRace(wasm)
  assert.equal(r.place, rivalCount + 1)
  for (let i = 0; i < 600; i++) r.tick(true, false, 0, 0, length)
  const top = r.speed
  assert.ok(top > 40)
  for (let i = 0; i < 820; i++) r.tick(true, false, 1, 0, length)
  assert.equal(r.lane, 6.6)
  assert.ok(r.speed < top)
  for (let i = 0; i < 500; i++) r.tick(false, true, -1, 0, length)
  assert.equal(r.speed, 0)
  r.reset()
  assert.equal(r.distance + r.lane + r.elapsed + r.best, 0)
})

test('All laps are driveable. First gate starts timing, finish freezes result', () => {
  const r = createRace(wasm)
  for (let i = 0; i < 36000 && !r.done; i++) {
    const curve = curvature(r.distance)
    const target = 0
    const correction = (curve * r.speed ** 2 * 0.15 + (target - r.lane) * 2) / 13
    r.tick(true, false, Math.max(-1, Math.min(1, correction)), curve, length)
    if (r.distance < length) assert.equal(r.lap, 1)
  }
  assert.equal(r.done, 1)
  assert.equal(r.lap, 3)
  assert.ok(r.place >= 1 && r.place <= rivalCount + 1)
  assert.ok(r.best > length / 66 && r.best < length / 45)
  const time = r.elapsed
  r.tick(true, false, 0, 0, length)
  assert.equal(r.elapsed, time)
})

test('Nitro drains, handbrake drift recharges and reset clears counters', () => {
  const r = createRace(wasm)
  for (let i = 0; i < 180; i++) r.tick(true, false, 0, 0, length)
  const charge = r.charge
  // Measure actual boost seconds. The car can have to lift after contact.
  for (let i = 0; i < 240 && r.boostSeconds < 1; i++) r.tick(true, false, 0, 0, length, true)
  assert.ok(r.boost && r.charge < charge - 20)
  const remaining = r.charge
  for (let i = 0; i < 78; i++) r.tick(true, false, -1, -0.018, length, false, true)
  assert.ok(r.charge > remaining && r.driftTotal > 3)
  assert.ok(Math.abs(r.yaw) > 0.25)
  r.reset()
  assert.equal(r.driftTotal + r.hits + r.boost + r.slide + r.draft, 0)
})

test('WebAssembly and JS expose the same state layout', () => {
  const source = readFileSync(new URL('./race.blood', import.meta.url), 'utf8')
  const members = (name) =>
    [
      ...source
        .split('pub struct ' + name + ' {')[1]
        .split('\n}')[0]
        .matchAll(/^    (\w+): f64 = /gm),
    ].map((m) => m[1].replace(/_([a-z])/g, (_, s) => s.toUpperCase()))
  assert.deepEqual(members('Race'), fields)
  assert.deepEqual(members('Driver'), driverFields)
  assert.ok(source.includes('field: [Driver; ' + rivalCount + ']'))
  assert.equal(createRace(wasm).rivals.length, rivalCount)
})

test('Four different closed circuits, visible on the minimap, with three playable laps each', () => {
  assert.ok(routes.length >= 4)
  const lengths = new Set()
  for (const [index, venue] of routes.entries()) {
    selectRoute(index)
    lengths.add(Math.round(length))
    const [x, z, width, depth] = bounds
    assert.ok(mapPoints.every((p) => p.x > x && p.z > z && p.x < x + width && p.z < z + depth))
    assert.ok(frame(-0.01).position.distanceTo(frame(0.01).position) < 0.03)
    assert.ok(frame(length - 0.1).tangent.dot(frame(0.1).tangent) > 0.99)
    const r = createRace(wasm)
    const seen = new Set()
    for (let ticks = 0; !r.done && ticks < 36000; ticks++) {
      const bend = curvature(r.distance)
      const steer = (bend * r.speed ** 2 * 0.15 - r.lane * 2) / 13
      r.tick(1, 0, Math.max(-1, Math.min(1, steer)), bend, length)
      if (r.item) {
        seen.add(r.item)
        const pending = r.item
        r.activate(length)
        assert.equal(r.item, r.stun ? pending : 0)
      }
    }
    assert.ok(r.done && r.lap === 3 && r.distance >= r.gate + 3 * length, venue.name)
    assert.equal(r.used, r.collected)
    assert.ok(r.used >= 14 && r.used <= 21, venue.name)
    assert.equal(seen.size, 3)
  }
  assert.equal(lengths.size, routes.length)
  selectRoute(0)
})

import { Replay, cameras, cinematicView } from './replay.js'
import { PerspectiveCamera } from 'three'

test('Replay retains the most recent 16 seconds and never changes the live race', () => {
  const r = createRace(wasm),
    clip = new Replay()
  assert.equal(clip.play(), false)
  for (let i = 0; i < 2400; i++) {
    clip.capture(r, true, false, 0)
    r.tick(1, 0, 0, curvature(r.distance), length)
  }
  assert.equal(clip.count, 481)
  assert.ok(Math.abs(clip.duration - 16) < 1e-8)
  const d = r.distance,
    t = r.elapsed
  assert.ok(clip.play())
  clip.rate = 0.5
  const projected = clip.advance(4)
  assert.ok(Math.abs(projected.elapsed - clip.first.elapsed - 2) < 1e-7)
  const p = clip.sample(1 / 60)
  assert.ok(Math.abs(p.distance - (clip.first.distance + clip.at(1).distance) / 2) < 1e-6)
  assert.equal(clip.sample(-1).distance, clip.first.distance)
  assert.equal(clip.sample(35).distance, clip.last.distance)
  assert.ok(!clip.paused)
  clip.advance(28)
  assert.ok(clip.paused)
  clip.seek(0)
  assert.equal(clip.advance(1).elapsed, clip.first.elapsed)
  assert.equal(r.distance, d)
  assert.equal(r.elapsed, t)
  clip.reset()
  assert.equal(clip.count, 0)
  assert.equal(clip.sample(0), null)
})

test('All replay cameras stay finite on a bend in landscape and portrait', () => {
  const r = createRace(wasm),
    clip = new Replay()
  for (let i = 0; i < 1112; i++) {
    clip.capture(r, true, false, 0)
    r.tick(1, 0, 0, curvature(r.distance), length)
  }
  assert.ok(clip.play())
  for (const ratio of [0.46, 1.78]) {
    const camera = new PerspectiveCamera(54, ratio, 0.08, 1800)
    for (let i = 0; i < cameras.length; i++) {
      clip.view = i
      for (let t = 0; t < clip.duration; t += 0.21) {
        clip.seek(t)
        cinematicView(camera, clip.sample(t), clip)
        assert.ok(camera.position.y > 0.3 && camera.position.toArray().every(Number.isFinite))
        assert.ok(camera.quaternion.toArray().every(Number.isFinite))
      }
    }
  }
})

test('Passing and using all three powers can beat all eleven opponents', () => {
  const r = createRace(wasm)
  assert.equal(r.rivals.length, 11)
  const grid = r.rivals.map((c) => c.lane)
  let changed = false,
    passes = 0,
    last = r.place
  for (let i = 0; !r.done && i < 36000; i++) {
    const bend = curvature(r.distance)
    const car = r.rivals
      .filter(
        (c) =>
          c.distance > r.distance - 4.4 &&
          c.distance < r.distance + 19 &&
          Math.abs(c.lane - r.lane) < 2.42,
      )
      .sort((a, b) => a.distance - b.distance)[0]
    const line = car ? Math.min(4.5, Math.max(-4.5, car.lane + (car.lane < 0 ? 2.78 : -2.78))) : 0
    const steer = (bend * r.speed ** 2 * 0.15 + (line - r.lane) * 2.1) / 13
    r.tick(1, 0, Math.min(1, Math.max(-1, steer)), bend, length, Math.abs(bend) < 0.012 && r.charge > 12)
    if (r.item) r.activate(length)
    if (r.place < last) passes += last - r.place
    last = r.place
    if (!changed) changed = r.rivals.some((c, j) => Math.abs(c.lane - grid[j]) > 1)
    assert.ok(r.lane >= -6.6 && r.lane <= 6.6)
  }
  assert.ok(changed && passes >= 11)
  assert.equal(r.place, 1)
  assert.ok(r.rivals.every((c) => !c.finish || c.finish >= r.elapsed))
})

test('A driver without rocket breakaways regularly sees traffic on all four courses', () => {
  for (let i = 0; i < routes.length; i++) {
    selectRoute(i)
    const r = createRace(wasm)
    let dry = 0,
      longest = 0
    for (let j = 0; j < 39000 && !r.done; j++) {
      const bend = curvature(r.distance)
      const steer = (bend * r.speed ** 2 * 0.15 - 2.1 * r.lane) / 13
      r.tick(1, 0, Math.max(-1, Math.min(1, steer)), bend, length)
      dry = r.nearby ? 0 : dry + 1
      longest = Math.max(dry, longest)
      assert.equal(
        r.place,
        1 +
          r.rivals.filter((c) => (r.done ? c.finish && c.finish < r.elapsed : c.distance > r.distance))
            .length,
      )
    }
    assert.ok(r.done && r.battleTime / r.elapsed > 0.6, routes[i].name)
    assert.ok(longest < 18 * 120)
  }
  selectRoute(0)
})

test('First pickup on each course opens a path for the pulse and gives a real rocket breakaway', () => {
  try {
    for (const [index, venue] of routes.entries()) {
      selectRoute(index)
      for (const lane of [0, 3.92]) {
        const r = createRace(wasm)
        function drive() {
          const curve = curvature(r.distance)
          const steer = (curve * r.speed ** 2 * 0.15 + (lane - r.lane) * 2) / 13
          r.tick(true, false, Math.max(-1, Math.min(1, steer)), curve, length)
        }
        for (let i = 0; i < 960 && !r.item; i++) drive()
        assert.equal(r.item, lane === 0 ? 2 : 3, venue.name)
        const d = r.distance,
          p = r.place
        r.activate(length)
        const stopped = r.rivals.filter((c) => c.stun > 0)
        if (lane === 0) assert.ok(stopped.length > 3 && r.pulseHits === stopped.length)
        for (let i = 0; i < 374; i++) {
          drive()
          if (i < 145) {
            assert.ok(r.speed > 25, venue.name + ' sender got stuck')
            for (const car of stopped) assert.equal(car.speed, 0)
          }
          if (i === 192 && lane === 0) assert.ok(r.distance > d + 48)
        }
        assert.ok(r.place < p, venue.name)
        if (lane !== 0) assert.ok(r.speed > 100 && r.distance > d + 241, venue.name)
      }
    }
  } finally {
    selectRoute(0)
  }
})

import { roster, opponents, defaultCar } from './roster.js'

test('All twelve selectable cars have distinct, active drivetrain and collision profiles', () => {
  const race = createRace(wasm)
  selectRoute(0)
  assert.equal(roster.length, 12)
  assert.equal(new Set(roster.map((c) => c.name)).size, 12)
  const launches = []
  for (const spec of roster) {
    race.reset(1, spec.id)
    assert.equal(race.grip, spec.grip / 100)
    assert.equal(race.mass, spec.weight / 100)
    assert.equal(race.drivePower, spec.power / 100)
    assert.equal(race.topSpeed, spec.speed / 3.6)
    const grid = opponents(spec.id)
    assert.equal(grid.length, rivalCount)
    assert.equal(new Set([...grid, spec]).size, 12)
    for (const [i, car] of grid.entries()) {
      assert.equal(race.rivals[i].mass, car.weight / 100)
      assert.equal(race.rivals[i].topSpeed, car.speed / 3.6)
      assert.equal(race.rivals[i].grip, car.grip / 100)
      assert.equal(race.rivals[i].drivePower, car.power / 100)
    }
    for (let i = 0; i < 80; i++) race.tick(true, false, 0, 0, length)
    launches.push(race.speed)
  }
  assert.ok(launches[10] > launches[8] * 1.18)
  selectRoute(3)
  race.reset(1, 6)
  assert.equal(race.grip, 0.86 * 1.05)
  assert.throws(() => race.reset(1, 12), RangeError)
  selectRoute(0)
})

test('Default supercharged car spins the rear tyres on launch and settles when the driver lifts', () => {
  const race = createRace(wasm)
  race.reset(1, defaultCar)
  assert.equal(roster[defaultCar].name, 'Challenger')
  assert.equal(race.topSpeed, 70)
  for (let i = 0; i < 48; i++) race.tick(true, false, 0.88, 0, length)
  assert.ok(race.wheelspin > 0.8 && race.slide > 0.2)
  const sprint = race.speed
  for (let i = 0; i < 80; i++) race.tick(false, false, 0, 0, length)
  assert.ok(race.wheelspin < 0.01 && race.slide < 0.04)
  race.reset(1, 0)
  for (let i = 0; i < 48; i++) race.tick(true, false, 0.88, 0, length)
  assert.equal(race.wheelspin, 0)
  assert.ok(race.speed + 0.5 < sprint)
})
