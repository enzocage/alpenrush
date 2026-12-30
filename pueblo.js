import { PI, TAU, masonry, timber } from './architecture.js'
import { butte } from './geology.js'
import { random } from './world.js'
import { datePalm, rosette } from './oasis.js'
import { part } from './forge.js'

const halves = [-1, 1]
const chalk = 0xf5c686,
  stucco = 0xe79757,
  earth = 0x9d482b,
  plaster = 0xffdb9c
const gold = 0xf2ab3e,
  blue = 0x147f82,
  deep = 0x0d4047,
  shade = 0x451f26
const patina = 0x2ea8a2
const canopy = [0x087683, 0xeb492b, 0x652744, 0xf5b322]
const { sin, cos } = Math
function taper(a, x, y, z, w, h, d, r, c) {
  const plan = (i, j, top) => [
    x + i * (w * 0.5 - (top ? r : 0)),
    y + (top ? h : 0),
    z + j * (d * 0.5 - (top ? r : 0)),
  ]
  for (const s of halves) {
    a.face(c, plan(-s, s, 0), plan(s, s, 0), plan(s, s, 1), plan(-s, s, 1))
    a.face(c, plan(s, s, 0), plan(s, -s, 0), plan(s, -s, 1), plan(s, s, 1))
  }
  a.face(c, plan(-1, 1, 1), plan(1, 1, 1), plan(1, -1, 1), plan(-1, -1, 1))
}
function arcade(a, x, y, z, r, h, c, open = false) {
  const shoulder = y + h - r
  if (!open) a.box(shade, x, y + (h - r) * 0.5, z, 2 * r, h - r, 0.11)
  const b = (i, radius) => [
    x + radius * cos((i * PI) / 12),
    shoulder + radius * sin((i * PI) / 12),
    z + 0.11,
  ]
  for (let j = 0; j < 12; j++) {
    a.face(j % 2 ? c : chalk, b(j, r), b(j, 1.22 * r), b(j + 1, 1.22 * r), b(j + 1, r))
    if (!open) a.face(shade, [x, shoulder, z + 0.08], b(j, r), b(j + 1, r))
  }
  for (const s of halves) {
    a.box(c, x + s * r * 1.12, y + (h - r) * 0.5, z, r * 0.217, h - r, 0.263)
    a.box(plaster, x + s * r * 1.12, shoulder - 0.083, z, r * 0.443, 0.199, 0.413)
  }
  if (!open) {
    a.box(timber(0x794126), x, y + (h - r) * 0.47, z + 0.106, r * 1.69, (h - r) * 0.94, 0.11)
    for (let j = -1; j < 2; j++)
      a.box(0x321727, x + r * j * 0.472, y + (h - r) * 0.51, z + 0.188, 0.054, h - r, 0.044)
  }
}
function column(a, x, y, z, r, h) {
  const bands = [
    [0, 0.09, 1.53, 1.51, earth],
    [0.09, 0.145, 1.36, 1.27, plaster],
    [0.145, 0.192, 1.14, 1.055, blue],
    [0.192, 0.767, 1.03, 0.86, chalk],
    [0.767, 0.823, 0.95, 1, gold],
    [0.823, 0.862, 1.08, 1.08, deep],
    [0.862, 0.958, 1.08, 1.52, patina],
    [0.958, 1, 1.52, 1.52, plaster],
  ]
  for (const [a0, a1, w, t, c] of bands)
    a.cyl(c, x, y + h * (a0 + a1) * 0.5, z, w * r, (a1 - a0) * h, t * r, 12)
  for (let j = 0; j < 7; j++) {
    const u = (j * PI) / 6
    a.rod(
      0xd3874e,
      [x + 1.031 * r * cos(u), y + 0.203 * h, z + 1.031 * r * sin(u)],
      [x + 0.859 * r * cos(u), y + 0.755 * h, z + 0.859 * r * sin(u)],
      0.04,
      4,
    )
  }
}
function drape(a, x, y, z, w, h, c) {
  const at = (i, t) => [
    x + (i - 0.5) * w,
    y - h * t,
    z + 0.19 * sin(i * PI * 7 + t) + 0.064 * cos(t * 5 + i * TAU),
  ]
  for (let i = 0; i < 10; i++) {
    const f = i / 10
    for (const [start, end, col] of [
      [0, 0.09, gold],
      [0.09, 0.79, c],
      [0.79, 0.837, plaster],
      [0.837, 0.893, blue],
      [0.893, 1, c],
    ])
      a.face(col, at(f, start), at(f + 0.1, start), at(f + 0.1, end), at(f, end))
  }
  a.rod(earth, [x - w * 0.6, y, z], [x + w * 0.6, y, z], 0.081)
}
function sunGate(sites) {
  const root = sites.at(444, 0, -0.013, 38, 343)
  const a = sites.build(root)
  for (const s of halves) {
    const x = s * 19.165
    taper(a, x, -1.653, 0, 17.1, 22.377, 14.4, 1.42, masonry(stucco))
    a.box(masonry(0xaa4926), x, 1.061, 0, 17.41, 2.25, 14.72)
    a.box(blue, x, 2.17, 0, 17.48, 0.323, 14.78)
    for (let j = 0; j < 3; j++) {
      const w = 14.615 + j * 0.74
      a.box([earth, blue, plaster][j], x, 20.784 + j * 0.517, 0, w, 0.574, w - 2.836)
    }
    for (let j = -3; j <= 3; j++)
      a.box(j % 2 ? stucco : plaster, x + j * 2.166, 22.63, 0, 1.112, 1.742, 11.913)
    drape(a, x, 20.631, 7.194, 4.27, 15.418, s < 0 ? 0xab322b : blue)
    for (const v of halves) {
      const u = x + v * 5.294
      column(a, u, 2.311, 7.073, 1.168, 17.846)
      a.box(chalk, u, 20.484, 7.073, 3.8, 0.91, 4.24)
    }
    for (let j = -1; j <= 1; j++) {
      const z = j * 4.143
      column(a, s * 11.11, 0, z, 1.038, 10.32)
      a.box(blue, s * 11.11, 10.33, z, 3.69, 0.759, 3.7)
    }
    taper(a, s * 23.27, 0, 14.2, 2.73, 15.746, 2.73, 0.638, masonry(chalk))
    a.cyl(gold, s * 23.27, 16.669, 14.2, 1.15, 1.855, 0.032, 4)
    for (let j = 0; j < 4; j++)
      a.box(
        masonry(earth),
        s * 23.27,
        0.438 + j * 0.655,
        14.2,
        6.17 - j * 0.951,
        0.685,
        6.17 - j * 0.951,
      )
    for (let j = 0; j < 4; j++)
      a.box(blue, s * 23.27, 9.85 + j * 0.771, 15.259, 1.9 - j * 0.096, 0.256, 0.07)
    datePalm(a, s * 14.622, 0, 15.91, 8.745, 421 + s)
    rosette(root, s * 12.67, 0, 12.286, 1.938, s * 0.7)
    butte(sites, root, s * 49, -2, 24.53, 39.27, 23.27, 21 + s, 0.39)
  }
  a.box(masonry(0xcd7846), 0, 11.778, 0, 25.64, 2.456, 10.7)
  a.box(blue, 0, 13.145, 0, 26.728, 0.59, 11.13)
  a.box(chalk, 0, 13.758, 0, 27.7, 0.64, 11.7)
  a.box(earth, 0, 14.281, 0, 27.91, 0.413, 11.82)
  for (let j = -13; j <= 13; j++) {
    a.box(j % 2 ? patina : gold, 0.87 * j, 11.766, 5.398, 0.433, 1.244, 0.34, 0, PI * 0.24)
    if (Math.abs(j) < 3) continue
    const dir = Math.sign(j)
    const x = j * 0.777
    a.beam(
      j % 2 ? blue : patina,
      [x, 14.488, 5.2],
      [x + dir * 0.6, 14.918 + (14 - Math.abs(j)) * 0.36, 5.375],
      0.719,
      0.357,
    )
    a.beam(
      gold,
      [x + dir * 0.6, 14.918 + (14 - Math.abs(j)) * 0.36, 5.375],
      [x + dir * 1.4, 14.918 + (13 - Math.abs(j)) * 0.36, 5.375],
      0.172,
      0.442,
    )
  }
  a.box(0xa24326, 0, 15.222, 3.24, 5.972, 3.996, 3.631)
  a.box(0xe19155, 0, 10.567, 0, 23.178, 0.234, 10.9)
  for (let i = -1; i <= 1; i++) a.box(blue, 0, 10.419, i * 3.6, 22.454, 0.197, 1.36)
  part('sundial', root, 0, 16.589, 5.776, 4.257)
  a.finish()
}

