import * as T from 'three'
import { frame } from './track.js'
import { PI, TAU, timber, groupAt } from './architecture.js'
import { water } from './terrain.js'
import { mesh, random } from './world.js'
import { vapor } from './vapor.js'
import { part } from './forge.js'
import { butte } from './geology.js'
const { cos, sin, pow } = Math
const halves = [-1, 1]
const date = new T.IcosahedronGeometry(1, 0)

// The leaflets fold across the central rib and fan towards the tip.
// Low branches droop under their own weight, fresh fronds stand upright.
export function datePalm(a, x, y, z, h, seed) {
  const rand = random(seed * 329 + 7851),
    angle = rand() * TAU
  const lean = h * (rand() * 0.16 + 0.043)
  const centre = (t) => [
    x + lean * cos(angle) * pow(t, 1.58),
    y + h * t,
    z + lean * sin(angle) * pow(t, 1.58),
  ]
  for (let i = 0; i < 13; i++) {
    const k = i / 13
    a.rod(i % 3 ? 0x754228 : 0xa26b39, centre(k), centre((i + 1) / 13), h * (0.044 - 0.02 * k), 6)
    a.rod(0x532916, centre(k), centre(k + 0.013), h * (0.047 - 0.02 * k), 6)
  }
  const [X, Y, Z] = centre(1)
  for (let i = 0; i < 14; i++) {
    const dir = i * 2.39996 + angle,
      c = cos(dir),
      s = sin(dir),
      f = i / 14
    const color = [0x336636, 0x71a348, 0x326c44, 0x538542, 0x429148, 0x8eae42][i % 6]
    const width = h * (0.387 + rand() * 0.16) * (0.96 - 0.69 * f ** 5)
    const tip = h * (-0.317 + 0.668 * f + rand() * 0.092)
    function point(t, lateral = 0, drop = 0) {
      const u = t * width
      return [
        X + c * u - s * lateral,
        Y + (0.127 - 0.038 * f) * h * sin(PI * t) + t * tip - drop,
        Z + s * u + c * lateral,
      ]
    }
    for (let j = 0; j < 7; j++) {
      const t = j / 7
      const w = h * 0.066 * pow(sin(PI * (t + 0.093)), 0.64)
      a.beam(0x536e28, point(t), point(t + 1 / 7), 0.051)
      for (const sign of halves) {
        const splayed = w * sign
        a.face(
          color,
          point(t),
          point(t + 0.121),
          point(t + 0.17, splayed * 0.77, w * 0.5),
          point(t + 0.068, splayed, w * 0.67),
        )
        a.face(
          i % 2 ? 0x376b29 : 0x738a37,
          point(t + 0.074, splayed * 0.73, w * 0.51),
          point(t + 0.164, splayed * 0.74, w * 0.47),
          point(t + 0.24, splayed * 1.24, w * 1.01),
        )
      }
    }
  }
  for (let i = 0; i < 7; i++)
    a.add(
      date,
      i % 2 ? 0xca761a : 0x855313,
      X + 0.34 * cos(i),
      Y - 0.13 - 0.36 * rand(),
      Z + 0.34 * sin(i),
      0.19,
      0.47,
      0.19,
    )
}

export function rosette(root, x, y, z, size, angle) {
  const plant = part('yucca', root, x, y, z, size)
  plant.rotation.y = angle
  return plant
}

