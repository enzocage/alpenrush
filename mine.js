import * as T from 'three'
import { PI, sheet, timber, lamp, railLimits } from './architecture.js'
import { mesh, paint } from './world.js'
import { part } from './forge.js'
import { butte } from './geology.js'
import { vapor } from './vapor.js'

const halves = [-1, 1]
const rust = 0x9c3821,
  oxide = 0x973b23,
  gunmetal = 0x40303a,
  coal = 0x1d1920,
  iron = 0x47383a,
  amber = 0xf5a01b,
  gold = 0xd88c3e,
  chrome = 0xc4bda9,
  wood = 0x71412c,
  glass = 0x19566a
const ore = new T.IcosahedronGeometry(1, 0)
const { sin, cos } = Math

function sign(sites, root, x, y, z, w, txt, num) {
  const o = sites.build(root, x, y, z)
  o.box(iron, 0, 0, -0.17, w + 0.391, w * 0.254 + 0.438, 0.39)
  o.box(0xd38f2e, 0, 0, 0.097, w + 0.196, w * 0.254 + 0.198, 0.193)
  o.finish(false)
  const map = paint(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#37232a'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffae22'
    ctx.fillRect(7, 7, 244, 242)
    ctx.fillStyle = '#2c1a21'
    ctx.font = 'italic 900 147px Exo, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(num, 121, 121, 227)
    ctx.fillStyle = '#ffefd3'
    ctx.fillText(txt, 635, 119, 700)
    ctx.fillStyle = '#f9ac36'
    ctx.fillRect(284, 211, 695, 12)
  })
  mesh(root, new T.PlaneGeometry(w, w * 0.25), new T.MeshBasicMaterial({ map }), x, y, z + 0.227)
}

function handrails(a, x, y, z, len, c = amber) {
  for (const h of [0.46, 1.116]) a.box(c, x, y + h, z, len, 0.068, 0.067)
  const bars = Math.ceil(len / 2.5)
  for (let i = 0; i <= bars; i++) a.box(c, x + len * (i / bars - 0.5), y + 0.575, z, 0.074, 1.166, 0.074)
}
function steelFrame(a, x, z, base, top, w, v, depth, steps, color) {
  const span = (t, s) => x + s * (w + (v - w) * t) * 0.5
  const pos = (i, j, s) => [span(i / steps, j), base + ((top - base) * i) / steps, z + s * depth * 0.5]
  for (const s of halves) {
    for (const j of halves) {
      a.beam(color, pos(0, j, s), pos(steps, j, s), 0.43)
      for (let i = 0; i < steps; i++) {
        a.beam(color, pos(i, j, s), pos(i + 1, -j, s), 0.19)
        a.beam(color, pos(i, j, s), pos(i + 1, j, -s), 0.19)
        if (i % 2 === 0) a.box(iron, ...pos(i, j, s), 0.669, 0.848, 0.627)
      }
    }
    for (let i = 1; i <= steps; i++) {
      a.beam(color, pos(i, -1, s), pos(i, 1, s), 0.277)
      a.beam(color, pos(i, s, -1), pos(i, s, 1), 0.277)
    }
  }
}

