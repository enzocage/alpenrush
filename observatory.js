import { groupAt, PI, TAU, sheet } from './architecture.js'
import { part } from './forge.js'
import { random } from './world.js'
import { sweep } from './fossils.js'
import { berg } from './icefield.js'
import { radome } from './station.js'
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
  floe,
  marker,
} from './nordic.js'

function patrol(sites) {
  const root = sites.at(2004, -3, 0.018, 0, 320)
  const bird = groupAt(root)
  const a = sites.build(bird)
  const glass = 0x203654
  sweep(
    a,
    orange,
    [
      [0, 0.944, -7.782, 0.137],
      [0, 0.283, -4.021, 0.336],
      [0, 0.194, -2.712, 0.619],
      [0, 0.013, -1.241, 1.187],
      [0, 0.076, 0.57, 1.343],
      [0, -0.196, 2.035, 1.147],
      [0, -0.445, 2.985, 0.671],
      [0, -0.553, 3.456, 0.09],
    ],
    28,
    14,
  )
  a.sphere(glass, 0, 0.219, 1.411, 1.34, 1.208, 1.906)
  a.sphere(snow, 0, -0.584, 0.86, 1.331, 0.779, 2.242)
  a.sphere(orange, 0, -0.546, 2.601, 0.879, 0.342, 0.922)
  a.sphere(orange, 0, 1.037, -0.527, 1.031, 0.561, 1.559)
  a.sphere(red, 0, 1.103, -7.338, 0.186, 1.537, 0.58)
  a.box(snow, 0, 1.853, -7.372, 0.396, 0.264, 1.022)
  a.sphere(signal, 0, 2.599, -7.297, 0.113)
  a.sphere(orange, 0, 0.688, -5.529, 1.637, 0.121, 0.348)
  a.cyl(navy, 0, 1.672, 0, 0.193, 1.196)
  a.cyl(zinc, 0, 2.017, 0, 0.317, 0.194)
  a.sphere(snow, 0, -1.148, 2.111, 0.285)
  a.sphere(light, 0, -1.16, 2.277, 0.21)
  a.rod(orange, [0, 1.418, 1.441], [0, 0.949, 2.949], 0.071)
  a.rod(orange, [0, 0.949, 2.949], [0, -0.342, 3.193], 0.07)
  for (const s of sides) {
    a.rod(orange, [1.331 * s, -0.696, 1.004], [1.16 * s, 1.227, 1.019], 0.081)
    a.box(glass, 1.203 * s, 0.329, -0.519, 0.176, 1.11, 1.643)
    a.box(snow, 1.301 * s, 0.286, -0.519, 0.057, 1.184, 0.113)
    a.rod(navy, [0.62 * s, 1.174, -0.3], [0.62 * s, 1.018, -2.316], 0.331, 12)
    a.cyl(zinc, 0.62 * s, 1.042, -2.291, 0.353, 0.229, 0.353, 12, 0, PI / 2)
    a.cyl(glass, 0.62 * s, 1.042, -2.416, 0.292, 0.068, 0.296, 12, 0, PI / 2)
    for (const z of [-1.23, 1.33]) a.rod(navy, [0.651 * s, -0.62, z], [1.368 * s, -1.824, z], 0.085, 7)
    a.rod(zinc, [1.365 * s, -1.826, -1.93], [1.365 * s, -1.826, 1.98], 0.117)
    a.rod(zinc, [1.365 * s, -1.826, 1.97], [1.365 * s, -1.592, 2.457], 0.114)
    a.sphere(s > 0 ? blue : signal, 1.613 * s, 0.724, -5.53, 0.129)
    a.box(red, s * 1.277, -0.431, 0.086, 0.111, 0.276, 2.05)
    a.rod(zinc, [0.66 * s, 0.123, -2.4], [0.16 * s, 0.625, -6.49], 0.076)
  }
  a.finish(false)
  const top = sites.build(bird, 0, 2.157, 0)
  for (let j = 0; j < 4; j++) {
    const k = j * PI * 0.5
    top.box(navy, Math.sin(k) * 3.175, 0.017, Math.cos(k) * 3.175, 0.293, 0.074, 6.311, k)
    top.box(orange, Math.sin(k) * 6.137, 0.034, Math.cos(k) * 6.137, 0.319, 0.082, 0.48, k)
  }
  top.sphere(red, 0, 0.083, 0, 0.246, 0.209, 0.246)
  const rotor = top.finish(false)
  const aft = sites.build(bird, 0.3, 1.355, -7.208)
  for (const k of [0, PI / 2]) {
    aft.box(navy, 0, 0, 0, 0.12, 2.106, 0.102, 0, 0, k)
    for (const s of sides)
      aft.box(orange, 0, 1.03 * s * Math.cos(k), 1.03 * s * Math.sin(k), 0.133, 0.239, 0.107, 0, 0, k)
  }
  const tail = aft.finish(false)
  bird.scale.setScalar(1.41)
  sites.animate(root, (t) => {
    const f = t * 0.327 + 1.93
    bird.position.set(Math.sin(f) * 35.21, 17.41 + 4.09 * Math.sin(f * 2.174), -19.83 * Math.cos(f))
    bird.rotation.set(
      0.113 * Math.cos(f * 2.174) + 0.097,
      Math.atan2(35.21 * Math.cos(f), 19.83 * Math.sin(f)),
      0.173 + 0.076 * Math.sin(f),
      'YXZ',
    )
    rotor.rotation.y = t * 27.3
    tail.rotation.x = -t * 44.6
  })
}

