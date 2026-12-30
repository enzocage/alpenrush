import * as T from 'three'
import { PI, TAU, sheet, lamp } from './architecture.js'
import {
  snow,
  zinc,
  navy,
  red,
  orange,
  light,
  blue,
  signal,
  rail,
  sides,
  raisedSign,
  loc,
} from './nordic.js'
import { random, mesh } from './world.js'
import { vapor } from './vapor.js'
import { part } from './forge.js'

const lava = 0x323346,
  ochre = 0xc86a32

// Render hundreds of water jets in one draw. Each droplet keeps the same
// velocity throughout its flight even as the pressure of the source changes.
export function spray(root, seed, y, height, period, phase, spread = 2.3, total = 316) {
  const rand = random(2163 + seed * 44)
  const geo = new T.InstancedBufferGeometry()
  geo.copy(new T.IcosahedronGeometry(1, 0))
  const data = []
  for (let i = 0; i < total; i++) data.push(rand(), rand() * TAU, rand(), rand())
  geo.setAttribute('particle', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  geo.instanceCount = total
  const time = { value: 0 }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      seconds: time,
      maxRise: { value: height },
      period: { value: period },
      spread: { value: spread },
    },
    vertexShader: `
    uniform float seconds,maxRise,period,spread;
    attribute vec4 particle;
    varying float shine,alpha;
    void main(){
      float peak=sqrt(19.62*maxRise)*(.55+.45*particle.z);
      float life=2.*peak/9.81;
      float age=fract(seconds/period+particle.x)*period;
      float pressure=clamp(1.02-abs(particle.x-.45)*2.22,0.,1.);
      peak*=pressure;
      float fall=max(0.,age*(peak-4.905*age));
      float dist=spread*(.074+.82*age)*pow(particle.w,1.3);
      vec3 p=vec3(dist*cos(particle.y)+.38*age,fall,dist*sin(particle.y));
      float size=(.07+.229*(1.-particle.z))*(.67+particle.w);
      p+=position*size*vec3(1.,.79+abs(peak-9.81*age)*.21,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      shine=.5+.4*cos(particle.y)+.12*abs(normal.x);
      alpha=clamp(fall*3.,0.,1.)*(.44+.4*particle.z);
      if(fall<=.001||age>life)gl_Position=vec4(3.,3.,3.,1.);
    }`,
    fragmentShader: `
    varying float shine,alpha;
    void main(){
      gl_FragColor=vec4(mix(vec3(.139,.65,.947),vec3(.917,1.,1.),shine),alpha);
      #include <colorspace_fragment>
    }`,
  })
  const o = mesh(root, geo, m, 0, y, 0)
  o.frustumCulled = false
  return (t) => {
    time.value = phase + t
  }
}

function vent(sites, d, lane, scale, h, phase) {
  const root = sites.at(d, lane, 0, 9 * scale, 223)
  const a = sites.build(root),
    rand = random(d * 371)
  // Tilted basalt pillars ring the sinter terraces. Dark stone, copper and
  // white mineral seams are picked out in separate bands around each pool.
  for (let i = 0; i < 32; i++) {
    const k = (i * TAU) / 32
    const x = Math.sin(k),
      z = Math.cos(k)
    const heat = 1 + 0.64 * Math.cos(5 * k) + 0.04 * Math.sin(13 * k)
    const r = 6.918 + rand() * 0.884
    const rise = 1.011 + heat * 2.412 * (0.53 + 0.47 * x * Math.sign(lane)) + rand() * 0.615
    a.cyl(i % 3 ? lava : 0x474057, x * r, rise * 0.5 - 1.164, z * r, 1.163, rise + 0.732, 1.154, 6)
    a.cyl(i % 3 ? snow : 0x90aad5, x * r, rise - 0.801, z * r, 1.132, 0.134, 1.111, 6)
    a.cyl(ochre, x * r * 0.742, -0.328, z * r * 0.742, 1.195, 2.156, 1.159, 7)
    a.cyl(i % 2 ? 0xf9b348 : 0xffdd9b, x * r * 0.742, 0.767, z * r * 0.742, 1.138, 0.144, 1.163, 7)
    if (i % 3 === 0) a.sphere(light, x * 4.29, 0.732, z * 4.29, 0.276, 0.096, 0.32)
  }
  a.cyl(0x66505b, 0, -0.469, 0, 6.311, 2.404, 6.186, 42)
  a.cyl(lamp(0x27efdf), 0, 0.742, 0, 5.51, 0.056, 5.499, 40)
  a.cyl(lamp(0x7affff), 0, 0.788, 0, 2.62, 0.054, 2.633, 40)
  a.cyl(snow, 0, 0.819, 0, 1.247, 0.111, 1.124)
  a.finish()
  root.scale.setScalar(scale)
  const plume = vapor(root, 0, 0.88, 0, {
    rise: h * 0.916,
    drift: -4.671,
    width: 3.481,
    lifetime: 2.215,
    opacity: 0.61,
    phase,
    tint: 0xd9fbff,
    n: 28,
  })
  const mist = vapor(root, 0, 0.92, 0, {
    rise: 2.171,
    drift: -5.174,
    width: 3.427,
    lifetime: 3.65,
    opacity: 0.49,
    tint: 0xb6ffff,
  })
  const jet = spray(root, d, 0.84, h, 5.83, phase, 1.07, 510)
  sites.animate(root, (t) => {
    jet(t)
    mist(t)
    plume(t, 0.52 + 0.45 * Math.sin(((t + phase - 2.526) * TAU) / 5.83))
  })
}

