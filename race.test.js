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

import { drivetrain, motors, motorSettings, passBy, enclosure } from './acoustics.js'
test('Each vehicle has a bounded engine profile. Electric drive stays in D and is silent at rest', () => {
  assert.equal(motors.length, roster.length)
  assert.equal(new Set(motors.map((v) => v.join('/'))).size, 12)
  for (const { id } of roster)
    for (const v of [0, 12, 43, 69, 87, 112]) {
      const engine = motorSettings(id, v, 0.25, true, 0)
      assert.ok(engine.pitch > 0.45 && engine.pitch < 2.6)
      assert.equal(motorSettings(id, v, 0.25, true, 1).level, 0)
      assert.ok(engine.level < 1 && engine.cutoff > 300)
      if (id === 11) assert.equal(drivetrain(v, id).gear, 'D')
    }
  assert.equal(motorSettings(11, 0, 0, false, 0).level, 0)
  assert.equal(motorSettings(2, 0, 0, false, 0).sample, 0)
  assert.equal(drivetrain(112).gear, 7)
})
test('Passing traffic pans, respects the lap seam and drops in pitch when receding', () => {
  const left = { speed: 62, lane: -3, distance: 995 },
    right = { speed: 58, lane: 2, distance: 5 }
  const race = { speed: 41, lane: 0, distance: 1, rivals: [left, right] }
  const [a, b] = passBy(race, 1000)
  assert.ok(a.level > 0 && a.pan < 0 && b.level > 0 && b.pan > 0)
  left.distance = 7
  assert.ok(a.pitch > passBy(race, 1000)[0].pitch)
  right.stun = 1
  left.distance = 75
  assert.deepEqual(passBy(race, 1000), [null, null])
  for (const course of ['alps', 'city', 'desert', 'polar']) assert.equal(enclosure(course, 0), 0)
  assert.ok(enclosure('polar', 540) > 0.9 && enclosure('polar', 610) < 0.1)
  assert.equal(enclosure('city', 1750), 1)
})

import { Cup, points, classify, recordKey, records, format } from './competition.js'

test('Results use photo finish times, then distance at the flag, and keep car IDs stable', () => {
  const rivals = Array.from({ length: 11 }, (_, i) => ({ finish: 0, distance: 100 + i }))
  rivals[2] = { finish: 81.002, distance: 300.7 }
  rivals[3] = { finish: 81.001, distance: 300.1 }
  rivals[4] = { finish: 81.003, distance: 300.3 }
  const standings = classify({ rivals, place: 2, elapsed: 81.002, distance: 300.5 }, 2)
  assert.deepEqual(
    standings.map((r) => r.id),
    [4, 2, 3, 5, 11, 10, 9, 8, 7, 6, 1, 0],
  )
  assert.equal(standings[1].time, 81.002)
  assert.equal(standings[4].time, 0)
  rivals[10].distance = 413
  assert.equal(standings[4].distance, 110)
})
test('Cup rotates to the selected track. A round scores once, countback breaks ties', () => {
  for (let i = 0; i < routes.length; i++) {
    const cup = new Cup(routes, i)
    assert.equal(cup.next, routes[i].id)
    assert.equal(new Set(cup.order).size, 4)
    const reversed = [roster[1], roster[0], ...roster.slice(2)]
    assert.equal(cup.record(cup.next, roster), true)
    assert.equal(cup.record(routes[i].id, roster), false)
    assert.equal(cup.record(cup.next, reversed), true)
    assert.equal(cup.standings()[0].id, 1)
    assert.equal(cup.standings()[0].score, 45)
    cup.record(cup.next, reversed)
    cup.record(cup.next, roster)
    assert.ok(cup.complete)
    assert.equal(cup.record(cup.next, roster), false)
    const totals = cup.standings()
    assert.equal(totals[0].id, 0)
    assert.equal(totals[11].score, 4)
    assert.equal(
      totals.reduce((s, r) => s + r.score, 0),
      4 * points.reduce((s, n) => s + n, 0),
    )
  }
  const tied = new Cup(routes, 0)
  // 25 + 11 vs 16 + 20. The win prevails over the higher last finish.
  tied.record(tied.next, [roster[0], roster[2], roster[1], ...roster.slice(3)])
  tied.record(tied.next, [roster[3], roster[1], roster[4], roster[2], roster[0], ...roster.slice(5)])
  const ids = tied.standings().map((r) => r.id)
  assert.ok(ids.indexOf(0) < ids.indexOf(1))
})
test('Records are independent for each course, car and difficulty and compare at millisecond precision', () => {
  const keys = routes.flatMap((t) =>
    roster.flatMap((c) => [0, 1, 2].map((d) => recordKey(t.id, c.id, d))),
  )
  assert.equal(new Set(keys).size, 144)
  const initial = records(null, { elapsed: 91.00123, best: 27.4319 })
  assert.deepEqual(initial.result, { time: 91001, lap: 27432 })
  assert.ok(initial.first)
  const lap = records(initial.result, { elapsed: 91.00099, best: 27.2085 })
  assert.ok(!lap.first && !lap.faster && lap.betterLap)
  const total = records(lap.result, { elapsed: 90.12, best: 27.9 })
  assert.equal(total.gain, 881)
  assert.deepEqual(total.result, { time: 90120, lap: 27209 })
  assert.equal(records({ time: -1, lap: 'bad' }, { elapsed: 91.00123, best: 27.4319 }).first, true)
  assert.equal(format(3599.9999), '60:00.000')
})

