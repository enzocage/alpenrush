import * as T from 'three'
import { mesh, box, paint } from './world.js'
import {
  lit,
  unlit,
  rubber,
  trim,
  black,
  alloy,
  white,
  coating,
  grille,
  shadow,
  shell,
  rounded,
  path,
  combine,
  glow,
} from './car.js'

const pi = Math.PI,
  turn = pi * 2,
  yAxis = new T.Vector3(0, 1, 0)
const nickel = lit(0xa6a7af, 0xe7eeff),
  iron = lit(0x302d36),
  dark = lit(0x1a1c24)
const plates = new Map()
const numbers = new Map()

function idPlate(spec) {
  if (!plates.has(spec.id)) {
    const map = paint(512, 128, (ctx, w, h) => {
      ctx.fillStyle = spec.id % 2 ? '#f2eddb' : '#ffc847'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#15377f'
      ctx.fillRect(0, 0, 52, h)
      ctx.fillStyle = 'white'
      ctx.font = 'bold 34px sans-serif'
      ctx.fillText('A', 13, 102)
      ctx.fillStyle = '#121521'
      ctx.font = '900 94px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(
        spec.id === 2 ? 'V8 1000' : 'BLD ' + String(spec.id + 1).padStart(3, '0'),
        w / 2 + 24,
        99,
        w * 0.85,
      )
      ctx.strokeStyle = '#322e26'
      ctx.lineWidth = 7
      ctx.strokeRect(1, 1, w - 2, h - 2)
    })
    plates.set(spec.id, new T.MeshBasicMaterial({ map, side: T.DoubleSide }))
  }
  return plates.get(spec.id)
}

function wheel(parent, spec, mat, s, z, detail) {
  const { id, radius: r, track, spokes } = spec
  const rear = z > 0
  const dirt = id === 5 || id === 10
  const h =
    id === 2
      ? rear
        ? 0.198
        : 0.167
      : dirt
        ? 0.19
        : id === 3
          ? rear
            ? 0.19
            : 0.157
          : rear
            ? 0.156
            : 0.139
  const root = new T.Group()
  root.position.set(s * track, r, z)
  parent.add(root)
  const n = detail ? 44 : 22
  const lip = dirt ? 0.55 : id === 4 ? 0.62 : id === 3 ? 0.61 : 0.75
  const radius = r * lip
  const disk = (m, x, rad, width) => {
    mesh(root, new T.CylinderGeometry(rad, rad, width, n), m, x * s, 0, 0).rotation.z = pi / 2
  }
  const hoop = (m, x, rad, thickness) => {
    mesh(root, new T.TorusGeometry(rad, thickness, detail ? 5 : 3, n), m, x * s, 0, 0).rotation.y =
      pi / 2
  }
  // A revolved tyre profile rounds the shoulder without capping the rim.
  const profile = [
    [lip * 0.9, -0.92],
    [0.91, -1],
    [0.985, -0.8],
    [1, -0.61],
    [1, 0.61],
    [0.983, 0.88],
    [0.924, 1],
    [lip, 1.02],
    [lip * 0.9, 0.92],
    [lip * 0.9, -0.92],
  ]
  const rubberBody = new T.LatheGeometry(
    profile.map(([u, v]) => new T.Vector2(r * u, h * v)),
    n,
  )
  mesh(root, rubberBody, rubber).rotation.z = pi / 2
  disk(dark, 0, radius, 0.98 * h * 2)
  disk(alloy, h * 0.78, radius * 0.814, h * 0.44)
  disk(iron, h * 1.006, radius * 0.726, 0.011)
  hoop(mat.rim, h * 1.023, radius * 0.949, 0.012)
  if (detail) {
    for (const offset of [-0.54, -0.16, 0.16, 0.54]) hoop(black, h * offset, r, 0.0048)
    hoop(id === 3 ? mat.accent : trim, h * 0.995, r * 0.872, id === 3 ? 0.014 : 0.006)
    // Drilled disc visible between the rim spokes.
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * turn
      box(
        root,
        black,
        0.012,
        0.013,
        0.013,
        h * 1.014 * s,
        Math.sin(a) * radius * 0.776,
        Math.cos(a) * radius * 0.776,
      )
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * turn
      box(root, nickel, 0.019, 0.016, 0.018, (h + 0.027) * s, Math.sin(a) * 0.044, Math.cos(a) * 0.044)
    }
  }
  if (id === 7 || id === 11) {
    disk(mat.rim, h + 0.005, radius * 0.833, 0.026)
    for (let i = 0; i < (id === 11 ? 7 : 4); i++) {
      const a = (i / (id === 11 ? 7 : 4)) * turn
      box(
        root,
        dark,
        0.015,
        0.082,
        id === 11 ? 0.047 : 0.121,
        s * (h + 0.021),
        Math.cos(a) * radius * 0.595,
        Math.sin(a) * radius * 0.595,
      ).rotation.x = a + (id === 11 ? 0.63 : 0)
    }
    hoop(id === 11 ? mat.neon : trim, h + 0.017, 0.087, 0.009)
  } else {
    for (let i = 0; i < spokes; i++) {
      const width = id === 4 ? 0.012 : id === 2 ? 0.039 : spokes >= 9 ? 0.033 : 0.048
      const split = [1, 2, 6, 9].includes(id)
      for (const delta of split ? [-0.078, 0.078] : [0]) {
        const a = (i * turn) / spokes + delta
        box(
          root,
          mat.rim,
          0.033,
          radius * 0.83,
          width,
          (h + 0.003) * s,
          Math.cos(a) * radius * 0.563,
          Math.sin(a) * radius * 0.563,
        ).rotation.x = a + delta * 0.94 + (id === 4 ? 0.19 : 0)
      }
    }
  }
  disk(mat.rim, h + 0.019, 0.062, 0.032)
  disk(id === 3 ? mat.accent : dark, h + 0.039, 0.037, 0.014)
  if (dirt) {
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * turn
      for (const j of detail ? [-1, 1] : [0]) {
        const angle = a + 0.034 * j
        box(
          root,
          rubber,
          h * (j ? 1.12 : 2.08),
          0.035,
          0.059,
          j * h * 0.538,
          r * 0.984 * Math.cos(angle),
          r * 0.984 * Math.sin(angle),
        ).rotation.set(angle, 0.24 * j, 0, 'XYZ')
      }
    }
  }
  combine(root)
  return root
}

