import * as T from 'three'
import { PI, TAU, groupAt } from './architecture.js'
import { mesh, random } from './world.js'
import { rockSurface } from './terrain.js'

const { sin, cos, pow, abs } = Math
function sandstone() {
  const mat = rockSurface()
  // Let strata continue across seams, overhangs and separate boulders.
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 geology;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    geology=(modelMatrix*vec4(transformed,1.)).xyz;
   `,
      )
    shader.fragmentShader =
      'varying vec3 geology;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
     vec3 p=geology;
     vec2 st=vec2(p.x*.108+p.z*.059,p.y*.127+.031*p.z);
     float n=texture2D(map,st).r;
     float fine=texture2D(map,st*4.54-p.zy*.237).r;
     float h=p.y+.74*sin(.129*p.x+.042*p.z)+.317*cos(.227*p.z+.11*p.x)+.196*(n-.5);
     float band=sin(h*.873+.44*sin(1.8*h))+.26*sin(h*2.35)+.12*sin(h*8.637);
     float grain=sin(h*15.3+1.68*n)+.55*sin(h*26.7+4.*n);
     float lines=smoothstep(.817,.995,cos(1.37*h+n*.66+.9*sin(h*3.1)));
     vec3 base=mix(vec3(.47,.077,.034),vec3(.92,.241,.069),smoothstep(-.86,.94,band));
     base=mix(base,vec3(1.,.51,.203),smoothstep(.85,1.31,band)*.66+.16*lines);
     base*=.53+.47*n+.25*fine+.058*grain;
     diffuseColor.rgb*=base;
   `,
      )
  }
  return mat
}

function shell(sites, root, n, rows, at, cap = false) {
  const coords = [],
    colors = [],
    index = [],
    uv = []
  const color = new T.Color()
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < n; i++) {
      const [x, y, z, brightness] = at((i * TAU) / n, j / rows, i, j)
      coords.push(x, y, z)
      color.setRGB(brightness, brightness, brightness)
      colors.push(color.r, color.g, color.b)
      uv.push(i / n, j / rows)
      if (j < rows) {
        const a = j * n + i,
          b = j * n + ((i + 1) % n)
        index.push(a, a + n, b, b, a + n, b + n)
      }
    }
  }
  if (cap) {
    const base = rows * n
    for (let i = 1; i < n - 1; i++) index.push(base, base + i + 1, base + i)
  }
  const g = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['position', coords, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(data, size))
  g.setIndex(index)
  g.computeVertexNormals()
  sites.redStone ??= sandstone()
  const obj = mesh(root, g, sites.redStone)
  obj.castShadow = obj.receiveShadow = true
  return obj
}

// Cut ledges at uneven heights. Coherent fracture planes run through every
// tier so the hoodoos retain a clear jagged silhouette at racing speeds.
export function butte(sites, parent, x, z, rx, h, rz, seed, spire = 0.5, base = 0) {
  const rand = random(7419 + seed * 311)
  const tilt = rand() - 0.5,
    phase = rand() * TAU
  const k = rand() * 2.9
  const n = h < 10 ? 18 : 32
  const split = Array.from({ length: n }, () => rand() - 0.56)
  const contour = [
    [0, 1.026],
    [0.032, 1],
    [0.119, 0.852],
    [0.227, 0.783],
    [0.251, 0.813],
    [0.29, 0.701],
    [0.4, 0.648],
    [0.416, 0.682],
    [0.47, 0.621],
    [0.495, 0.619],
    [0.512, 0.702],
    [0.556, 0.68],
    [0.57, 0.675],
    [0.613, 0.571],
    [0.77, 0.566],
    [0.85, 0.54],
    [0.885, 0.49],
    [0.918, 0.595],
    [0.972, 0.59],
    [0.997, 0.527],
    [1, 0.464],
  ]
  const o = shell(
    sites,
    parent,
    n,
    contour.length - 1,
    (a, t, i, j) => {
      const [f, w] = contour[j]
      const vein = sin(a * 5 + phase + f * 0.79) + 0.54 * cos(a * 8 + k + f * 1.35)
      const plateau = pow(f, 1.63) * (spire - 0.5)
      const radius =
        (w + plateau) *
        (0.954 +
          0.06 * sin(a * 3 + phase) +
          0.055 * vein +
          split[i] * 0.167 +
          0.023 * cos(a * 11 - f * 4.56))
      const sky = pow(f, 3.8) * 0.076
      const y =
        f === 0 ? -3 : h * (f + 0.026 * f * sin(a * 3 + phase) + split[i] * sky + sin(a * 2 - f) * 0.017)
      return [
        cos(a) * rx * radius + tilt * f * rx * 0.372,
        y,
        sin(a) * rz * radius,
        0.797 + 0.13 * vein + 0.14 * split[i] + 0.095 * rand() + 0.39 * pow(f, 8),
      ]
    },
    true,
  )
  o.position.set(x, base, z)
  return o
}

