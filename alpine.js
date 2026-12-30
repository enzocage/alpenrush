import * as T from 'three'
import { mesh, paint, random } from './world.js'
import { PI, TAU, groupAt, lamp, timber, tile, masonry, sheet, railLimits } from './architecture.js'
import { ridge, water } from './terrain.js'

const walnut = timber(0x613525),
  cream = 0xffe6b6,
  glass = 0x33536c,
  slate = 0x364251
const fir = 0x154e45
const bloom = new T.IcosahedronGeometry(1, 0)
function chalet(sites, root, index) {
  const rand = random(324 + index * 1597)
  const plaster = [0xffe8cb, 0xffdb94, 0xeee7d8, 0xf2ba84, 0xfaf1d5][index % 5]
  const shutters = [fir, 0x733125, 0x31798b, 0x9b2327, 0x44583e][index % 5]
  const timberTone = [0xa06037, 0x713925, 0xce8550, 0x8c4c28][index % 4]
  const roof = tile([0x6a4846, 0x943522, 0x50576a, 0xb6422a][index % 4])
  const width = 10.4 + rand() * 2.9,
    depth = 8 + rand() * 1.5
  const w = width / 2,
    d = depth / 2
  const floors = index % 4 === 0 ? 3 : 2,
    y = 3.1 * floors + 0.55
  const a = sites.build(root),
    trim = sites.build(root)
  const gable = 2.7 + rand() * 2.1
  const pine = timber(timberTone)
  a.box(masonry(0x887065), 0, 0.41, 0, width + 0.44, 1.1, depth + 0.44)
  a.box(plaster, 0, 2.1, 0, width, 3.8, depth)
  a.box(index % 3 === 0 ? plaster : pine, 0, (y + 3.46) / 2, 0, width + 0.16, y - 3.46, depth + 0.16)
  a.box(walnut, 0, 3.31, 0, width + 0.32, 0.37, depth + 0.34)
  for (const s of [-1, 1]) {
    a.face(pine, [-w, y, s * d], [w, y, s * d], [0, y + gable, s * d])
    const roofWidth = w + 1.23,
      r = roofWidth / w
    a.box(
      roof,
      (s * roofWidth) / 2,
      y + gable * (1 - r / 2),
      0,
      Math.hypot(w, gable) * r,
      0.38,
      depth + 2.55,
      0,
      -s * Math.atan2(gable, w),
    )
    a.box(walnut, s * roofWidth, y + gable * (1 - r), 0, 0.25, 0.46, depth + 2.66)
    for (const z of [-d - 1.24, d + 1.24])
      a.beam(cream, [0, y + gable, z], [s * roofWidth, y + gable * (1 - r), z], 0.34, 0.16)
    a.box(walnut, s * (w + 0.07), y / 2, 0, 0.29, y, 0.49)
    for (let i = 0; i < 5; i++) {
      const n = (i + 0.45) / 5
      a.box(walnut, s * w * n, y + (gable * (1 - n)) / 2, d + 0.14, 0.12, gable * (1 - n), 0.17)
    }
  }
  a.box(slate, 0, y + gable + 0.2, 0, 0.46, 0.31, depth + 2.68)
  const chim = width * (rand() - 0.5) * 0.51
  a.box(masonry(0xa3705b), chim, y + gable - 0.47, -1.34, 0.87, 3.6, 0.89)
  a.box(cream, chim, y + gable + 1.3, -1.34, 1.08, 0.25, 1.09)
  a.cyl(slate, chim, y + gable + 1.67, -1.34, 0.31, 0.52, 0.33, 10)

  function windowAt(x, mid, z, front) {
    const ang = front ? 0 : (Math.sign(x) * PI) / 2
    const sx = front ? 1 : 0,
      sz = front ? 0 : -Math.sign(x)
    const panel = (c, u, v, away, b, h, t) =>
      trim.box(c, x + u * sx - away * sz, mid + v, z + u * sz + away * sx, b, h, t, ang)
    panel(0x462d26, 0, 0, 0.065, 1.63, 1.91, 0.24)
    panel(rand() < 0.15 ? lamp(0xffcd86) : glass, 0, 0, 0.201, 1.31, 1.58, 0.075)
    panel(cream, 0, 0, 0.254, 0.067, 1.65, 0.095)
    panel(cream, 0, 0.21, 0.252, 1.35, 0.067, 0.095)
    panel(cream, 0, -0.96, 0.28, 1.92, 0.17, 0.52)
    for (const s of [-1, 1]) {
      panel(shutters, s * 1.12, 0, 0.11, 0.52, 1.79, 0.154)
      panel(0x273333, s * 1.12, -0.57, 0.196, 0.53, 0.077, 0.055)
      panel(0x273333, s * 1.12, 0.57, 0.196, 0.53, 0.077, 0.055)
    }
  }
  for (const s of [-1, 1]) {
    a.box(walnut, s * (w - 0.12), y / 2, d, 0.32, y, 0.43)
    for (let level = 0; level < floors; level++)
      for (const z of [-d * 0.52, d * 0.52]) windowAt(s * (w + 0.05), 2.02 + level * 3.1, z, false)
  }
  const petals = [0xc92236, 0xf84241, 0xffb03d, 0xff6a86]
  for (let level = 0; level < floors; level++) {
    const mid = level * 3.1 + 2.02
    for (const c of [-1, 0, 1]) {
      if (level || c) windowAt(c * width * 0.306, mid, d + 0.058, true)
    }
    if (!level) continue
    a.box(walnut, 0, mid - 1.29, d + 0.7, width + 0.43, 0.29, 1.51)
    a.box(0x4c241a, 0, mid - 0.32, d + 1.42, width + 0.5, 0.18, 0.18)
    for (let j = 0; j <= 32; j++) {
      const x = (j / 32 - 0.5) * width
      trim.box(j % 3 ? timberTone : walnut, x, mid - 0.82, d + 1.42, 0.19, 0.94, 0.13)
      if (j % 4 === 0) trim.beam(walnut, [x, mid - 1.35, d + 1.33], [x, mid - 2.27, d], 0.16, 0.15)
    }
    for (const u of [-0.305, 0, 0.305]) {
      const x = u * width
      trim.box(0x5e2c20, x, mid - 0.6, d + 1.68, 2.3, 0.32, 0.44)
      trim.box(0x366428, x, mid - 0.37, d + 1.71, 2.18, 0.28, 0.42)
      for (let j = 0; j < 23; j++) {
        const px = x + (rand() - 0.5) * 2.1
        trim.add(
          bloom,
          j % 5 ? petals[(index + (j % 2)) % 4] : 0x427b24,
          px,
          mid - 0.38 + rand() * 0.35,
          d + 1.72 + rand() * 0.32,
          0.118,
          0.15,
          0.13,
          rand(),
          rand(),
        )
      }
    }
  }
  a.box(0x442d25, 0, 1.48, d + 0.11, 2.09, 2.94, 0.23)
  a.box(pine, 0, 1.39, d + 0.24, 1.64, 2.76, 0.11)
  a.box(glass, 0, 1.88, d + 0.32, 1.19, 0.96, 0.08)
  a.box(0xa09078, 0, 0.17, d + 0.64, 2.6, 0.41, 1.52)
  a.box(walnut, 0, y + 0.34, d + 0.06, 1.18, 1.44, 0.36)
  a.box(glass, 0, y + 0.48, d + 0.29, 0.87, 1.05, 0.17)
  if (index % 2) {
    for (let i = 0; i < 10; i++)
      a.box(i % 2 ? plaster : shutters, (i - 4.5) * 0.74, 2.99, d + 0.87, 0.74, 0.16, 1.74, 0, 0, 0.19)
  }
  a.finish()
  trim.finish(false)
  const anchor = root.position
  sites.animate(root, (_, pos) => {
    trim.group.visible = pos.distanceToSquared(anchor) < 155 * 155
  })
  sites.shadow(root, width, depth, y + 1)
}

