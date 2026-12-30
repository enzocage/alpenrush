import { PI, timber } from './architecture.js'
import {
  snow,
  zinc,
  navy,
  red,
  orange,
  light,
  blue,
  signal,
  rail,
  sides,
  raisedSign,
  marker,
  loc,
} from './nordic.js'
import { random } from './world.js'
import { vapor } from './vapor.js'
import { berg } from './icefield.js'

const pine = timber(0x87523b),
  piles = 0x49312b,
  ochre = 0xff9525,
  warm = 0xfff0cc
const cabinPalette = [0xe93924, 0xdc6531, 0x2592a5, 0xf84d2f, 0x318e99, 0xf39432, 0xc5292b]

function lodge(sites, d, lane, angle, tall, idx, label = '') {
  const root = sites.at(d, lane, angle, 9.7, 310)
  const rand = random(9818 + Math.round(d * 5))
  const a = sites.build(root)
  const c = cabinPalette[idx % cabinPalette.length]
  const w = 3.878 + rand() * 0.934,
    h = tall ? 7.997 : 5.054,
    y = 1.177
  const roof = 2.14 + rand() * 1.484
  const depth = 4.547 + rand() * 1.17
  const eave = h + roof
  const k = Math.atan2(roof, w)
  // Timber cribs, chipped painted siding and a continuous snow load.
  a.box(pine, 0, 0.936, 0.33, w * 2 + 1.452, 0.444, depth * 2 + 2.123)
  a.box(timber(c), 0, (y + h) / 2, 0, w * 2, h - y, depth * 2)
  for (const s of sides) {
    a.face(timber(c), [-w, h, s * depth], [0, eave, s * depth], [w, h, s * depth])
    a.box(
      piles,
      s * w * 0.5,
      h + roof * 0.5,
      0,
      w / Math.cos(k) + 1.139,
      0.469,
      depth * 2 + 1.876,
      0,
      -s * k,
    )
    a.box(
      snow,
      s * w * 0.5,
      h + roof * 0.5 + 0.289,
      0,
      w / Math.cos(k) + 1.129,
      0.387,
      depth * 2 + 2.041,
      0,
      -s * k,
    )
    for (const z of [-depth, 0, depth + 1.088]) {
      a.cyl(piles, s * (w + 0.359), -0.29, z, 0.207, 3.717, 0.23, 7)
      a.cyl(zinc, s * (w + 0.359), 0.617, z, 0.257, 0.152, 0.257, 8)
    }
    for (const z of [-depth, depth]) {
      a.box(warm, s * w, (y + h) / 2, z, 0.254, h - y, 0.268)
      a.beam(warm, [0, eave, z * 1.005], [s * w, h, z * 1.005], 0.147, 0.151)
    }
    a.beam(warm, [0, eave, depth + 0.931], [s * (w + 0.59), h - 0.379, depth + 0.931], 0.214, 0.196)
    a.box(warm, s * (w + 0.273), h - 0.31, 0, 0.246, 0.414, depth * 2 + 1.903)
    for (let i = 0; i < 7; i++) {
      const z = depth * 0.94 - i * depth * 0.303
      const icicle = 0.24 + rand() * 0.647
      a.cyl(0xa6eaff, s * (w + 0.402), h - 0.365 - icicle * 0.5, z, 0.015, icicle, 0.104, 5)
    }
    for (let i = 0; i < 6; i++)
      a.sphere(
        i % 2 ? light : blue,
        (s * (i + 0.33) * w) / 6,
        eave - ((i + 0.33) * roof) / 6 - 0.335,
        depth + 0.963,
        0.09,
      )
  }
  // Casements on walls, attic window and entrance with covered stoop.
  function window(x, y, z, angle, size = 1) {
    const piece = (c, u, v, thick, width, height, depth) => {
      a.box(
        c,
        x + (u * Math.cos(angle) + thick * Math.sin(angle)) * size,
        y + v * size,
        z + (-u * Math.sin(angle) + thick * Math.cos(angle)) * size,
        width * size,
        height * size,
        depth * size,
        angle,
      )
    }
    piece(warm, 0, 0, 0.06, 1.622, 1.817, 0.157)
    piece(navy, 0, 0, 0.145, 1.381, 1.634, 0.042)
    piece(rand() > 0.16 ? light : 0x154368, 0, 0, 0.183, 1.278, 1.517, 0.059)
    piece(snow, 0, 0, 0.212, 0.088, 1.57, 0.079)
    piece(snow, 0, 0.111, 0.212, 1.284, 0.073, 0.079)
    piece(snow, 0, -0.897, 0.194, 1.808, 0.162, 0.369)
  }
  for (let floor = 0; floor < (tall ? 2 : 1); floor++) {
    for (const s of sides) {
      window(s * w * 0.632, 3.167 + 3.008 * floor, depth, 0)
      for (const z of [-depth * 0.59, 0, depth * 0.583])
        window(w * s, 3.141 + 3.008 * floor, z, (s * PI) / 2, 0.872)
    }
    if (floor) window(0, 6.212, depth, 0, 0.874)
  }
  window(0, h + roof * 0.333, depth, 0, 0.69)
  a.box(warm, 0, 2.526, depth + 0.062, 2.115, 2.911, 0.149)
  a.box(timber(0x264256), 0, 2.492, depth + 0.145, 1.792, 2.731, 0.112)
  a.box(light, 0, 3.075, depth + 0.217, 1.11, 0.975, 0.069)
  a.box(pine, 0, 4.157, depth + 0.655, 2.826, 0.267, 1.416)
  a.box(snow, 0, 4.309, depth + 0.655, 2.876, 0.142, 1.466)
  a.box(light, 0, 4.009, depth + 0.768, 0.911, 0.051, 0.172)
  a.sphere(ochre, 0.654, 2.297, depth + 0.22, 0.087)
  for (const s of sides)
    rail(a, [s * (w + 0.45), 1.131, depth + 1.199], [s * 1.735, 1.131, depth + 1.199], 3, 0.869, warm)
  a.box(0x57383c, -1.747, eave - 1.304, -1.517, 0.821, 4.081, 0.952)
  a.box(zinc, -1.747, eave + 0.721, -1.517, 1.042, 0.337, 1.112)
  a.box(snow, -1.747, eave + 0.911, -1.517, 1.127, 0.106, 1.166)
  if (idx % 3 === 0) {
    const smoke = vapor(root, -1.741, eave + 0.884, -1.517, {
      rise: 4.616,
      drift: -6.96,
      width: 1.829,
      opacity: 0.32,
      phase: rand(),
      tint: 0xd9e8ff,
    })
    sites.animate(root, (t) => smoke(t))
  }
  if (label) raisedSign(root, label, 6.424, 1.24, 0, h - 0.291, depth + 0.423, 0, '#ffecbc', '#8a211d')
  a.finish()
}

