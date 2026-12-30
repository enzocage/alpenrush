import { Vector3 } from 'three'
import { lamp, sheet, masonry, groupAt, PI, TAU } from './architecture.js'
import { water } from './terrain.js'
import { cargo, hull, wheelhouse } from './shipping.js'
import { frame } from './track.js'
import { random } from './world.js'

const sides = [-1, 1]
const deep = 0x15213c,
  grey = 0x91aabc,
  orange = 0xe35320
const gold = lamp(0xffb358),
  red = lamp(0xff3845),
  cyan = lamp(0x62f9ff),
  pink = lamp(0xff4ba7)
const colors = [0xf65b21, 0xd13623, 0x217691, 0xe9a330, 0x4561a9, 0x22b3bc, 0xe8e8d4, 0x22466e]

function portCrane(sites, root, x, z, phase) {
  const a = sites.build(root, x, 0, z)
  for (const s of sides) {
    for (const k of sides) {
      const base = [s * 5.2, 0.46, k * 5.2],
        top = [s * 2.15, 15.123, k * 2.1]
      a.beam(orange, base, top, 0.896)
      a.beam(gold, [s * 5.264, 0.831, k * 5.596], [s * 2.333, 14.926, k * 2.61], 0.077)
      a.box(deep, s * 5.219, 0.444, k * 5.22, 1.63, 0.88, 2.573)
      a.rod(grey, [s * 5.041, 1.221, k * 4.841], [s * -3.941, 7.901, k * 3.767], 0.128)
      a.beam(orange, [s * 4.04, 7.519, k * 4.184], [s * 1.801, 13.43, -k * 2.109], 0.239)
    }
    a.box(orange, s * 3.624, 8.107, 0, 0.722, 0.643, 7.447)
  }
  a.box(sheet(orange), 0, 14.405, 0, 6.17, 1.257, 6.23)
  a.cyl(deep, 0, 15.529, 0, 2.611, 1.127, 2.683, 24)
  a.cyl(gold, 0, 15.612, 0, 2.736, 0.261, 2.736, 24)
  a.finish()
  const b = sites.build(root, x, 16.15, z)
  b.box(sheet(orange), 0.241, 0.766, 0, 7.811, 1.817, 5.37)
  b.box(deep, 0.387, 0.509, 0, 8.012, 0.527, 5.5)
  b.box(sheet(0xc5ccc7), -2.125, 2.389, 1.485, 2.169, 2.051, 2.181)
  b.box(cyan, -2.14, 2.635, 1.516, 2.266, 0.957, 2.258)
  b.box(orange, -2.152, 3.519, 1.531, 2.553, 0.253, 2.645)
  for (const s of sides) {
    b.beam(orange, [-30.5, 4, s * 1.398], [10, 4, s * 1.398], 0.503)
    b.beam(gold, [-30.5, 3.708, s * 1.52], [10, 3.708, s * 1.52], 0.115)
    b.beam(orange, [-30.5, 6.578, s * 1.398], [10, 6.578, s * 1.398], 0.321)
    for (let i = 0; i < 18; i++) {
      const x = -30.5 + 2.25 * i
      b.beam(orange, [x, i % 2 ? 6.58 : 4, s * 1.4], [x + 2.25, i % 2 ? 4 : 6.58, s * 1.4], 0.219)
      b.beam(orange, [x, 4, 1.4], [x, 4, -1.4], 0.178)
    }
    for (const k of sides)
      b.beam(orange, [k * 2.146, 1.41, s * 1.625], [0.436, 15.078, s * 0.706], 0.483)
    for (const end of [-30, -19, 9]) {
      b.rod(grey, [0.463, 15.03, s * 0.714], [end, 6.512, s * 1.388], 0.099)
      b.sphere(red, end, 6.746, s * 1.413, 0.218)
    }
  }
  b.box(sheet(deep), 7.115, 2.903, 0, 4.76, 3.395, 5.628)
  b.box(orange, 7.115, 3.406, 0, 4.956, 0.734, 5.786)
  b.cyl(0xbd503a, 0.46, 15.173, 0, 1.181, 0.588, 1.181)
  b.sphere(red, 0.452, 15.72, 0, 0.41)
  const crane = b.finish()
  const trolley = groupAt(crane, -17, 3.634)
  const cab = sites.build(trolley)
  cab.box(orange, 0, -0.42, 0, 2.613, 0.759, 3.216)
  for (const s of sides) cab.box(gold, s * 1.142, -0.827, 0, 0.217, 0.113, 2.884)
  cab.finish()
  const hoist = sites.build(trolley)
  for (const s of sides)
    for (const k of sides)
      hoist.rod(grey, [1.007 * s, -0.013, 1.431 * k], [1.012 * s, -1, 2.356 * k], 0.052)
  const lines = hoist.finish(false)
  const c = sites.build(trolley)
  c.box(orange, 0, 0.071, 0, 2.588, 0.346, 5.422)
  cargo(c, 0, -1.435, 0, colors[(phase + 3) % colors.length])
  const load = c.finish()
  sites.animate(root, (t) => {
    const a = phase + t * 0.324
    crane.rotation.y = Math.sin(a) * 0.177 + 0.22 * Math.cos(phase)
    trolley.position.x = -13.164 - 8.173 * Math.cos(a * 0.829)
    load.position.y = -6.842 - 5.931 * Math.sin(0.82 * a)
    lines.scale.y = -load.position.y
  })
}