function steeple(sites, group) {
  const tower = sites.build(group)
  const stone = masonry(0xdac6a0),
    roof = tile(0x386961)
  tower.box(stone, 0, 8.52, 0, 7.8, 17.4, 7.8)
  tower.box(cream, 0, 18.75, 0, 7.34, 7, 7.34)
  for (const y of [2.4, 10.3, 15.7, 21.8, 22.58]) tower.box(0xddbc83, 0, y, 0, 8.26, 0.46, 8.26)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      tower.box(cream, 3.79 * x, 8.6, 3.79 * z, 0.98, 17.2, 0.98)
      tower.cyl(0x3c5143, 3.62 * x, 24.5, 3.62 * z, 0.78, 3.6, 0, 8)
      tower.sphere(0xc8933e, x * 3.62, 26.39, z * 3.62, 0.21)
    }
  const dome = [
    [5.64, 22.8],
    [5.04, 23.44],
    [3.58, 24.22],
    [2.52, 25.9],
    [2.31, 26.9],
    [2.94, 28.8],
    [2.69, 30.1],
    [2.08, 30.83],
    [1.23, 31.48],
    [0.35, 34.4],
    [0.05, 35.35],
  ]
  tower.add(
    new T.LatheGeometry(
      dome.map((p) => new T.Vector2(...p)),
      16,
    ),
    roof,
  )
  for (let i = 0; i < 12; i++) {
    const t = (i * TAU) / 12
    const at = ([r, h]) => [Math.sin(t) * r, h, Math.cos(t) * r]
    for (let j = 1; j < dome.length; j++) tower.rod(0x537a68, at(dome[j - 1]), at(dome[j]), 0.089, 5)
  }
  tower.sphere(0xffc763, 0, 35, 0, 0.69)
  tower.cyl(0xc48735, 0, 36.2, 0, 0.14, 3.5)
  tower.box(0xc48735, 0, 36.8, 0, 2.25, 0.25, 0.25)
  tower.box(0xffe7be, 0, 4.52, -12, 12, 9.2, 19)
  tower.box(stone, 0, 0.79, -12, 12.37, 1.8, 19.37)
  tower.box(0xe4b481, 0, 8.8, -12, 12.5, 0.51, 19.45)
  for (const s of [-1, 1]) {
    tower.box(roof, s * 3.25, 11.3, -12, 8.4, 0.51, 20.2, 0, -s * 0.61)
    tower.face(cream, [-6, 9, -12 + s * 9.5], [6, 9, -12 + s * 9.5], [0, 13.61, -12 + s * 9.5])
    for (let i = 0; i < 5; i++) {
      const z = -3.9 - i * 4.15
      tower.box(stone, s * 6.05, 4.31, z, 0.93, 8.67, 0.66)
      tower.box(cream, s * 6.05, 7.97, z, 1.18, 0.44, 1.01)
      if (i === 4) continue
      for (const [x, r, c] of [
        [6.05, 1.19, 0xa67d51],
        [6.23, 0.94, 0x243b51],
      ]) {
        tower.box(c, s * x, 4.33, z - 2.09, 0.24, 3.98, r * 2)
        tower.cyl(c, s * x, 6.32, z - 2.09, r, 0.21, r, 20, PI / 2)
      }
      tower.box(cream, s * 6.38, 4.72, z - 2.09, 0.14, 4.99, 0.1)
      for (const y of [2.26, 4.29, 6.34]) tower.box(cream, s * 6.38, y, z - 2.09, 0.14, 0.12, 2.18)
    }
    for (const z of [-3.9, -20.3]) tower.box(stone, s * 4.56, 4.28, z, 0.71, 8.63, 2.8)
  }
  tower.box(walnut, 0, 1.89, -21.6, 3.6, 4.03, 0.47)
  tower.cyl(walnut, 0, 3.74, -21.6, 1.8, 0.47, 1.8, 22, 0, PI / 2)
  tower.cyl(0x24414b, 0, 7.61, -21.64, 1.31, 0.41, 1.31, 23, 0, PI / 2)
  tower.finish()
  const face = new T.MeshBasicMaterial({
    map: paint(512, 512, (ctx, w, h) => {
      ctx.translate(w / 2, h / 2)
      for (const [color, r] of [
        ['#43362b', 256],
        ['#ffcc6b', 245],
        ['#222435', 232],
        ['#fbe8af', 173],
      ]) {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, TAU)
        ctx.fill()
      }
      ctx.lineCap = 'round'
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = i % 5 ? '#cfa94f' : '#fff3a7'
        ctx.fillRect(-4, -222, i % 5 ? 7 : 13, i % 5 ? 19 : 39)
        ctx.rotate(TAU / 60)
      }
      ctx.lineWidth = 21
      ctx.strokeStyle = '#282539'
      ctx.beginPath()
      ctx.moveTo(-92, -48)
      ctx.lineTo(0, 0)
      ctx.lineTo(89, -122)
      ctx.stroke()
    }),
  })
  const dial = new T.CircleGeometry(2.42, 48)
  for (let s = 0; s < 4; s++) {
    const side = groupAt(group, 0, 0, 0, (s * PI) / 2)
    mesh(side, dial, face, 0, 12.88, 3.98)
    const windows = sites.build(side)
    for (const x of [-1.35, 1.35]) {
      windows.box(0x392d37, x, 18.12, 3.69, 1.47, 3.38, 0.26)
      windows.cyl(0x392d37, x, 19.81, 3.69, 0.738, 0.24, 0.738, 16, 0, PI / 2)
      for (let j = 0; j < 7; j++) windows.box(0x664335, x, 16.79 + j * 0.405, 3.83, 1.45, 0.17, 0.16)
    }
    windows.finish()
  }
  sites.shadow(group, 8, 8, 24)
  sites.shadow(group, 12, 19, 10, 0, -12)
}

