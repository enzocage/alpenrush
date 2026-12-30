import * as T from 'three'
import { mesh, random } from './world.js'
import { PI, TAU } from './architecture.js'
import { snow, sides, floe, marker } from './nordic.js'
import { part } from './forge.js'
import { berg } from './icefield.js'
import { animal } from './marine.js'
import { vapor } from './vapor.js'

function school(sites, d, lane, scale, phase, turn) {
  const root = sites.at(d, lane, turn, 29, 270)
  const whale = animal(root, 'whale', 0, -2.61, 0, scale, phase)
  // Derive the point and angle of re-entry from a ballistic arc. The object
  // only returns to the start of its local coordinate frame below the sea.
  const v = 6.112,
    top = 5.716,
    cycle = 5.47
  const plumes = sides.map((s) => {
    const cloud = vapor(root, 0, -1.25, s * 6.784, {
      rise: 6.113,
      drift: -2.114,
      width: 5.838,
      lifetime: 1.04,
      n: 28,
      tint: 0xd6ffff,
      opacity: 0.679,
      phase,
    })
    const g = new T.RingGeometry(0.744, 1, 71, 3)
    const m = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      side: T.DoubleSide,
      color: 0xbbffff,
    })
    const points = g.attributes.position
    for (let i = 0; i < points.count; i++) {
      const n = 1 + 0.088 * Math.sin((i * TAU * 7) / 71) + 0.106 * Math.sin((i * TAU * 4) / 71)
      points.setXY(i, points.getX(i) * n, points.getY(i) * n)
    }
    const ring = mesh(root, g, m, 0, -1.218, s * 6.493)
    ring.rotation.x = -PI / 2
    return (t, a) => {
      const dt = (a - s * 1.078 + cycle) % cycle
      const length = 1.617
      const strength = dt < length ? Math.sin(PI * Math.sqrt(dt / length)) : 0
      ring.visible = dt < 2.1
      ring.scale.set((dt + 0.5) * 3.478, (dt + 0.8) * 4.821, 1)
      m.opacity = Math.max(0, 0.714 - dt * 0.339)
      cloud(t, strength)
    }
  })
  sites.animate(root, (t) => {
    const a = ((t + phase + cycle * 0.5) % cycle) - cycle * 0.5
    whale.obj.position.set(0.717 * a, -1.262 + top - 4.905 * a * a, v * a)
    whale.obj.rotation.set(Math.atan2(9.81 * a, v), 0.112, 0.211 + 0.767 * Math.sin(a * 0.895), 'YXZ')
    whale.obj.visible = Math.abs(a) < 1.972
    whale.animate(t)
    for (const plume of plumes) plume(t, a)
  })
}

function rookery(sites, d, x, count) {
  const root = sites.at(d, x, 0, 6.83, 155)
  const a = sites.build(root),
    rand = random(d * 327)
  const h = 1.481 + rand() * 0.361
  floe(a, 0, 0, 4.114, 7.027, h, rand, 16)
  for (let j = 0; j < 11; j++) {
    const k = (j * TAU) / 11
    a.cyl(0x235274, Math.cos(k) * 4.445, -0.236, 6.374 * Math.sin(k), 1.211, 1.43 + rand(), 0.79, 7)
    a.cyl(snow, Math.cos(k) * 4.445, 0.824, 6.374 * Math.sin(k), 0.821, 0.191, 0.724, 7)
  }
  a.finish()
  const birds = []
  for (let i = 0; i < count; i++) {
    const angle = Math.sign(-x) * (0.387 + rand() * 0.865)
    const b = part(
      'puffin',
      root,
      (rand() - 0.5) * 1.62,
      h - 0.009,
      (i - (count - 1) * 0.5) * 2.126,
      1.114 + rand() * 0.497,
    )
    birds.push({ b, angle, k: rand() * 8 })
  }
  sites.animate(root, (t) => {
    root.position.y = 0.089 * Math.sin(t * 1.68 + d)
    root.rotation.z = 0.021 * Math.cos(t * 1.358 - d)
    for (const { b, angle, k } of birds) {
      b.rotation.set(
        0.103 * Math.sin(t * 3.614 + k),
        angle + 0.42 * Math.cos(t * 1.745 - k),
        0.061 * Math.cos(t * 3.77 + k),
        'YXZ',
      )
    }
  })
}