export function port(sites) {
  const root = sites.at(487, 0, 0, 0, 425)
  const rand = random(31)
  for (const x of [-32, -104, -175])
    for (const z of [-96, -15, 64]) {
      const p = root.localToWorld(new Vector3(x, 0, z))
      sites.reserve(p.x, p.z, 55)
    }
  water(sites, root, -102, -1.832, 0, 131, 173, 0x0d2156, 0x88529f, true)
  const pier = sites.build(root)
  pier.box(masonry(0x656784), -19.63, -1.419, 0, 19.1, 3.14, 189)
  for (const s of sides) {
    pier.box(lamp(0xff9a4f), -19.547 + s * 9.462, -0.32, 0, 0.167, 0.229, 188.91)
    pier.box(steel, -19.548 + s * 7.755, 0.185, 0, 0.215, 0.136, 185)
  }
  for (let i = -11; i < 12; i++) {
    pier.cyl(0x374458, -28.593, -1.481, i * 8, 1.01, 4.33, 0.82)
    pier.cyl(gold, -28.593, 0.701, i * 8, 0.871, 0.108)
    pier.box(deep, -28.616, 0.951, i * 8, 1.291, 0.344, 0.94)
    pier.box(i % 2 ? gold : cyan, -10.387, 0.302, i * 8, 0.308, 0.316, 5.37)
  }
  pier.finish()
  for (const [i, z] of [63, 2, -63].entries()) portCrane(sites, root, -19.217, z, i * 2)
  const vessel = sites.build(root, -45.14, -1.894, -4.891, -0.07)
  hull(vessel)
  wheelhouse(vessel, -23.05)
  for (let row = 0; row < 7; row++)
    for (let col = -2; col <= 2; col++) {
      const h = 1 + Math.floor(rand() * 3)
      for (let layer = 0; layer < h; layer++)
        cargo(
          vessel,
          col * 2.667,
          6.135 + 2.651 * layer,
          -14 + 6.233 * row,
          colors[Math.floor(rand() * 8)],
          col === 2 || row === 6,
        )
    }
  vessel.cyl(orange, 0, 10.204, -31, 1.437, 9.174, 1.235)
  vessel.cyl(deep, 0, 14.365, -31, 1.361, 1.432)
  vessel.rod(grey, [0, 5.09, 26], [0, 17.402, 26], 0.191)
  vessel.sphere(red, 0, 17.503, 26, 0.305)
  const ship = vessel.finish()
  sites.animate(root, (t) => {
    ship.position.z = -4.891 + 3.173 * Math.sin(t * 0.16)
    ship.position.y = -1.864 + Math.sin(0.844 * t) * 0.102
    ship.rotation.z = 0.014 * Math.sin(t * 1.355)
  })
  sites.panel(ship, 9, 8.332, 2.316, -0.61, 12.5, 2.563, PI / 2)
  for (let i = 0; i < 9; i++) {
    const platform = sites.at(400 + i * 22, 18, 0, 15, 227)
    const a = sites.build(platform)
    a.box(sheet(0x4c5681), 1, -1.715, 0, 17, 3.478, 22.857)
    for (let col = 0; col < 4; col++) {
      const n = 1 + Math.floor(rand() * 4)
      for (let j = 0; j < n; j++) {
        cargo(
          a,
          -4.524 + col * 2.81,
          1.335 + j * 2.668,
          0.218,
          colors[Math.floor(rand() * 8)],
          col === 0,
        )
      }
    }
    a.finish()
  }
  for (let j = 0; j < 5; j++) {
    const radar = sites.at(340 + j * 82, -108 - rand() * 91, 0, 24, 404)
    const b = sites.build(radar)
    b.cyl(0x494060, 0, 16.34, 0, 6.26, 38.526, 4.56, 24)
    for (let k = 0; k < 8; k++)
      b.cyl(lamp(k % 2 ? 0x65eaff : 0xe37cff), 0, 3.52 + 4.4 * k, 0, 6.232 - k * 0.173, 0.226)
    b.cyl(steel, 0, 45, 0, 0.433, 31, 0.243)
    b.sphere(red, 0, 60.81, 0, 0.566)
    b.finish()
  }
}
const steel = 0x52667d