function village(sites) {
  // The valley turns east just after the market. Place the clock tower on
  // the outside line so it stays in sight through the approach.
  steeple(sites, sites.at(167, -27, -0.55, 24, 396))
  let num = 0
  for (const [start, count, side] of [
    [56, 5, -1],
    [78, 6, 1],
    [202, 7, -1],
    [225, 6, 1],
    [1889, 5, -1],
    [1914, 3, 1],
  ]) {
    for (let i = 0; i < count; i++) {
      const dist = start + i * 20.8
      const root = sites.at(
        dist,
        side * (16.9 + Math.sin(num * 23) * 1.1),
        (-side * PI) / 2 + 0.065 * Math.cos(i),
        12.8,
      )
      chalet(sites, root, num++)
    }
  }
  for (const d of [112, 134, 237, 259, 281, 1900, 1922]) {
    const root = sites.at(d)
    const flags = sites.build(root)
    const coord = (u) => [u, 6.37 + 0.016 * u * u, 0]
    for (const side of [-1, 1]) flags.cyl(walnut, side * 10.15, 4.2, 0, 0.12, 8.5)
    for (let i = 0; i < 28; i++) {
      const u = (i - 14) * 0.72
      flags.beam(0x3b4050, coord(u), coord(u + 0.72), 0.04)
      flags.face(
        lamp([0xf9f2d5, 0xe52337, 0x5fcdd3, 0xffb627][i % 4]),
        coord(u + 0.055),
        coord(u + 0.66),
        [u + 0.38, coord(u + 0.37)[1] - 0.77, 0.2],
      )
    }
    flags.finish()
  }
}

