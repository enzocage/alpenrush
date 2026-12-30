import * as T from 'three'
import { lamp, sheet, masonry, groupAt, PI, TAU } from './architecture.js'
import { water } from './terrain.js'
import { random } from './world.js'
const sides = [-1, 1]
const navy = 0x1d1b40,
  brass = 0xeb9f4f,
  plum = 0x472544,
  slate = 0x373362
const pink = lamp(0xff47a3),
  gold = lamp(0xffc24d),
  white = lamp(0xfaf1d9),
  blue = lamp(0x5beaff),
  violet = lamp(0x9567ff)

function wheel(sites) {
  const root = sites.at(1395, -48, 0.915, 43, 491)
  const a = sites.build(root)
  a.box(sheet(0x8176a2), 0, -1.156, 0, 84, 3.54, 31)
  a.box(navy, 0, 1.215, 0, 37, 2.95, 21.64)
  a.box(plum, 0, 3.483, 2.76, 31, 2.122, 12.16)
  a.box(gold, 0, 4.569, 2.83, 33, 0.326, 13.47)
  sites.panel(root, 13, 0, 3.53, 8.869, 15.46, 2.121)
  for (const s of sides) {
    a.rod(slate, [0, 35.614, s * 4.32], [0, 35.614, s * 8.342], 3.54, 24)
    a.rod(blue, [0, 35.614, s * 8.34], [0, 35.614, s * 8.46], 3.027, 24)
    a.rod(slate, [0, 35.614, s * 8.461], [0, 35.614, s * 8.591], 2.652, 24)
    a.rod(gold, [0, 35.614, s * 8.583], [0, 35.614, s * 8.636], 1.037, 24)
    for (const k of sides) {
      const base = [k * 13, 1.53, s * 10.08],
        top = [0, 35.614, s * 5.36]
      a.beam(0x8881bb, base, top, 1.329, 1.42)
      a.beam(s > 0 ? pink : blue, [k * 13, 0.856, s * 10.86], [0, 35.614, s * 6.107], 0.263)
      a.beam(gold, [k * 13.715, 1.6, s * 10.88], [k * 0.784, 35.541, s * 5.926], 0.119)
      a.box(navy, k * 13, 2.81, s * 10.121, 3.62, 4.111, 3.36)
    }
  }
  a.finish()
  const w = sites.build(root, 0, 35.614, 0)
  const point = (r, t, z) => [Math.cos(t) * r, Math.sin(t) * r, z]
  const count = 26
  const fixtures = []
  for (const s of sides) {
    for (const [r, m] of [
      [30, gold],
      [29.24, s > 0 ? pink : blue],
      [27.634, white],
      [4.32, pink],
    ]) {
      const ring = new T.TorusGeometry(r, r < 10 ? 0.374 : 0.221, 6, 104)
      w.add(ring, m, 0, 0, s * 2.236)
      ring.dispose()
    }
  }
  for (let i = 0; i < count; i++) {
    const t = (i * TAU) / count,
      next = ((i + 1) * TAU) / count
    const light = [pink, blue, violet, gold][i % 4]
    for (const s of sides) {
      const z = s * 2.236
      w.rod(0x79748a, point(1, t, 0), point(29.3, t, z), 0.137)
      w.rod(light, point(4.29, t, z), point(28.04, t, z), 0.096)
      w.rod(light, point(4.29, t, z), point(28.04, next, z), 0.079)
      w.rod(0xeee9ef, point(27.5, t, z), point(30, next, z), 0.187)
      w.rod(slate, point(30, t, z), point(27.5, next, z), 0.193)
      for (let j = 0; j < 4; j++) w.sphere(light, ...point(30, t + ((j / 4) * TAU) / count, z), 0.314)
    }
    w.rod(0xb297b3, point(29.7, t, -2.36), point(29.7, t, 2.36), 0.192)
    // All cabins hang level as the hub turns. The hinge is the rotation origin.
    const cab = sites.build(w.group, ...point(29.7, t, 0))
    for (const s of sides) {
      cab.beam(0xcfd1e8, [0, 0, 1.46 * s], [0.74, -0.815, 1.58 * s], 0.113)
      cab.beam(0xcfd1e8, [0, 0, 1.46 * s], [-0.74, -0.815, 1.58 * s], 0.113)
      cab.box(light, 0, -1.51, 1.414 * s, 2.104, 1.1, 0.089)
      cab.box(navy, 0, -1.51, 1.475 * s, 0.133, 1.1, 0.078)
      cab.box(light, s * 1.231, -1.51, 0, 0.115, 1.176, 2.384)
    }
    cab.box(slate, 0, -1.72, 0, 2.422, 1.84, 2.819)
    cab.box(light, 0, -2.627, 0, 2.521, 0.326, 2.977)
    cab.box(light, 0, -0.839, 0, 2.621, 0.207, 2.976)
    fixtures.push(cab.finish(false))
  }
  const hub = w.finish(false)
  sites.animate(root, (t) => {
    hub.rotation.z = t * 0.121
    fixtures.forEach((cab, i) => {
      cab.rotation.z = -hub.rotation.z + 0.045 * Math.sin(i + 3 * t)
    })
  })
  sites.flare(root, 0x855bfc, 0, 35.61, 8.897, 43, 43, 0, 0.37)
}