// A fan of stays runs to points on the true road curve. Cables are anchored
// outside the rails even where the deck bends between the two towers.
export function span(sites) {
  const root = sites.at(961, 0, 0, 0, 495)
  const a = sites.build(root)
  const local = (d, x, y) => {
    const f = frame(d)
    const p = f.position.addScaledVector(f.side, x)
    p.y = y
    return root.worldToLocal(p).toArray()
  }
  for (let d = 828; d <= 1096; d += 38) {
    const f = frame(d)
    sites.reserve(f.position.x, f.position.z, 64)
  }
  water(sites, root, 0, -2.16, -2, 164, 188, 0x10183f, 0x662377, true)
  for (const s of sides) {
    for (let d = 818; d < 1105; d += 5) {
      const path = (x, y) => local(d, s * x, y),
        to = (x, y) => local(d + 5, s * x, y)
      a.beam(steel, path(10.29, -0.89), to(10.29, -0.89), 1.873, 1.411)
      a.beam(s < 0 ? pink : cyan, path(10.46, 0.57), to(10.46, 0.57), 0.107)
      a.beam(s < 0 ? pink : cyan, path(10.46, 1.463), to(10.46, 1.463), 0.067)
      a.beam(0x9caac4, path(10.452, -0.569), path(10.452, 1.499), 0.166)
      if ((d - 818) % 20 === 0) {
        a.rod(0x7e99b9, path(10.71, -0.063), path(11.376, 4.114), 0.098)
        a.rod(gold, path(11.376, 4.114), path(11.624, 5.75), 0.154)
        const pos = path(11.587, 4.995)
        sites.flare(root, 0xff8844, ...pos, 3.737, 4.882)
      }
    }
  }
  for (const d of [909, 1023]) {
    const tower = sites.at(d, 0, 0, 0, 506)
    const arch = sites.build(tower)
    for (const s of sides) {
      const foot = [s * 13.171, -2.82, 0],
        knuckle = [s * 15.46, 15, 0],
        peak = [s * 1.643, 48.554, 0]
      const paired = [s * 18.714, 15.045, 0]
      arch.beam(sheet(0xbea6c3), foot, knuckle, 3.876, 3.61)
      arch.beam(sheet(0xcfd4eb), knuckle, peak, 3.941, 3.752)
      arch.beam(sheet(0x555683), paired, [s * 4.227, 48.454, 0], 1.175, 3.072)
      arch.cyl(0x594169, s * 13.4, -0.203, 0, 3.129, 6.275, 2.795, 8)
      for (const q of sides) {
        const z = q * 1.915
        const color = q === 1 ? (s === -1 ? pink : cyan) : gold
        arch.beam(color, [s * 13.297, 1.044, z], [s * 15.41, 15.076, z], 0.421, 0.163)
        arch.beam(color, [s * 15.418, 15.076, z], [s * 1.757, 48.335, z], 0.393, 0.16)
        for (let j = 0; j < 10; j++) {
          const h = 46.951 - j * 2.844
          const x = 2.302 + j * 1.17
          const t = local(d, s * x, h)
          const b = local(d + q * (54 - j * 4.68), s * 10.64, 0.261)
          a.rod(j % 2 === 0 ? lamp(0xffb565) : lamp(0xff764e), t, b, j % 2 ? 0.094 : 0.126, 6)
          a.sphere(0xe4c89e, ...b, 0.334)
        }
      }
      for (let j = 0; j < 11; j++) {
        const y = 15.38 + j * 3.018,
          x = 15.537 - j * 1.258
        arch.beam(0x495273, [s * (x - 0.623), y, 0], [s * (x + 3.517), y, 0], 0.552, 2.423)
        arch.box(gold, s * x, y, 0.184, 3.971, 0.207, 3.944)
      }
      for (let j = 0; j < 5; j++) {
        const h = 48.817 + 0.646 * j
        arch.cyl(j % 2 ? red : steel, s * 1.461, h, 0, 0.689, 0.66, 0.599)
      }
      arch.sphere(red, s * 1.461, 52.507, 0, 0.622)
    }
    arch.box(sheet(0x6a719e), 0, 44.362, 0, 9.948, 3.053, 3.266)
    arch.box(sheet(0x7d7aa8), 0, 48.091, 0, 7.088, 1.852, 3.614)
    arch.finish()
  }
  a.finish()
}