// Sheets follow a ballistic path after leaving each ledge. UV distance
// along the path is time of flight, not height, so streaks accelerate.
function waterfall(sites, parent, x, z, ry, width, h, seed) {
  const root = groupAt(parent, x, 0, z, ry)
  const t = { value: 0 },
    rand = random(seed * 71)
  const mat = new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = t
    shader.vertexShader =
      'varying vec2 driftUV;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     driftUV=uv;
     transformed.z+=.22*sin(121.*uv.x+8.*uv.y);
   `,
      )
    shader.fragmentShader =
      'varying vec2 driftUV;uniform float seconds;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float x=driftUV.x;
     float y=driftUV.y;
     float v=y-.454*seconds;
     float l=.56*cos(x*55.+cos(v*9.)+cos(x*14.))+.4*sin(x*144.-v*11.)+.24*sin(x*307.+v*58.);
     float streak=sin(x*109.32+v*3.68+.171*sin(x*441.-v*72.))*.38+.21*sin(x*396.44+v*22.);
     float drops=smoothstep(.22,.96,l+streak+sin(v*87.+x*14.)*.31);
     float froth=smoothstep(.71,.99,y)+.16*cos(v*67.+12.*x);
     outgoingLight=mix(vec3(.032,.42,.49),vec3(.86,.979,.949),clamp(.19+froth+drops+.41*l+.33*streak,0.,1.));
     diffuseColor.a*=min(.968,.84+.24*l)*smoothstep(.0,.105,min(x,1.-x)+.027*l);
     #include <opaque_fragment>
   `,
      )
  }
  for (let layer = 0; layer < 3; layer++) {
    const geo = new T.PlaneGeometry(1, 1, 42, 19)
    const { position, uv } = geo.attributes
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j),
        v = 1 - uv.getY(j)
      const w = width * (0.96 - layer * 0.086) * (1 + 0.24 * v * v)
      const X = w * (u - 0.5) + layer * 0.521
      const Y = h + 0.112 - layer * 0.66 - v * v * (h + 1.333)
      const Z = -1.63 + v * (8.68 + layer * 0.892 + sin(25 * u + seed) * 1.655) + layer * 0.927
      position.setXYZ(j, X, Y, Z)
      uv.setXY(j, u, v + 0.028 * layer)
    }
    geo.computeBoundingSphere()
    mesh(root, geo, mat)
  }
  butte(sites, root, 0, -13.1, width * 0.89, h, 15.87, seed, 0.855)
  for (const i of halves) {
    butte(
      sites,
      root,
      i * width * 0.711,
      -3,
      width * 0.368,
      h * (0.42 + 0.444 * rand()),
      9.511,
      seed + i,
      0.629,
    )
    butte(sites, root, i * width * 0.525, 6, width * 0.246, 3.8, 5.627, seed * 2 + i, 0.457)
  }
  const mist = halves.map((s) =>
    vapor(root, s * width * 0.327, 0.1, 8.48, {
      drift: -s * 2.479,
      rise: 3.47,
      width: 3.76,
      n: 19,
      opacity: 0.43,
      phase: rand(),
      tint: 0xf0ffff,
    }),
  )
  const foam = sites.build(root)
  for (let i = 0; i < 38; i++)
    foam.add(
      date,
      i % 3 ? 0xc2f4e3 : 0x65cad0,
      (rand() - 0.5) * width,
      0.06 + rand() * 0.45,
      6.99 + rand() * 2.637,
      1.235,
      0.411 + rand() * 0.96,
      1.327,
    )
  foam.finish(false)
  sites.animate(parent, (seconds) => {
    t.value = seconds
    for (const puff of mist) puff(seconds)
  })
}

function shadeSail(a, x, z, r, seed) {
  const c = seed % 2 ? 0xa82e27 : 0xd6741b
  a.cyl(0x592c28, x, 2.218, z, 0.123, 4.76, 0.112, 7)
  for (let i = 0; i < 12; i++) {
    const at = (k) => [x + r * cos((k * TAU) / 12), 3.327, z + r * sin((k * TAU) / 12)]
    a.face(i % 2 ? c : 0xffe6ad, at(i), at(i + 1), [x, 4.644, z])
    a.rod(0x652c22, at(i), [x, 4.626, z], 0.05, 4)
  }
}

