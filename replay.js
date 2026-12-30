import { frame } from './track.js'
import { MathUtils } from 'three'

// Record at 30 Hz after physics, independently of display and GPU speed.
// This bounded buffer never writes into the live WebAssembly state.
const frameRate = 30
const fields = [
  'distance',
  'lane',
  'speed',
  'lateral',
  'yaw',
  'slide',
  'wheelspin',
  'impact',
  'draft',
  'charge',
  'driftMetres',
  'shield',
  'pulse',
  'rocket',
  'steer',
  'elapsed',
  'pitch',
  'load',
  'stun',
  'warning',
  'autoShield',
]
const flags = [
  'gas',
  'brake',
  'boost',
  'draftSeconds',
  'hits',
  'lap',
  'place',
  'best',
  'lastLap',
  'split',
  'item',
  'used',
  'collected',
  'nextBox',
  'rack',
  'gate',
  'laps',
  'done',
  'pulseOrigin',
  'pulseHits',
  'enemyPulse',
  'sender',
  'blocks',
  'shocks',
]
export class Replay {
  constructor(seconds = 16) {
    this.capacity = seconds * frameRate + 1
    this.buffer = Array.from({ length: this.capacity }, () => ({}))
    this.reset()
  }
  reset() {
    this.total = 0
    this.tick = 0
    this.active = false
    this.paused = false
    this.rate = 1
    this.view = 0
    this.cursor = 0
  }
  get count() {
    return Math.min(this.capacity, this.total)
  }
  get duration() {
    return this.count > 1 ? this.last.elapsed - this.first.elapsed : 0
  }
  get last() {
    return this.buffer[(this.total - 1) % this.capacity]
  }
  get first() {
    return this.buffer[(this.total - this.count) % this.capacity]
  }
  at(i) {
    return this.buffer[(this.total - this.count + i) % this.capacity]
  }
  capture(race, gas, brake, steer) {
    if (this.tick++ % 4 && !race.done) return
    const row = this.buffer[this.total++ % this.capacity]
    for (const key of fields) row[key] = race[key]
    for (const key of flags) row[key] = race[key]
    row.gas = gas
    row.brake = brake
    row.steer = steer
    row.rivals ??= race.rivals.map(() => ({}))
    race.rivals.forEach((car, i) => {
      const state = row.rivals[i]
      state.distance = car.distance
      state.lane = car.lane
      state.lateral = car.lateral
      state.speed = car.speed
      state.stun = car.stun
      state.brake = car.brake
      state.dash = car.dash
      state.shield = car.shield
      state.rocket = car.rocket
    })
  }
  play() {
    if (this.duration < 0.45) return false
    this.cursor = 0
    this.active = true
    this.paused = false
    return true
  }
  seek(time) {
    this.cursor = MathUtils.clamp(time, 0, this.duration)
  }
  advance(dt) {
    if (!this.paused) {
      this.seek(this.cursor + dt * this.rate)
      if (this.cursor >= this.duration) this.paused = true
    }
    return this.sample(this.cursor)
  }
  sample(time) {
    if (!this.count) return null
    if (time >= this.duration) return { ...this.last }
    if (time <= 0) return { ...this.first }
    const i = Math.min(Math.floor(time * frameRate), this.count - 2)
    const a = this.at(i),
      b = this.at(i + 1)
    const k = MathUtils.clamp((time + this.first.elapsed - a.elapsed) / (b.elapsed - a.elapsed), 0, 1)
    const state = { ...a }
    state.rivals = a.rivals.map((car, j) => {
      const next = b.rivals[j]
      return {
        ...car,
        distance: MathUtils.lerp(car.distance, next.distance, k),
        lane: MathUtils.lerp(car.lane, next.lane, k),
        lateral: MathUtils.lerp(car.lateral, next.lateral, k),
        speed: MathUtils.lerp(car.speed, next.speed, k),
      }
    })
    for (const field of fields) {
      // A newly activated power jumps from empty to full on a single tick.
      if ((field === 'pulse' || field === 'shield' || field === 'rocket') && a[field] === 0) continue
      state[field] = MathUtils.lerp(a[field], b[field], k)
    }
    return state
  }
}

export const cameras = ['Regie', 'Bodennah', 'Front', 'Drohne', 'Verfolgung']
export function cinematicView(camera, race, clip) {
  const progress = clip.cursor / clip.duration
  const portrait = Math.max(0, 1 - camera.aspect)
  const shot = clip.view || (progress < 0.23 ? 1 : progress < 0.49 ? 2 : progress < 0.7 ? 3 : 4)
  const f = frame(race.distance)
  const target = f.position.clone().addScaledVector(f.side, race.lane)
  target.y += 0.67
  // Keep the lens on the road even at the outer edge of a sharp hairpin.
  const inward = clip.first.lane > 0 ? -1 : 1
  let offset = 0,
    behind = 0,
    height = 0
  if (shot === 1) {
    behind = -(5.6 + portrait * 3)
    height = 0.72 + Math.sin(progress * 3.1) ** 2 * 1.35
    offset = (2.65 + Math.cos(progress * 5.2)) * inward
    camera.fov = 43 + portrait * 40
  } else if (shot === 2) {
    behind = 6.9 + portrait * 3
    height = 1.28 + 1.6 * progress
    offset = Math.cos(progress * 6) * 3.2 * inward
    camera.fov = 42 + portrait * 39
  } else if (shot === 3) {
    behind = -10 - 6 * progress
    height = 9.6 + Math.sin(progress * 3.14) * 6
    offset = inward * 6
    camera.fov = 49 + portrait * 26
    target.addScaledVector(f.tangent, 6)
  } else {
    behind = -8.9 - portrait * 1.6
    height = 3.55
    camera.fov = 47 + Math.min(11, race.speed * 0.14) + portrait * 31
    target.addScaledVector(f.tangent, 5)
  }
  const path = frame(race.distance + behind)
  const lane = MathUtils.clamp(race.lane + offset, -6.85, 6.85)
  camera.position.copy(path.position).addScaledVector(path.side, lane)
  camera.position.y += height
  camera.lookAt(target)
  camera.rotateZ(Math.sin(clip.cursor * 0.69) * 0.014)
  camera.updateProjectionMatrix()
}
