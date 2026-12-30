import * as T from 'three'
import { PI, sheet, lamp } from './architecture.js'
import { mesh, paint } from './world.js'
import { sweep } from './fossils.js'
const halves = [-1, 1]
const black = 0x291e24,
  chrome = 0xb3ada0,
  yellow = 0xf5a825,
  oxid = 0x8c3623,
  metal = 0x44333b
const { cos, sin } = Math

function derrick(sites, d, side, i, depth = 25) {
  const root = sites.at(d, side * depth, -side * 1.142, 14.2, 276)
  const a = sites.build(root),
    paint = i % 2 ? 0xa03225 : yellow
  a.box(0x9c7158, 0, 0.196, 0, 21.126, 0.942, 5.133)
  a.box(sheet(oxid), -5.22, 1.312, 0, 7.53, 1.617, 3.8)
  a.box(sheet(metal), -7.878, 2.818, 0, 2.282, 2.692, 3.298)
  a.box(sheet(black), -7.878, 4.212, 0, 2.39, 0.212, 3.447)
  for (const s of halves) {
    a.beam(black, [-1.631, 0, s * 1.561], [0, 10.188, s * 0.978], 0.446)
    a.beam(black, [3.501, 0, s * 1.561], [0, 10.188, s * 0.978], 0.499)
    a.beam(chrome, [-1.33, 2, s * 1.49], [2.306, 3.562, s * 1.38], 0.228)
    a.beam(chrome, [2.306, 3.562, s * 1.38], [-0.673, 5.8, s * 1.25], 0.228)
    a.beam(chrome, [-0.673, 5.8, s * 1.25], [0.818, 8.118, s * 1.156], 0.228)
    a.box(black, 0, 9.592, s * 1.177, 1.66, 0.714, 1.208)
    a.box(0x94613c, -5.51, 2.312, s * 1.997, 6.35, 0.22, 0.11)
  }
  for (let j = 0; j < 5; j++)
    a.cyl(
      j % 2 ? black : yellow,
      7.1,
      0.867 + j * 0.316,
      0,
      1.19 - j * 0.167,
      0.345,
      1.19 - j * 0.167,
      12,
    )
  a.cyl(chrome, 7.1, 2.76, 0, 0.249, 1.152)
  a.cyl(chrome, 0, 10.188, 0, 0.621, 4.36, 0.621, 16, 0, PI / 2)
  a.cyl(ironColor(i), -5.51, 3.23, 0, 1.543, 2.615, 1.543, 16, 0, PI / 2)
  a.finish()
  const beam = sites.build(root, 0, 10.188, 0)
  beam.box(paint, 0.37, 0, 0, 12.855, 1.103, 0.956)
  for (const s of halves) {
    beam.box(0x302025, 0.33, 0.495 * s, 0, 12.813, 0.169, 1.152)
    beam.box(paint, -5.51, -0.381, s * 0.815, 1.327, 0.478, 1.444)
    beam.cyl(metal, -5.51, 0, s * 1.161, 0.462, 2.073, 0.462, 12, 0, PI / 2)
  }
  for (let j = -4; j <= 4; j++) {
    const u = j * 0.1
    beam.box(paint, 6.68 * cos(u), 6.68 * sin(u), 0, 0.746, 0.748, 1.98, 0, u)
    beam.box(black, 7.057 * cos(u), 7.057 * sin(u), 0, 0.093, 0.746, 1.98, 0, u)
    if (!(j % 2)) beam.beam(paint, [5.431, 0, 0], [6.68 * cos(u), 6.68 * sin(u), 0], 0.257)
  }
  const walking = beam.finish(false)
  const crank = sites.build(root, -5.51, 3.23, 0)
  const rods = []
  for (const s of halves) {
    crank.box(black, 0, 0, s * 1.78, 1.272, 3.782, 0.737)
    crank.cyl(paint, 0, -1.23, s * 1.79, 1.377, 0.896, 1.377, 14, 0, PI / 2)
    crank.cyl(chrome, 0, 1.629, s * 1.987, 0.334, 0.61, 0.334, 9, 0, PI / 2)
    const con = sites.build(root, 0, 0, s * 1.994)
    con.cyl(metal, 0, 3.479, 0, 0.116, 6.958, 0.116, 8)
    con.cyl(paint, 0, 5.67, 0, 0.172, 0.87, 0.172, 8)
    rods.push(con.finish(false))
  }
  const disk = crank.finish(false)
  const piston = sites.build(root, 7.107, 0, 0)
  piston.cyl(chrome, 0, 0.5, 0, 0.11, 1, 0.11, 8)
  const rod = piston.finish(false)
  // Solve the four-bar linkage so both pitman rods keep their true length
  // while the front bridle stays tangent to the circular horsehead.
  sites.animate(root, (t) => {
    const angle = (0.998 + 0.063 * i) * t + 2.31 * i
    const x = -5.51 - 1.629 * sin(angle),
      y = 3.23 + 1.629 * cos(angle)
    const v = y - 10.188,
      span = Math.hypot(x, v)
    const theta =
      Math.atan2(v, x) - Math.acos((span * span + 5.51 ** 2 - 6.958 ** 2) / (2 * span * 5.51)) + PI
    walking.rotation.z = theta
    disk.rotation.z = angle
    for (const obj of rods) {
      obj.position.x = x
      obj.position.y = y
      obj.rotation.z = Math.atan2(x + 5.51 * cos(theta), -v - 5.51 * sin(theta))
    }
    rod.scale.y = 10.19 + 7.106 * theta
  })
}
const ironColor = (i) => (i % 2 ? 0x693930 : 0x412b2a)

