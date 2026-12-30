import * as T from 'three'
import { PI, sheet, lamp } from './architecture.js'
import { random } from './world.js'
import { part } from './forge.js'
import {
  snow,
  zinc,
  navy,
  red,
  orange,
  light,
  blue,
  signal,
  gold,
  rail,
  raisedSign,
  floe,
  sides,
} from './nordic.js'

// Project subdivided icosahedra onto a hemisphere. Clip each lower face to
// the equator and share its struts with its neighbours, including the cut ones.
export function radome(a, x, y, z, r, seed, lit = false) {
  const rand = random(1343 + seed)
  const template = new T.IcosahedronGeometry(r, 3)
  const pts = template.attributes.position
  const lines = new Set()
  const tint = lit
    ? [lamp(0x49addc), lamp(0x65efde), 0x64bfcf, lamp(0xa6ffff), 0x49859e]
    : [snow, 0xe3f2f4, 0xc5deec, 0xbdd4ed, snow]
  for (let i = 0; i < pts.count; i += 3) {
    const row = Array.from({ length: 3 }, (_, j) => new T.Vector3().fromBufferAttribute(pts, i + j))
    const cut = []
    for (let j = 0; j < 3; j++) {
      const p = row[j],
        q = row[(j + 1) % 3]
      if (p.y >= 0) cut.push(p)
      if ((p.y > 0 && q.y < 0) || (p.y < 0 && q.y > 0)) cut.push(p.clone().lerp(q, p.y / (p.y - q.y)))
    }
    if (cut.length < 3) continue
    const points = cut.map((p) => [p.x + x, p.y + y, p.z + z])
    a.face(tint[Math.floor(rand() * 5)], ...points)
    for (let j = 0; j < points.length; j++) {
      const p = points[j],
        q = points[(j + 1) % points.length]
      const key = [p, q]
        .map((v) => v.map((n) => Math.round(n * 1e3)).join(','))
        .sort()
        .join('/')
      if (lines.has(key)) continue
      lines.add(key)
      a.rod(lit ? navy : zinc, p, q, r * 0.0096, 5)
    }
  }
  template.dispose()
}

function capsule(a, x, y, z, w, h, d, c) {
  // Chamfered prefabricated shells with expressed corner caps.
  const cut = Math.min(w, h) * 0.203
  const ring = [
    [-w / 2 + cut, -h / 2],
    [w / 2 - cut, -h / 2],
    [w / 2, -h / 2 + cut],
    [w / 2, h / 2 - cut],
    [w / 2 - cut, h / 2],
    [-w / 2 + cut, h / 2],
    [-w / 2, h / 2 - cut],
    [-w / 2, -h / 2 + cut],
  ]
  for (let j = 0; j < 8; j++) {
    const p = (j, s) => [x + ring[j % 8][0], y + ring[j % 8][1], z + s * d * 0.5]
    a.face(j === 4 ? snow : sheet(c), p(j, -1), p(j, 1), p(j + 1, 1), p(j + 1, -1))
    for (const s of sides) {
      a.face(c, p(j, s), p(j + 1, s), [x, y, z + s * d * 0.5])
      a.beam(snow, p(j, s), p(j + 1, s), 0.221, 0.265)
    }
  }
}