export function alpine(sites) {
  village(sites)
  viaduct(sites)
  cableway(sites)
  coveredBridge(sites)
  castle(sites)
  valley(sites)
  lakeshore(sites)
}

// Seven real openings. The voussoirs follow the ellipse on both faces,
// and the soffit joins them so the vault is visible from underneath.
function viaduct(sites) {
  const root = sites.at(456, 0, -0.115, 28, 410)
  const a = sites.build(root),
    base = masonry(0xb7a088),
    edge = masonry(0xd0b698)
  const gap = 28,
    radius = 11.86,
    height = 18,
    spring = 5.1,
    rise = 10.62,
    width = 4.2
  for (let i = -3; i <= 3; i++) {
    const x = i * gap
    const arch = (angle, add, s) => [
      x + Math.cos(angle) * (radius + add),
      spring + Math.sin(angle) * (rise + add),
      s,
    ]
    const n = 28
    for (let j = 0; j < n; j++) {
      const lo = (j * PI) / n,
        hi = ((j + 1) * PI) / n
      for (const s of [-1, 1]) {
        const v = width * s
        const l = arch(lo, 0, v),
          h = arch(hi, 0, v)
        a.face(base, l, h, [h[0], height, v], [l[0], height, v])
        const trim = j % 3 === 0 ? 0xc2a287 : j % 3 === 1 ? 0xdbc0a0 : 0xc9ac8a
        const step = j === 13 || j === 14 ? 1.52 : 1.04
        a.face(
          trim,
          arch(lo + 0.002, 0, v + s * 0.05),
          arch(hi - 0.002, 0, v + s * 0.05),
          arch(hi - 0.002, step, v + s * 0.05),
          arch(lo + 0.002, step, v + s * 0.05),
        )
      }
      a.face(
        masonry(0x887563),
        arch(lo, 0, -width),
        arch(hi, 0, -width),
        arch(hi, 0, width),
        arch(lo, 0, width),
      )
    }
    for (const s of [-1, 1])
      a.box(
        base,
        x + (s * (gap / 2 + radius)) / 2,
        (height - 0.15) / 2,
        0,
        gap / 2 - radius,
        height + 0.15,
        width * 2,
      )
  }
  for (let j = -4; j < 4; j++) {
    const x = (j + 0.5) * gap
    a.box(edge, x, 1.12, 0, 5.64, 2.4, 9.79)
    a.box(edge, x, 4.87, 0, 4.75, 0.71, 9.42)
    a.box(masonry(0x9b8168), x, 11.73, 0, 2.92, 12.95, 9.02)
    a.box(edge, x, 15.81, 0, 3.54, 0.48, 9.33)
    const p = root.localToWorld(new T.Vector3(x, 0, 0))
    sites.reserve(p.x, p.z, 10)
    sites.shadow(root, 4.19, 8.52, 18, x)
  }
  a.box(base, 0, 18.3, 0, 197.5, 0.9, 9.76)
  a.box(masonry(0x645955), 0, 18.86, 0, 197.5, 0.34, 9.05)
  sites.shadow(root, 196, 9.56, 19.1, 0, 0, 15.76)
  for (const s of [-1, 1]) {
    ridge(sites, root, s * 143, 0, 0, 81, s < 0 ? 54 : 69, 59, 48 + s, undefined, 0.31)
    a.box(base, s * 96, 14, 0, 13, 28, 15.2)
    a.box(edge, s * 95, 27.7, 0, 14, 1.3, 16)
    a.box(0x282735, s * 89.4, 22, 0, 0.53, 6.85, 7.63)
    a.cyl(0x282735, s * 89.4, 23.05, 0, 3.8, 0.51, 3.8, 24, PI / 2)
    a.box(0x594b44, 0, 19, s * 1.1, 197, 0.21, 0.18)
    a.box(0x453531, 0, 19.79, s * 4.29, 197, 0.105, 0.08)
    a.box(0x61524d, 0, 19.45, s * 4.29, 197, 0.09, 0.08)
    for (let j = -49; j <= 49; j++) a.box(0x483e38, j * 2, 19.34, s * 4.29, 0.095, 1.05, 0.095)
  }
  for (let i = -3; i <= 3; i++) {
    const x = 28 * i + 2
    a.cyl(0x464140, x, 22.26, -3.69, 0.13, 6.6, 0.089, 8)
    a.beam(0x454451, [x, 25.15, -3.69], [x, 25.15, 0.85], 0.14)
    a.beam(0x454451, [x, 23.49, -3.69], [x, 25.15, -1.55], 0.088)
  }
  a.box(0x493e32, 0, 25.08, 0, 196, 0.057, 0.063)
  a.finish()
  const train = sites.build(root),
    body = 0xc41c28,
    window = 0x20344a
  for (let c = -2; c <= 2; c++) {
    const x = c * 14.75
    train.box(slate, x, 0.66, 0, 14.61, 0.62, 3.24)
    train.box(body, x, 2.59, 0, 14.26, 3.43, 3.81)
    train.box(cream, x, 3.99, 0, 14.39, 0.49, 3.88)
    train.box(sheet(0x47494d), x, 4.26, 0, 13.97, 0.34, 3.25)
    train.box(0x73787b, x, 4.58, 0, 6.1, 0.38, 2.85)
    for (const side of [-1, 1]) {
      train.box(cream, x, 1.69, side * 1.93, 14.24, 0.22, 0.11)
      for (let j = -3; j <= 3; j++) {
        train.box(0xf5edce, x + 1.79 * j, 2.94, side * 1.93, 1.62, 1.61, 0.12)
        train.box(window, x + 1.79 * j, 2.94, side * 2, 1.46, 1.43, 0.12)
        train.box(0x567085, x + 1.79 * j, 3.42, side * 2.08, 1.4, 0.15, 0.06)
      }
      for (const j of [-5.62, -4.24, 4.24, 5.62])
        train.cyl(0x26202a, x + j, 0.57, side * 1.16, 0.52, 0.33, 0.52, 10, 0, PI / 2)
    }
  }
  for (const s of [-1, 1]) {
    train.box(window, s * 36.7, 2.88, 0, 0.28, 1.47, 3.63)
    for (const z of [-1.25, 1.25]) train.box(lamp(0xffcd68), s * 36.72, 1.53, z, 0.34, 0.47, 0.44)
    const x = s * 19
    train.beam(slate, [x, 4.28, 0], [x + 1.48, 5.11, 0], 0.18)
    train.beam(slate, [x + 1.48, 5.11, 0], [x, 5.97, 0], 0.18)
    train.box(slate, x, 5.97, 0, 0.27, 0.11, 2.02)
  }
  const express = train.finish(false)
  railLimits(root, express, 89.41)
  express.position.y = 19.16
  sites.animate(root, (t) => {
    express.position.x = ((t * 18.6 + 7) % 310) - 155
  })
}