function plant(sites, d, lane, scale, phase) {
  const root = sites.at(d, lane, 0, 15 * scale, 349)
  const a = sites.build(root)
  a.cyl(lava, 0, -0.261, 0, 12.499, 2.717, 11.771, 16)
  a.cyl(snow, 0, 1.14, 0, 11.76, 0.203, 11.586, 16)
  a.cyl(navy, 0, 1.899, 0, 10.523, 1.532, 10.321, 24)
  a.cyl(sheet(orange), 0, 4.451, 0, 9.731, 3.951, 9.624, 24)
  a.cyl(navy, 0, 5.333, 0, 9.896, 1.323, 9.842, 24)
  a.cyl(snow, 0, 6.429, 0, 10.213, 0.333, 10.224, 24)
  for (let j = 0; j < 24; j++) {
    const k = (j * PI) / 12
    a.box(j % 3 ? light : blue, 9.815 * Math.sin(k), 5.41, 9.815 * Math.cos(k), 2.026, 0.918, 0.172, k)
  }
  // Cooling tower with a narrowing throat, strengthening hoops, inspection
  // stair and a vertical exhaust, visible from both approaches to the pass.
  let prev
  for (const [y, r] of [
    [6.5, 8.36],
    [8.6, 7.77],
    [12.5, 6.23],
    [15.9, 5.68],
    [19, 5.764],
    [21.4, 6.207],
    [24.6, 7.451],
  ]) {
    if (prev) {
      const [py, pr] = prev
      a.cyl(y > 20 ? sheet(red) : sheet(0xccd0dd), 0, (py + y) * 0.5, 0, pr, y - py, r, 36)
    }
    a.cyl(y > 23 ? snow : zinc, 0, y, 0, r + 0.18, 0.187, r + 0.183, 36)
    prev = [y, r]
  }
  a.cyl(navy, 0, 24.71, 0, 6.853, 0.175, 6.853, 36)
  for (let j = 0; j < 6; j++) {
    const k = (j * PI) / 3
    a.sphere(signal, 7.012 * Math.sin(k), 24.951, 7.012 * Math.cos(k), 0.212)
  }
  a.cyl(zinc, 7.156, 13.725, 2.54, 0.166, 15.123, 0.17)
  const pos = (t) => [Math.sin(t) * 8.041, 8 + t * 1.731, Math.cos(t) * 8.041]
  for (let j = 0; j < 32; j++) {
    const k = j * 0.278
    a.box(navy, ...pos(k), 2.331, 0.14, 0.933, k)
    const p = pos(k)
    p[0] *= 1.045
    p[2] *= 1.045
    a.rod(zinc, p, [p[0], p[1] + 1, p[2]], 0.056)
    const q = pos(k + 0.278)
    a.rod(orange, [p[0], p[1] + 1, p[2]], [q[0] * 1.045, q[1] + 1, q[2] * 1.045], 0.073)
  }
  a.finish()
  root.scale.setScalar(scale)
  const cloud = vapor(root, 0, 24.83, 0, {
    rise: 20,
    drift: -14.76,
    width: 9.33,
    lifetime: 5.54,
    opacity: 0.44,
    tint: 0xf9f1fb,
    phase,
    n: 24,
  })
  sites.animate(root, (t) => cloud(t))
}