// Sweep a wind-cut asymmetric cross section all the way around the void.
// The outer side rises into uneven fins, while the inner side is eroded.
export function arch(sites, parent, x, z, height, radius, thickness, depth, seed, angle = 0) {
  const root = groupAt(parent, x, 0, z, angle)
  const rand = random(427 + seed * 1013)
  const phase = rand() * TAU
  const n = 28,
    rows = 62
  const cleave = Array.from({ length: n }, () => rand() - 0.5)
  const stretch = (v) => Math.sign(v) * pow(abs(v), 0.669)
  const shape = shell(sites, root, n, rows, (a, t, i, j) => {
    const u = PI * t,
      up = sin(u),
      lr = cos(u)
    const ribs =
      1 +
      0.055 * cos(5 * a + phase + 2 * t) +
      0.079 * cleave[i] +
      0.021 * cos(7 * a - 22 * u) +
      0.014 * rand()
    const sides = thickness * (0.72 + lr * lr * 0.36 + 0.149 * cos(7 * u + phase) + 0.052 * sin(16 * u))
    const offset = stretch(cos(a)) * sides * ribs
    const cap = Math.max(0, cos(a)) * 0.817
    const hx = lr * radius + offset * lr + up * (1.73 * cos(2.42 * u + phase) + 0.558 * sin(u * 7.58))
    const hy =
      -3 +
      (height + 3) * pow(up, 0.814) +
      offset * up +
      up * (0.93 * cos(6 * u + phase) + 0.415 * sin(16.33 * u) + cap * 1.33 * sin(8 * u))
    const hz =
      stretch(sin(a)) * depth * (0.65 + lr * lr * 0.43 + 0.12 * cos(5 * u + phase)) * ribs +
      1.764 * sin(u * 2.52 + phase)
    const value = 0.746 + 0.136 * rand() + 0.141 * cos(a) + 0.11 * up + 0.15 * cleave[i]
    return [hx, hy, hz, value]
  })
  return shape
}

export function backbone(sites) {
  const a = sites.at(111, 0, 0.068, 26, 336)
  arch(sites, a, 0, 0, 19.74, 20.56, 6.54, 8.94, 1)
  butte(sites, a, -29, -3, 15.77, 34, 14, 9, 0.338)
  butte(sites, a, -21, -8, 8.41, 23, 10, 6, 0.391)
  butte(sites, a, 31, 2, 17.4, 27.8, 11.8, 17, 0.514)
  butte(sites, a, 42, -5, 15, 37, 11, 15, 0.288)
  const b = sites.at(238, 0, -0.254, 30, 322)
  arch(sites, b, 0, 0, 14.7, 21.64, 5.08, 9.23, 31)
  arch(sites, b, -44, 0, 27.44, 23, 7.44, 8.53, 78, -0.056)
  butte(sites, b, -23, 0, 11.52, 30.96, 9.3, 124, 0.48)
  butte(sites, b, 32, 1, 16.33, 35, 15, 14, 0.418)
  butte(sites, b, -71, 0, 24, 46, 19, 64, 0.391)
  const motifs = [
    [45, 1, 24, 12, 12, 23, 0.32],
    [59, -1, 42, 26, 36, 22, 0.55],
    [78, 1, 46, 19, 24, 21, 0.14],
    [142, 1, 36, 17, 28, 21, 0.49],
    [151, -1, 46, 28, 41, 26, 0.42],
    [177, -1, 22.2, 9, 13, 12, 0.188],
    [187, -1, 35, 16, 24, 19, 0.265],
    [187, 1, 39, 23, 16.3, 14, 0.642],
    [284, -1, 26, 13, 24, 17, 0.31],
    [302, 1, 35, 19, 33, 16, 0.395],
  ]
  for (const [d, side, x, r, h, w, s] of motifs) {
    const rock = sites.at(d, side * x, 0, r * 0.78)
    butte(sites, rock, 0, 0, r, h, w, d, s)
  }
}
