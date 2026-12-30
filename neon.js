import * as T from 'three'
import { PI, TAU, lamp, sheet, masonry, groupAt } from './architecture.js'
import { paint, mesh, random } from './world.js'
import { part } from './forge.js'
import { glow } from './car.js'

const sides = [-1, 1]
const blue = 0x65f4ff,
  rose = 0xff4b99,
  amber = 0xffbe55,
  peach = 0xff865b
const ink = 0x17122b,
  warm = lamp(0xffbb76)
const placards = [
  ['MIDNIGHT', 'STREET  KITCHEN', '#ff6d36'],
  ['RADIANT', 'MUSIC  HOUSE', '#ffc83e'],
  ['NIGHT OWL', 'COFFEE  BAR', '#62efff'],
  ['RAMEN', 'NOODLE  STAND', '#ff3038'],
  ['KOBALT', 'NEON  GALLERY', '#428dff'],
  ['PIXEL  88', 'ARCADE', '#fc4ee6'],
  ['PIT  STOP', 'GARAGE', '#c4ff47'],
  ['VEGA', 'KARAOKE', '#fb54ac'],
  ['AURORA', 'NIGHT  MARKET', '#ff49a7'],
  ['PORT  07', 'NORTH  TERMINAL', '#ff8a36'],
  ['OCEANIC', 'DEEP  SEA  TUNNEL', '#39ecff'],
  ['LUNA', 'BAY  CLUB', '#ffbb62'],
  ['AZURE', 'SKY  HOTEL', '#58bcff'],
  ['HORIZON', 'BOARDWALK', '#f653fd'],
  ['RUSH', 'MOTORSPORT', '#edff46'],
  ['MARINA', 'NIGHT  EXPRESS', '#64ffd1'],
]

function lettering() {
  const atlas = paint(4096, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#100c1e'
    ctx.fillRect(0, 0, w, h)
    for (const [i, [name, byline, tint]] of placards.entries()) {
      ctx.save()
      ctx.translate((i % 4) * 1024, Math.floor(i / 4) * 256)
      const g = ctx.createLinearGradient(0, 0, 882, 346)
      g.addColorStop(0, tint + '70')
      g.addColorStop(0.54, tint + '1a')
      g.addColorStop(1, tint + '42')
      ctx.fillStyle = g
      ctx.fillRect(4, 4, 1016, 248)
      ctx.strokeStyle = tint
      ctx.fillStyle = tint
      ctx.lineWidth = 7
      ctx.strokeRect(16, 16, 992, 224)
      ctx.shadowColor = tint
      ctx.shadowBlur = 16
      ctx.save()
      ctx.translate(127, 128)
      for (let j = 0; j < 3; j++) {
        ctx.beginPath()
        if (i % 4 === 0) {
          ctx.arc(0, 0, 78 - j * 20, -1.3, 4.2)
        } else if (i % 4 === 1) {
          ctx.moveTo(-66, 11 + 34 * j)
          ctx.lineTo(-14, -83 + 34 * j)
          ctx.lineTo(66, 11 + 34 * j)
        } else if (i % 4 === 2) {
          ctx.rotate(TAU / 3)
          ctx.ellipse(0, 0, 37, 77, 0, 0, TAU)
        } else {
          ctx.moveTo(-78, -52 + j * 51)
          ctx.bezierCurveTo(-31, -112 + j * 51, 27, 6 + j * 51, 77, -52 + j * 51)
        }
        ctx.stroke()
      }
      ctx.restore()
      ctx.fillStyle = '#fff5ef'
      ctx.font = 'italic 900 133px Exo, sans-serif'
      ctx.fillText(name, 251, 154, 714)
      ctx.fillStyle = tint
      ctx.font = 'bold 44px sans-serif'
      ctx.fillText(byline.split('').join(' '), 255, 212, 713)
      ctx.restore()
    }
  })
  const mat = new T.MeshBasicMaterial({ map: atlas })
  const panels = placards.map((p, i) => {
    const g = new T.PlaneGeometry(1, 1)
    const uv = g.attributes.uv
    for (let n = 0; n < uv.count; n++)
      uv.setXY(
        n,
        ((i % 4) + 0.006 + uv.getX(n) * 0.988) / 4,
        (3 - Math.floor(i / 4) + 0.018 + uv.getY(n) * 0.964) / 4,
      )
    return g
  })
  return (parent, i, x, y, z, width, height, ry = 0) => {
    const o = mesh(parent, panels[i], mat, x, y, z)
    o.scale.set(width, height, 1)
    o.rotation.y = ry
    return o
  }
}