function cableway(sites) {
  const root = sites.at(808, 0, 0.39, 29, 400)
  const steel = 0x465b63,
    white = 0xf3edcf,
    painted = 0xb93023
  const towers = [
    [-56, 8.35],
    [-19.8, 14.4],
    [24, 18.55],
    [66, 28.75],
    [104, 32.7],
  ]
  const beam = sites.build(root)
  const height = (x) => {
    let n = 1
    while (n < towers.length - 1 && towers[n][0] < x) n++
    const [xa, ha] = towers[n - 1],
      [xb, hb] = towers[n]
    const t = (x - xa) / (xb - xa)
    return ha + (hb - ha) * t - 4 * t * (1 - t) * 1.47
  }
  for (const [x, y] of towers) {
    const p = root.localToWorld(new T.Vector3(x, 0, 0))
    sites.reserve(p.x, p.z, Math.abs(x) > 46 ? 13 : 7)
    if (x === -56 || x === 104) {
      const base = y - 8.5
      if (x > 0) ridge(sites, root, x, 0, 0, 48, base, 44, 74, undefined, 0.31)
      beam.box(masonry(0xa6a39d), x, base + 1.23, 0, 13, 2.85, 17)
      beam.box(steel, x, base + 9.48, 0, 15, 2.57, 16)
      beam.box(painted, x, base + 8.74, 0, 15.46, 0.86, 16.58)
      for (const s of [-1, 1]) {
        beam.box(tile(0x60676b), x, base + 11.31, s * 4.68, 16, 0.53, 10.05, 0, 0, s * 0.18)
        beam.box(sheet(white), x, base + 5.73, s * 7.7, 15, 6.34, 0.27)
        beam.box(glass, x, base + 6.34, s * 7.92, 13.43, 2.57, 0.14)
        for (let i = -3; i <= 3; i++) beam.box(steel, x + i * 2, base + 6.34, s * 8, 0.14, 2.63, 0.19)
      }
      continue
    }
    beam.cyl(masonry(0xa29d85), x, 1.22, 0, 1.69, 2.76, 1.41, 12)
    beam.cyl(steel, x, y * 0.5, 0, 0.95, y - 0.9, 0.43, 16)
    beam.box(slate, x, y - 0.8, 0, 0.65, 0.59, 10.2)
    for (const s of [-1, 1]) {
      beam.beam(steel, [x, y - 3.68, 0], [x, y - 0.78, 4 * s], 0.32, 0.37)
      beam.box(white, x, y - 0.41, s * 3.86, 3.98, 0.33, 0.79)
      for (let j = -2; j <= 2; j++)
        beam.cyl(0x293133, x + j * 0.71, y - 0.17, s * 3.86, 0.31, 0.54, 0.31, 12, 0, PI / 2)
      beam.box(0x76848c, x + s * 0.25, y * 0.5, 1.05, 0.072, y, 0.067)
    }
    for (let i = 1; i < y - 0.85; i += 0.42) beam.box(0x7e898c, x, i, 1.05, 0.57, 0.055, 0.061)
    sites.shadow(root, 1.24, 1.51, y, x)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 110; j++) {
      const left = -56 + (j * 160) / 110,
        right = left + 160 / 110
      beam.rod(0x292934, [left, height(left), s * 3.86], [right, height(right), s * 3.86], 0.06, 5)
    }
  }
  beam.finish()
  const cabins = []
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1
    const a = sites.build(root)
    const color = i % 4 < 2 ? 0xd6271f : 0xfeba21
    a.box(steel, 0, -0.08, 0, 1.64, 0.29, 0.47)
    a.beam(steel, [-0.39, 0, 0], [-0.2, -1.7, -s * 0.54], 0.195)
    a.beam(steel, [-0.2, -1.7, -s * 0.54], [0.38, -1.83, 0], 0.17)
    a.box(0x3c4042, 0, -1.94, 0, 3.86, 0.28, 2.84)
    a.box(white, 0, -2.14, 0, 3.71, 0.19, 2.76)
    a.box(0x245067, 0, -3.04, 0, 3.45, 1.84, 2.6)
    a.box(color, 0, -4.41, 0, 3.81, 1.27, 2.86)
    a.box(0x373841, 0, -5.11, 0, 3.49, 0.18, 2.54)
    a.box(white, 0, -4.16, 0, 3.85, 0.13, 2.91)
    for (const j of [-1, 1]) {
      for (const k of [-1, 1]) {
        a.box(slate, j * 1.72, -3.01, k * 1.34, 0.15, 1.94, 0.15)
        a.box(slate, j * 0.58, -3.01, k * 1.34, 0.1, 1.94, 0.082)
      }
      a.box(0x598294, 0, -2.57, j * 1.308, 3.32, 0.16, 0.03)
      a.box(slate, j * 1.73, -3.01, 0, 0.11, 1.92, 0.1)
      a.box(cream, 0, -4.52, j * 1.459, 0.76, 0.14, 0.037)
      a.box(cream, 0, -4.52, j * 1.459, 0.14, 0.76, 0.037)
    }
    cabins.push(a.finish(false))
  }
  sites.animate(root, (t) => {
    for (const [i, c] of cabins.entries()) {
      const s = i % 2 ? 1 : -1
      const x = -56 + ((38 + Math.floor(i / 2) * 40 + s * t * 6.92 + 8000) % 160)
      c.position.set(x, height(x), s * 3.86)
      c.rotation.x = Math.sin(i + 1.74 * t) * 0.045
      c.rotation.z = Math.sin(i + t * 2.35) * 0.028
    }
  })
}

