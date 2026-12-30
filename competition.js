import { roster, opponents } from './roster.js'

export const points = [25, 20, 16, 13, 11, 9, 7, 5, 4, 3, 2, 1]

// Freeze the field at the player's finish. For a photo finish the crossing
// time within the tick wins, including ties as adjudicated by Blood. Do
// not invent times for the cars still out on track.
export function classify(race, selected) {
  const others = opponents(selected)
  const rows = race.rivals.map((car, i) => ({
    id: others[i].id,
    time: car.finish || 0,
    distance: car.distance,
  }))
  rows.sort((a, b) => {
    if (a.time && b.time) return a.time - b.time
    if (a.time || b.time) return a.time ? -1 : 1
    return b.distance - a.distance
  })
  rows.splice(race.place - 1, 0, { id: selected, time: race.elapsed, distance: race.distance })
  return rows
}

export class Cup {
  rounds = []
  constructor(courses, start) {
    this.order = [...courses.slice(start), ...courses.slice(0, start)].map((course) => course.id)
  }
  get next() {
    return this.order[this.rounds.length]
  }
  get complete() {
    return this.rounds.length === this.order.length
  }
  record(course, rows) {
    if (this.complete || course !== this.next) return false
    this.rounds.push(rows.map((entry) => entry.id))
    return true
  }
  standings() {
    const field = roster.map(({ id }) => {
      const places = this.rounds.map((order) => order.indexOf(id))
      return {
        id,
        score: places.reduce((acc, p) => acc + points[p], 0),
        last: places.at(-1),
        best: places.sort((a, b) => a - b),
      }
    })
    return field.sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score
      // Count back wins, second places, etc. If every result is tied, the
      // higher finisher in the last round wins.
      for (let i = 0; i < a.best.length; i++) {
        if (a.best[i] !== b.best[i]) return a.best[i] - b.best[i]
      }
      return a.last - b.last
    })
  }
}

// Compare at the same precision as the HUD. A lap record and an overall
// record are independent and are only committed on completing a race.
export function recordKey(course, car, level) {
  return ['times', course, car, level].join('.')
}

export function records(current, race) {
  const value = (t) => (Number.isSafeInteger(t) && t > 0 ? t : Infinity)
  const time = Math.round(race.elapsed * 1000)
  const lap = Math.round(race.best * 1000)
  const oldTime = value(current?.time)
  const oldLap = value(current?.lap)
  return {
    result: { time: Math.min(time, oldTime), lap: Math.min(lap, oldLap) },
    first: !Number.isFinite(oldTime),
    faster: time < oldTime,
    betterLap: lap < oldLap,
    gain: Number.isFinite(oldTime) ? oldTime - time : 0,
  }
}

export function format(t) {
  const ms = Math.round(t * 1000)
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.floor(ms / 1000) % 60
  return (
    String(minutes).padStart(2, '0') +
    ':' +
    String(seconds).padStart(2, '0') +
    '.' +
    String(ms % 1000).padStart(3, '0')
  )
}
