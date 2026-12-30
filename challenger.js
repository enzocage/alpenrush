import * as T from 'three'
import { lit, unlit, amber } from './car.js'
import { mesh, paint as canvas } from './world.js'
const sides = [-1, 1]
const pi = Math.PI

// Rounded rectangular light guides. The continuous corners remain visible
// edge-on, unlike four strips cut off at their ends.
function guide(v, m, x, y, z, w, h, r, wire) {
  const n = v.detail ? 7 : 3
  const p = []
  for (let i = 0; i < 4; i++) {
    const dx = i === 1 || i === 2 ? -1 : 1,
      dy = i > 1 ? -1 : 1
    for (let k = 0; k <= n; k++) {
      const a = pi * 0.5 * (i + k / n)
      p.push([x + (w * 0.5 - r) * dx + r * Math.cos(a), y + (h * 0.5 - r) * dy + r * Math.sin(a), z])
    }
  }
  const pos = [],
    idx = []
  const seg = v.detail ? 7 : 4
  for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length],
      b = p[(i + 1) % p.length]
    const len = Math.hypot(b[1] - a[1], b[0] - a[0])
    for (let k = 0; k < seg; k++) {
      const da = (k * 2 * pi) / seg,
        d = (wire * Math.cos(da)) / len
      pos.push(p[i][0] + (b[1] - a[1]) * d, p[i][1] - (b[0] - a[0]) * d, z + wire * Math.sin(da))
      const q = i * seg + k,
        u = i * seg + ((k + 1) % seg),
        j = (q + seg) % (seg * p.length),
        l = (u + seg) % (seg * p.length)
      idx.push(q, u, l, q, l, j)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  mesh(v.body, g, m)
}

function flare(v, s, z, w) {
  const pts = [],
    idx = [],
    r = v.spec.radius
  const stations = [
    [0.018, -0.022],
    [0.019, 0.05],
    [0.033, 0.085],
    [0.059, 0.101],
    [0.084, 0.092],
    [0.107, 0.023],
    [0.119, -0.042],
  ]
  const n = v.detail ? 44 : 19
  for (let i = 0; i <= n; i++) {
    const a = -0.5 + ((pi + 1) * i) / n
    for (const [j, [edge, out]] of stations.entries()) {
      const q = i * stations.length + j
      const x = w + out - 0.054 * Math.pow(Math.cos(a), 2)
      pts.push(x * s, r + (r + edge) * Math.sin(a), z + (r + edge) * Math.cos(a))
      if (i && j) idx.push(q - 8, q - 1, q, q - 8, q, q - 7)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  mesh(v.body, g, v.mat.paint)
}

function script(v, x, y, z, w, h, label, side = 0) {
  const tex = canvas(512, 96, (ctx, a, b) => {
    ctx.fillStyle = '#07080a'
    ctx.fillRect(0, 0, a, b)
    ctx.fillStyle = '#c9d2dd'
    ctx.textAlign = 'center'
    ctx.font = 'italic 900 78px sans-serif'
    ctx.fillText(label, a * 0.5, 78, a - 28)
  })
  const badge = mesh(v.body, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }), x, y, z)
  badge.rotation.y = side * pi * 0.5
}

