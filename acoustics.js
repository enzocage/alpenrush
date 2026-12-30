import { defaultCar } from './roster.js'

// Index in the sample bank, base speed, rev range and cockpit filter cutoff.
// Vehicles that use the same engine family retain different gear responses.
export const motors = [
  [1, 0.77, 0.73, 731], // Apex GT
  [1, 0.81, 0.76, 842],
  [0, 0.71, 0.78, 564], // supercharged V8
  [1, 0.916, 0.913, 1068],
  [1, 0.86, 0.752, 796],
  [0, 0.638, 0.624, 445],
  [2, 0.747, 0.858, 715],
  [0, 0.801, 0.789, 688],
  [1, 0.886, 0.886, 925],
  [2, 0.824, 0.795, 799],
  [2, 0.663, 0.718, 603],
  [3, 0.78, 1.596, 1190], // single-speed electric drive
]

const ratios = [53, 92, 134, 173, 212, 296, 414]
export function drivetrain(speed, model = defaultCar) {
  const kmh = Math.round(3.6 * speed)
  if (motors[model][0] === 3) return { kmh, gear: 'D', rpm: Math.min(7700, kmh * 29) }
  const index = ratios.findIndex((v) => kmh < v)
  const gear = index === -1 ? ratios.length : index + 1
  return { kmh, gear, rpm: Math.max(950, (kmh * 7700) / ratios[gear - 1]) }
}

export function motorSettings(model, speed, spin, torque, stunned) {
  const [sample, base, range, hz] = motors[model]
  const { rpm } = drivetrain(speed, model)
  const electric = sample === 3
  const pitch = base + range * (electric ? Math.min(1, speed / 112) : rpm / 7700) + spin * 0.137
  const level = electric ? Math.min(1, speed / 9) * (torque ? 0.618 : 0.319) : torque ? 0.831 : 0.412
  return { sample, pitch, level: stunned ? 0 : level, cutoff: hz * (torque ? 1 : 0.567) }
}

const rooms = {
  alps: [
    [409, 481, 0.45],
    [1063, 1145, 0.77],
  ],
  city: [
    [77, 237, 0.46],
    [1652, 1886, 1],
  ],
  desert: [
    [81, 150, 0.52],
    [425, 466, 0.35],
    [887, 935, 0.35],
    [1123, 1308, 0.55],
  ],
  polar: [
    [510, 602, 0.96],
    [628, 726, 0.96],
    [746, 928, 0.34],
    [1151, 1194, 0.34],
  ],
}
export function enclosure(venue, metres) {
  let wet = 0
  for (const [a, b, k] of rooms[venue] ?? []) {
    const t = Math.max(0, Math.min(1, (metres - a + 9) / 18, (b - metres + 9) / 18))
    wet = Math.max(wet, k * t * t * (3 - 2 * t))
  }
  return wet
}

// Choose one nearby moving rival per side. Wrapping along the track rather
// than raw XYZ avoids hearing cars on the other side of a tight switchback.
export function passBy(race, length) {
  const result = [null, null]
  if (!length || !race.rivals) return result
  for (const car of race.rivals) {
    if (car.stun > 0 || car.speed < 2) continue
    let gap = car.distance - race.distance
    gap -= length * Math.round(gap / length)
    if (Math.abs(gap) > 25) continue
    const x = car.lane - race.lane
    const dist = Math.sqrt(gap * gap + x * x + 2.56)
    const closing = ((race.speed - car.speed) * gap) / dist
    const side = x > 0 ? 1 : 0
    const level =
      Math.max(0, 1 - dist / 25) ** 2 *
      (0.109 + Math.min(0.186, Math.abs(closing) * 0.0046)) *
      (car.brake ? 0.717 : 1)
    if (!level || level <= (result[side]?.level ?? 0)) continue
    result[side] = {
      pitch: (0.72 + Math.min(1.09, car.speed * 0.011)) * (343 / Math.max(254, 343 - closing)),
      level,
      pan: Math.min(0.95, Math.max(-0.95, (1.36 * x) / dist)),
    }
  }
  return result
}
