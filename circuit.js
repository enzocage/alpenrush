import * as T from 'three'
import { groupAt, PI, TAU, lamp, sheet } from './architecture.js'
import { random, mesh, paint } from './world.js'
import { part } from './forge.js'

const carbon = 0x1e1d38,
  truss = 0x616d94,
  teal = 0x3dffe9,
  red = 0xff4c78,
  lime = 0xe6fc4a
const porcelain = lamp(0xfff3cf)
const halves = [-1, 1]
const jacket = new T.CylinderGeometry(0.235, 0.176, 0.66, 6, 1, true)
const head = new T.IcosahedronGeometry(1)
const hat = new T.CylinderGeometry(0.111, 0.162, 0.126, 6, 1, true)

function flagCloth(sites) {
  const map = paint(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#19233e'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#e5ff51'
    for (let j = 0; j < 4; j++) for (let i = j % 2; i < 8; i += 2) ctx.fillRect(i * 64, j * 64, 64, 64)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 9, h)
  })
  const geom = new T.PlaneGeometry(3.55, 1.79, 18, 4)
  geom.translate(1.775, 0, 0)
  const mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
  const phase = { value: 0 }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wind = phase
    shader.vertexShader =
      'uniform float wind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float v=uv.x*9.45+uv.y*.75-wind*4.3;
    transformed.z += uv.x*(.47*sin(v)+.15*sin(1.9*v+wind));
    transformed.y += uv.x*(.16*cos(v+1.)-.21);
    transformed.x -= uv.x*(.16+.1*sin(v*.46));
   `,
      )
  }
  sites.animate(sites.scene, (t) => (phase.value = t))
  return (parent, x, y, z, ry) => {
    mesh(parent, geom, mat, x, y, z).rotation.y = ry
  }
}

// A small section of stadium terraces follows the outside of each bend.
// Visitors and seats share the grandstand vertex buffer. Camera flashes
// are short, deterministic bursts, also when the replay runs backwards.
function stand(sites, cloth, d, i, side) {
  const rand = random(6510 + d)
  const root = sites.at(d, side * 17.6, (-side * PI) / 2, 13, 203)
  const a = sites.build(root),
    color = [teal, red, lime][i % 3],
    accent = lamp(color)
  a.box(sheet(carbon), 0, -0.4, 0, 19.5, 6.15, 12.4)
  a.box(truss, 0, 1.55, 6.25, 19.55, 2.4, 0.28)
  for (const dir of halves) {
    sites.panel(
      root,
      [14, 15, 12, 13][(i + (dir === 1 ? 1 : 0)) % 4],
      4.79 * dir,
      1.59,
      6.415,
      9.34,
      2.13,
    )
    const x = dir * 9.31
    a.box(sheet(truss), x, 6.15, -5.24, 0.45, 12.7, 0.58)
    a.beam(carbon, [x, 6.61, -4.99], [x, 11.6, 4.53], 0.31, 0.26)
    a.beam(accent, [x, 6.8, -4.9], [x, 11.72, 4.53], 0.099)
    a.rod(truss, [x, 2.67, 6], [x, 8.09, -5.26], 0.093)
    a.rod(accent, [x, 3.54, 6], [x, 8.96, -5.26], 0.067)
  }
  a.box(accent, 0, 2.81, 6.26, 19.46, 0.133, 0.18)
  a.box(accent, 0, 0.368, 6.26, 19.46, 0.089, 0.2)
  a.box(sheet(0x424366), 0, 11.43, 0.2, 19.86, 0.42, 12.33, 0, 0, -0.089)
  a.box(carbon, 0, 11.95, 6.34, 19.99, 0.842, 0.61)
  a.box(accent, 0, 12.27, 6.71, 19.9, 0.127, 0.097)
  for (let j = -4; j <= 4; j++) {
    a.box(porcelain, j * 2.15, 11.72, 6.66, 1.42, 0.264, 0.14)
    a.box(0x616c8e, j * 2.15, 11.19, 0.25, 0.13, 0.28, 12.31, 0, 0, -0.089)
  }
  sites.flare(root, color, 0, 11.84, 6.91, 23.2, 3.9)
  const shirts = [
    0x6697cc,
    0xf65951,
    0xc45c85,
    color,
    0x29335d,
    0xf58d49,
    0x5b77be,
    0xa7528b,
    0x46d1b3,
    0xe5e6fb,
  ]
  const flesh = [0xffcd95, 0xb87e64, 0xd18d66, 0x8e573f, 0xeb927b]
  const choice = (xs) => xs[Math.floor(rand() * xs.length)]
  const lights = []
  for (let row = 0; row < 8; row++) {
    const h = 2.86 + row * 0.61,
      z = 5.28 - row * 1.35
    a.box(0x373454, 0, h - 0.51, z, 18.86, 0.99, 1.4)
    a.box(0xb1888d, 0, h + 0.1, z - 0.18, 17.4, 0.21, 0.56)
    a.box(accent, 0, h - 0.08, z + 0.735, 1.03, 0.095, 0.044)
    for (let col = -11; col <= 11; col++) {
      if (col === 0 || rand() < 0.145) continue
      const x = col * 0.735 + Math.sign(col) * 0.31 + rand() * 0.16
      const y = h + 0.4 + rand() * 0.27
      const tee = choice(shirts),
        face = choice(flesh)
      a.add(jacket, tee, x, y, z, 1.18, 1, 0.76, rand() * 0.6 - 0.3)
      a.add(head, face, x, y + 0.5, z + 0.074, 0.16, 0.22, 0.187)
      a.add(hat, rand() > 0.15 ? 0x271e36 : color, x, y + 0.635, z + 0.047, 1, 1, 1.16)
      if (rand() < 0.21) {
        const dir = rand() > 0.5 ? 1 : -1
        a.beam(tee, [x + 0.162 * dir, y + 0.178, z], [x + 0.33 * dir, y + 0.615, z + 0.09], 0.146)
        a.beam(
          accent,
          [x + 0.33 * dir, y + 0.59, z + 0.09],
          [x + 0.413 * dir, y + 1.01, z + 0.15],
          0.069,
        )
      } else if (lights.length < 2 && rand() < 0.06) {
        lights.push(sites.flare(root, 0xe8ffff, x, y + 0.5, z + 0.37, 2.7, 2.7, 0, 1))
      }
    }
  }
  a.rod(truss, [-6.6, 11.51, 3.5], [-6.6, 16.55, 3.5], 0.083)
  cloth(root, -6.6, 15.46, 3.5, i * 0.17 - 0.53)
  a.finish(false)
  sites.animate(root, (t) => {
    for (let k = 0; k < lights.length; k++) lights[k].visible = (t + i * 0.967 + k * 2.19) % 4.4 < 0.09
  })
}

function aerostat(sites) {
  const anchor = sites.at(2072, -8, 0, 15, 350)
  const hull = groupAt(anchor, 0, 24, 0, 0.26)
  const a = sites.build(hull)
  const ribs = [
    [-21, 0.39],
    [-17, 2.77],
    [-11, 4.59],
    [-5, 5.51],
    [0, 5.88],
    [6, 5.82],
    [12, 4.98],
    [16, 3.8],
    [18.6, 2.08],
    [19.25, 0.25],
  ]
  const p = ([x, r], k) => [x, r * Math.sin((k * TAU) / 24), r * Math.cos((k * TAU) / 24)]
  for (let j = 1; j < ribs.length; j++) {
    const start = ribs[j - 1],
      end = ribs[j]
    for (let k = 0; k < 24; k++) {
      const band = k % 12
      const c =
        band === 2 || band === 9
          ? lamp(teal)
          : band === 3 || band === 8
            ? 0x2a3050
            : band > 3 && band < 8
              ? 0x7d8ca1
              : 0x15132b
      a.face(c, p(start, k), p(end, k), p(end, k + 1), p(start, k + 1))
      if (k % 2 === 0) a.beam(0x505675, p(start, k), p(end, k), 0.079)
    }
  }
  for (const s of halves) {
    const u = s === 1 ? 0 : PI
    sites.panel(hull, 14, 1.3, 0, 5.969 * s, 16.75, 4.18, u)
    a.box(carbon, 1.3, 0, 5.65 * s, 17.1, 4.5, 0.57)
    a.box(lamp(lime), 1.3, 2.22, 5.965 * s, 17, 0.087, 0.123)
    a.face(0xef395b, [-10, 0, s * 3], [-21, 0, s * 8], [-22, 0, s * 0.17], [-12, 0, 0])
    a.face(0xef395b, [-10, s * 3, 0], [-21, s * 8, 0], [-22, s * 0.17, 0], [-12, 0, 0])
    a.beam(lamp(0xff9880), [-10, 0, s * 3], [-21, 0, s * 8], 0.135)
    a.beam(lamp(0xff9880), [-10, s * 3, 0], [-21, s * 8, 0], 0.135)
    a.beam(truss, [-1, -6.8, s * 1], [-1, -6.15, s * 5.2], 0.54)
    a.box(0x316682, 1, -6.39, s * 1.287, 7.77, 1.13, 0.418)
    for (let j = -2; j < 5; j++)
      a.box(lamp(j % 3 === 0 ? 0xc1eeff : 0x4abde8), j, -6.47, s * 1.51, 0.737, 0.69, 0.096)
  }
  a.sphere(carbon, 1, -6.65, 0, 4.79, 1.573, 1.73)
  a.box(lamp(teal), 1, -7.76, 0, 5.41, 0.138, 2.194)
  a.sphere(lamp(red), 3, -8.19, 0, 0.29)
  a.finish(false)
  const fans = halves.map((s) => part('turbine', hull, -1, -6.15, s * 5.2, 1.68))
  sites.animate(anchor, (t) => {
    hull.position.set(13 * Math.sin(0.157 * t), 23 + 1.68 * Math.sin(0.34 * t), 6 * Math.sin(0.084 * t))
    hull.rotation.set(
      0.059 * Math.cos(0.26 * t),
      0.245 + 0.25 * Math.sin(0.076 * t),
      0.064 * Math.sin(0.31 * t),
    )
    for (const [i, fan] of fans.entries()) fan.rotation.set(0, PI * 0.5, (i ? 1 : -1) * t * 6.43, 'YXZ')
  })
}

function slalom(sites, d, side, i) {
  const root = sites.at(d, side * 10.88, -side * 0.86, 4.7, 185)
  const a = sites.build(root),
    color = side < 0 ? teal : red
  a.cyl(truss, 0, 2.98, 0, 0.164, 7.2, 0.138, 8)
  a.box(sheet(carbon), 0, 3.42, 0, 3.94, 3.83, 0.412)
  for (const dir of halves) {
    a.box(lamp(0xfff0d7), 0, 3.42 + dir * 1.836, 0.213, 3.876, 0.082, 0.08)
    for (let j = -1; j <= 1; j++) {
      const x = j * 1.15
      a.beam(
        lamp(color),
        [x + side * 0.514, 3.42 + dir * 1.497, 0.327],
        [x - side * 0.47, 3.42, 0.327],
        0.298,
        0.122,
      )
    }
  }
  a.finish(false)
  const flash = sites.flare(root, color, 0, 3.42, 0.51, 5, 4.78)
  sites.animate(root, (t) => {
    flash.visible = Math.sin(6.25 * t - i * 1.02) > 0.185
  })
}

export function circuit(sites) {
  const cloth = flagCloth(sites)
  for (let i = 0; i < 9; i++) stand(sites, cloth, 1937 + i * 21.35, i, -1)
  for (let i = 0; i < 4; i++) stand(sites, cloth, 1974 + i * 25.55, i + 1, 1)
  aerostat(sites)
  for (let i = 0; i < 8; i++) slalom(sites, 2128 + i * 12.38, -1, i)
  for (let i = 0; i < 7; i++) slalom(sites, 2259 + i * 12.16, 1, i)
}