function coveredBridge(sites) {
  const skin = sites.build(sites.scene)
  const oak = timber(0x91542b),
    joist = timber(0x553320),
    roof = tile(0x75463b)
  let last
  for (let i = 0; i < 14; i++) {
    const d = 1084 + i * 8
    const base = sites.at(d, 0, 0, 14.4)
    const p = (x, y) => base.localToWorld(new T.Vector3(x, y, 0)).toArray()
    for (const s of [-1, 1]) {
      const x = s * 10.56
      skin.beam(joist, p(x, 0), p(x, 9.43), 0.91)
      skin.beam(oak, p(x, 3.8), p(s * 6.37, 8.52), 0.62, 0.49)
      skin.beam(oak, p(x, 8.84), p(0, 12.41), 0.75)
      skin.beam(0xb8a886, p(x, -0.25), p(x, 1.67), 1.49)
      skin.beam(slate, p(x, 1.41), p(x, 1.67), 1.62)
      if (!last) continue
      skin.beam(joist, last(x, 8.55), p(x, 8.55), 0.71)
      skin.beam(oak, last(x, 1.08), p(x, 1.08), 0.61)
      for (const y of [2.4, 6.6]) skin.beam(joist, last(x, y), p(x, 9 - y), 0.32)
      for (let j = 0; j < 4; j++)
        skin.beam(oak, last(x, 1.88 + j * 0.49), p(x, 1.88 + j * 0.49), 0.41, 0.2)
      skin.face(roof, last(0, 12.59), last(s * 11.87, 8.68), p(s * 11.87, 8.68), p(0, 12.59))
      skin.beam(joist, last(s * 11.87, 8.68), p(s * 11.87, 8.68), 0.52)
      skin.beam(joist, last(s * 5, 10.8), p(s * 5, 10.8), 0.49)
      if (i % 2 === 0) skin.beam(lamp(0xffcc75), p(s * 4.11, 8.02), p(s * 5.39, 8.02), 0.17, 0.23)
    }
    skin.beam(joist, p(-10.68, 8.42), p(10.68, 8.42), 0.72)
    skin.beam(oak, p(0, 8.41), p(0, 12.43), 0.45)
    if (i === 0 || i === 13) {
      for (const s of [-1, 1]) skin.face(oak, p(0, 12.3), p(0, 8.72), p(s * 10.7, 8.72))
    }
    sites.shadow(base, 21, 0.73, 8.7, 0, 0, 8.14)
    if (i) sites.shadow(base, 22, 8.83, 11, 0, 4, 8.5)
    last = p
  }
  skin.finish()
}

