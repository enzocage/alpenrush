import { curvature, route } from './track.js'
import { roster, opponents, defaultCar } from './roster.js'
export const step = 1 / 120
export const driverFields = [
  'distance',
  'lane',
  'speed',
  'stun',
  'bend',
  'line',
  'lateral',
  'brake',
  'home',
  'pace',
  'decision',
  'dash',
  'recovery',
  'arc',
  'item',
  'nextBox',
  'rack',
  'shield',
  'rocket',
  'lockout',
  'immunity',
  'think',
  'finish',
  'carried',
  'wave',
  'mass',
  'drivePower',
  'grip',
  'topSpeed',
]
export const rivalCount = 11
export const fields = [
  'distance',
  'lane',
  'speed',
  'lateral',
  'elapsed',
  'lap',
  'best',
  'split',
  'place',
  'gate',
  'laps',
  'done',
  'charge',
  'boost',
  'slide',
  'yaw',
  'draft',
  'impact',
  'driftMetres',
  'driftTotal',
  'hits',
  'lastLap',
  'boostSeconds',
  'draftSeconds',
  'difficulty',
  'item',
  'collected',
  'used',
  'nextBox',
  'rack',
  'shield',
  'pulse',
  'rocket',
  'nearby',
  'battleTime',
  'hitDelay',
  'stun',
  'immunity',
  'autoShield',
  'blocks',
  'shocks',
  'pulseOrigin',
  'pulseHits',
  'enemyPulse',
  'sender',
  'warning',
  'cooldown',
  'breakaway',
  'grip',
  'load',
  'pitch',
  'rearTorque',
  'wheelspin',
  'mass',
  'drivePower',
  'topSpeed',
]

export function createRace(wasm) {
  const { exports: core } = new WebAssembly.Instance(new WebAssembly.Module(wasm))
  core.__wasm_call_ctors?.()
  const size = fields.length + rivalCount * driverFields.length
  const pointer = core.blood_alloc(size * 8, 16)
  if (!pointer) throw Error('Kein Speicher für das Rennen')
  const data = new Float64Array(core.memory.buffer, pointer, size)
  function view(obj, offset, keys) {
    keys.forEach((field, i) =>
      Object.defineProperty(obj, field, { enumerable: true, get: () => data[offset + i] }),
    )
    return obj
  }
  const drivers = Array.from({ length: rivalCount }, (_, i) =>
    view({}, fields.length + i * driverFields.length, driverFields),
  )
  const bend = driverFields.indexOf('bend')
  const arc = driverFields.indexOf('arc')
  const race = {
    rivals: drivers,
    reset(difficulty = 1, selected = defaultCar) {
      if (!Number.isInteger(selected) || !roster[selected]) throw RangeError('Unbekannter Wagen')
      core.grid(pointer, difficulty)
      const surface = { city: 0.94, polar: 0.86, desert: 0.98 }[route.id] ?? 1
      function tune(spec, offset, layout) {
        data[offset + layout.indexOf('grip')] = surface * (spec.grip / 100)
        data[offset + layout.indexOf('mass')] = spec.weight / 100
        data[offset + layout.indexOf('drivePower')] = spec.power / 100
        data[offset + layout.indexOf('topSpeed')] = spec.speed / 3.6
      }
      tune(roster[selected], 0, fields)
      data[fields.indexOf('rearTorque')] = roster[selected].rearTorque
      opponents(selected).forEach((spec, i) =>
        tune(spec, fields.length + i * driverFields.length, driverFields),
      )
    },
    activate(length) {
      core.activate(pointer, length)
    },
    tick(gas, brake, steer, curve, length, nitro = false, handbrake = false) {
      for (let offset = fields.length; offset < size; offset += driverFields.length) {
        data[offset + bend] = curvature(data[offset] + 24)
        data[offset + arc] = curvature(data[offset])
      }
      core.tick(pointer, +gas, +brake, steer, curve, length, +nitro, +handbrake)
    },
  }
  race.reset()
  return view(race, 0, fields)
}