function tankfield(sites) {
  const anchor = sites.at(1590, -68, 0, 42, 349),
    a = sites.build(anchor)
  for (let j = 0; j < 4; j++) {
    const x = 12 * (j % 2),
      z = (j < 2 ? 1 : -1) * 10.652,
      h = 11.4 + (j % 3) * 1.23
    a.cyl(sheet(0xc3966d), x, h * 0.5, z, 5.32, h)
    a.cyl(black, x, h + 0.836, z, 5.46, 1.78, 1.135, 24)
    a.cyl(oxid, x, h + 1.78, z, 1.177, 0.277)
    for (let i = 0; i < 5; i++) a.cyl(metal, x, ((0.5 + i) * h) / 5, z, 5.396, 0.185)
    a.cyl(0xaa3526, x, h * 0.677, z, 5.372, 1.79)
    for (let k = 0; k < 15; k++) a.box(yellow, x + 5.526, 0.716 + (k * h) / 15, z, 0.097, 0.076, 0.866)
    for (const s of halves) a.box(black, x + 5.526, h * 0.5, z + s * 0.476, 0.114, h + 0.3, 0.127)
  }
  a.finish()
  const pipes = sites.at(1535, -15, 0, 6, 181),
    b = sites.build(pipes)
  for (let i = 0; i < 3; i++) {
    const y = 0.819 + i * 0.715,
      x = i * -0.778
    b.rod(ironColor(i), [x, y, -18], [x, y, 18], 0.29, 11)
    for (let j = -3; j <= 3; j++) b.cyl(black, x, y, j * 5.188, 0.38, 0.18, 0.38, 12, 0, PI / 2)
    for (const s of halves) b.rod(black, [x, y, s * 18], [x, -1, s * 18], 0.306)
  }
  b.finish()
}
const red = 0xcc2f21,
  teal = 0x14b39e,
  strip = lamp(0xffefd0),
  aqua = lamp(0x44fff8)
