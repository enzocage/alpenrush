import { lamp, PI, TAU, sheet, masonry } from './architecture.js'
import { random } from './world.js'
import { cargo, hull, wheelhouse } from './shipping.js'
import { ridge } from './terrain.js'
import { berg } from './icefield.js'
import { vapor } from './vapor.js'
import { part } from './forge.js'
import {
  sides,
  snow,
  zinc,
  navy,
  red,
  orange,
  light,
  blue,
  signal,
  rail,
  floe,
  marker,
  raisedSign,
  rotatingLight,
} from './nordic.js'

function icebreaker(sites) {
  const root = sites.at(78, -31, 0.266, 61, 408)
  const a = sites.build(root, 0, -1.34)
  hull(a, true)
  wheelhouse(a, 9.21, 4)
  // Aft helideck extends past the support frame. Deck markings are concentric
  // tubes rather than alpha cutouts so they read clearly from the raised camera.
  for (const s of sides) {
    a.rod(zinc, [4.9 * s, 5, -27], [7.74 * s, 9.7, -27], 0.231)
    a.rod(zinc, [4.9 * s, 5, -31], [7.4 * s, 9.7, -31], 0.231)
    a.cyl(navy, 4.87 * s, 7.6, -21.5, 0.179, 5.21)
    a.box(sheet(snow), s * 4.55, 7.47, -2.36, 5.13, 5.091, 10.36)
    a.box(orange, s * 7.141, 8.52, -2.372, 0.154, 0.396, 10.39)
    for (let i = 0; i < 5; i++) {
      a.box(navy, s * 7.128, 6.372, 1.77 - i * 2.081, 0.177, 0.976, 1.422)
      a.box(i === 2 ? blue : light, s * 7.245, 6.373, 1.77 - i * 2.081, 0.132, 0.694, 1.116)
    }
    a.cyl(navy, 3.8 * s, 11.31, -4.45, 1.67, 4.6, 1.54, 16)
    a.cyl(red, 3.8 * s, 13.07, -4.45, 1.64, 1.69, 1.61, 16)
    a.cyl(snow, 3.8 * s, 13.33, -4.45, 1.655, 0.417, 1.64, 16)
    for (let j = 0; j < 3; j++) a.cyl(navy, (3.81 + 0.831 * (j - 1)) * s, 14.31, -4.45, 0.315, 1.45)
    // Rescue tender, davits and lower rub rail.
    for (const z of [-17, -10.16]) {
      a.beam(snow, [6.3 * s, 4.82, z], [7.795 * s, 8.805, z], 0.234)
      a.rod(navy, [7.735 * s, 8.805, z], [7.27 * s, 7.321, z], 0.063)
    }
    a.sphere(orange, 7.137 * s, 6.79, -13.551, 1.23, 1.041, 4.302)
    a.sphere(navy, 7.2 * s, 6.57, -13.551, 1.3, 0.235, 4.361)
    a.box(0xd35820, 7.127 * s, 7.43, -13.28, 1.741, 1.061, 4.76)
    for (let j = 0; j < 4; j++) a.box(navy, 8.04 * s, 7.565, -11.64 - j * 1.18, 0.169, 0.485, 0.891)
    a.box(snow, s * 1.44, 10.251, -27, 1.03, 0.04, 5.34)
  }
  a.cyl(zinc, 0, 9.917, -27, 9.87, 0.39, 9.87, 32)
  a.cyl(0x235c62, 0, 10.136, -27, 9.86, 0.119, 9.86, 32)
  a.box(snow, 0, 10.256, -27, 2.1, 0.051, 0.907)
  for (let i = 0; i < 32; i++) {
    const k = (i * TAU) / 32
    a.box(snow, 7.42 * Math.sin(k), 10.216, -27 + 7.42 * Math.cos(k), 1.49, 0.05, 0.261, k)
    a.sphere(i % 2 ? blue : light, 9.56 * Math.sin(k), 10.235, -27 + 9.56 * Math.cos(k), 0.111)
  }
  for (const x of [-3.6, 0, 3.6]) cargo(a, x, 6.26, -13.96, x === 0 ? navy : orange, false)
  for (const x of [-4.6, 4.6]) {
    a.cyl(zinc, x, 5.64, 21.21, 0.817, 1.52, 0.865)
    a.cyl(navy, x, 6.44, 21.21, 1.11, 0.163)
    a.cyl(snow, x, 6.61, 21.21, 0.911, 0.124)
  }
  a.cyl(navy, 0, 8.842, 30, 0.156, 5.52)
  a.rod(snow, [-1.85, 10.93, 30], [1.85, 10.93, 30], 0.09)
  a.sphere(signal, 0, 11.71, 30, 0.229)
  const ship = a.finish()
  raisedSign(ship, 'N O R D', 9.51, 1.95, 8.254, 2.13, 6, PI / 2, '#efffff', '#ba2719')
  const radar = part('dish', ship, 0, 17.796, 9.407, 2.033)
  const smoke = sides.map((s) =>
    vapor(ship, s * 3.8, 14.75, -4.45, {
      rise: 6,
      drift: -13,
      width: 3.71,
      opacity: 0.27,
      phase: s * 0.339,
      tint: 0xccdbf1,
    }),
  )
  const rand = random(5687),
    ice = sites.build(root)
  for (let j = 0; j < 37; j++) {
    const z = -36 + rand() * 83
    const x = (j % 3 ? 1 : -1) * ((10.61 + rand() * 7.822) * (1 - Math.max(0, z - 21) * 0.023))
    const r = 0.68 + rand() * 1.34
    floe(ice, x, z, r, r * 0.733, -0.473 + rand() * 0.221, rand, 8)
  }
  ice.finish(false)
  sites.animate(root, (t) => {
    ship.position.y = -1.263 + 0.095 * Math.sin(1.482 * t)
    ship.rotation.z = 0.0135 * Math.sin(1.581 * t)
    ship.rotation.x = 0.0076 * Math.cos(0.82 * t)
    ship.position.z = 3.12 * Math.sin(0.253 * t)
    radar.rotation.set(-0.238, 1.48 * t, 0, 'YXZ')
    for (const plume of smoke) plume(t)
  })
}