function pit(sites) {
  const root = sites.at(708, 0, 0.127, 58, 358)
  const a = sites.build(root)
  steelFrame(a, -21, 0, -1.7, 30.5, 15, 7, 8, 5, rust)
  a.box(sheet(iron), -21, 8.48, 0, 15, 5.78, 10)
  a.box(sheet(amber), -21, 7.236, 0, 15.373, 0.73, 10.204)
  a.box(sheet(rust), -21, 22.276, 0, 10.799, 3.8, 9)
  a.box(glass, -21, 22.039, 4.59, 10.7, 1.718, 0.24)
  for (let i = -4; i <= 4; i++) a.box(chrome, -21 + i * 1.235, 22.136, 4.79, 0.084, 1.86, 0.123)
  for (const y of [12, 19, 24.5, 30.45]) {
    const len = 21 - y * 0.319
    a.box(sheet(gunmetal), -21, y, 0, len, 0.53, 10.843)
    for (const s of halves) handrails(a, -21, y + 0.253, s * 5.34, len)
  }
  for (const s of halves) {
    const z = s * 3
    a.beam(iron, [-21, 30.83, z], [-40, 0.07, z], 0.711, 0.892)
    for (let i = 0; i < 4; i++) a.beam(oxide, [-22 - i * 4, 25 - i * 4, z], [-35 + i * 2, 0, z], 0.193)
    a.box(iron, -21, 31.12, z, 9.35, 1.56, 1.41)
    a.rod(gunmetal, [-24.16, 34.21, z], [-45.31, 7.43, z], 0.068)
    a.rod(coal, [-17.369, 33.781, z], [-17.369, 5.74, z], 0.079)
    const wheel = part('hoist', root, -21, 33.781, z, 3.623)
    sites.animate(root, (t) => {
      wheel.rotation.z = 3.67 * sin(t * 0.463)
    })
  }
  // Inclined gantry and ore rail crossing. Its two antiphased buckets
  // balance each other and exchange ends at the unloading bays.
  steelFrame(a, 24, 0, -1.5, 15.8, 15.8, 9.7, 7.7, 3, iron)
  a.box(sheet(rust), 24, 14.4, 0, 11.06, 5.671, 9.07)
  a.box(sheet(amber), 24, 16.9, 0, 12.05, 0.496, 10.115)
  a.box(sheet(iron), 24, 18.05, 0, 11.388, 1.82, 9.85)
  const height = (x) => 16.87 - x * 0.094
  for (const s of halves) {
    const z = s * 3.13
    for (const h of [0, 2.346]) a.beam(amber, [-21, height(-21) + h, z], [24, height(24) + h, z], 0.34)
    for (let i = 0; i < 18; i++) {
      const x = -21 + i * 2.5
      a.beam(
        iron,
        [x, height(x) + (i % 2) * 2.346, z],
        [x + 2.5, height(x + 2.5) + (1 - (i % 2)) * 2.346, z],
        0.211,
      )
    }
    a.rod(coal, [-20, 15.66, s * 1.413], [24, 11.54, s * 1.413], 0.11)
    const bin = sites.build(root)
    bin.box(rust, 0, 0, 0, 3.27, 1.79, 1.927)
    bin.box(amber, 0, 0.573, 0, 3.508, 0.317, 2.026)
    for (const v of halves) bin.beam(iron, [1.34 * v, 0.62, 0], [0.17 * v, 2.43, 0], 0.124)
    bin.box(gunmetal, 0, 2.45, 0, 1.539, 0.574, 0.61)
    for (let k = 0; k < 8; k++)
      bin.add(
        ore,
        k % 2 ? 0x395b59 : 0x9b593d,
        1.4 * cos(k * 0.85),
        0.98,
        0.49 * sin(k * 0.85),
        0.468,
        0.415,
        0.436,
      )
    const bucket = bin.finish(false)
    sites.animate(root, (t) => {
      const x = 1 + s * 18.6 * sin(0.463 * t)
      bucket.position.set(x, height(x) - 5.602, s * 1.413)
      bucket.rotation.z = 0.066 * s * sin(t * 0.926)
    })
  }
  for (let i = 0; i < 15; i++) {
    const x = -20 + i * 3
    a.box(iron, x, height(x), 0, 0.193, 0.23, 6.35)
    a.box(iron, x, height(x) + 2.36, 0, 0.138, 0.14, 6.35)
  }
  for (let i = -3; i <= 3; i++) a.box(amber, 24 + i * 1.416, 12.77, 4.571, 0.474, 1.928, 0.16, 0, -0.424)
  for (let i = -1; i <= 2; i++) {
    const z = i * 8.46 - 16.5
    a.cyl(sheet(0xc37845), -29, 6, z, 3.41, 12.9, 3.41, 18)
    a.cyl(gunmetal, -29, 13.21, z, 3.575, 1.52, 1.09, 18)
    for (let j = 0; j < 4; j++) a.cyl(iron, -29, 1.64 + j * 3.35, z, 3.482, 0.253, 3.482, 18)
    a.box(amber, -25.5, 7.45, z, 0.49, 9.93, 0.266)
  }
  a.finish()
  sign(sites, root, -21, 8.993, 5.338, 13.36, 'COPPER', '07')
  sign(sites, root, 24, 15.115, 4.76, 9.874, 'MINE', '07')
  butte(sites, root, -58, -17, 24.56, 32, 31.69, 667, 0.683)
  butte(sites, root, 48, -17, 23, 26.8, 26, 587, 0.372)
}