function trawler(sites, d, x, angle, color, scale) {
  const root = sites.at(d, x, angle, 12 * scale, 267)
  const a = sites.build(root, 0, -1.167)
  const section = (z, r, s) => {
    const y = 1.439 + Math.max(0, z * 0.164 - 0.146)
    return [
      [s * r * 0.611, -1.041, z * 0.88],
      [s * r * 0.924, 0.166, z * 0.971],
      [s * r * 0.952, 0.344, z * 0.987],
      [s * r, y - 0.359, z],
      [s * r, y, z],
    ]
  }
  for (const s of sides) {
    let prev = section(-6.481, 1.281, s)
    for (const [z, r] of [
      [-5.73, 2.104],
      [-3.61, 2.28],
      [2.566, 2.233],
      [4.401, 1.879],
      [6.281, 0.839],
      [7.132, 0.033],
    ]) {
      const next = section(z, r, s)
      for (let i = 0; i < 4; i++)
        a.face([0xa53825, navy, color, snow][i], prev[i], prev[i + 1], next[i + 1], next[i])
      a.face(pine, prev[4], next[4], [0, next[4][1], z], [0, prev[4][1], prev[4][2]])
      a.rod(piles, prev[4], next[4], 0.093)
      prev = next
    }
    a.box(navy, 1.823 * s, 3.349, 1.02, 0.126, 1.347, 2.646)
    for (let i = -1; i <= 1; i++) a.box(light, s * 1.894, 3.367, 1.047 + i * 0.847, 0.063, 0.952, 0.669)
    a.cyl(navy, 1.362 * s, 3.06, -4.267, 0.124, 3.331, 0.097, 8)
    a.rod(zinc, [1.36 * s, 4.582, -4.267], [0, 7.355, -0.896], 0.055)
    a.rod(zinc, [1.36 * s, 4.582, -4.267], [1.84 * s, 1.44, -1.996], 0.043)
    a.rod(zinc, [1.987 * s, 1.537, 3.478], [0, 7.98, -0.896], 0.032)
    a.sphere(s < 0 ? signal : blue, s * 1.726, 4.604, 2.231, 0.136)
    for (let j = 0; j < 4; j++) {
      const z = -3.315 + j * 1.47
      a.rod(piles, [s * 2.293, 0.376, z], [s * 2.213, 1.435, z], 0.042, 5)
      a.sphere(j % 2 ? orange : snow, 2.316 * s, 0.611, z, 0.251, 0.36, 0.25)
    }
  }
  a.box(color, 0, 0.574, -6.451, 2.612, 1.721, 0.126)
  a.box(snow, 0, 2.742, 0.866, 3.659, 2.636, 3.482)
  a.box(color, 0, 4.096, 0.897, 4.041, 0.268, 3.867)
  a.box(snow, 0, 4.252, 0.897, 4.009, 0.095, 3.86)
  a.box(navy, 0, 3.341, 2.622, 3.573, 1.429, 0.178)
  for (let j = -1; j <= 1; j++)
    a.box(j === 1 ? light : blue, j * 1.111, 3.316, 2.733, 0.937, 1.031, 0.076)
  a.cyl(zinc, 0, 6.192, -0.896, 0.124, 5.333, 0.062, 8)
  a.rod(navy, [-1.821, 6.711, -0.896], [1.821, 6.711, -0.896], 0.103)
  a.rod(navy, [-1.414, 4.612, -4.266], [1.414, 4.612, -4.266], 0.127)
  a.cyl(snow, 0, 7.711, -0.896, 0.506, 0.629)
  a.sphere(light, 0, 8.885, -0.896, 0.157)
  for (let j = 0; j < 4; j++)
    a.cyl(0x146579, 0, 2.187, -2.841, 0.633, 0.449, 0.633, 11, j * PI * 0.06, PI / 2)
  const boat = a.finish()
  boat.scale.setScalar(scale)
  sites.animate(root, (t) => {
    boat.position.y = -1.227 + 0.157 * Math.sin(t * 1.81 + d)
    boat.rotation.z = 0.063 * Math.cos(t * 1.363 + x)
    boat.rotation.x = 0.021 * Math.sin(t * 1.61 + d)
  })
}