function array(sites, d, lane, scale, index) {
  const root = sites.at(d, lane, 0, 13 * scale, 377)
  const a = sites.build(root)
  const rand = random(442 + d)
  floe(a, 0, 0, 11.86, 12.458, 0.54, rand)
  a.cyl(navy, 0, 1.197, 0, 7.63, 1.496, 7.421, 24)
  a.cyl(sheet(snow), 0, 3.176, 0, 6.768, 3.841, 6.64, 24)
  a.cyl(navy, 0, 4.183, 0, 6.94, 1.391, 6.821, 24)
  a.cyl(snow, 0, 5.239, 0, 7.295, 0.478, 7.275, 24)
  a.cyl(red, 0, 5.735, 0, 4.287, 0.721, 4.028, 24)
  a.cyl(blue, 0, 5.269, 0, 7.382, 0.126, 7.391, 24)
  for (let j = 0; j < 20; j++) {
    const k = (TAU * j) / 20
    a.box(j % 3 ? blue : light, 6.854 * Math.sin(k), 4.217, 6.854 * Math.cos(k), 1.731, 0.684, 0.162, k)
  }
  for (const s of sides) {
    a.cyl(navy, 2.949 * s, 7.99, 0, 0.621, 4.46, 0.461)
    a.beam(orange, [s * 3.661, 6.21, 0], [0, 13.368, 0], 0.491)
    a.rod(zinc, [0, 13.106, 0], [s * 4.419, 8.29, 0], 0.171)
    a.sphere(signal, 2.993 * s, 10.247, 0, 0.168)
  }
  a.cyl(sheet(zinc), 0, 9.321, 0, 2.716, 6.739, 0.923)
  a.cyl(navy, 0, 12.588, 0, 1.342, 1.76)
  a.sphere(orange, 0, 13.98, 0, 1.859)
  a.finish()
  const dish = part('dish', root, 0, 14.465, 0, 8.863)
  root.scale.setScalar(scale)
  sites.animate(root, (t) => {
    const phase = 0.276 * t + index * 0.819
    dish.rotation.set(
      -0.634 + 0.228 * Math.cos(phase),
      0.457 * Math.sin(phase * 0.818) - Math.sign(lane) * 0.759,
      0,
      'YXZ',
    )
  })
}

function base(sites, d, x) {
  const root = sites.at(d, x, 0.719, 16.222, 316)
  const a = sites.build(root)
  floe(a, 0, 0, 15.77, 14.244, 0.62, random(769))
  a.cyl(sheet(navy), 0, 2.147, 0, 9.578, 3.676, 9.332, 32)
  a.cyl(snow, 0, 4.166, 0, 10.35, 0.431, 10.315, 32)
  a.cyl(orange, 0, 5.622, 0, 8.28, 3.122, 8.249, 32)
  a.cyl(navy, 0, 7.416, 0, 8.944, 0.651, 8.935, 32)
  for (let i = 0; i < 32; i++) {
    const k = (i * PI) / 16
    const x = Math.sin(k),
      z = Math.cos(k)
    a.box(i % 2 ? light : blue, x * 8.224, 5.749, z * 8.224, 1.327, 1.662, 0.214, k)
    rail(
      a,
      [10.012 * x, 4.311, 10.012 * z],
      [10.012 * Math.sin(k + PI / 16), 4.311, 10.012 * Math.cos(k + PI / 16)],
      1,
      0.856,
      snow,
    )
  }
  radome(a, 0, 7.71, 0, 8.318, d, true)
  a.sphere(signal, 0, 16.097, 0, 0.24)
  a.finish()
  raisedSign(root, 'AURORA', 7.783, 1.859, 0, 2.273, 9.688)
  for (const z of [-5, 5]) {
    const v = part('snowcat', root, 10.63, 0.651, z, 2.46)
    v.rotation.y = 0.148 * z
  }
}

function edge(sites, d, s) {
  const root = sites.at(d, s * 10.548, 0, 3, 226)
  const a = sites.build(root)
  a.cyl(zinc, 0, 1.187, 0, 0.204, 5.517)
  a.box(navy, 0, 3.221, 0, 2.924, 2.417, 0.256)
  for (const j of [0, 1]) {
    const x = (j - 0.5) * 1.018
    for (const sign of sides)
      a.beam(
        light,
        [x + s * 0.281, 3.211 + sign * 0.796, 0.158],
        [x - s * 0.481, 3.211, 0.158],
        0.273,
        0.198,
      )
  }
  a.finish()
}

export function observatory(sites) {
  for (const [i, row] of [
    [1943, -31, 1.246],
    [1962, 34, 0.986],
    [1997, -33, 1.176],
    [2039, -30, 1.282],
    [2063, 32, 0.848],
  ].entries())
    array(sites, ...row, i)
  patrol(sites)
  base(sites, 2129, -25)
  for (const row of [
    [2011, 14],
    [2098, 16],
    [2163, 18],
  ])
    marker(sites, ...row, 1.787)
  for (const [d, x, h, r] of [
    [1928, 48, 21, 19],
    [2011, 52, 26, 18],
    [2081, -44, 27, 19],
    [2159, 41, 23, 22],
    [2199, 37, 16, 19],
  ]) {
    const root = sites.at(d, x, 0, r * 0.91, 368)
    berg(sites, root, 0, 0, r, h, r * 0.886, d, 0.319)
  }
  for (const [d, s] of [
    [953, 1],
    [961, 1],
    [969, 1],
    [2031, -1],
    [2042, -1],
    [2081, -1],
    [2091, -1],
    [2101, -1],
    [2134, 1],
    [2145, 1],
    [2155, 1],
    [2165, 1],
  ])
    edge(sites, d, s)
}