function laboratory(sites, d, lane, angle, tint, label, dome = false) {
  const root = sites.at(d, lane, angle, 17, 341)
  const rand = random(Math.floor(d * 1.61))
  const a = sites.build(root)
  floe(a, 0, 0, 11.67, 15.77, 0.113, rand, 16)
  a.box(sheet(zinc), 0, 1.15, 0, 13.4, 0.603, 18.55)
  a.box(navy, 0, 1.427, 0, 13.71, 0.155, 18.761)
  for (const x of [-5.64, 5.64]) {
    for (const z of [-8.13, 0, 8.13]) {
      a.cyl(navy, x, 0.283, z, 0.443, 3.54, 0.331)
      a.cyl(orange, x, 0.839, z, 0.516, 0.464, 0.486)
      a.rod(zinc, [x, 0.331, z], [x * 0.651, 3.364, z], 0.234)
    }
  }
  capsule(a, 0, 4.33, 0, 11.38, 5.818, 16.267, tint)
  // Corner braces, strip windows, vents and a watertight door.
  for (const s of sides) {
    for (let j = -3; j <= 3; j++) {
      const z = j * 2.186
      a.box(navy, 5.721 * s, 4.476, z, 0.152, 2.13, 2.157)
      a.box(j === 1 || j === -2 ? blue : light, s * 5.824, 4.62, z, 0.086, 1.385, 1.774)
      a.box(snow, s * 5.898, 4.62, z, 0.068, 1.74, 0.092)
      a.box(navy, s * 5.866, 5.07, z, 0.067, 0.072, 1.947)
      a.box(0xdee6ea, s * 5.797, 3.295, z, 0.143, 0.102, 2.18)
      a.box(0x395b79, s * 5.75, 2.931, z, 0.137, 0.216, 2.18)
    }
    for (const z of [-8, 8]) {
      a.rod(snow, [s * 5.659, 2.6, z], [s * 5.659, 6.12, z], 0.129)
      a.box(gold, s * 5.751, 5.654, z, 0.172, 0.137, 0.961)
    }
    rail(a, [s * 6.546, 1.45, -9.214], [s * 6.546, 1.45, 9.21], 9, 1.07, snow)
    a.box(navy, s * 3.65, 4.474, 8.168, 2.882, 1.994, 0.239)
    for (let j = -1; j <= 1; j++)
      a.box(j === -1 ? blue : light, s * 3.65 + j * 0.842, 4.497, 8.31, 0.68, 1.441, 0.14)
    for (let j = 0; j < 5; j++) a.box(0x344961, s * 3.663, 2.817 - j * 0.14, 8.189, 2.346, 0.058, 0.112)
    a.box(navy, 1.52 * s, 0.875, 10.748, 0.148, 1.67, 0.153)
    a.rod(snow, [1.52 * s, 2.48, 9.045], [1.52 * s, 1.24, 11.475], 0.06)
  }
  a.box(navy, 0, 3.121, 8.166, 2.51, 3.47, 0.233)
  a.box(zinc, 0, 3.157, 8.309, 2.07, 3.098, 0.097)
  a.cyl(navy, 0, 3.71, 8.409, 0.584, 0.193, 0.584, 16, 0, PI / 2)
  a.cyl(blue, 0, 3.71, 8.513, 0.438, 0.08, 0.438, 20, 0, PI / 2)
  a.box(light, 0, 5.098, 8.361, 1.751, 0.13, 0.317)
  for (let j = 0; j < 7; j++) a.box(zinc, 0, 1.404 - j * 0.204, 9.353 + j * 0.359, 3.244, 0.224, 0.377)
  if (dome) {
    a.cyl(navy, 0, 7.777, -0.39, 5.397, 1.571, 5.366, 32)
    a.cyl(blue, 0, 8.306, -0.39, 5.468, 0.085, 5.468, 32)
    radome(a, 0, 8.53, -0.39, 5.166, d, d % 2 === 0)
  } else {
    for (const x of [-2.7, 0.0, 2.7]) {
      a.box(sheet(zinc), x, 7.729, -3.22, 2.151, 1.09, 4.105)
      a.cyl(navy, x, 8.271, -3.186, 0.877, 0.167)
      for (let j = 0; j < 7; j++) a.box(zinc, x + (j - 3) * 0.214, 8.394, -3.186, 0.074, 0.054, 1.16)
    }
    a.cyl(navy, 0, 8.373, 4.2, 0.35, 3.083, 0.171)
    const dish = part('dish', root, 0, 10.417, 4.2, 2.356)
    sites.animate(root, (t) => {
      dish.rotation.set(-0.42, 0.84 * Math.sin(0.411 * t + d), 0, 'YXZ')
    })
  }
  a.finish()
  raisedSign(root, label, 6.55, 1.248, 0, 6.221, 8.336, 0, '#f8eaca')
}

function mast(sites, d, x, r, h) {
  const root = sites.at(d, x, 0, r * 0.68, 315)
  const a = sites.build(root)
  const rand = random(141 + d)
  floe(a, 0, 0, r * 0.83, r * 0.66, 0.411, rand)
  a.cyl(sheet(snow), 0, h * 0.5, 0, r * 0.142, h, r * 0.056, 12)
  for (let j = 0; j < 4; j++) {
    const k = j * PI * 0.5
    a.rod(navy, [r * 0.45 * Math.cos(k), 0.231, r * 0.45 * Math.sin(k)], [0, h * 0.417, 0], 0.176)
  }
  a.cyl(red, 0, h * 0.77, 0, r * 0.082, 1.088, r * 0.08, 14)
  a.cyl(navy, 0, h - 0.245, 0, r * 0.154, 0.611, r * 0.123, 16)
  a.cyl(gold, 0, h - 0.539, 0, r * 0.166, 0.142)
  const blades = part('rotor', root, 0, h + r * 1.047, 0, r)
  a.finish()
  sites.animate(root, (t) => {
    blades.rotation.y = d + t * (2.011 + 1.529 / r)
  })
}