function wharf(sites, d, side, count) {
  const root = sites.at(d, 0, 0, 0, 259)
  const a = sites.build(root)
  for (let i = 0; i < count; i++) {
    const u = d + i * 3.723
    const p = (s, x, y) => loc(root, u + s, side * x, y)
    for (const lane of [10.225, 13.933]) {
      a.rod(piles, p(0, lane, -1.831), p(0, lane, 1.048), 0.196, 7)
      a.rod(zinc, p(0, lane, 0.732), p(0, lane, 0.953), 0.219, 7)
      a.rod(snow, p(0, lane, 1.016), p(0, lane, 1.136), 0.228, 7)
      a.beam(piles, p(0, lane, 0.09), p(3.83, lane, 0.09), 0.484, 0.329)
    }
    for (let j = 0; j < 8; j++) {
      const lane = 9.776 + j * 0.612
      a.beam(pine, p(0, lane, 0.365), p(3.84, lane, 0.365), 0.61, 0.274)
    }
    if (i % 4 === 0) {
      a.rod(navy, p(0, 10.225, 0.663), p(0, 10.225, 4.193), 0.127)
      a.rod(navy, p(0, 10.225, 4.193), p(0, 11.115, 4.193), 0.106)
      a.rod(light, p(0, 11.115, 3.368), p(0, 11.115, 4.187), 0.227)
      a.rod(navy, p(0, 11.115, 3.29), p(0, 11.115, 3.39), 0.294)
    }
  }
  a.finish()
}