export function lighthouse(sites, d, lane, scale = 1) {
  const root = sites.at(d, lane, 0, 19 * scale, 411)
  root.scale.setScalar(scale)
  ridge(
    sites,
    root,
    0,
    -1.49,
    0,
    13,
    4.21,
    14,
    d,
    [0x17385e, 0x353c59, 0x4c6982, 0xceebf2, 0xecfeff],
    0.57,
  )
  const a = sites.build(root)
  a.cyl(masonry(0x677285), 0, 2.65, 0, 4.897, 2.61, 4.46, 32)
  a.cyl(snow, 0, 3.96, 0, 4.64, 0.302, 4.55, 32)
  for (let i = 0; i < 5; i++) {
    const w = 3.364 - i * 0.24
    a.cyl(i % 2 ? red : snow, 0, 5.683 + i * 3.41, 0, w, 3.425, w - 0.24, 36)
    for (let j = 0; j < 3; j++) {
      const k = (TAU * j) / 3 + i * 0.357
      const y = 5.81 + i * 3.41
      a.box(navy, Math.sin(k) * (w - 0.08), y, (w - 0.08) * Math.cos(k), 0.92, 1.491, 0.234, k)
      a.box(light, Math.sin(k) * (w + 0.042), y, (w + 0.042) * Math.cos(k), 0.59, 1.14, 0.075, k)
    }
  }
  a.cyl(navy, 0, 21.178, 0, 2.231, 0.748, 3.54, 32)
  a.cyl(snow, 0, 21.693, 0, 3.577, 0.287, 3.577, 32)
  a.cyl(navy, 0, 22.052, 0, 1.99, 0.524, 1.91, 24)
  a.cyl(navy, 0, 25.104, 0, 2.419, 0.28, 2.437, 24)
  a.cyl(red, 0, 25.86, 0, 2.53, 1.316, 0.56, 24)
  a.cyl(navy, 0, 27.353, 0, 0.117, 2.758)
  a.sphere(signal, 0, 28.751, 0, 0.245)
  a.sphere(lamp(0xffda73), 0, 23.551, 0, 1.081)
  for (let i = 0; i < 18; i++) {
    const k = (TAU * i) / 18,
      b = (TAU * (i + 1)) / 18
    const pos = (k, r, y) => [Math.sin(k) * r, y, Math.cos(k) * r]
    rail(a, pos(k, 3.34, 21.797), pos(b, 3.34, 21.797), 1, 1.12, navy)
    if (i % 2 === 0) a.rod(navy, pos(k, 1.81, 22.09), pos(k, 1.81, 25.101), 0.071)
  }
  a.finish()
  rotatingLight(sites, root, 0, 23.58, 0, 87)
}

export function inlet(sites) {
  icebreaker(sites)
  lighthouse(sites, 157, -22, 0.94)
  lighthouse(sites, 946, 23, 0.66)
  const rand = random(333)
  for (const [d, x, h, r] of [
    [27, 35, 12, 17],
    [118, 46, 22, 18],
    [180, 52, 16, 19],
    [217, -39, 19, 21],
    [211, -69, 47, 37],
    [139, -56, 31, 23],
  ]) {
    const root = sites.at(d, x, 0, r + 1)
    berg(sites, root, 0, 0, r, h, r * 0.783, d, 0.38)
    const a = sites.build(root)
    const dir = -Math.sign(x)
    for (let i = 0; i < 7; i++)
      floe(
        a,
        dir * (r * 0.717 + rand() * 4),
        r * (rand() - 0.5) * 1.48,
        1.395 + rand() * 2.75,
        2.184,
        -0.61 + rand() * 0.442,
        rand,
        9,
      )
    a.finish(false)
  }
  for (const [d, x] of [
    [32, 13],
    [71, 16],
    [124, -13],
    [187, -17],
    [221, 14],
  ])
    marker(sites, d, x, 1.79)
}