export function lights(sites) {
  const mats = new Map()
  const sprite = new T.PlaneGeometry(1, 1)
  sites.panel = lettering()
  sites.flare = (parent, color, x, y, z, w, h, ry = 0, intensity = 0.41) => {
    const key = color + ' ' + intensity
    if (!mats.has(key))
      mats.set(
        key,
        new T.MeshBasicMaterial({
          color,
          map: glow,
          transparent: true,
          opacity: intensity,
          blending: T.AdditiveBlending,
          side: T.DoubleSide,
          depthWrite: false,
        }),
      )
    const plane = mesh(parent, sprite, mats.get(key), x, y, z)
    plane.scale.set(w, h, 1)
    plane.rotation.y = ry
    return plane
  }
}

function fishSign(sites, root, x, y, z, color, ry) {
  const a = sites.build(root, x, y, z, ry)
  a.rod(ink, [-3, 0, -0.46], [3, 0, -0.46], 0.154)
  a.rod(ink, [0, -1.7, -0.46], [0, 2.1, -0.46], 0.18)
  a.sphere(0x48203e, 0, 0, -0.38, 1.854, 1.216, 0.14)
  const curves = [
    [
      [-2.21, 0],
      [-1.41, 0.84],
      [-0.91, 1.02],
      [0, 1.06],
      [0.811, 0.77],
      [1.41, 0.19],
      [2.25, 0.84],
      [2.14, 0.11],
      [2.26, -0.77],
      [1.45, -0.21],
      [0.72, -0.74],
      [0.36, -0.914],
      [-0.37, -1],
      [-1.025, -0.918],
      [-1.92, -0.36],
      [-2.21, 0],
    ],
    [
      [-1.11, 1.005],
      [-0.81, 0.346],
      [-0.806, -0.45],
      [-1.046, -0.916],
    ],
    [
      [-0.21, 1.043],
      [0.23, 1.6],
      [0.872, 1.46],
      [1.167, 0.482],
    ],
    [
      [-0.489, -0.01],
      [0.28, 0.35],
      [0.66, 0.08],
      [0.27, -0.23],
      [-0.489, -0.01],
    ],
    [
      [-0.26, -1],
      [0.21, -1.407],
      [0.91, -1.372],
      [0.81, -0.73],
    ],
  ]
  for (const [j, line] of curves.entries())
    for (let i = 1; i < line.length; i++)
      a.rod(lamp(j >= 2 ? 0xffc15e : color), [...line[i - 1], 0], [...line[i], 0], 0.066)
  a.sphere(lamp(0xfffceb), -1.47, 0.157, 0.01, 0.139)
  a.finish(false)
  sites.flare(a.group, color, 0, 0, 0.097, 6.65, 5.08, 0, 0.37)
}