import { Controller, axis } from './controller.js'
import { TouchDrive } from './touch.js'

test('Touch steering is proportional, follows the original thumb and releases independently', () => {
  const drive = new TouchDrive()
  assert.ok(drive.start(1, 150, 500, 360, 800))
  assert.ok(drive.start(2, 260, 500, 360, 800))
  assert.equal(drive.start(3, 60, 300, 360, 800), false)
  drive.move(1, 147, 500)
  assert.equal(drive.steer, 0)
  drive.move(1, 125, 500)
  assert.ok(drive.steer < -0.2 && drive.steer > -0.5)
  drive.move(1, 210, 448)
  assert.equal(drive.steer, 1)
  assert.ok(drive.held('Space') && drive.held('KeyW'))
  drive.end(3)
  assert.equal(drive.steer, 1)
  drive.end(2)
  assert.equal(drive.held('KeyW'), false)
  assert.ok(drive.held('Space'))
  drive.start(4, 225, 520, 360, 800)
  drive.end(1)
  assert.equal(drive.steer, 0)
  assert.equal(drive.held('Space'), false)
  assert.ok(drive.held('KeyW'))
})

test('Right thumb changes from gas to nitro to brake without flickering at the threshold', () => {
  const drive = new TouchDrive()
  drive.start(4, 600, 215, 800, 360)
  const pedals = (y) => {
    drive.move(4, 600, y)
    return ['KeyW', 'ShiftLeft', 'KeyS'].map((key) => drive.held(key))
  }
  assert.deepEqual(pedals(215), [true, false, false])
  assert.deepEqual(pedals(173), [true, true, false])
  assert.deepEqual(pedals(185), [true, true, false])
  assert.deepEqual(pedals(215), [true, false, false])
  assert.deepEqual(pedals(185), [true, false, false])
  assert.deepEqual(pedals(268), [false, false, true])
  assert.deepEqual(pedals(244), [false, false, true])
  assert.deepEqual(pedals(215), [true, false, false])
  drive.buttons.set(5, 'KeyA')
  drive.clear()
  assert.deepEqual(pedals(165), [false, false, false])
  assert.equal(drive.held('KeyA'), false)
})

test('Edge starts leave enough room for full steering and braking', () => {
  const drive = new TouchDrive()
  drive.start(1, 36, 290, 800, 360)
  drive.start(2, 720, 324, 800, 360)
  drive.move(1, 8, 290)
  drive.move(2, 720, 350)
  assert.equal(drive.steer, -1)
  assert.ok(drive.held('KeyS'))
  drive.move(1, 64, 290)
  drive.move(2, 720, 298)
  assert.ok(drive.steer > 0 && drive.steer < 0.5)
  assert.ok(drive.held('KeyW') && !drive.held('ShiftLeft'))
})

test('An inward swipe uses one item per stroke and ignores diagonal braking or nitro', () => {
  const drive = new TouchDrive()
  drive.start(1, 600, 215, 800, 360)
  assert.equal(drive.move(1, 535, 211), true)
  assert.equal(drive.move(1, 524, 214), false)
  assert.equal(drive.move(1, 565, 213), false)
  assert.equal(drive.move(1, 535, 211), false)
  for (const y of [265, 165]) {
    drive.move(1, 600, 215)
    assert.equal(drive.move(1, 530, y), false)
    assert.equal(drive.move(1, 530, 215), false)
  }
  drive.move(1, 590, 215)
  assert.equal(drive.move(1, 530, 214), true)
  assert.ok(drive.held('KeyW'))
  drive.end(1)
  assert.equal(drive.move(1, 530, 214), false)
})

test('A standard gamepad filters drift, uses analog triggers and reports each press once', () => {
  const pad = new Controller()
  const device = {
    index: 1,
    connected: true,
    mapping: 'standard',
    axes: [0.08, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
  }
  const scan = () => pad.read([null, { ...device, index: 0, mapping: '' }, device])
  assert.equal(scan(), false)
  assert.equal(pad.index, 1)
  assert.equal(pad.steer, 0)
  assert.equal(axis(-1), -1)
  assert.equal(axis(NaN), 0)
  device.axes[0] = -0.55
  device.buttons[7].value = 0.53
  device.buttons[2].pressed = true
  scan()
  assert.ok(pad.steer < -0.25 && pad.steer > -0.5)
  assert.ok(Math.abs(pad.gas - 0.5) < 1e-10)
  assert.equal(pad.tap('item'), true)
  scan()
  assert.equal(pad.tap('item'), false)
  pad.release()
  scan()
  assert.equal(pad.gas, 0)
  device.buttons[7].value = 0
  scan()
  device.buttons[6].value = 0.4
  device.buttons[15].pressed = true
  scan()
  assert.equal(pad.steer, 1)
  assert.ok(pad.brake > 0.3 && pad.brake < 0.45)
  assert.equal(pad.read([]), true)
  assert.equal(pad.brake, 0)
  assert.equal(pad.steer, 0)
  assert.equal(pad.read([]), false)
})
test('Analog throttle and steering reach Blood without being rounded to switches', () => {
  selectRoute(0)
  const run = (gas, steer) => {
    const race = createRace(wasm)
    for (let i = 0; i < 105; i++) race.tick(gas, 0, steer, 0, length)
    return [race.speed, race.lane]
  }
  const [v, s] = run(0.5, 0.4)
  assert.ok(v > 1 && v < run(1, 0.4)[0] * 0.7)
  assert.ok(s > 0.05 && s < run(0.5, 1)[1] * 0.6)
})
