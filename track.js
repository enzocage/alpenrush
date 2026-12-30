import { CatmullRomCurve3, Vector3 } from 'three'

// Control points are in metres. Only the active circuit has a lookup table.
export const routes = [
  {
    id: 'alps',
    name: 'Alpenpass',
    region: 'Alpen',
    light: 'Mittag',
    accent: '#d9ff32',
    points: [
      [0, 0],
      [0, -75],
      [35, -160],
      [145, -212],
      [246, -201],
      [307, -119],
      [277, -25],
      [160, 67],
      [191, 164],
      [321, 209],
      [383, 305],
      [315, 399],
      [133, 392],
      [35, 323],
      [-104, 339],
      [-188, 240],
      [-140, 144],
      [-21, 85],
    ],
  },
  {
    id: 'city',
    name: 'Neonhafen',
    region: 'Metropole',
    light: 'Mitternacht',
    accent: '#ff53bd',
    points: [
      [0, 0],
      [0, -110],
      [-23, -183],
      [-96, -239],
      [-115, -315],
      [-55, -375],
      [90, -373],
      [160, -303],
      [147, -119],
      [206, -59],
      [335, -73],
      [406, -19],
      [407, 140],
      [332, 213],
      [215, 213],
      [150, 144],
      [163, 61],
      [98, 23],
      [42, 60],
      [28, 143],
      [-51, 203],
      [-162, 138],
      [-166, 60],
      [-117, 21],
      [-51, 66],
      [-8, 52],
    ],
  },
  {
    id: 'desert',
    name: 'Kupfercanyon',
    region: 'Wüste',
    light: 'Abendsonne',
    accent: '#ffb847',
    points: [
      [0, 0],
      [0, -98],
      [40, -202],
      [154, -305],
      [295, -268],
      [365, -162],
      [473, -101],
      [528, 6],
      [453, 113],
      [368, 125],
      [310, 46],
      [355, -44],
      [260, -109],
      [138, -56],
      [91, 82],
      [202, 222],
      [192, 327],
      [80, 376],
      [-84, 330],
      [-175, 189],
      [-150, 127],
      [-44, 100],
    ],
  },
  {
    id: 'polar',
    name: 'Eisfjord',
    region: 'Polarmeer',
    light: 'Polarlicht',
    accent: '#68ffe8',
    points: [
      [0, 0],
      [0, -111],
      [81, -195],
      [199, -157],
      [297, -244],
      [401, -198],
      [450, -85],
      [374, -15],
      [236, -27],
      [169, 24],
      [263, 106],
      [318, 197],
      [273, 300],
      [158, 335],
      [11, 317],
      [-42, 219],
      [-146, 222],
      [-214, 111],
      [-160, 12],
      [-82, 18],
      [-30, 63],
    ],
  },
]
export let route, length, mapPoints, bounds
let count, samples, turns
export function selectRoute(index) {
  route = routes[index] ?? routes[0]
  const corners = route.points.map(([x, z]) => new Vector3(x, 0, z))
  const controlled = index
    ? corners.flatMap((p, i) => {
        const next = corners[(i + 1) % corners.length]
        return [p.clone().lerp(next, 0.19), p.clone().lerp(next, 0.81)]
      })
    : corners
  const spline = new CatmullRomCurve3(controlled, true)
  spline.arcLengthDivisions = 4096
  length = spline.getLength()
  count = Math.ceil(length * 2)
  samples = spline.getSpacedPoints(count)
  mapPoints = samples.filter((_, i) => i % 16 === 0)
  const xs = mapPoints.map((p) => p.x),
    zs = mapPoints.map((p) => p.z)
  const left = Math.min(...xs),
    top = Math.min(...zs)
  bounds = [left - 53, top - 53, Math.max(...xs) - left + 106, Math.max(...zs) - top + 106]
  turns = Float32Array.from({ length: count }, (_, i) => sampleBend((i * length) / count))
}
selectRoute(0)
export function frame(metres) {
  const f = ((((metres / length) % 1) + 1) % 1) * count
  const i = Math.floor(f) % count
  const position = samples[i].clone().lerp(samples[i + 1], f % 1)
  const tangent = samples[(i + 5) % count]
    .clone()
    .sub(samples[(i + count - 5) % count])
    .normalize()
  const side = new Vector3(-tangent.z, 0, tangent.x)
  return { position, side, tangent, yaw: Math.atan2(-tangent.x, -tangent.z) }
}
function sampleBend(d) {
  const a = frame(d - 2),
    b = frame(d + 5)
  return b.tangent.dot(a.side) / 7
}

// Reuse an arc-length table. The simulation probes four lanes 120 times a second.
export function curvature(d) {
  const offset = ((((d % length) + length) % length) * count) / length
  const i = Math.floor(offset)
  return turns[i % count] + (turns[(i + 1) % count] - turns[i % count]) * (offset - i)
}