function hotel(sites, d, side, i, ad) {
  const rand = random(72190 + i * 611)
  const root = sites.at(d, side * 19.1, (-side * PI) / 2, 11.1, 241)
  const a = sites.build(root)
  const count = 3 + Math.floor(rand() * 5)
  const width = 10.4 + rand() * 2.2
  const body = [0x4a2f51, 0x59628b, 0x38416a, 0x4f3360][i % 4]
  const light = parseInt(placards[ad][2].slice(1), 16)
  const neon = lamp(light)
  const height = count * 3.1 + 5.25
  const w = width / 2
  a.box(masonry(body), 0, height / 2 - 1, -1.7, width, height + 2, 12.4)
  a.box(sheet(0x393246), 0, -1.54, 2.7, width + 0.54, 3.54, 11.7)
  a.box(lamp(0x69335e), 0, 0.211, 6.61, width, 0.05, 3.56)
  a.box(lamp(0xa6c8fe), 0, 0.252, 8.448, width, 0.046, 0.069)
  a.box(ink, 0, height - 0.32, -1.68, width + 0.68, 0.72, 13.07)
  a.box(neon, 0, height - 0.31, 4.89, width + 0.59, 0.085, 0.15)
  a.box(sheet(body), w * 0.25, height + 0.87, 0, width * 0.59, 1.89, 6)
  for (const q of sides) {
    a.cyl(0x535f84, q * 1.022, height + 2.34, 1.355, 0.489, 1.2, 0.46)
    a.cyl(ink, q * 1.022, height + 2.952, 1.355, 0.417, 0.027)
    a.box(sheet(0x697096), q * (w - 0.147), height / 2, 4.591, 0.23, height, 0.289)
  }
  for (let floor = 0; floor < count; floor++) {
    const y = 6.55 + floor * 3.1
    for (let j = -2; j <= 2; j++) {
      const x = (j * width) / 5.38
      const color = rand() < 0.48 ? 0x1e1d40 : rand() < 0.38 ? 0xff9f74 : 0x9bcbff
      a.box(ink, x, y, 4.526, width * 0.156, 2.389, 0.16)
      a.box(lamp(color), x, y, 4.615, width * 0.136, 2.114, 0.105)
      a.box(ink, x + 0.191, y, 4.695, 0.084, 2.207, 0.065)
      if (rand() < 0.48) a.box(lamp(0x251d3e), x, y + 0.42, 4.682, width * 0.142, 0.68, 0.069)
    }
    if (floor % 2 === 0 && i % 3 !== 0) {
      a.box(0x595879, 0, y - 1.26, 5.02, width, 0.176, 1.8)
      for (const h of [0.0, 0.41]) a.box(h === 0 ? neon : ink, 0, y - 0.4 - h, 5.842, width, 0.07, 0.07)
      for (let j = -5; j <= 5; j++) a.box(ink, j * width * 0.098, y - 0.786, 5.842, 0.046, 0.826, 0.07)
    }
  }
  // Lit interiors sit behind the pavement. Door frames, menu boards,
  // display shelves and individual lanterns are readable from the road.
  a.box(lamp(i % 2 ? 0xff924e : 0x5782b4), 0, 1.958, 4.625, width - 0.69, 3.644, 0.225)
  for (let j = -3; j <= 3; j++) a.box(ink, (j * width) / 6.56, 1.96, 4.936, 0.143, 3.8, 0.312)
  a.box(ink, 0, 2.565, 4.88, width, 0.099, 0.321)
  a.box(ink, 0, 0.784, 5.421, width, 1.07, 1.22)
  a.box(sheet(body), 0, 1.325, 5.481, width + 0.15, 0.102, 1.36)
  a.box(neon, 0, 0.531, 6.055, width - 0.321, 0.082, 0.065)
  for (let j = 0; j < 11; j++) {
    const x = (j / 10 - 0.52) * (width - 2)
    a.cyl(rand() < 0.42 ? 0xf9e4b7 : 0x323457, x, 1.504, 5.73, 0.108, 0.29, 0.137, 8)
  }
  a.box(ink, 0, 4.405, 5.063, width - 0.45, 1.846, 0.746)
  sites.panel(root, ad, 0, 4.396, 5.459, width - 0.61, 1.665)
  a.box(neon, 0, 3.484, 5.535, width, 0.095, 0.15)
  // Retractable canvas awning with a scalloped edge.
  for (let j = 0; j < 14; j++) {
    const x = ((j - 6.5) * width) / 14,
      c = j % 2 ? lamp(0xf2d6d5) : neon
    a.box(c, x, 3.306, 6.17, width / 14, 0.093, 1.873, 0, 0, 0.28)
    a.box(c, x, 2.921, 7.049, width / 14, 0.335, 0.106)
  }
  for (let j = -2; j <= 2; j++) {
    const x = j * width * 0.184
    a.rod(ink, [x, 2.816, 7.051], [x, 2.387, 7.051], 0.02)
    a.sphere(warm, x, 2.227, 7.051, 0.218, 0.314, 0.204)
    for (const h of [1.971, 2.484]) a.cyl(ink, x, h, 7.05, 0.136, 0.096, 0.136, 8)
  }
  if (i % 4 === 0) {
    fishSign(sites, root, -side * (w - 1), 7.728, 7.308, light, side * 0.903)
  } else if (i % 3 === 0) {
    const x = side * (w - 0.986)
    a.box(ink, x, 8, 7.186, 1.22, 5.34, 0.4)
    for (let j = 0; j < 4; j++) a.box(neon, x, 6.028 + j * 1.263, 7.427, 0.742, 0.884, 0.164, 0, 0, 0.3)
  } else if (i % 4 === 1) {
    const x = side * (w - 1.189)
    const fan = part('turbine', root, x, 7.51, 6.125, 1.01)
    sites.animate(root, (t) => {
      fan.rotation.z = t * (3.25 + side)
    })
  }
  a.finish()
  sites.flare(root, light, 0, 4.101, 5.914, width * 1.418, 6.119, 0, 0.31)
}

