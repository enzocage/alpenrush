import * as T from 'three'
import { PI, sheet, lamp } from './architecture.js'
import { mesh, paint } from './world.js'
import { sweep } from './fossils.js'
import { butte } from './geology.js'
const halves = [-1, 1]
const red = 0xe5311c,
  white = 0xffefcf,
  blue = 0x118bbd,
  yellow = 0xffb835,
  black = 0x211c28,
  iron = 0x5d4946
const { sin, cos } = Math
function plane(sites, root, color) {
  const body = sites.build(root)
  sweep(
    body,
    color,
    [
      [0, 0.387, -5.431, 0.074],
      [0, 0.368, -4.552, 0.317],
      [0, 0.258, -2.62, 0.478],
      [0, 0.16, -1.03, 0.617],
      [0, 0.07, 1.235, 0.734],
      [0, 0, 2.117, 0.681],
      [0, 0, 2.634, 0.578],
    ],
    20,
    14,
  )
  body.cyl(white, 0, 0, 2.59, 0.725, 0.876, 0.671, 20, 0, PI / 2)
  body.cyl(black, 0, 0, 3.054, 0.653, 0.062, 0.64, 20, 0, PI / 2)
  body.sphere(0x235073, 0, 0.664, -0.46, 0.577, 0.667, 1.126)
  body.sphere(color, 0, 0.44, -4.567, 0.107, 1.309, 0.873)
  body.box(white, 0, 1.087, -4.561, 0.252, 0.243, 1.506)
  body.sphere(color, 0, 0.423, -4.408, 2.348, 0.144, 0.693)
  for (const s of halves) {
    for (const top of [0, 1]) {
      const y = top ? 1.535 : -0.42,
        z = 0.35 + top * 0.427,
        w = top ? 5.834 : 5.199
      sweep(
        body,
        color,
        [
          [0, y, z, 1.01, 0.131],
          [s * 1.72, y, z, 1.007, 0.131],
          [s * (w - 0.94), y + 0.041, z - 0.149, 0.987, 0.108],
          [s * (w - 0.313), y + 0.093, z - 0.167, 0.696, 0.08],
          [s * w, y + 0.1, z - 0.273, 0.062, 0.018],
        ],
        15,
        8,
      )
      body.box(white, s * 3.926, y + 0.049, z - 0.166, 0.383, 0.262, 1.921)
      body.box(white, s * 3.422, y + 0.041, z - 0.128, 0.144, 0.265, 1.949)
      body.sphere(lamp(s > 0 ? 0x66ff9c : 0xff654b), w * s, y + 0.093, z - 0.268, 0.089)
    }
    for (const z of [-0.22, 0.943]) {
      body.beam(black, [4.548 * s, -0.377, z], [4.663 * s, 1.571, z + 0.237], 0.089)
      body.beam(black, [0.613 * s, 0.174, z], [1.194 * s, 1.541, z + 0.371], 0.082)
      body.beam(iron, [1.083 * s, -0.42, z], [4.62 * s, 1.54, z + 0.275], 0.029)
    }
    body.beam(black, [0.28 * s, -0.51, 1.336], [1.091 * s, -1.486, 0.918], 0.126)
    body.cyl(black, 1.091 * s, -1.486, 0.918, 0.408, 0.237, 0.408, 12, PI / 2)
    body.cyl(0xf3eece, 1.234 * s, -1.486, 0.918, 0.23, 0.05, 0.23, 10, PI / 2)
  }
  const craft = body.finish(false)
  const prop = sites.build(craft, 0, 0, 3.171)
  prop.sphere(color, 0, 0, 0.134, 0.327, 0.327, 0.471)
  for (const s of halves) {
    prop.sphere(black, 0, s * 0.784, 0, 0.113, 0.771, 0.069)
    prop.sphere(yellow, 0, s * 1.475, 0, 0.101, 0.186, 0.067)
  }
  const blade = prop.finish(false)
  return { craft, blade }
}

function flight(t, i, v) {
  const a = t * 0.384 - 0.126 - i * 0.142
  return v.set(
    (94 + 9 * i) * sin(a),
    17 + 3.81 * i + 11.6 * (1 + sin(a + 0.643)) + 0.7 * sin(6 * a),
    -4.18 + (69 + i * 12) * cos(a),
  )
}