function hotel(sites, d, lane, ry, ad) {
  const root = sites.at(d, lane, ry, 29, 395)
  const a = sites.build(root)
  const tint = ad === 11 ? gold : blue
  a.cyl(masonry(0x41385d), 0, 1.819, 0, 18.625, 8.68, 18.625, 36)
  a.cyl(navy, 0, 6.042, 0, 19.635, 0.859, 19.635, 36)
  for (const s of sides) a.cyl(tint, 0, 6.19 + s * 0.23, 0, 19.724, 0.095, 19.724, 36)
  for (let i = 0; i < 32; i++) {
    const ang = (TAU * i) / 32
    const x = Math.sin(ang),
      z = Math.cos(ang)
    a.box(i % 2 ? tint : pink, x * 18.67, 3.09, z * 18.67, 2.761, 4.838, 0.177, ang)
    a.cyl(0x725877, x * 19.375, 2.363, z * 19.375, 0.279, 7.386, 0.28, 10)
  }
  for (const s of sides) {
    a.cyl(sheet(0x414067), s * 10.157, 18.384, -0.671, 6.373, 30.544, 6.373, 24)
    for (let i = 0; i < 11; i++) {
      const y = 8.868 + i * 2.437
      a.cyl(i % 3 === 0 ? pink : tint, s * 10.157, y, -0.671, 6.411, 0.327, 6.411, 24)
      a.cyl(navy, s * 10.157, y + 1.111, -0.671, 6.49, 0.517, 6.491, 24)
    }
    a.cyl(lamp(0xb46aeb), s * 10.157, 35.52, -0.671, 5.673, 5.574, 2.65, 24)
    a.cyl(slate, s * 10.157, 40.5, -0.671, 2.642, 4.53, 0.1, 24)
    a.sphere(tint, s * 10.157, 43.468, -0.671, 0.797)
  }
  for (let j = 0; j < 5; j++) {
    const width = 15.066 - 1.715 * j,
      y = 11.997 + j * 9.982
    a.box(sheet(j % 2 ? plum : slate), 0, y, 0, width, 10.03, width)
    for (let k = 0; k < 4; k++) {
      const z = width / 2
      for (let row = 0; row < 3; row++) {
        const h = y + row * 2.47 - 2.536
        const t = (TAU * k) / 4,
          x = Math.sin(t),
          dz = Math.cos(t)
        a.box(lamp(j % 2 ? 0xa63387 : 0x148cb5), x * z, h, z * dz, width - 0.742, 1.554, 0.11, t)
        for (let q = -2; q <= 2; q++)
          a.box(
            navy,
            x * (z + 0.065) + (dz * q * width) / 6,
            h,
            dz * (z + 0.065) - (x * q * width) / 6,
            0.274,
            1.646,
            0.139,
            t,
          )
      }
    }
    a.box(tint, 0, y + 4.916, 0, width + 0.379, 0.245, width + 0.379)
  }
  for (let j = 0; j < 6; j++)
    a.cyl(
      j % 2 === 0 ? tint : white,
      0,
      58 + j * 0.774,
      0,
      3.113 - j * 0.46,
      0.672,
      3.113 - j * 0.46,
      16,
    )
  a.rod(slate, [0, 59, 0], [0, 73.43, 0], 0.198)
  a.sphere(pink, 0, 73.53, 0, 0.485)
  a.box(navy, 0, 11.38, 15.28, 17.1, 5.489, 1.842)
  sites.panel(root, ad, 0, 11.36, 16.239, 16.99, 5.344)
  for (const s of sides) a.box(brass, s * 6.194, 7.917, 15.26, 0.432, 4.176, 0.532)
  a.finish()
  sites.flare(root, ad === 11 ? 0xff8046 : 0x45ccff, 0, 11.49, 16.75, 28, 12, 0, 0.39)
}

export function midway(sites) {
  wheel(sites)
  hotel(sites, 1256, -38, 1.077, 11)
  hotel(sites, 1500, 43, -0.874, 12)
  const lagoon = sites.at(1395, -55, 0, 66, 384)
  water(sites, lagoon, -39, -1.34, 0, 103, 158, 0x170e45, 0xf35093, true)
  const rand = random(813)
  for (const s of sides)
    for (let i = 0; i < 11; i++) {
      const d = 1153 + i * 37
      if (s === -1 && i === 3) continue
      const root = sites.at(d, 13.8 * s, (-s * PI) / 2, 4.96, 199)
      const a = sites.build(root)
      const h = 7.8 + rand() * 2.75
      a.cyl(0x75445e, 0, -1.114, 0, 2.411, 3.05, 2.4, 16)
      a.cyl(0xa56653, 0, h * 0.5, 0, 0.398, h, 0.228)
      for (let j = 0; j < 15; j++)
        a.cyl(0x703457, 0, (h * j) / 15, 0, 0.427 - j * 0.012, 0.082, 0.388 - j * 0.011, 8)
      for (let j = 0; j < 9; j++) {
        const turn = (TAU * j) / 9 + rand() * 0.215
        const color = lamp([0x194263, 0x237381, 0x2d95a2, 0x405493][j % 4])
        const reach = 2.206 + rand() * 2.33,
          tilt = rand() * 1.14
        const pos = (u, x) => [
          Math.cos(turn) * reach * u + Math.sin(turn) * x,
          h + Math.sin(u * PI) * 1.035 - u * tilt,
          Math.sin(turn) * reach * u - Math.cos(turn) * x,
        ]
        for (let k = 0; k < 8; k++) {
          const f = k / 8,
            t = (k + 1) / 8
          a.rod(k < 3 ? 0xa47656 : color, pos(f, 0), pos(t, 0), 0.059, 5)
          for (const side of sides)
            a.face(color, pos(f, 0), pos(t, 0), pos(f + 0.233, 0.526 * Math.sin(f * PI) * side))
        }
      }
      for (const k of sides) a.sphere(s === 1 ? pink : blue, 0.245 * k, h - 0.483, 0.332, 0.219)
      a.cyl(s === 1 ? pink : blue, 0, 0.536, 0, 2.419, 0.121, 2.419, 16)
      a.finish()
    }
}