function marketGate(sites, d) {
  const root = sites.at(d, 0, 0, 19, 288)
  const a = sites.build(root)
  for (const s of sides) {
    const x = s * 10.79
    a.cyl(masonry(0x41385e), x, 0.6, 0, 1.05, 2.4, 0.781)
    a.cyl(0xa12734, x, 5.36, 0, 0.517, 8.448, 0.421, 12)
    for (const y of [2.26, 4.818, 6.31, 7.978]) {
      a.cyl(ink, x, y, 0, 0.64, 0.34, 0.64)
      a.cyl(warm, x, y + 0.04, 0, 0.668, 0.096, 0.668)
    }
    for (const j of [0.544, 0.922]) a.beam(0xcf2e3c, [x, 4.968, j], [s * 7.859, 7.083, j], 0.352)
    for (let j = 0; j < 4; j++) {
      const tx = s * (5.381 + j * 1.382)
      a.rod(ink, [tx, 6.986, 1.15], [tx, 6.027, 1.15], 0.033)
      a.sphere(lamp(j % 2 ? rose : amber), tx, 5.953, 1.15, 0.452, 0.617, 0.453)
      for (const y of [5.408, 6.505]) a.cyl(ink, tx, y, 1.15, 0.228, 0.156, 0.228, 12)
    }
  }
  a.box(0x951937, 0, 7.2, 0, 24.5, 0.586, 1.918)
  a.box(warm, 0, 6.956, 1.001, 23.865, 0.101, 0.117)
  a.box(0xcd4243, 0, 8.38, 0, 24.5, 1.699, 1.21)
  for (let j = -15; j <= 15; j++) a.box(amber, j * 0.782, 8.413, 0.655, 0.082, 1.682, 0.279)
  for (let j = -8; j <= 8; j++) {
    const x = j * 1.445,
      h = 9.481 + Math.pow(Math.abs(j) / 8, 4) * 1.684
    for (const s of sides) {
      a.box(sheet(0x314472), x, h, s * 0.936, 1.603, 0.22, 2.474, 0, 0.643 * (j / 8) ** 3, s * 0.39)
      a.box(lamp(0xff5843), x, h - 0.446, s * 2.048, 1.604, 0.163, 0.125, 0, 0.643 * (j / 8) ** 3)
    }
    a.box(0xa5412c, x, h + 0.471, 0, 1.612, 0.264, 0.216, 0, 0.643 * (j / 8) ** 3)
  }
  a.box(ink, 0, 8.089, 1.326, 10.19, 2.906, 0.54)
  sites.panel(root, 8, 0, 8.09, 1.624, 10.03, 2.768)
  sites.flare(root, rose, 0, 8.04, 1.71, 17.0, 6.56)
  a.finish()
}

function lanterns(sites, d, phase) {
  const root = sites.at(d, 0, 0, 0, 181)
  const a = sites.build(root)
  const cord = (x) => [x, 6.23 + 0.019 * x * x + 0.15 * Math.sin(x * 1.247 + phase), 0]
  for (let i = -7; i <= 7; i++) {
    const x = i * 1.662,
      p = cord(x)
    a.rod(ink, p, cord(x + 1.662), 0.025, 5)
    if (i === -7 || i === 7) continue
    a.rod(ink, p, [x, p[1] - 0.46, 0], 0.024, 5)
    a.sphere(
      lamp([0xffdb94, 0xff427f, 0xff6a44][(i + phase + 7) % 3]),
      x,
      p[1] - 0.546,
      0,
      0.243,
      0.342,
      0.245,
    )
    for (const h of [0.261, 0.844]) a.cyl(0x6a3545, x, p[1] - h, 0, 0.155, 0.095, 0.154, 8)
    a.box(lamp(0xde364d), x, p[1] - 1.013, 0, 0.067, 0.265, 0.071)
  }
  a.finish(false)
}