// A builder owns the sprung body. Tyres stay on the ground while that body
// pitches under braking, rolls in a bend, or heaves during rocket thrust.
export class Coachwork {
  constructor(scene, spec, map, detail) {
    this.spec = spec
    this.detail = detail
    this.group = new T.Group()
    this.group.name = spec.name
    scene.add(this.group)
    this.body = new T.Group()
    this.group.add(this.body)
    this.mat = {
      paint: coating(spec.paint, map, spec.id === 2 ? 0.135 : 0.07),
      glass: coating(0x071323, map, 0.36),
      accent: lit(spec.accent),
      rim: lit(spec.alloy, 0xc3cade),
      led: unlit(0xff1332),
      core: unlit(0xff8a78),
      neon: unlit(spec.accent),
      nickel,
      alloy,
      iron,
      dark,
      white,
      black,
      trim,
      rubber,
    }
    this.halo = new T.MeshBasicMaterial({
      map: glow,
      transparent: true,
      blending: T.AdditiveBlending,
      color: 0xff162b,
      depthWrite: false,
      opacity: 0.48,
    })
    const floor = mesh(
      this.group,
      new T.PlaneGeometry(spec.track * 3.86, spec.tail * 2.83),
      shadow,
      0,
      0.033,
      0,
    )
    floor.rotation.x = -pi / 2
  }
  panel(m, x, y, z, w, h, d, r = 0, rx = 0, ry = 0, rz = 0) {
    const obj =
      r && this.detail ? rounded(this.body, m, w, h, d, x, y, z, r) : box(this.body, m, w, h, d, x, y, z)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    return obj
  }
  oval(m, x, y, z, w, h, d) {
    const o = mesh(
      this.body,
      new T.SphereGeometry(1, this.detail ? 32 : 16, this.detail ? 16 : 8),
      m,
      x,
      y,
      z,
    )
    o.scale.set(w, h, d)
    return o
  }
  rod(m, r, a, b) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b)
    const v = end.clone().sub(start)
    const mid = start.lerp(end, 0.5)
    const o = mesh(
      this.body,
      new T.CylinderGeometry(r, r, v.length(), this.detail ? 12 : 6),
      m,
      mid.x,
      mid.y,
      mid.z,
    )
    o.quaternion.setFromUnitVectors(yAxis, v.normalize())
    return o
  }
  tube(m, r, ...coords) {
    return path(this.body, m, r, ...coords)
  }
  disk(m, x, y, z, r, d = 0.022, rx = pi / 2, rz = 0, n = this.detail ? 28 : 12) {
    const o = mesh(this.body, new T.CylinderGeometry(r, r, d, n), m, x, y, z)
    o.rotation.set(rx, 0, rz)
    return o
  }
  ring(m, x, y, z, r, thickness, n = this.detail ? 26 : 14) {
    return mesh(this.body, new T.TorusGeometry(r, thickness, this.detail ? 7 : 4, n), m, x, y, z)
  }
  loft(m, sections) {
    return shell(this.body, m, sections)
  }
  arch(x, z, r, material, rim = 0.026) {
    const s = Math.sign(x)
    const lip = new T.TorusGeometry(r + 0.047, rim, 6, this.detail ? 32 : 15, pi + 0.9)
    const obj = mesh(this.body, lip, material, x, r, z)
    obj.rotation.set(0, (s * pi) / 2, -0.45, 'YXZ')
  }
  // Body stations carry Z, half-width, shoulder height and optionally
  // floor height, belt height and deck width. Sample extra cross sections
  // at the wheel wells to cut an arc out of the side of the panel.
  hull(rows, sideTrim = false) {
    const { front, rear, radius: r } = this.spec
    const toSection = ([z, w, y, base = 0.143, belt = y - 0.162, slope = 0.79]) => [
      z,
      w,
      base,
      belt,
      y,
      slope,
    ]
    const profile = rows.map(toSection)
    const slices = profile.map((s) => s[0])
    for (const z of [-front, rear]) {
      const n = this.detail ? 14 : 7
      for (let j = 0; j <= n; j++) {
        const d = z + (r + 0.039) * Math.cos((j * pi) / n)
        if (d > profile[0][0] && d < profile.at(-1)[0] && !slices.some((p) => Math.abs(p - d) < 0.007))
          slices.push(d)
      }
    }
    const sections = slices
      .sort((a, b) => a - b)
      .map((z) => {
        const i = Math.max(
          1,
          profile.findIndex((p) => p[0] >= z),
        )
        const a = profile[i - 1],
          b = profile[i]
        const k = (z - a[0]) / (b[0] - a[0])
        const row = b.map((v, j) => T.MathUtils.lerp(a[j], v, k))
        const distance = Math.min(Math.abs(z + front), Math.abs(z - rear))
        if (distance <= r + 0.03901) {
          const edge = r + Math.sqrt(Math.max(0, (r + 0.039) ** 2 - distance ** 2))
          row[2] = Math.max(row[2], edge - 0.033)
          row[3] = Math.max(row[3], edge + 0.051)
          row[4] = Math.max(row[4], row[3] + 0.042)
        }
        return row
      })
    this.loft(this.mat.paint, sections)
    for (const side of [-1, 1])
      for (const z of [-front, rear]) {
        const x = sections.reduce((w, s) => (Math.abs(s[0] - z) < r ? Math.max(w, s[1]) : w), 0)
        this.arch(
          side * (x - 0.013),
          z,
          r,
          sideTrim ? this.mat.trim : this.mat.paint,
          sideTrim ? 0.048 : 0.031,
        )
      }
  }
  cabin(rows, roof = true) {
    const { glass, paint, trim } = this.mat
    this.loft(glass, rows)
    for (const s of [-1, 1]) {
      const spine = rows.map(([z, w, b, y, top, k]) => [s * w * k, top - 0.013, z])
      this.tube(paint, 0.035, ...spine)
      this.tube(trim, 0.021, ...rows.map(([z, w, b, y]) => [s * (w + 0.014), y - 0.006, z]))
      if (roof) {
        const roofLine = rows
          .slice(1, -1)
          .map(([z, w, b, y, top, k]) => [
            z,
            w * k + 0.002,
            top - 0.058,
            top - 0.022,
            top + 0.018,
            0.891,
          ])
        if (s === 1) this.loft(paint, roofLine)
      }
    }
  }
  wing(y, z, w, h = 0.32, accent = false, post = 0.625) {
    const { accent: color, trim, paint } = this.mat
    for (const s of [-1, 1]) {
      this.panel(trim, s * post, y - h / 2, z - 0.05, 0.057, h + 0.05, 0.143, 0, -0.21)
      this.panel(accent ? color : paint, (s * w) / 2, y + 0.015, z, 0.042, 0.21, 0.417, 0.016, 0.08)
    }
    this.panel(trim, 0, y, z, w, 0.071, 0.306, 0.022, 0.091)
    this.panel(accent ? color : paint, 0, y + 0.031, z + 0.15, w, 0.047, 0.049)
  }
  mirrors(x, y, z, mat = this.mat.paint) {
    for (const s of [-1, 1]) {
      this.rod(this.mat.trim, 0.024, [s * (x - 0.21), y - 0.094, z - 0.026], [s * x, y, z])
      this.panel(mat, s * x, y, z, 0.228, 0.119, 0.172, 0.051, 0, -s * 0.23)
      this.panel(this.mat.alloy, s * x, y, z + 0.077, 0.154, 0.068, 0.035, 0.01, 0, -s * 0.23)
    }
  }
  plate(y, z, width = 0.472) {
    this.panel(trim, 0, y, z, width + 0.046, width * 0.287, 0.03, 0.008)
    mesh(this.body, new T.PlaneGeometry(width, width * 0.25), idPlate(this.spec), 0, y, z + 0.017)
  }
  number(side, x, y, z, width) {
    const id = this.spec.id
    if (!numbers.has(id)) {
      const map = paint(256, 224, (ctx, w, h) => {
        ctx.fillStyle = '#fffcf0'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#141b29'
        ctx.fillRect(0, 0, w, 43)
        ctx.fillStyle = '#e3ff35'
        ctx.font = 'italic 900 29px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('ALPENRUSH', 128, 32, 220)
        ctx.fillStyle = '#161c29'
        ctx.font = 'italic 900 178px sans-serif'
        ctx.fillText(String(id + 1).padStart(2, '0'), 120, 198, 219)
      })
      numbers.set(id, new T.MeshBasicMaterial({ map }))
    }
    const obj = mesh(
      this.body,
      new T.PlaneGeometry(width, width * 0.875),
      numbers.get(id),
      side * x,
      y,
      z,
    )
    obj.rotation.y = (side * pi) / 2
  }
  grille(x, y, z, w, h, front = false) {
    const p = mesh(this.body, new T.PlaneGeometry(w, h), grille, x, y, z)
    if (front) p.rotation.y = pi
    return p
  }
  aura(x, y, z, width = 1.03) {
    mesh(this.group, new T.PlaneGeometry(width, width * 0.412), this.halo, x, y, z)
  }
  brake(x, y, z, r) {
    this.disk(trim, x, y, z, r + 0.023)
    this.disk(this.mat.led, x, y, z + 0.023, r)
    this.disk(black, x, y, z + 0.043, r * 0.67)
    this.ring(this.mat.core, x, y, z + 0.051, r * 0.785, 0.006)
    this.aura(x, y, z + 0.08, r * 5)
  }
  pipes(radius = 0.082, count = 1) {
    const { pipeX, pipeY, tail } = this.spec
    for (const s of [-1, 1])
      for (let i = 0; i < count; i++) {
        const x = s * (pipeX + (i - (count - 1) * 0.5) * radius * 2.25)
        this.disk(nickel, x, pipeY, tail - 0.087, radius, 0.186)
        this.disk(black, x, pipeY, tail + 0.012, radius * 0.79, 0.025)
        if (this.detail) this.ring(iron, x, pipeY, tail + 0.022, radius * 0.921, 0.008)
      }
  }
  diffuser(y, z, w = 1.88, count = 7) {
    this.panel(trim, 0, y, z - 0.085, w, 0.125, 0.36, 0.038)
    for (let i = 0; i < count; i++)
      this.panel(black, (i / (count - 1) - 0.5) * w * 0.77, y - 0.031, z, 0.035, 0.168, 0.34, 0, -0.29)
  }
  finish() {
    const { group, body, mat, halo, spec, detail } = this
    const wheels = []
    for (const s of [-1, 1])
      for (const z of [-spec.front, spec.rear]) wheels.push(wheel(group, spec, mat, s, z, detail))
    combine(body)
    return {
      group,
      chassis: body,
      wheels,
      enamel: mat.paint,
      lamp: mat.led,
      spec,
      mat,
      update(d, brake, steer = 0, roll = 0, pitch = 0) {
        for (const wheel of wheels) {
          wheel.rotation.set(-d / spec.radius, wheel.position.z < 0 ? -steer * 0.24 : 0, 0, 'YXZ')
        }
        body.rotation.z = roll
        body.rotation.x = pitch
        mat.led.color.setHex(brake ? 0xff4034 : 0xff0632)
        mat.core.color.setHex(brake ? 0xffe6c6 : 0xff8b79)
        halo.opacity = brake ? 0.98 : 0.46
      },
    }
  }
}