function gulls(sites) {
  const root = sites.at(1451, 0, 0, 0, 296)
  root.position.y = 10
  const rand = random(8484)
  const shape = []
  const birds = 53
  for (let j = 0; j < birds; j++) {
    const offset = -55 + rand() * 110,
      height = 0.72 + rand() * 12.6
    const radius = 13 + rand() * 40,
      phase = rand() * TAU
    for (const side of sides) {
      const point = (x, y, z) => {
        shape.push(x * side, y, z, offset, height, radius, phase)
      }
      point(0, 0, 0.261)
      point(0.534, 0.248, 0.041)
      point(0, 0, -0.146)
      point(0.534, 0.248, 0.041)
      point(0.934, 0.071, -0.237)
      point(0, 0, -0.146)
    }
  }
  const geo = new T.BufferGeometry(),
    stream = new T.InterleavedBuffer(new Float32Array(shape), 7)
  geo.setAttribute('position', new T.InterleavedBufferAttribute(stream, 3, 0))
  geo.setAttribute('curve', new T.InterleavedBufferAttribute(stream, 4, 3))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 122)
  const time = { value: 0 }
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { seconds: time },
    vertexShader: `
    uniform float seconds;
    attribute vec4 curve;
    varying float tip;
    void main(){
       float a=seconds*.321+curve.w;
       vec3 hub=vec3(curve.z*sin(a),curve.y+1.6*sin(a*2.08),curve.x-curve.z*.621*cos(a));
       vec3 wing=position;
       wing.y+=abs(wing.x)*.387*sin(11.3*seconds+curve.w*39.);
       tip=abs(wing.x);
       wing.xz=mat2(sin(a),-cos(a),cos(a),sin(a))*wing.xz;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(hub+wing,1.);
    }`,
    fragmentShader: `
    varying float tip;
    void main(){
       gl_FragColor=vec4(mix(vec3(.975,.97,.952),vec3(.035,.076,.2),smoothstep(.549,.81,tip)),1.);
    }`,
  })
  mesh(root, geo, m)
  sites.animate(root, (t) => {
    time.value = t
  })
}

export function whaleBay(sites) {
  // Stagger the porpoising arcs so different animals are above the waterline
  // when the driver arrives at different speeds or on subsequent laps.
  school(sites, 1379, -27, 8.514, 3.319, -0.795)
  school(sites, 1434, 29, 9.246, 1.631, 0.932)
  school(sites, 1484, -28, 10.64, 0.473, -0.809)
  school(sites, 1553, 25, 8.781, 4.562, -0.217)
  for (const [d, x, h, r] of [
    [1328, -35, 19, 17],
    [1367, 47, 37, 29],
    [1417, -54, 41, 23],
    [1457, 61, 23, 17],
    [1519, 64, 28, 20],
    [1548, -55, 44, 38],
    [1578, 36, 19, 16],
    [1614, 49, 39, 26],
  ]) {
    const root = sites.at(d, x, 0, r * 0.91, 411)
    berg(sites, root, 0, 0, r, h, r * 0.924, d, 0.266)
  }
  for (const v of [
    [1355, 15, 2],
    [1409, -15, 3],
    [1458, 15.28, 3],
    [1528, -15.71, 2],
    [1576, -15.72, 3],
  ])
    rookery(sites, ...v)
  for (const [d, x] of [
    [1334, 13],
    [1393, 15],
    [1506, 14],
    [1597, -16],
  ])
    marker(sites, d, x, 1.96)
  gulls(sites)
}