// A camera-facing stream follows the exact historical position of each
// plane. It can be reconstructed at any point in the race or in a replay.
function contrail(root, color) {
  const g = new T.BufferGeometry(),
    n = 53
  const p = new T.BufferAttribute(new Float32Array((n + 1) * 6), 3).setUsage(T.DynamicDrawUsage)
  const uv = [],
    idx = []
  for (let j = 0; j <= n; j++) {
    uv.push(0, j / n, 1, j / n)
    const k = j * 2
    if (j < n) idx.push(k, k + 1, k + 3, k + 3, k + 2, k)
  }
  g.setAttribute('position', p)
  g.setIndex(idx)
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    color,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 trail;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntrail=uv;')
    shader.fragmentShader =
      'varying vec2 trail;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float edge=abs(trail.x*2.-1.+.037*sin(trail.y*97.));
      diffuseColor.a*=pow(1.-smoothstep(.0,1.,trail.y),1.18)*(1.-smoothstep(.22,1.,edge));
      #include <opaque_fragment>
   `,
      )
  }
  const m = mesh(root, g, mat)
  m.frustumCulled = false
  const v = new T.Vector3(),
    w = new T.Vector3(),
    norm = new T.Vector3(),
    eye = new T.Vector3()
  return (t, i, pos) => {
    root.worldToLocal(eye.copy(pos))
    for (let j = 0; j <= n; j++) {
      const u = j / n,
        q = t - 0.163 - u * 2.7
      flight(q, i, v)
      flight(q + 0.03, i, w)
      norm
        .subVectors(eye, v)
        .cross(w.sub(v))
        .normalize()
        .multiplyScalar(0.223 + u * 3.37)
      v.y += u * u * 1.78
      p.setXYZ(j * 2, v.x - norm.x, v.y - norm.y, v.z - norm.z)
      p.setXYZ(j * 2 + 1, v.x + norm.x, v.y + norm.y, v.z + norm.z)
    }
    p.needsUpdate = true
  }
}
function flyers(sites) {
  const anchor = sites.at(2342, 0, 0.046, 122, 381)
  for (let i = 0; i < 3; i++) {
    const color = [red, white, blue][i]
    const { craft, blade } = plane(sites, anchor, color)
    const smoke = contrail(anchor, color)
    const aim = new T.Vector3()
    sites.animate(anchor, (t, pos) => {
      flight(t, i, craft.position)
      flight(t + 0.035, i, aim)
      aim.sub(craft.position).normalize()
      // Use yaw and climb first so the roll stays continuous at the apex.
      craft.rotation.set(
        -Math.asin(aim.y),
        Math.atan2(aim.x, aim.z),
        -0.679 + 0.18 * sin(1.156 * t + i * 0.82),
        'YXZ',
      )
      blade.rotation.z = t * 26.71
      smoke(t, i, pos)
    })
  }
}

function controlTower(sites) {
  const root = sites.at(2304, 32.8, -1.3, 29, 335)
  const a = sites.build(root)
  a.box(sheet(0xc8bb9e), 0, 3.876, 0, 18.42, 8.694, 14.611)
  for (const x of [-7, -4, -1, 2, 5])
    for (let i = 0; i < 2; i++) {
      a.box(black, x, 2.1 + i * 3.48, 7.372, 2.32, 2.016, 0.134)
      a.box(0x235773, x, 2.16 + i * 3.48, 7.446, 1.98, 1.737, 0.084)
    }
  a.box(red, 0, 7.84, 0, 18.846, 1.21, 15.066)
  a.box(white, 0, 8.479, 0, 19.22, 0.257, 15.449)
  a.cyl(sheet(0xdac6a0), 0, 14.713, 0, 5.344, 13.418, 3.818, 12)
  for (let i = 0; i < 3; i++)
    a.cyl(red, 0, 10.067 + i * 3.205, 0, 5.258 - i * 0.369, 1.446, 5.098 - i * 0.369, 12)
  a.cyl(iron, 0, 20.671, 0, 5.178, 2.661, 7.208, 12)
  a.cyl(white, 0, 22.079, 0, 8.781, 0.387, 8.781, 12)
  a.cyl(0x285365, 0, 23.988, 0, 5.678, 3.865, 6.826, 12)
  a.cyl(iron, 0, 26.064, 0, 7.447, 0.537, 7.447, 12)
  a.cyl(red, 0, 26.762, 0, 7.453, 1.011, 6.989, 12)
  for (let j = 0; j < 12; j++) {
    const u = (j * PI) / 6
    const p = (r, h, ang = u) => [sin(ang) * r, h, cos(ang) * r]
    a.beam(white, p(5.78, 22.09), p(6.946, 26.172), 0.17)
    a.beam(iron, p(8.484, 22.05), p(8.484, 23.276), 0.096)
    a.beam(iron, p(8.484, 23.276), p(8.484, 23.276, u + PI / 6), 0.096)
    a.sphere(lamp(j % 2 ? 0xff5421 : 0xfff6d5), ...p(7.352, 26.537), 0.172)
  }
  a.cyl(iron, 0, 28.621, 0, 0.261, 3.422)
  a.cyl(iron, 4.522, 30.381, 0, 0.12, 7.461)
  a.sphere(lamp(0xff3812), 4.522, 34.259, 0, 0.284)
  a.finish()
  const sweep = sites.build(root, 0, 30, 0)
  sweep.box(0x9f4b39, 0, 0, 0, 6.789, 1.803, 0.497)
  for (let i = -6; i <= 6; i++) {
    sweep.box(white, i * 0.539, 0, 0.381, 0.097, 1.813, 0.24)
    sweep.box(white, i * 0.539, 0, -0.381, 0.097, 1.813, 0.24)
  }
  const radar = sweep.finish(false)
  sites.animate(root, (t) => {
    radar.rotation.y = 0.957 * t
  })
}
function hangar(sites, d, side, no) {
  const root = sites.at(d, side * 33.8, -side * 1.381, 29, 275)
  const a = sites.build(root)
  a.box(0xb18a70, 0, 0.114, 0, 33, 0.371, 38.52)
  a.box(sheet(iron), 0, 3.412, -4, 30.1, 7.235, 20)
  a.box(black, 0, 4.556, 6.34, 26.5, 8.745, 0.553)
  for (const s of halves) {
    a.box(sheet(0x9a9586), s * 10.622, 4.24, 6.839, 6.352, 8.012, 0.394)
    a.box(yellow, s * 10.622, 2.796, 7.096, 6.352, 0.391, 0.243)
    for (let i = 0; i < 3; i++)
      a.box(0x29414a, s * (8.879 + 1.828 * i), 6.189, 7.12, 1.584, 1.719, 0.269)
  }
  const pt = (j, z, r = 1) => [15.126 * r * cos((PI * j) / 24), 6.311 + 7.61 * r * sin((PI * j) / 24), z]
  for (let j = 0; j < 24; j++) {
    a.face(sheet(0x827974), pt(j, -14.5), pt(j + 1, -14.5), pt(j + 1, 7), pt(j, 7))
    for (let z = -14; z <= 7; z += 3.5) a.beam(0x42343a, pt(j, z), pt(j + 1, z), 0.14)
    for (const z of [-14.45, 6.548]) {
      a.face(sheet(0xc4bda9), pt(j, z), pt(j + 1, z), [0, 6.31, z])
      a.beam(red, pt(j, z + 0.613), pt(j + 1, z + 0.613), 0.426)
    }
  }
  a.box(iron, 0, 10.743, 6.974, 14.55, 3.449, 0.516)
  const map = paint(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#322b35'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffd755'
    ctx.font = 'italic 900 173px Exo, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('HANGAR  ' + no, 505, 187, 941)
  })
  mesh(root, new T.PlaneGeometry(14.316, 3.155), new T.MeshBasicMaterial({ map }), 0, 10.755, 7.26)
  a.finish()
  const parked = plane(sites, root, no === 1 ? red : yellow)
  parked.craft.position.set(1, 2.22, 10.27)
  parked.craft.rotation.y = 0.294
}
function windsock(sites, d, side) {
  const root = sites.at(d, 13.126 * side, 0, 3, 155)
  const a = sites.build(root)
  a.cyl(iron, 0, 4.7, 0, 0.134, 9.634, 0.078, 8)
  a.cyl(white, 0, 1.424, 0, 0.228, 2.989, 0.228, 8)
  a.finish()
  const sock = sites.build(root, 0, 9.347, 0)
  for (let j = 0; j < 7; j++) {
    const r = 0.647 - j * 0.054
    sock.cyl(
      j % 2 ? white : red,
      0,
      -0.172 - j * 0.029,
      0.74 * j + 0.33,
      r,
      0.764,
      r - 0.054,
      10,
      0,
      PI / 2,
    )
  }
  const rig = sock.finish(false)
  sites.animate(root, (t) => {
    rig.rotation.y = side * (1.357 + 0.263 * sin(t * 1.34 + 0.012 * d))
    rig.rotation.x = 0.114 + 0.129 * sin(t * 2.48 + 0.071 * d)
  })
}
function runway(sites) {
  const root = sites.at(2435, 0, 0, 37, 240)
  const a = sites.build(root)
  for (const s of halves) {
    a.box(0x55474a, s * 67, 0.003, 0, 113, 0.094, 25.15)
    for (let k = 0; k < 14; k++) a.box(white, s * (13 + k * 8), 0.079, 0, 4.436, 0.052, 0.548)
    for (const v of halves)
      for (let k = 0; k < 24; k++) {
        a.box(white, s * (12 + k * 4.571), 0.099, v * 11.54, 4.261, 0.09, 0.227)
        a.cyl(lamp(0x8beeff), s * (12 + k * 4.571), 0.22, v * 12.361, 0.137, 0.456, 0.136, 7)
      }
  }
  a.finish(false)
}
export function airfield(sites) {
  controlTower(sites)
  hangar(sites, 2259, -1, 1)
  hangar(sites, 2319, -1, 2)
  hangar(sites, 2389, -1, 3)
  for (let i = 0; i < 5; i++) windsock(sites, 2224 + 63 * i, i % 2 ? 1 : -1)
  runway(sites)
  flyers(sites)
  for (const [i, d] of [2528, 2572, 2612].entries()) {
    const root = sites.at(d, 33.6 * (i % 2 ? 1 : -1), 0, 19, 293)
    butte(sites, root, 0, 0, 17.1, 25.7 + 7.5 * i, 15, d, 0.547)
  }
}