function crossing(sites, d) {
  const root = sites.at(d, 0, 0, 25)
  const a = sites.build(root)
  for (const s of sides) {
    a.box(sheet(red), s * 13.842, 4.853, 0, 6.606, 11.24, 8.11)
    a.box(snow, s * 13.842, 10.539, 0, 6.815, 0.428, 8.31)
    for (const z of [-3.216, 3.216]) {
      a.cyl(navy, 10.122 * s, 4.628, z, 0.417, 11.66, 0.319)
      for (let j = 0; j < 5; j++) a.cyl(snow, 10.12 * s, 1.376 + j * 1.87, z, 0.439, 0.543)
    }
    for (let j = 0; j < 4; j++) {
      a.box(navy, 13.842 * s, 2.055 + j * 2.198, 4.175, 5.671, 1.435, 0.214)
      for (let k = -1; k <= 1; k++)
        a.box(light, 13.842 * s + k * 1.772, 2.054 + j * 2.198, 4.326, 1.36, 1.05, 0.133)
    }
    a.cyl(zinc, 13.247 * s, 13.81, -2.14, 0.122, 7.383, 0.071)
    for (let j = -2; j <= 2; j++)
      a.rod(
        navy,
        [s * 13.247 - 1.773, 15.001 + j * 0.648, -2.14],
        [s * 13.247 + 1.773, 15.001 + j * 0.648, -2.14],
        0.056,
      )
    a.sphere(signal, 13.247 * s, 17.565, -2.14, 0.199)
  }
  a.box(navy, 0, 7.353, 0, 23.62, 0.851, 5.641)
  a.box(snow, 0, 11.252, 0, 23.77, 0.481, 5.969)
  a.box(sheet(orange), 0, 10.767, 0, 23.82, 0.637, 5.898)
  for (const z of [-2.73, 2.73]) {
    for (let j = -5; j <= 5; j++) {
      const x = j * 1.96
      a.box(j % 3 === 0 ? lamp(0xff9f54) : light, x, 9.105, z, 1.93, 2.867, 0.062)
      a.box(navy, x - 0.948, 9.105, z, 0.181, 3.109, 0.256)
      a.box(navy, x, 8.541, z, 1.993, 0.121, 0.257)
      a.beam(snow, [x - 0.94, 7.663, z + 0.19], [x + 0.94, 10.557, z + 0.19], 0.129)
    }
  }
  a.rod(blue, [-10.42, 6.897, 2.899], [10.42, 6.897, 2.899], 0.082)
  a.box(navy, 0, 9.281, 3.019, 9.054, 2.578, 0.157)
  for (let j = -4; j <= 4; j++) a.box(light, j * 2.25, 6.862, 0, 0.931, 0.129, 4.817)
  a.finish()
  raisedSign(root, 'POLARIS  71° N', 8.691, 2.361, 0, 9.275, 3.136, 0, '#a4ffff')
}

export function station(sites) {
  for (const [d, x, h, r] of [
    [239, -25, 11, 5.36],
    [261, -41, 18, 6.59],
    [291, -46, 16, 6.157],
    [408, 44, 21, 6.84],
    [458, 32, 12.58, 4.58],
  ])
    mast(sites, d, x, r, h)
  for (const row of [
    [248, 26, -0.719, orange, 'SÜD  1', true],
    [293, -24, 0.394, red, 'LAB  02', false],
    [309, 27, -0.859, 0x1f81b0, 'FUNK', false],
    [377, -26, 0.612, red, 'WETTER', true],
    [390, 25, -0.361, orange, 'BIO  04', true],
    [429, -26, 0.821, 0x32628a, 'NORD', false],
  ]) {
    laboratory(sites, ...row)
  }
  crossing(sites, 344)
  for (const [d, x, angle] of [
    [270, 14, -0.592],
    [318, -15, 0.453],
    [411, 15, -0.741],
    [454, -17, 0.527],
  ]) {
    const root = sites.at(d, x, angle, 6.21, 196)
    const a = sites.build(root)
    floe(a, 0, 0, 5.591, 6.321, 0.342, random(d + 71))
    a.finish(false)
    part('snowcat', root, 0, 0.344, 0, 3.48)
  }
}