// A wide, long-bonnet supercharged coupe. Each part is modelled in metres.
export function challenger(v) {
  const { paint, trim, black, iron, nickel, alloy, accent, white, led, core, glass } = v.mat
  const graphite = lit(0x17181c, 0x444955),
    smoked = lit(0x270713, 0x882330)
  const low = unlit(0xc0d9eb)
  v.hull([
    [-2.397, 0.934, 0.878, 0.193, 0.763, 0.939],
    [-2.289, 0.994, 0.913, 0.151, 0.773, 0.918],
    [-2.112, 1.008, 0.928, 0.148, 0.783, 0.909],
    [-1.537, 1.019, 0.968, 0.145, 0.839, 0.87],
    [-1.19, 1.006, 0.971, 0.146, 0.838, 0.87],
    [-0.724, 0.994, 0.966, 0.145, 0.836, 0.866],
    [-0.194, 0.986, 0.969, 0.148, 0.827, 0.885],
    [0.247, 0.989, 0.984, 0.148, 0.841, 0.887],
    [0.715, 1.005, 1.011, 0.151, 0.864, 0.84],
    [1.124, 1.039, 1.043, 0.161, 0.891, 0.827],
    [1.58, 1.043, 1.064, 0.173, 0.934, 0.853],
    [2.068, 1.024, 1.021, 0.18, 0.893, 0.84],
    [2.26, 1.008, 1.001, 0.212, 0.896, 0.893],
    [2.384, 0.95, 0.931, 0.276, 0.829, 0.912],
  ])
  v.cabin([
    [-0.87, 0.908, 0.836, 0.955, 0.984, 0.887],
    [-0.25, 0.871, 0.889, 1.001, 1.394, 0.839],
    [0.007, 0.865, 0.923, 1.008, 1.448, 0.842],
    [0.488, 0.867, 0.943, 1.019, 1.465, 0.844],
    [0.905, 0.884, 0.951, 1.043, 1.422, 0.832],
    [1.724, 0.946, 0.997, 1.031, 1.066, 0.85],
  ])
  // Central inlet, hood bulge and the two heat extractors.
  v.loft(paint, [
    [-2.1, 0.564, 0.901, 0.948, 1.036, 0.804],
    [-2.046, 0.569, 0.907, 0.986, 1.064, 0.813],
    [-1.78, 0.539, 0.908, 1.011, 1.078, 0.806],
    [-1.227, 0.443, 0.927, 1.013, 1.055, 0.758],
    [-0.86, 0.339, 0.951, 0.978, 1.008, 0.768],
  ])
  v.panel(black, 0, 0.993, -2.115, 0.974, 0.104, 0.049, 0.043)
  v.grille(0, 0.994, -2.141, 0.881, 0.075, true)
  v.rod(graphite, 0.009, [-0.447, 0.989, -2.145], [0.447, 0.989, -2.145])
  // Four separate projectors sit behind the dark recessed mask.
  v.panel(paint, 0, 0.721, -2.382, 2.008, 0.365, 0.124, 0.081)
  v.panel(black, 0, 0.714, -2.434, 1.914, 0.279, 0.072, 0.062)
  v.grille(0, 0.714, -2.473, 0.921, 0.203, true)
  v.panel(graphite, 0, 0.726, -2.483, 0.924, 0.025, 0.02, 0.008)
  v.panel(paint, 0, 0.477, -2.401, 1.993, 0.172, 0.12, 0.038)
  v.panel(black, 0, 0.325, -2.397, 1.316, 0.214, 0.123, 0.068)
  v.grille(0, 0.322, -2.461, 1.242, 0.171, true)
  v.panel(graphite, 0, 0.192, -2.403, 2.106, 0.074, 0.241, 0.031)
  v.panel(black, 0, 0.142, -2.436, 2.144, 0.034, 0.238, 0.014)
  v.panel(paint, 0, 0.564, -2.464, 1.782, 0.02, 0.024, 0.009)
  v.panel(accent, -0.326, 0.704, -2.499, 0.126, 0.041, 0.018, 0.006, 0, 0, -0.076)
  // High waist, rear deck, ducktail and a full-width inner lamp panel.
  v.panel(trim, 0, 0.793, 2.36, 1.989, 0.319, 0.164, 0.063)
  v.panel(black, 0, 0.804, 2.408, 1.926, 0.244, 0.09, 0.062)
  v.panel(paint, 0, 0.504, 2.338, 2.036, 0.327, 0.164, 0.091)
  v.panel(graphite, 0, 0.269, 2.324, 2.024, 0.216, 0.216, 0.069)
  v.panel(black, 0, 0.482, 2.413, 0.623, 0.212, 0.051, 0.041)
  v.panel(graphite, 0, 1.037, 2.244, 1.938, 0.096, 0.313, 0.039, 0.159)
  v.panel(paint, 0, 1.079, 2.349, 1.975, 0.066, 0.136, 0.031, 0.18)
  v.panel(graphite, 0, 1.335, 1.166, 0.379, 0.034, 0.077, 0.014, 0.41)
  v.panel(led, 0, 1.351, 1.18, 0.332, 0.014, 0.034, 0.006, 0.41)
  for (const s of sides) {
    flare(v, s, -v.spec.front, 1.007)
    flare(v, s, v.spec.rear, 1.034)
    v.panel(graphite, s * 0.987, 0.164, 0.021, 0.141, 0.083, 2.113, 0.021)
    v.panel(iron, s * 1.04, 0.183, 0.017, 0.041, 0.023, 1.991, 0.007)
    v.panel(paint, s * 0.823, 0.339, -2.376, 0.351, 0.257, 0.131, 0.071)
    v.panel(black, s * 0.829, 0.327, -2.436, 0.205, 0.117, 0.052, 0.04)
    v.disk(trim, s * 0.84, 0.325, -2.464, 0.047, 0.03)
    v.ring(low, s * 0.84, 0.325, -2.479, 0.036, 0.006)
    v.panel(amber, s * 1.006, 0.537, -2.129, 0.026, 0.043, 0.182, 0.009)
    v.panel(led, s * 1.025, 0.541, 2.063, 0.033, 0.039, 0.164, 0.01)
    for (let j = 0; j < 2; j++) {
      const x = s * (0.579 + j * 0.239)
      v.disk(iron, x, 0.712, -2.473, 0.114, 0.044)
      v.disk(black, x, 0.712, -2.495, 0.097, 0.022)
      v.ring(nickel, x, 0.712, -2.51, 0.1, 0.005)
      v.ring(white, x, 0.712, -2.515, 0.086, 0.013)
      v.disk(glass, x, 0.712, -2.508, 0.065, 0.016)
      v.ring(alloy, x, 0.712, -2.518, 0.055, 0.006)
      if (j === 1) {
        v.disk(low, x, 0.712, -2.522, 0.036, 0.009)
        v.disk(white, x, 0.712, -2.529, 0.022, 0.005)
      }
    }
    v.panel(black, s * 0.676, 0.96, -1.546, 0.167, 0.022, 0.57, 0.011, -0.042, s * -0.132)
    for (let k = 0; k < 7; k++) {
      v.panel(
        graphite,
        s * (0.708 - k * 0.01),
        0.966 + k * 0.0034,
        -1.771 + k * 0.074,
        0.154,
        0.027,
        0.039,
        0.007,
        -0.21,
        s * -0.132,
      )
    }
    v.tube(
      paint,
      0.023,
      [s * 0.854, 0.916, -2.232],
      [s * 0.843, 0.965, -1.528],
      [s * 0.829, 0.966, -0.914],
    )
    v.tube(
      graphite,
      0.011,
      [s * 0.98, 0.825, -0.953],
      [s * 0.994, 0.838, -0.555],
      [s * 0.993, 0.846, 0.337],
      [s * 1.016, 0.874, 0.893],
    )
    v.rod(graphite, 0.017, [s * 0.915, 0.982, -0.855], [s * 0.741, 1.392, -0.248])
    v.rod(paint, 0.039, [s * 0.903, 1.002, -0.852], [s * 0.728, 1.391, -0.247])
    v.tube(
      graphite,
      0.033,
      [s * 0.889, 1.004, 0.467],
      [s * 0.85, 1.226, 0.46],
      [s * 0.741, 1.448, 0.446],
    )
    // Broad, sloping rear pillar framing a short quarter window.
    const pillar = new T.BufferGeometry()
    pillar.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          s * 0.726,
          1.429,
          0.693,
          s * 0.769,
          1.397,
          0.729,
          s * 0.85,
          1.239,
          0.933,
          s * 0.897,
          1.053,
          1.035,
          s * 0.716,
          1.439,
          0.896,
          s * 0.78,
          1.398,
          0.934,
          s * 0.866,
          1.235,
          1.263,
          s * 0.931,
          1.033,
          1.534,
          s * 0.794,
          1.087,
          1.723,
          s * 0.875,
          1.079,
          1.719,
          s * 0.934,
          1.054,
          1.724,
          s * 0.951,
          1.017,
          1.731,
        ],
        3,
      ),
    )
    pillar.setIndex([
      0, 1, 4, 1, 5, 4, 1, 2, 5, 2, 6, 5, 2, 3, 6, 3, 7, 6, 4, 5, 8, 5, 9, 8, 5, 6, 9, 6, 10, 9, 6, 7,
      10, 7, 11, 10,
    ])
    pillar.computeVertexNormals()
    mesh(v.body, pillar, paint)
    v.tube(paint, 0.036, [s * 0.721, 1.425, 0.715], [s * 0.819, 1.332, 0.837], [s * 0.894, 1.048, 1.054])
    v.tube(paint, 0.036, [s * 0.702, 1.421, 0.878], [s * 0.747, 1.234, 1.329], [s * 0.792, 1.068, 1.711])
    v.panel(paint, s * 0.994, 0.771, 0.526, 0.038, 0.043, 0.211, 0.015)
    v.panel(iron, s * 1.012, 0.777, 0.526, 0.011, 0.021, 0.173, 0.005)
    v.panel(smoked, s * 0.551, 0.812, 2.445, 0.808, 0.192, 0.053, 0.045)
    v.panel(black, s * 0.551, 0.812, 2.472, 0.718, 0.119, 0.022, 0.038)
    guide(v, led, s * 0.551, 0.812, 2.49, 0.761, 0.155, 0.056, 0.021)
    if (v.detail) guide(v, core, s * 0.551, 0.812, 2.505, 0.758, 0.154, 0.055, 0.005)
    v.panel(white, s * 0.277, 0.818, 2.486, 0.179, 0.037, 0.016, 0.009)
    v.aura(s * 0.555, 0.81, 2.536, 1.22)
    v.panel(nickel, s * v.spec.pipeX, v.spec.pipeY, 2.393, 0.326, 0.126, 0.143, 0.044)
    v.panel(black, s * v.spec.pipeX, v.spec.pipeY, 2.462, 0.298, 0.099, 0.034, 0.033)
    v.panel(iron, s * v.spec.pipeX, v.spec.pipeY, 2.477, 0.012, 0.078, 0.013)
    v.panel(smoked, s * 0.854, 0.404, 2.415, 0.189, 0.044, 0.024, 0.012)
    if (v.detail) {
      script(v, s * 0.989, 0.727, -0.717, 0.242, 0.051, '1000', s)
      v.panel(accent, s * 0.993, 0.696, -0.715, 0.01, 0.006, 0.222)
      v.panel(accent, s * 1.041, 0.51, 1.331, 0.027, 0.137, 0.071, 0.011)
      v.panel(accent, s * 1.026, 0.49, -1.298, 0.028, 0.124, 0.065, 0.009)
    }
  }
  v.disk(graphite, -1.021, 0.912, 1.942, 0.099, 0.031, 0, pi / 2)
  v.disk(iron, -1.042, 0.912, 1.942, 0.084, 0.013, 0, pi / 2)
  v.disk(black, -1.051, 0.912, 1.942, 0.066, 0.013, 0, pi / 2)
  v.panel(iron, -1.058, 0.912, 1.942, 0.018, 0.019, 0.136)
  if (v.detail) script(v, 0, 0.809, 2.461, 0.241, 0.052, 'V 8')
  v.plate(0.485, 2.444, 0.504)
  v.mirrors(1.048, 1.032, -0.5)
}