function castle(sites) {
  const root = sites.at(1726, -51, 0.32, 37, 404)
  ridge(sites, root, 0, 0, 0, 40, 13.2, 38, 31, undefined, 0.62)
  const a = sites.build(root, 0, 11.86, 0)
  const limestone = masonry(0xe9daba),
    lead = tile(0x37536b),
    shadow = 0x263449
  function tower(x, z, r, h, high) {
    a.cyl(limestone, x, h / 2, z, r, h, r * 0.95, 24)
    a.cyl(0xa19587, x, h - 1.6, z, r, 1.58, r * 1.14, 24)
    a.cyl(limestone, x, h + 0.19, z, r * 1.14, 2.4, r * 1.14, 24)
    a.cyl(lead, x, h + 1.79, z, r * 1.41, 1.13, r * 1.24, 24)
    a.cyl(lead, x, h + 2.32 + r * 1.64, z, r * 1.24, r * 3.28, 0.14, 24)
    for (let i = 0; i < 12; i++) {
      const t = (i * TAU) / 12
      const pt = (k) => [x + Math.sin(t) * k, z + Math.cos(t) * k]
      const [u, v] = pt(r * 1.13)
      a.box(shadow, u, h + 0.5, v, 0.49, 1.22, 0.25, t)
      if (i % 2 === 0) {
        const [u2, v2] = pt(r * 0.973)
        for (let j = 4; j < h - 3; j += 4.5) a.box(shadow, u2, j, v2, 0.5, 1.87, 0.31, t)
      }
    }
    const tip = h + 2.32 + r * 3.28
    a.sphere(0xffc257, x, tip, z, 0.41)
    if (high) {
      a.cyl(0xd79c4f, x, tip + 2, z, 0.085, 5)
      const banner = sites.build(root, x, tip + 15.97, z)
      for (let i = 0; i < 8; i++) {
        const point = (k, y) => [k * 0.653, y + 0.31 * Math.cos(k * 0.7), 0.67 * Math.sin(k * 1.02)]
        banner.face(
          lamp(i < 2 ? 0xf9d350 : 0xc42432),
          point(i, 0),
          point(i, -2.36),
          point(i + 1, -2.36),
          point(i + 1, 0),
        )
      }
      const flag = banner.finish(false)
      sites.animate(root, (t) => {
        flag.rotation.y = 0.27 * Math.sin(t * 3 + x) + 0.085 * Math.sin(6.7 * t + z)
      })
    }
  }
  for (const s of [-1, 1]) {
    tower(s * 13.8, 10.4, 3.5, s > 0 ? 14.1 : 18, true)
    tower(s * 13.8, -10.4, 3.35, 20, false)
    a.box(limestone, s * 13.8, 4.52, 0, 1.7, 11, 20.8)
    a.box(limestone, 0, 4.52, s * 10.4, 27.64, 11, 1.7)
    for (let j = -5; j <= 5; j++) {
      a.box(limestone, j * 2.15, 10.43, s * 10.4, 1.17, 1.07, 1.9)
      if (Math.abs(j) < 5) a.box(limestone, s * 13.8, 10.43, j * 2.15, 1.9, 1.07, 1.17)
    }
    a.box(lead, s * 4.2, 23.1, -0.54, 10.87, 0.64, 16, 0, -s * 0.67)
    for (let i = -3; i <= 3; i++)
      for (let j = 0; j < 2; j++)
        a.box(shadow, 2.13 * i, 12.3 + j * 4.26, s * 7.32 - 0.54, 0.89, 2.24, 0.31)
  }
  tower(-6, -4.88, 4.1, 29, true)
  tower(8.42, 3.91, 2.3, 25.58, false)
  a.box(limestone, 0, 10.19, -0.54, 16.9, 20.6, 14.63)
  for (const s of [-1, 1])
    a.face(
      limestone,
      [-8.37, 20.49, -0.54 + s * 7.32],
      [8.37, 20.49, -0.54 + s * 7.32],
      [0, 26.86, -0.54 + s * 7.32],
    )
  a.box(walnut, 0, 1.76, 11.31, 5.1, 6.72, 0.29)
  a.cyl(walnut, 0, 5.1, 11.31, 2.55, 0.29, 2.55, 24, 0, PI / 2)
  a.finish()
  sites.shadow(root, 26, 21, 31)
}

