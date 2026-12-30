import { lamp, sheet, PI, TAU } from './architecture.js'
const sides = [-1, 1]
const navy = 0x172949,
  vermilion = 0xbe3228,
  steel = 0x55647c,
  white = 0xe8e8d8
const warm = lamp(0xffcf82),
  red = lamp(0xff4933),
  ice = lamp(0x7affff)

// The ship moves bow-first toward +Z. Individual stations define both the
// flare above the waterline and the rake of the stem. The stern is square.
export function hull(a, polar = false) {
  const stations = [
    [-37, 4.2],
    [-36, 6.6],
    [-34, 7.53],
    [-29, 8.05],
    [-18, 8.22],
    [4, 8.25],
    [16, 8.1],
    [23, 7.51],
    [28, 6.37],
    [33, 4.11],
    [37, 1.67],
    [39, 0.12],
  ]
  const deck = (y) => 4.79 + Math.max(0, y - 19) * 0.099
  const sideColor = polar ? 0xe04724 : 0x234588
  for (const s of sides) {
    const section = ([z, w]) => {
      const rise = deck(z)
      return [
        [s * w * 0.727, -2.16, z - Math.max(0, z - 20) * 0.199],
        [s * w * 0.927, 0.957, z - Math.max(0, z - 20) * 0.178],
        [s * w * 0.953, 1.236, z - Math.max(0, z - 20) * 0.166],
        [s * w * 0.997, rise - 0.68, z - 0.035 * Math.max(0, z - 20)],
        [s * w, rise - 0.448, z - 0.012 * Math.max(0, z - 20)],
        [s * w, rise, z],
        [s * w, rise + 0.163, z],
      ]
    }
    const colors = [vermilion, navy, sideColor, white, sideColor, navy]
    let prev = section(stations[0])
    for (const station of stations.slice(1)) {
      const next = section(station)
      for (let j = 0; j < colors.length; j++)
        a.face(colors[j], prev[j], prev[j + 1], next[j + 1], next[j])
      a.face(steel, [0, prev[5][1], prev[5][2]], prev[5], next[5], [0, next[5][1], next[5][2]])
      a.rod(0xb7bac3, prev[6], next[6], 0.084)
      prev = next
    }
    for (const j of [0, 1]) {
      const z = j ? 39 : -37
      const x = j ? 0.175 : 4.29
      a.box(sideColor, 0, 2.164, z, x * 2, 5.436, 0.24)
    }
    for (let i = 0; i < 17; i++) {
      const z = -30 + i * 3.061
      a.box(0x9ca6b7, 8.1 * s, 5.261, z, 0.084, 1.108, 0.104)
      if (i % 3 === 0) a.box(warm, 8.112 * s, 5.4, z, 0.234, 0.127, 0.234)
    }
    for (const k of [5.389, 5.841]) a.rod(0x9ca6b7, [8.1 * s, k, -30.1], [8.1 * s, k, 19.5], 0.046)
    for (let i = 0; i < 10; i++) {
      const z = -26.3 + i * 5.176
      a.cyl(inkBlue, s * 8.109, 3.575, z, 0.33, 0.204, 0.33, 12, PI / 2)
      a.cyl(i % 2 ? warm : ice, s * 8.227, 3.575, z, 0.225, 0.048, 0.225, 12, PI / 2)
    }
    a.cyl(steel, s * 2.821, 6.52, 32.45, 0.367, 1.267)
    a.cyl(0xa6aca1, s * 2.821, 7.121, 32.45, 0.45, 0.147)
    a.rod(navy, [s * 2.22, 7.217, 32.448], [s * 3.456, 7.217, 32.448], 0.087)
    a.cyl(navy, s * 7.9, 6.206, -30.26, 0.108, 2.53)
    a.sphere(s < 0 ? red : lamp(0x42ff9b), s * 7.9, 7.506, -30.26, 0.286)
  }
}
const inkBlue = 0x0d182e

export function wheelhouse(a, z, levels = 3) {
  for (let i = 0; i < levels; i++) {
    const y = 6.268 + i * 2.735,
      w = 13.772 - 0.93 * i
    a.box(sheet(white), 0, y, z, w, 2.735, 8.162)
    a.box(steel, 0, y + 1.251, z, w + 0.967, 0.215, 9.078)
    if (i === levels - 1) a.box(navy, 0, y - 0.932, z, w + 0.843, 0.362, 8.821)
    for (const s of sides) {
      for (let k = -2; k <= 2; k++)
        a.box(k === 1 ? ice : warm, w * s * 0.5, y + 0.361, z + k * 1.472, 0.122, 0.943, 1.065)
      for (let j = -3; j <= 3; j++)
        a.box(j % 3 === 0 ? navy : ice, j * 1.341, y + 0.361, z + 4.105 * s, 1.131, 0.975, 0.128)
      for (let j = 0; j < 2; j++)
        a.rod(
          steel,
          [(w / 2 + 0.319) * s, y + 1.55 + j * 0.482, z - 4.41],
          [(w / 2 + 0.319) * s, y + 1.55 + j * 0.482, z + 4.41],
          0.041,
        )
      for (let j = -2; j <= 2; j++)
        a.box(steel, (w / 2 + 0.319) * s, y + 1.791, z + j * 2.169, 0.059, 0.956, 0.056)
    }
  }
  const h = 4.786 + levels * 2.735
  a.cyl(steel, 0, h + 3.06, z, 0.237, 6.766, 0.142, 12)
  a.cyl(white, 0, h + 1.194, z, 0.887, 2.413, 0.611, 12)
  for (const s of sides) {
    a.rod(steel, [0, h + 4.316, z], [s * 2.515, h + 4.316, z], 0.086)
    a.rod(navy, [s * 3.982, h, z], [0, h + 5.908, z], 0.026)
    a.sphere(s === 1 ? red : ice, s * 2.518, h + 4.364, z, 0.149)
    a.cyl(0xe4ebe8, s * 3.419, h + 0.536, z - 1.785, 0.226, 1.07)
    a.sphere(0xeef1ed, s * 3.419, h + 1.653, z - 1.785, 0.993)
  }
  a.sphere(red, 0, h + 6.45, z, 0.219)
  a.box(warm, 0, h + 2.759, z, 4.31, 0.154, 0.316)
}

export function cargo(a, x, y, z, color, near = true) {
  const w = 2.61,
    h = 2.58,
    d = 6.081
  a.box(sheet(color), x, y, z, w, h, d)
  for (const s of sides) {
    a.box(navy, x, y + 0.015, z + s * 3.068, w * 0.933, h * 0.897, 0.074)
    a.box(color, x, y + 0.015, z + s * 3.101, w * 0.857, h * 0.824, 0.052)
    if (near) {
      for (const q of sides) {
        a.box(0xbabccc, x + 0.536 * q, y, z + s * 3.142, 0.054, 2.037, 0.035)
        a.box(navy, x + (q * w) / 2, y + s * 1.238, z, 0.081, 0.099, d)
        a.box(steel, x + (q * w) / 2, y, z + s * 2.947, 0.093, h, 0.147)
      }
      for (let i = -6; i <= 6; i++) a.box(color, x + (s * w) / 2, y, z + i * 0.418, 0.094, 2.315, 0.166)
      a.box(0xeddbab, x + s * 1.371, y + 0.421, z - 1.829, 0.035, 0.512, 1.678)
    }
  }
}