function dhows(sites, root, x, z, phase) {
  const a = sites.build(root, x, 0.375, z, phase)
  for (const s of halves) {
    const f = (t, q) => [
      t * 5.774,
      0.33 + Math.abs(t) ** 3 * 0.734 + q * 0.568,
      s * (1.449 - 0.921 * t * t) * (q * 0.311 + 0.934),
    ]
    for (let j = -5; j < 5; j++) {
      const u = j / 5
      a.face(timber(0x955335), f(u, -1), f(u + 0.2, -1), f(u + 0.2, 1), f(u, 1))
      a.beam(0xf2bd67, f(u, 1), f(u + 0.2, 1), 0.213)
      a.face(
        timber(0xb87535),
        f(u, 0),
        f(u + 0.2, 0),
        [5.774 * (u + 0.2), 0.27, 0],
        [5.774 * u, 0.27, 0],
      )
    }
    for (const v of halves) a.beam(0x6f3a2a, f(v, 1), [v * 6.5, 2.18, 0], 0.422)
  }
  a.cyl(0x804e29, 0, 4.46, 0, 0.138, 9.515, 0.083, 7)
  a.beam(0x804e29, [-3.345, 2.46, 0], [2.074, 9.338, 0], 0.159)
  const sail = (u, v) => [
    -3.238 + 5.33 * u + v * (1 - u) * 7.57,
    2.483 + 6.578 * u + 0.046 * v,
    sin(v * PI) * 1.151 * (1 - u) + 0.06,
  ]
  for (let j = 0; j < 10; j++) {
    const u = j / 10
    for (let k = 0; k < 8; k++) {
      const v = k / 8
      a.face(
        j === 2 || j === 8 ? 0xea551e : 0xffe7ac,
        sail(u, v),
        sail(u + 0.1, v),
        sail(u + 0.1, v + 0.125),
        sail(u, v + 0.125),
      )
    }
  }
  a.face(0x088b89, [0, 9.27, 0], [0, 10.054, 0], [-2.989, 9.863, 0.43])
  const boat = a.finish(false)
  sites.animate(root, (t) => {
    boat.position.set(
      x + 4 * sin(phase + t * 0.127),
      0.29 + 0.138 * cos(t * 1.231 + phase),
      z + 2.7 * sin(t * 0.17 + phase),
    )
    boat.rotation.set(
      0.091 * sin(phase + t * 1.07),
      phase + 0.13 * cos(t * 0.141),
      0.061 * sin(t * 1.192),
    )
  })
}

export function oasis(sites) {
  const root = sites.at(2041, -66, 0, 85, 356)
  water(sites, root, 0, 0.008, 0, 55, 90, 0x028c8a, 0x5bc3d8)
  waterfall(sites, root, -12, -24, 1.034, 22.4, 29.476, 200)
  waterfall(sites, root, 12, -52, 0.811, 12.41, 19.125, 127)
  butte(sites, root, -58, 7, 30, 51, 29, 148, 0.519)
  butte(sites, root, -37, 38, 19, 25, 26, 154, 0.556)
  butte(sites, root, -1, -83, 41, 46, 16, 128, 0.511)
  butte(sites, root, 25, -84, 22, 32, 24, 168, 0.617)
  dhows(sites, root, 29, 9, 0.216)
  dhows(sites, root, 15, 51, 1.3)
  const rand = random(8134)
  const dock = sites.build(root)
  for (let j = 0; j < 31; j++)
    dock.box(timber(j % 2 ? 0x995433 : 0x834326), 53 - j * 0.671, 0.866, -3, 0.654, 0.199, 4.623)
  for (const s of halves)
    for (let k = 0; k < 7; k++)
      dock.cyl(0x80422e, 53 - k * 3.224, 0.366, -3 + s * 2.282, 0.187, 2.427, 0.158, 8)
  dock.finish()
  const forest = sites.build(root)
  for (let j = 0; j < 16; j++) {
    const angle = j * 0.143 - 1.11
    const x = -cos(angle) * 58.844,
      z = sin(angle) * 94.218
    datePalm(forest, x, 0, z, 7 + rand() * 12, j + 4216)
  }
  forest.finish()
  for (let j = 0; j < 13; j++) {
    const d = 1867 + j * 27
    const e = sites.at(d, 0, 0, 0, 225)
    const a = sites.build(e)
    for (const s of halves) {
      if (s === -1 && d > 1963 && d < 2097) continue
      const x = 14.861 + rand() * 6.811
      datePalm(a, s * x, -0.23, -4, 7.413 + rand() * 8.56, d * s)
      datePalm(a, s * (x - 2), -0.23, 3, 7.12 + rand() * 3.41, d * s - 6)
      const p = frame(d)
      p.position.addScaledVector(p.side, s * x)
      sites.reserve(p.position.x, p.position.z, 13)
      if (j % 3 === 0) rosette(e, s * 13.264, 0.081, -2.324, 1.45, d)
      if (s === 1 && j % 2 === 0) shadeSail(a, 13.512, 8.532, 3.189, j / 2)
    }
    a.finish()
  }
}