function marque(root, txt, x, y, z, w, h, bg, ink = '#fffbe8', yaw = 0) {
  const map = paint(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    ctx.lineWidth = 7
    ctx.strokeStyle = ink
    ctx.strokeRect(12, 12, 1000, 232)
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'italic 900 173px Exo, sans-serif'
    ctx.fillText(txt, 512, 117, 936)
  })
  const s = mesh(root, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), x, y, z)
  s.rotation.y = yaw
}
function pumps(sites) {
  const root = sites.at(1734, 31.9, -1.42, 26, 267)
  const a = sites.build(root)
  a.box(0x957769, 0, 0.052, 0, 35, 0.29, 31.39)
  a.box(sheet(0xc8bc9e), 0, 3, -7.56, 28.387, 6.311, 12.631)
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 8.972
    a.box(sheet(j ? 0x4d807d : 0x414047), x, 2.184, -1.041, 7.56, 4.122, 0.393)
    a.box(red, x, 4.282, -0.608, 8.118, 0.396, 0.252)
    for (let i = 0; i < 5; i++)
      a.box(j ? chrome : 0x221c23, x, 0.871 + 0.69 * i, -0.767, 7.638, 0.117, 0.265)
  }
  a.box(0xb72d20, 0, 5.63, -6.844, 29.3, 1.67, 15.77)
  a.box(strip, 0, 5.316, -6.844, 29.4, 0.182, 15.91)
  a.box(black, 0, 7.926, -6.105, 18.127, 3.319, 0.538)
  marque(root, 'SERVICE', 0, 7.926, -5.806, 17.92, 3.165, '#193b3c')
  for (const s of [-1, 0, 1]) {
    const x = s * 10
    a.box(0xe4cfb0, x, 0.337, 9.943, 4, 0.36, 9.44)
    a.cyl(red, x, 3.25, 8.424, 0.347, 6.15)
    for (const dir of halves) {
      a.beam(black, [x, 4.987, 8.424], [x + dir * 2.821, 6.177, 8.424], 0.167)
      const u = x + dir * 1.14
      a.box(red, u, 1.5, 11.566, 1.583, 2.292, 1.048)
      a.box(0xfcf2c5, u, 2.307, 11.602, 1.64, 1.26, 1.088)
      a.box(0x22232b, u, 2.499, 12.175, 1.292, 0.595, 0.117)
      for (let j = -1; j <= 1; j++)
        a.box(lamp(0xcdff67), u + j * 0.349, 2.484, 12.239, 0.184, 0.314, 0.055)
      a.cyl(red, u, 3.311, 11.685, 0.473, 0.254, 0.473, 16, 0, PI / 2)
      a.cyl(strip, u, 3.311, 11.835, 0.367, 0.127, 0.367, 16, 0, PI / 2)
      sweep(
        a,
        black,
        [
          [u + 0.793 * dir, 2.596, 11.71, 0.064],
          [u + 1.131 * dir, 2.136, 11.759, 0.074],
          [u + 1.312 * dir, 0.876, 11.887, 0.073],
          [u + 1.021 * dir, 0.787, 12.345, 0.074],
          [u + 0.719 * dir, 1.923, 12.178, 0.054],
        ],
        12,
        5,
      )
    }
  }
  a.box(red, 0, 6.71, 8.214, 32.19, 1.098, 13.512)
  a.box(0xf8ebbe, 0, 6.27, 8.214, 32.32, 0.236, 13.64)
  a.box(lamp(0xffad29), 0, 6.582, 8.214, 32.31, 0.154, 13.63)
  for (let i = -3; i <= 3; i++) a.box(strip, i * 4.371, 6.087, 11.483, 2.545, 0.095, 0.47)
  a.finish()
  const pole = sites.at(1707, 14.6, -0.49, 4.36, 193)
  const s = sites.build(pole)
  s.cyl(0xf5c668, 0, 5.66, 0, 0.36, 11.8)
  s.box(red, 0, 7.714, 0, 4.987, 5.952, 0.44)
  s.cyl(red, 0, 11.69, 0, 3.76, 0.564, 3.76, 24, 0, PI / 2)
  s.cyl(strip, 0, 11.69, 0.303, 3.51, 0.123, 3.51, 24, 0, PI / 2)
  s.cyl(red, 0, 11.69, 0.376, 3.23, 0.093, 3.23, 24, 0, PI / 2)
  s.finish()
  marque(pole, 'OCTANE', 0, 11.66, 0.431, 6.48, 2.285, '#bf2a20')
  for (let j = 0; j < 3; j++)
    marque(
      pole,
      ['95   1.59', '98   1.89', 'V8   2.19'][j],
      0,
      8.18 - j * 1.313,
      0.262,
      4.679,
      1.14,
      '#31262a',
      '#fff180',
    )
}
function diner(sites) {
  const root = sites.at(1812, -26.756, 1.356, 26, 254)
  const a = sites.build(root)
  a.box(0x957769, 0, 0.057, 0, 36, 0.286, 22.58)
  a.box(sheet(chrome), 0, 2.934, 0, 23.544, 5.62, 13.95)
  a.box(sheet(red), 0, 1.092, 0, 23.64, 1.966, 14.07)
  a.box(0x254556, 0, 3.333, 0, 23.702, 2.671, 14.159)
  for (const dir of halves) {
    const x = dir * 11.699
    a.cyl(sheet(red), x, 1.113, 0, 6.953, 2.196, 6.953, 20)
    a.cyl(0x313d4d, x, 3.228, 0, 6.951, 2.786, 6.951, 20)
    a.cyl(sheet(teal), x, 5.389, 0, 7.869, 1.557, 7.869, 20)
    a.cyl(strip, x, 5.513, 0, 7.975, 0.185, 7.975, 20)
    a.cyl(red, x, 6.274, 0, 7.883, 0.282, 7.883, 20)
    for (let j = -4; j <= 4; j++)
      a.box(
        0xe0c488,
        x + dir * 6.946 * cos((j * PI) / 8),
        3.37,
        6.946 * sin((j * PI) / 8),
        0.259,
        2.761,
        0.251,
      )
    for (let j = 0; j < 5; j++) a.box(0xdacdb6, dir * (j * 2 + 2.92), 3.329, 7.135, 0.121, 2.671, 0.151)
    a.box(0xfdedc9, dir * 1.223, 2.311, 7.214, 0.164, 4.259, 0.304)
    a.beam(0x866747, [dir * 4.268, 5.934, 0], [dir * 8.695, 11.199, 0], 0.246)
  }
  a.box(sheet(teal), 0, 5.389, 0, 23.531, 1.557, 15.71)
  a.box(strip, 0, 5.513, 0, 23.557, 0.186, 15.928)
  a.box(red, 0, 6.274, 0, 23.557, 0.283, 15.851)
  a.box(black, 0, 2.339, 7.026, 2.292, 4.364, 0.277)
  a.box(teal, 0, 9.44, 0, 19.26, 4.93, 1.151)
  marque(root, 'SUNSET DINER', 0, 9.44, 0.603, 18.94, 4.567, '#006863')
  for (const side of halves)
    for (let k = 0; k < 4; k++) {
      const x = side * (11.74 + 0.84 * k),
        y = 8.683 + 1.304 * k
      a.box(red, x, y, 0, 5.148 + k * 1.954, 1.193, 0.868)
      a.box(strip, x, y, 0.458, 4.963 + k * 1.945, 0.158, 0.125)
    }
  for (let i = -3; i <= 3; i++)
    if (i !== 0) {
      const x = i * 4.921
      a.cyl(chrome, x, 1.94, 10.741, 0.054, 3.61, 0.043, 7)
      a.cyl(i % 2 ? red : teal, x, 3.862, 10.741, 1.741, 0.677, 0.234, 8)
      a.cyl(0xffedb5, x, 3.498, 10.741, 1.784, 0.16, 1.746, 8)
      a.cyl(0xf1dfbc, x, 1.365, 10.741, 0.845, 0.083, 0.845, 10)
      for (const s of halves) {
        a.box(metal, x + 1.371 * s, 0.614, 10.673, 0.7, 0.937, 0.786)
        a.box(0xce472e, x + 1.371 * s, 1.053, 10.673, 0.815, 0.139, 0.889)
      }
    }
  a.finish()
}
export function roadhouse(sites) {
  for (const [i, d] of [1441, 1482, 1520, 1565, 1617, 1667, 1707].entries())
    derrick(sites, d, i % 2 ? 1 : -1, i, 22 + ((i * 19) % 28))
  tankfield(sites)
  pumps(sites)
  diner(sites)
}
