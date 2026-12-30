import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRace, fields, driverFields, step } from '../simulation.js'
import { roster } from '../roster.js'
import { selectRoute, routes, curvature, length } from '../track.js'

const wasm = readFileSync(new URL('../race.wasm', import.meta.url))
const race = createRace(wasm)
const results = []
const clamp = (x) => Math.max(-1, Math.min(1, x))
for (const [track, course] of routes.entries()) {
  selectRoute(track)
  for (const difficulty of [0, 1, 2]) {
    const laps = []
    for (const car of roster) {
      race.reset(difficulty, car.id)
      const label = [course.name, difficulty, car.name].join(' / ')
      assert.equal(race.difficulty, difficulty, label)
      assert.equal(race.rivals.length, 11, label)
      assert.equal(race.topSpeed, car.speed / 3.6, label)
      let top = 0,
        stops = 0
      const frames = 360 / step
      for (let i = 0; !race.done && i < frames; i++) {
        const bend = curvature(race.distance)
        const other = race.rivals.find(
          (c) =>
            c.distance > race.distance - 3.54 &&
            c.distance < race.distance + 21 &&
            Math.abs(c.lane - race.lane) < 2.57,
        )
        const aim = other
          ? Math.min(4.5, Math.max(-4.5, other.lane + (other.lane > 0 ? -2.94 : 2.94)))
          : -0.2
        const steer = clamp((bend * race.speed ** 2 * 0.15 + (aim - race.lane) * 2.1) / 13)
        race.tick(true, false, steer, bend, length, Math.abs(bend) < 0.012 && race.charge > 13)
        if (!race.done && race.item) race.activate(length)
        top = Math.max(top, race.speed)
        if (race.stun > 0) {
          assert.equal(race.speed, 0, label)
          stops++
        }
        assert.ok(Math.abs(race.lane) <= 6.61 && race.speed >= 0, label)
        if (i % 240 === 0 || race.done) {
          for (const k of fields) assert.ok(Number.isFinite(race[k]), label + ' ' + k)
          for (const rival of race.rivals)
            for (const k of driverFields) assert.ok(Number.isFinite(rival[k]), label + ' opponent ' + k)
          const ahead = race.rivals.filter((c) =>
            race.done ? c.finish > 0 && c.finish < race.elapsed : c.distance > race.distance,
          )
          assert.equal(race.place, 1 + ahead.length, label)
        }
      }
      assert.equal(race.done, 1, label)
      assert.equal(race.lap, 3, label)
      assert.ok(race.best > 0 && race.best <= race.elapsed / 2, label)
      const time = race.elapsed,
        place = race.place
      race.tick(true, false, -1, curvature(race.distance), length, true, true)
      assert.equal(race.elapsed, time, label)
      assert.equal(race.place, place, label)
      const entry = {
        track: course.name,
        difficulty,
        car: car.name,
        time,
        place,
        topKph: Math.round(3.6 * top),
        extras: race.used,
        hits: race.hits,
        stunned: stops * step,
      }
      laps.push(time)
      results.push(entry)
      if (process.argv.includes('--json')) console.log(JSON.stringify(entry))
    }
    console.error(
      course.name,
      'level',
      difficulty,
      laps.length + ' finishes',
      Math.min(...laps).toFixed(2) + '..' + Math.max(...laps).toFixed(2) + ' s',
    )
  }
}
assert.equal(results.length, 144)
console.error(
  'Finished',
  results.length,
  'races. Best and worst position',
  Math.min(...results.map((r) => r.place)),
  Math.max(...results.map((r) => r.place)),
)