export function bazaar(sites) {
  const left = [64, 98, 114, 131, 148, 165, 182, 199, 216, 233, 251, 268, 285]
  const right = [64, 98, 115, 132, 149, 166, 183, 200, 217, 234, 251, 268, 285, 302]
  for (const s of sides) {
    const row = s < 0 ? left : right
    row.forEach((d, i) => hotel(sites, d, s, i + (s < 0 ? 0 : 15), (i * 5 + (s < 0 ? 2 : 0)) % 8))
  }
  marketGate(sites, 107)
  for (const [i, d] of [138, 157, 174, 197, 225, 249, 277].entries()) lanterns(sites, d, i)
}

export function monorail(sites) {
  const crossing = sites.at(83, 0, 0.21, 18, 363)
  const deck = sites.build(crossing)
  for (const s of sides) {
    for (const dx of [14.2, 32, 55, 78]) {
      const x = dx * s
      deck.box(sheet(0x282548), x, 4.57, 0, 2.14, 13, 3.492)
      deck.box(lamp(0xa63cff), x, 4.88, 1.85, 0.108, 10.577, 0.14)
      for (const side of sides)
        deck.beam(0x43365a, [x, 7.591, 0], [x, 11.917, side * 3.246], 0.953, 1.755)
    }
    deck.box(0x33244b, 0, 12.033, 2.43 * s, 198, 1.176, 0.298)
    deck.box(lamp(blue), 0, 11.932, 2.59 * s, 198, 0.148, 0.096)
    deck.box(lamp(0x8795f3), 0, 11.148, s * 1.631, 198, 0.113, 0.087)
  }
  deck.box(sheet(0x272540), 0, 11.683, 0, 198, 0.907, 4.831)
  for (let j = -25; j <= 25; j++) deck.box(0x514571, j * 3.7, 11.21, 0, 0.443, 0.345, 4.972)
  deck.finish()
  const a = sites.build(crossing, 0, 14.093, 0)
  for (let j = -2; j <= 2; j++) {
    const x = j * 12.23
    a.box(sheet(0x405278), x, 0, 0, 11.893, 2.936, 3.68)
    a.box(0xc0cdef, x, -1.019, 0, 11.94, 0.729, 3.852)
    a.box(0x212139, x, 1.494, 0, 12.11, 0.245, 3.237)
    a.box(ink, x, 0, 0, 12.25, 2.268, 3.226)
    a.box(sheet(0x7584ad), x, 1.77, 0, 4, 0.531, 2.32)
    for (const s of sides) {
      a.box(lamp(0x40f3ff), x, -0.905, s * 1.961, 11.796, 0.143, 0.091)
      a.box(lamp(0xff47ad), x, 1.042, s * 1.88, 11.796, 0.152, 0.108)
      for (let k = -4; k <= 4; k++) {
        a.box(ink, x + k * 1.266, 0.164, s * 1.849, 1.223, 1.471, 0.121)
        a.box(
          lamp(k % 3 === 0 ? 0xb7eaff : 0x46c9ff),
          x + k * 1.266,
          0.254,
          s * 1.916,
          1.024,
          1.201,
          0.055,
        )
      }
    }
  }
  for (const s of sides) {
    a.sphere(0xa3bad6, s * 30.12, -0.346, 0, 2.828, 1.192, 1.862)
    a.sphere(0x232442, s * 30.109, 0.276, 0, 2.275, 1.057, 1.702)
    a.box(lamp(0xffffcc), s * 32.58, -0.498, 0, 0.167, 0.185, 1.91)
  }
  const cars = a.finish()
  sites.animate(crossing, (t) => {
    cars.position.x = ((t * 18.5 + 94) % 246) - 123
  })
}