function freight(sites) {
  const root = sites.at(912, 0, -0.076, 53, 331)
  const a = sites.build(root),
    base = 12.4
  // Timber siding and diagonal bents over the ravine.
  for (const s of halves) {
    const z = s * 1.19
    for (let j = 0; j < 6; j++) {
      const x = s * (16.5 + 10.819 * j)
      steelFrame(a, x, 0, -1.7, base - 1.42, 8.838, 3.376, 4.474, 2, wood)
    }
    a.box(timber(wood), 0, base - 1.032, z * 1.86, 154, 1.077, 0.722)
    a.box(gunmetal, 0, base - 0.109, z, 156, 0.281, 0.223)
    a.box(chrome, 0, base + 0.059, z, 156, 0.074, 0.246)
    a.box(iron, 0, base - 1.709, z * 1.82, 156, 0.316, 0.436)
    for (let j = -15; j <= 15; j++) {
      const left = j * 4.83
      const x = left + 2.357
      a.beam(iron, [left, base - 0.49, z * 1.819], [x, base - 1.79, z * 1.819], 0.167)
      a.beam(iron, [left + 4.81, base - 0.49, z * 1.819], [x, base - 1.79, z * 1.819], 0.167)
    }
    butte(sites, root, s * 86, 0, 26.739, 32, 31.17, s + 925, 0.712)
    butte(sites, root, s * 66, 0, 26.19, base - 0.331, 14.564, s + 814, 0.886)
    a.box(sheet(0x794b3a), s * 61.62, 10.38, 0, 8.52, 22.94, 15.813)
    a.box(coal, s * 57.282, 15.31, 0, 0.24, 6.17, 6.72)
    a.cyl(coal, s * 57.282, 18.3, 0, 3.36, 0.24, 3.36, 20, PI / 2)
    for (const v of halves) a.box(0xd0a47c, s * 57.143, 16.56, v * 3.823, 0.757, 9.43, 0.938)
    a.box(0xd0a47c, s * 57.143, 21.51, 0, 0.757, 1.146, 9.764)
  }
  for (let i = -64; i <= 64; i++)
    a.box(timber(i % 2 ? 0x76513c : 0x5e3b2b), i * 1.142, base - 0.35, 0, 0.487, 0.265, 5.24)
  a.finish()
  const train = sites.build(root, 0, base + 0.04, 0)
  train.box(iron, -2, 1.7, 0, 15.46, 0.589, 3.453)
  train.box(rust, -2, 2.053, 0, 15.68, 0.176, 3.64)
  train.cyl(coal, 0.411, 3.626, 0, 1.538, 9.902, 1.538, 24, PI / 2)
  for (let i = 0; i < 6; i++)
    train.cyl(i % 2 ? gold : iron, i * 1.68 - 3.226, 3.626, 0, 1.609, 0.138, 1.609, 20, PI / 2)
  train.cyl(gold, 5.345, 3.626, 0, 1.627, 0.173, 1.627, 22, PI / 2)
  train.cyl(gunmetal, 5.536, 3.626, 0, 1.36, 0.259, 1.318, 22, PI / 2)
  train.cyl(lamp(0xffdf7e), 5.783, 3.694, 0, 0.456, 0.269, 0.456, 12, PI / 2)
  train.cyl(iron, 3.43, 5.227, 0, 0.526, 1.93, 0.446)
  train.cyl(gunmetal, 3.43, 6.496, 0, 0.454, 0.891, 1.082)
  train.cyl(gold, 3.43, 6.932, 0, 1.079, 0.138, 1.079)
  train.cyl(coal, 3.43, 7.043, 0, 0.967, 0.129, 0.967)
  train.cyl(rust, 0, 5.28, 0, 0.776, 1.346, 0.776)
  train.sphere(gold, 0, 5.916, 0, 0.778, 0.494, 0.778)
  train.box(sheet(rust), -6.753, 3.837, 0, 4.133, 3.515, 3.94)
  train.box(gunmetal, -6.753, 5.748, 0, 4.73, 0.362, 4.49)
  train.box(glass, -4.611, 4.539, 0, 0.245, 1.587, 3.491)
  for (const s of halves) {
    for (let i = 0; i < 2; i++) train.box(glass, -5.686 - i * 2.13, 4.554, 2.01 * s, 1.575, 1.578, 0.143)
    train.box(gold, -6.78, 3.417, s * 2.03, 4.164, 0.147, 0.162)
    train.rod(gold, [-4.578, 3.668, s * 1.639], [5.131, 3.668, s * 1.639], 0.079)
    train.rod(iron, [-4.578, 2.59, s * 1.631], [5.131, 2.59, s * 1.631], 0.131)
    for (const x of [-7, -4, -1, 2.428, 4.23]) {
      const r = x < 2 ? 1.096 : 0.716
      train.cyl(coal, x, r, s * 1.256, r, 0.496, r, 13, 0, PI / 2)
      train.cyl(oxide, x, r, s * 1.576, r * 0.842, 0.148, r * 0.842, 13, 0, PI / 2)
      train.cyl(chrome, x, r, s * 1.728, 0.278, 0.234, 0.278, 11, 0, PI / 2)
    }
    const bar = sites.build(train.group, -4, 1.17, s * 1.961)
    bar.box(chrome, 0, 0, 0, 6.314, 0.22, 0.181)
    for (const x of [-3, 0, 3]) bar.cyl(iron, x, 0, 0, 0.229, 0.28, 0.229, 9, 0, PI / 2)
    const coupling = bar.finish(false)
    sites.animate(root, (t) => {
      coupling.position.x = -4 + 0.57 * cos(10 * t)
      coupling.position.y = 1.135 - 0.57 * sin(10 * t)
    })
  }
  for (let j = 0; j < 7; j++) {
    const x = -14.81 - j * 10.214,
      color = j % 2 ? 0x9b4726 : 0xbc5d20
    train.box(coal, x, 1.447, 0, 10.295, 0.522, 3.65)
    train.box(iron, x, 2.782, 0, 8.97, 2.516, 3.544)
    for (const s of halves) {
      train.box(sheet(color), x, 2.947, s * 1.843, 9.125, 2.73, 0.261, 0, 0, -s * 0.128)
      for (let i = -2; i <= 2; i++)
        train.box(gunmetal, x + 2.119 * i, 3, s * 2.034, 0.201, 2.84, 0.177, 0, 0, -s * 0.128)
      train.box(amber, x, 4.226, s * 2.024, 9.343, 0.311, 0.291)
      for (const q of halves) {
        train.cyl(gunmetal, x + q * 3.181, 0.861, s * 1.243, 0.823, 0.447, 0.823, 10, 0, PI / 2)
        train.cyl(0x9a784f, x + q * 3.181, 0.861, s * 1.49, 0.554, 0.123, 0.554, 10, 0, PI / 2)
      }
    }
    for (let i = 0; i < 12; i++)
      train.add(
        ore,
        i % 3 ? 0x93492b : 0x345650,
        x + sin(i * 2.1) * 3,
        4.116 + sin(i) * 0.27,
        cos(i * 3.2) * 0.829,
        1.325,
        0.746,
        1.07,
        i,
      )
  }
  const rolling = train.finish(false)
  railLimits(root, rolling, 57.27)
  const steam = vapor(rolling, 3.43, 7.04, 0, {
    drift: -29,
    rise: 7.8,
    tint: 0xffe6d3,
    width: 3.37,
    n: 37,
  })
  sites.animate(root, (t) => {
    // Complete the reset behind the rock faces on both ends.
    const x = ((t * 10.95 + 139) % 242) - 79
    rolling.position.x = x
    steam(t, Math.min(1, Math.max(0, (55 - Math.abs(x + 3.43)) / 8)))
  })
}

export function mine(sites) {
  pit(sites)
  freight(sites)
}