// Catenary light strings bridge the piers. Each span adjusts to the bend.
function string(sites, d, sag, n) {
  const root = sites.at(d)
  const a = sites.build(root)
  const high = 10.63 + Math.sin(d)
  for (const s of sides) {
    a.cyl(piles, s * 11.176, 4.41, 0, 0.17, high * 2 - 8.378, 0.131, 9)
    a.cyl(snow, s * 11.176, high + 0.251, 0, 0.165, 0.086, 0.146, 9)
  }
  const p = (u) => [(u - 0.5) * 22.352, high - 4 * u * (1 - u) * sag, 0]
  for (let j = 0; j < n; j++) {
    const q = p(j / n)
    a.rod(navy, q, p((j + 1) / n), 0.037, 5)
    a.rod(piles, q, [q[0], q[1] - 0.263, 0], 0.052, 5)
    a.sphere([light, blue, light, signal][j % 4], q[0], q[1] - 0.367, 0, 0.127, 0.172, 0.127)
  }
  a.finish(false)
}

export function fishing(sites) {
  const sheds = [
    [755, -22, 0.981, 0],
    [769, -22, 1.082, 1],
    [784, -21, 0.919, 0],
    [799, -23, 0.964, 1],
    [814, -22, 1.137, 1],
    [831, -22, 1.059, 0],
    [885, -23, 1.368, 0],
    [903, -24, 1.091, 1],
    [919, -23, 1.069, 0],
    [936, -21, 0.762, 1],
    [780, 23, -0.637, 1],
    [831, 23, -1.061, 0],
    [847, 22, -1.08, 1],
    [862, 23, -1.153, 0],
    [878, 22, -1.213, 1],
    [977, 38, -0.967, 1],
    [1007, 26, -0.771, 1],
    [1023, 26, -1.053, 0],
    [1038, 26, -0.931, 1],
  ]
  sheds.forEach((v, i) => lodge(sites, ...v, i, { 3: 'HAVN', 9: 'BRYGGE', 14: 'SKARV', 16: 'FISK' }[i]))
  wharf(sites, 745, -1, 25)
  wharf(sites, 874, -1, 19)
  wharf(sites, 822, 1, 18)
  wharf(sites, 989, 1, 16)
  for (const [d, x, h, r] of [
    [748, 46, 24, 17],
    [793, -53, 18, 19],
    [882, 46, 18, 21],
    [1016, -26, 13, 13],
  ]) {
    const root = sites.at(d, x, 0, r)
    berg(sites, root, 0, 0, r, h, r * 0.75, d, 0.239)
  }
  for (const [d, x, angle, col, scale] of [
    [752, 21, -0.632, red, 1.19],
    [806, 22, -0.771, navy, 1.481],
    [856, -23, 0.877, red, 1.67],
    [908, 28, -1.19, ochre, 1.422],
    [959, -23, 0.528, 0x2698a3, 1.15],
    [984, 26, -0.731, red, 0.981],
  ])
    trawler(sites, d, x, angle, col, scale)
  for (const [d, sag] of [
    [758, 2.143],
    [777, 2.375],
    [798, 2.725],
    [867, 2.59],
    [922, 2.156],
  ])
    string(sites, d, sag, 21)
  marker(sites, 893, 15, 1.83)
  marker(sites, 972, 14, 1.61)
}
