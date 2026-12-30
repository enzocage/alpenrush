import * as T from 'three'
import { random } from './world.js'
import { frame } from './track.js'
import { PI, TAU } from './architecture.js'
import { butte } from './geology.js'
const aged = 0xf1c889,
  ivory = 0xffe6b3,
  ochre = 0xc49161,
  socket = 0x5f3224
const { sin, cos } = Math
const halves = [-1, 1]

// A tapered tube with an oval cross section. Parallel transport along a
// Catmull-Rom spine avoids flips between almost-collinear control points.
export function sweep(a, color, path, steps = 17, n = 8) {
  const curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const axis = curve.computeFrenetFrames(steps, false)
  const v = new T.Vector3(),
    centre = new T.Vector3(),
    xyz = [],
    faces = [],
    uv = []
  for (let j = 0; j <= steps; j++) {
    const k = (j / steps) * (path.length - 1)
    const start = Math.min(Math.floor(k), path.length - 2)
    const s = k - start
    const x0 = path[start][3],
      x1 = path[start + 1][3]
    const w = x0 + s * (x1 - x0),
      d = (path[start][4] ?? x0) * (1 - s) + (path[start + 1][4] ?? x1) * s
    curve.getPoint(j / steps, centre)
    for (let i = 0; i < n; i++) {
      const u = (i * TAU) / n
      v.copy(centre)
        .addScaledVector(axis.normals[j], w * cos(u))
        .addScaledVector(axis.binormals[j], d * sin(u))
      xyz.push(v.x, v.y, v.z)
      uv.push(i / n, j / steps)
      if (j < steps) {
        const b = j * n + i,
          c = j * n + ((i + 1) % n)
        faces.push(b, c, b + n, b + n, c, c + n)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  a.add(g, color)
}
function skull(sites) {
  const root = sites.at(1123, 0, 0.056, 32, 260)
  const a = sites.build(root)
  a.sphere(aged, 0, 14.18, -4.76, 8.483, 4.528, 6.413)
  a.sphere(ochre, 0, 12.41, -5.7, 7.467, 3.54, 5.032)
  a.sphere(aged, 0, 14.24, 2.1, 7.268, 3.31, 6.643)
  a.sphere(aged, 0, 12.58, 8.47, 6.597, 2.413, 4.437)
  a.sphere(ochre, 0, 11.38, 7.55, 7.557, 1.773, 4.322)
  a.sphere(socket, 0, 10.64, 7.561, 6.5, 1.319, 3.643)
  for (const s of halves) {
    const b = (path) => path.map(([x, ...tail]) => [x * s, ...tail])
    // Cheek, high brow, eye cavity, cheek horn and the sweeping lower jaw.
    sweep(
      a,
      aged,
      b([
        [4.72, 12.27, 8.19, 1.85],
        [8.49, 11.85, 4.6, 2.36],
        [9.54, 10.76, 0.49, 1.479],
        [10.65, 8.13, -4, 1.31],
        [8.11, 9.81, -7.42, 1.75],
        [5.16, 13.43, -8.512, 2.05],
      ]),
    )
    a.sphere(socket, s * 7.179, 15.43, 2.564, 3.08, 3.233, 2.651)
    a.sphere(0x301b22, s * 7.159, 15.536, 3.87, 2.44, 2.417, 1.79)
    sweep(
      a,
      ivory,
      b([
        [3.01, 15.8, 4.3, 1.64],
        [5.572, 18.3, 3.89, 1.974],
        [8.31, 18.363, 2.26, 1.652],
        [10.526, 16.2, 0.89, 1.212],
        [10.264, 12.47, 1.078, 1.354],
        [8.361, 11.56, 4.194, 1.71],
      ]),
    )
    sweep(
      a,
      aged,
      b([
        [7.082, 17.422, -2.61, 2.376],
        [10.513, 20.373, -3.22, 1.84],
        [12.723, 23.38, -5.97, 1.289],
        [14.29, 25.535, -10.397, 0.673],
        [14.457, 26.412, -14.98, 0.039],
      ]),
    )
    sweep(
      a,
      ivory,
      b([
        [9.449, 9.92, -3.734, 1.477],
        [11.527, 6.534, -2, 1.543],
        [12.278, 3.129, 1.727, 1.717],
        [12.74, 0.148, 7.67, 1.727],
        [12.168, -1.15, 12.177, 0.9],
      ]),
    )
    a.sphere(ochre, 1.954 * s, 13.14, 12.056, 1.23, 0.887, 0.808)
    a.sphere(socket, 1.954 * s, 13.11, 12.376, 1.12, 0.753, 0.729)
    for (let j = 0; j < 7; j++) {
      const x = 0.624 + j * 1.04,
        z = 11.26 - 0.099 * x * x
      const h = [1.796, 2.034, 1.672, 1.884, 2.747, 4.333, 3.147][j]
      sweep(
        a,
        ivory,
        b([
          [x, 11.673, z, 0.62],
          [x * 1.018, 10.587, z + 0.216, 0.553],
          [x * 1.044, 10.83 - h * 0.567, z + 0.318, 0.37],
          [x * 1.036, 10.687 - h, z - 0.34, 0.052],
        ]),
        8,
        6,
      )
    }
    for (let j = 0; j < 5; j++)
      a.sphere(j % 2 ? aged : ivory, s * (5.3 + j * 1.377), 16.7 - j * 0.549, -6, 1.71, 1.682, 1.487)
  }
  for (let j = 0; j < 5; j++)
    a.sphere(j % 2 ? aged : ivory, 0, 17 + j * 0.417, 3 - j * 2.488, 0.764, 1.634, 2)
  a.finish()
}

function ribcage(sites) {
  const rand = random(13457)
  const root = sites.at(1206, 0, 0, 0, 290)
  const a = sites.build(root)
  const place = (d, x, y) => {
    const f = frame(d)
    f.position.addScaledVector(f.side, x).y = y
    return root.worldToLocal(f.position).toArray()
  }
  const spine = []
  for (let k = 0; k < 37; k++) {
    const d = 1132 + k * 5.278
    const u = k / 36
    const v = Math.max(0, (k - 23) / 13)
    const x = 1.196 * sin(k * 0.413) - v * 17.192
    const y = 13.42 + 4.784 * sin(PI * u * 1.137) + 0.74 * sin(k * 0.36) - v * 8.46
    const w = 2.23 - 0.67 * u - 1.383 * v
    const p = place(d, x, y)
    spine.push([...p, w * 0.709, w * 0.726])
    a.sphere(k % 2 === 0 ? aged : ivory, ...p, w * 1.25, w, 2.087)
    if (k < 31) {
      const size = 2.6 + 3.263 * sin(PI * u * 1.07)
      sweep(
        a,
        aged,
        [
          [...p, w * 0.735],
          [...place(d + 1, x, y + size * 0.7), 0.707],
          [...place(d + 3.135, x, y + size), 0.104],
        ],
        6,
        6,
      )
    }
    if (k >= 23 || k % 2) continue
    for (const s of halves) {
      const width = 10.4 + 3.19 * sin(u * PI) + rand() * 0.889
      const foot = k === 8 && s === 1 ? 4 : k % 6 === 0 ? -1.433 : 0.83 * rand()
      const pts = [
        [0, 0.03, 1.178],
        [0.26, 0.072, 1.068],
        [0.61, 0.14, 0.834],
        [0.91, 0.366, 0.891],
        [1, 0.606, 0.792],
        [0.966, 0.811, 0.624],
        [0.927, 1, 0.381],
      ].map(([f, g, r]) => [
        ...place(d + g * 6.124, x * (1 - f) + s * width * f, y * (1 - g) + foot * g),
        r * 1.182,
        r * 0.868,
      ])
      sweep(a, k % 3 === 0 ? ivory : aged, pts, 22, 10)
      a.sphere(ochre, ...place(d + 0.578, x + s * 1.562, y - 0.276), 1.237, 1.043, 1.617)
      if (k % 4 === 0) {
        const rib = sites.at(d + 6, s * (width + 2.436), 0, 11, 220)
        butte(sites, rib, 0, 0, 3.54, 2.85, 5.242, d * s, 0.55)
      }
    }
  }
  sweep(a, ochre, spine, 85, 11)
  a.finish()
}

export function fossils(sites) {
  skull(sites)
  ribcage(sites)
  for (const [j, d] of [1093, 1138, 1185, 1226, 1262, 1303, 1348, 1393].entries()) {
    for (const s of halves) {
      if ((j + 2 * s) % 4 === 0 && s === 1) continue
      const root = sites.at(d, s * (31 + (j % 3) * 3.155), 0, 27, 269)
      butte(sites, root, 0, 0, 14.114, 13 + ((j * 13) % 19), 17.68, s * d, 0.489)
      if (s === -1) butte(sites, root, -13, 6, 16.57, 19 + ((j * 17) % 22), 15.79, s * d + 4, 0.452)
    }
  }
}