function pressure(sites, d) {
  const root = sites.at(d, 0, 0, 23)
  const a = sites.build(root)
  for (const s of sides) {
    a.box(sheet(zinc), 13.479 * s, -0.137, 0, 8.29, 3.33, 10.74)
    for (const z of [-3.61, 3.61]) {
      a.box(navy, s * 10.256, 5.109, z, 0.422, 8.17, 0.422)
      a.box(navy, s * 15.215, 5.109, z, 0.434, 8.17, 0.434)
      for (let j = 0; j < 3; j++) {
        const y = 1.431 + 2.356 * j
        a.beam(orange, [10.256 * s, y, z], [15.215 * s, y + 2.353, z], 0.234)
        a.beam(orange, [15.215 * s, y, z], [10.256 * s, y + 2.353, z], 0.234)
      }
    }
  }
  for (const [y, z, r, c] of [
    [7.284, -2.496, 0.718, 0xee792a],
    [8.38, 1.22, 1.176, red],
    [10.316, 1.22, 0.532, snow],
  ]) {
    const R = 2.638
    a.rod(c, [-11.172, y, z], [11.172, y, z], r, 22)
    for (let i = -6; i <= 6; i++) {
      a.rod(navy, [i * 1.78 - 0.083, y, z], [i * 1.78 + 0.082, y, z], r * 1.133, 22)
      a.rod(orange, [i * 1.78 - 0.027, y, z], [i * 1.78 + 0.027, y, z], r * 1.145, 22)
    }
    for (const s of sides) {
      const elbow = (k) => [s * (11.172 + R * Math.sin(k)), y - R + R * Math.cos(k), z]
      for (let j = 0; j < 9; j++) {
        const k = (j * PI) / 18
        a.rod(c, elbow(k - 0.014), elbow(k + PI / 18 + 0.014), r, 16)
      }
      a.rod(c, elbow(PI / 2), [13.81 * s, 1.032, z], r, 18)
    }
  }
  for (const s of sides) {
    a.box(navy, 0, 6.468, s * 3.514, 24.83, 0.281, 0.317)
    a.box(light, 0, 6.313, s * 3.599, 20.412, 0.134, 0.134)
    rail(a, [-10.33, 6.557, s * 3.511], [10.33, 6.557, s * 3.511], 14, 0.98, orange)
    a.box(sheet(navy), s * 11.543, 10.19, 3.377, 5.778, 5.217, 0.599)
    const fan = part('turbine', root, s * 11.543, 10.19, 3.797, 2.418)
    sites.animate(root, (t) => {
      fan.rotation.z = t * s * 3.693
    })
  }
  a.finish()
  raisedSign(root, 'GEOTHERM', 7.717, 1.719, 0, 8.558, 2.735, 0, '#ffb747')
}

export function geothermal(sites) {
  for (const [d, x, s, h, t] of [
    [1061, -22, 1.07, 14, 1.21],
    [1093, 20, 1.04, 18, 3.45],
    [1134, -22, 1.169, 13, 0.439],
    [1208, 23, 1.16, 19, 1.312],
    [1264, -24, 1.171, 14, 4.65],
    [1298, 26, 1.071, 16, 2.342],
  ])
    vent(sites, d, x, s, h, t)
  for (const [d, x, s] of [
    [1102, -43, 0.719],
    [1133, 37, 1.043],
    [1168, -34, 1.042],
    [1205, -35, 0.814],
    [1251, 38, 1.33],
    [1285, -53, 0.761],
  ])
    plant(sites, d, x, s, d)
  pressure(sites, 1173)
  const root = sites.at(1185)
  const a = sites.build(root)
  for (const s of sides) {
    for (let j = 0; j < 41; j++) {
      const d = 1052 + j * 6.37
      const p = loc(root, d, s * 10.614, 1.482),
        q = loc(root, d + 6.382, s * 10.614, 1.482)
      a.rod(j % 2 ? 0xc58550 : 0xd6542a, p, q, 0.362, 12)
      a.cyl(navy, p[0], 0.065, p[2], 0.239, 3.066, 0.237, 8)
      a.rod(zinc, p, loc(root, d + 0.311, s * 10.614, 1.482), 0.432, 12)
    }
  }
  a.finish(false)
}