function valley(sites) {
  const rand = random(361)
  for (const [d, side, h] of [
    [591, -1, 24],
    [648, -1, 16],
    [887, 1, 25],
    [944, 1, 39],
    [1020, 1, 29],
    [1084, 1, 25],
    [1144, 1, 22],
    [1402, -1, 19],
    [1434, -1, 26],
    [1548, 1, 16],
    [1640, -1, 14],
    [1811, -1, 20],
    [2042, 1, 19],
  ]) {
    const res = sites.at(d, side * 46, 0, 22)
    ridge(sites, res, 0, 0, 0, 29, h, 42, d, undefined, 0.22)
    for (let j = 0; j < 3; j++)
      ridge(
        sites,
        res,
        -side * (19 + rand() * 5.6),
        -0.77,
        rand() * 35 - 17,
        4.48 + rand() * 4,
        5 + rand() * 10,
        11,
        j + d,
      )
  }
}

function lakeshore(sites) {
  const root = sites.at(1280)
  water(sites, root, -68, -0.021, 0, 58, 116, 0x08747d, 0x56bce0)
  for (const z of [-75, -42, 0, 42, 75]) {
    const p = root.localToWorld(new T.Vector3(-65, 0, z))
    sites.reserve(p.x, p.z, 64)
  }
  const pier = sites.build(root)
  for (let i = 0; i < 36; i++)
    pier.box(i % 2 ? 0xa8815e : 0x805945, -11 - i * 0.51, 0.43, 0, 0.49, 0.21, 4.35)
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const x = -11 - i * 2.89
      pier.cyl(walnut, x, 0.52, s * 2.15, 0.22, 1.84, 0.18, 8)
      pier.cyl(cream, x, 1.26, s * 2.15, 0.19, 0.39, 0.2, 8)
    }
  pier.finish()
  for (const [x, z, c, angle] of [
    [-25, 5, 0xc22328, 0.25],
    [-49, 29, 0x1370b2, -0.54],
    [-34, -52, 0xff9204, 1.21],
  ]) {
    const boat = sites.build(root, x, 0.39, z, angle)
    boat.sphere(0xfffbde, 0, 0.12, 0, 1.86, 0.97, 5.63)
    boat.sphere(0x30516b, 0, 0.93, 0, 1.14, 0.47, 3.8)
    boat.sphere(cream, 0, 1.24, 0, 0.88, 0.26, 2.77)
    boat.cyl(slate, 0, 7.53, 0, 0.096, 14.62, 0.052, 9)
    for (const s of [-1, 1]) {
      const at = (t) => [0, 14.02 - 11.98 * t, s * (0.16 + 4.4 * t)]
      const onMast = (t) => [0, 14.02 - 11.98 * t, s * 0.153]
      for (let j = 0; j < 7; j++) {
        const f = j / 7,
          k = (j + 1) / 7
        boat.face(j === 1 || j === 5 ? c : 0xfffceb, at(f), at(k), onMast(k), onMast(f))
      }
      boat.rod(slate, [0, 14.71, 0], [0, 0.87, s * 5.25], 0.039, 6)
    }
    const hull = boat.finish(false)
    sites.animate(root, (t) => {
      hull.rotation.z = 0.049 * Math.sin(1.6 * t + x)
      hull.rotation.x = 0.021 * Math.cos(0.92 * t + z)
      hull.position.y = 0.4 + 0.12 * Math.sin(1.83 * t + x)
    })
  }
}