function adobe(sites, d, s, idx, large = false) {
  const rand = random(70167 + d * 821)
  const root = sites.at(d, s * (large ? 24.76 : 18.71), (-s * PI) / 2, large ? 18 : 10.76, 225)
  const a = sites.build(root),
    floors = (large ? 4 : 1) + Math.floor(rand() * 2)
  const w = large ? 17.711 : 10.5 + rand() * 2.2,
    base = large ? 1.18 : 0.12
  const wall = [0xfcbd78, 0xe98549, 0xe7a164, 0xc96b42, 0xffdaa1][idx % 5]
  const cloth = canopy[idx % 4]
  a.box(masonry(earth), 0, base * 0.5 - 0.47, 0, w + 0.57, base + 1, 16.84)
  a.box(0xeab576, 0, base + 0.06, 0, w + 0.786, 0.244, 17.13)
  const xSteps = 3.45 - w * 0.188
  for (let j = 0; j < 5; j++)
    a.box(
      j % 2 ? stucco : chalk,
      xSteps,
      base - (large ? 0.237 : 0.031) * j,
      8.62 + j * 0.33,
      3.916,
      large ? 0.32 : 0.08,
      0.865,
    )
  for (let k = 0; k < floors; k++) {
    const h = base + k * 3.573,
      z = 5.47 - k * 1.593
    const width = w - k * 0.54
    a.box(k % 2 ? masonry(wall) : wall, 0, h + 1.788, z - 5.415, width, 3.6, 10.85)
    a.box(stucco, 0, h + 3.474, z - 5.4, width + 0.45, 0.35, 11.291)
    for (let j = -3; j <= 3; j++)
      a.box(timber(0x562b23), j * width * 0.144, h + 3.165, z + 0.263, 0.26, 0.267, 1.067)
    const n = large ? 2 : 1
    for (let j = -n; j <= n; j++) {
      const offset = j * (large ? 2.846 : 3.021)
      if (!k && j === 0) {
        arcade(a, offset, h + 0.19, z + 0.114, 0.928, 2.68, chalk)
        continue
      }
      a.box(shade, offset, h + 1.804, z + 0.046, 1.328, 1.86, 0.137)
      a.box(k % 2 ? deep : blue, offset, h + 1.82, z + 0.14, 1.081, 1.724, 0.138)
      for (const side of halves) {
        a.box(
          k % 2 ? blue : 0x9a321e,
          offset + side * 0.79,
          h + 1.859,
          z + 0.26,
          0.479,
          1.771,
          0.128,
          -side * 0.583,
        )
        a.box(0x321727, offset + side * 0.167, h + 1.804, z + 0.243, 0.078, 1.86, 0.057)
      }
      a.box(chalk, offset, h + 0.888, z + 0.396, 1.931, 0.165, 0.919)
      if ((idx + j + k) % 3 === 0) drape(a, offset, h + 0.884, z + 0.888, 1.683, 1.073, cloth)
    }
    if (!k) {
      for (const v of halves)
        a.rod(
          earth,
          [v * (width / 2 - 0.53), h, 8.027],
          [v * (width / 2 - 0.53), h + 2.608, 8.027],
          0.087,
          6,
        )
      for (let j = 0; j < 10; j++) {
        const x = width * ((j + 0.5) / 10 - 0.5)
        a.box(j % 2 ? cloth : plaster, x, h + 2.816, 6.848, width * 0.102, 0.079, 2.872, 0, 0, 0.24)
        a.box(j % 2 ? cloth : plaster, x, h + 2.341, 8.189, width * 0.102, 0.33, 0.117)
      }
    }
  }
  const y = base + floors * 3.573,
    zTop = 3.5 - (floors - 1) * 1.593
  for (let i = -4; i <= 4; i++)
    a.box(chalk, i * (w - 1.6) * 0.114, y + 0.577, zTop + 1.95, 0.653, 0.954, 0.58)
  if (idx % 2 === 0) {
    const col = idx % 4 === 0 ? patina : 0xc85327
    a.cyl(chalk, -1, y + 1.227, zTop - 2.669, 2.566, 2.458, 2.423, 16)
    a.sphere(col, -1, y + 2.426, zTop - 2.669, 2.65, 2.339, 2.65)
    a.cyl(gold, -1, y + 5.006, zTop - 2.669, 0.123, 1.657, 0.049, 8)
    a.sphere(gold, -1, y + 5.112, zTop - 2.669, 0.381)
  }
  if (large) {
    butte(sites, root, 0, -29, 18, 24 + rand() * 21, 18, d, 0.522)
    for (const s of halves) datePalm(a, s * (w * 0.5 - 0.47), 0, 10.31, 7.65 + rand() * 4, d + s)
  } else if (idx % 3 === 0) rosette(root, -w * 0.31, 0.11, 8.45, 1.02, rand() * TAU)
  a.finish()
}

export function cliffTown(sites) {
  sunGate(sites)
  for (const [i, d] of [332, 350, 368, 386, 405, 479, 497, 515, 533, 551, 569, 587].entries())
    adobe(sites, d, -1, i, i % 3 === 1)
  for (const [i, d] of [321, 341, 361, 386, 485, 507, 529, 552, 577].entries())
    adobe(sites, d, 1, 9 + i, i % 3 === 0)
}
