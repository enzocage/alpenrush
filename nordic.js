import * as T from 'three'
import { groupAt, lamp, PI, TAU } from './architecture.js'
import { random, mesh, paint } from './world.js'
import { part } from './forge.js'
import { frame } from './track.js'

export const snow = 0xf5fbff,
  zinc = 0x7894ad,
  navy = 0x172b52,
  red = 0xe03c1f,
  orange = 0xff7229
export const light = lamp(0xffcb78),
  gold = lamp(0xffac47),
  blue = lamp(0x61fafa),
  signal = lamp(0xff372c)
export const sides = [-1, 1]

// A clipped, wind-scoured edge and two-tone waterline distinguish the floating
// plates from the sheer bergs. Merge whole rafts into their parent shoreline.
export function floe(a, x, z, r, w, top, rand, n = 12) {
  const row = Array.from({ length: n }, (_, i) => {
    const angle = (i * TAU) / n
    const stretch = 0.871 + rand() * 0.21
    const px = Math.cos(angle) * r * stretch,
      pz = Math.sin(angle) * w * stretch
    return [
      [x + px * 0.83, -1.89, z + pz * 0.81],
      [x + px, -0.87, z + pz],
      [x + px * 0.936, top - 0.18 - rand() * 0.169, z + pz * 0.945],
      [x + px * 0.874, top - 0.032 * rand(), z + pz * 0.86],
    ]
  })
  for (let i = 0; i < n; i++) {
    const u = row[i],
      v = row[(i + 1) % n]
    for (let j = 0; j < 3; j++) a.face([0x287396, 0x68cbd9, 0xc0eefe][j], u[j], v[j], v[j + 1], u[j + 1])
    a.face(snow, u[3], v[3], [x, top, z])
  }
}

export function marker(sites, d, lane, scale = 1.52) {
  const root = sites.at(d, lane, 0, 4.7, 210)
  const obj = part('buoy', root, 0, -1.13, 0, scale)
  const phase = d * 0.44
  const a = sites.build(root, 0, -1.22)
  for (let i = 0; i < 14; i++) {
    const k = (i * TAU) / 14
    a.box(
      0x8fe6ed,
      Math.sin(k) * scale * 0.763,
      0,
      Math.cos(k) * scale * 0.763,
      scale * 0.237,
      0.044,
      0.123,
      k,
    )
  }
  a.finish(false)
  sites.animate(root, (t) => {
    obj.rotation.set(0.113 * Math.cos(1.37 * t + phase), phase, 0.089 * Math.sin(2 * t + phase))
    obj.position.y = -1.071 + 0.132 * Math.sin(2.35 * t + phase)
  })
}

export function rail(a, p, q, count = 9, height = 1.09, col = zinc) {
  const pos = (u, h) => [
    p[0] + u * (q[0] - p[0]),
    p[1] + h + u * (q[1] - p[1]),
    p[2] + u * (q[2] - p[2]),
  ]
  for (let i = 0; i <= count; i++) a.rod(col, pos(i / count, 0), pos(i / count, height), 0.053, 5)
  for (const h of [0.49, 1]) a.rod(col, pos(0, h * height), pos(1, h * height), 0.051, 6)
}

export function raisedSign(parent, text, w, h, x, y, z, angle = 0, col = '#ffbe53', bg = '#152849') {
  const map = paint(1024, 256, (ctx) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 256)
    ctx.strokeStyle = col
    ctx.lineWidth = 7
    ctx.strokeRect(13, 13, 998, 230)
    ctx.font = '900 italic 158px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = col
    ctx.fillText(text, 512, 136, 905)
  })
  const sign = mesh(parent, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), x, y, z)
  sign.rotation.y = angle
  return sign
}

export function loc(root, d, x, y) {
  const f = frame(d)
  const dst = f.position.addScaledVector(f.side, x)
  dst.y = y
  return root.worldToLocal(dst).toArray()
}

export function rotatingLight(sites, root, x, y, z, reach = 73) {
  const housing = groupAt(root, x, y, z)
  const a = sites.build(housing)
  for (const s of sides) {
    a.cyl(navy, 0, 0, 0.54 * s, 0.681, 0.391, 0.68, 24, 0, PI / 2)
    a.cyl(lamp(0xfff6ac), 0, 0, 0.761 * s, 0.579, 0.098, 0.545, 32, 0, PI / 2)
  }
  a.finish(false)
  // Tapered beam with a soft falloff. It stays above the road and never
  // washes over the windscreen, even from the elevated camera.
  const g = new T.CylinderGeometry(0.488, 5.75, reach, 36, 1, true)
  g.translate(0, -reach * 0.5, 0)
  g.rotateX(-PI * 0.5)
  const m = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
    varying vec2 q;
    varying float edge;
    void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      edge=abs(dot(normalize(normalMatrix*normal),normalize(view.xyz)));
      q=uv; gl_Position=projectionMatrix*view;
    }`,
    fragmentShader: `
    varying vec2 q; varying float edge;
    void main(){
      float a=pow(q.y,1.56)*(.022+.205*smoothstep(.03,.81,edge));
      gl_FragColor=vec4(1.,.839,.431,a);
    }`,
  })
  mesh(housing, g, m)
  mesh(housing, g, m).rotation.y = PI
  sites.animate(root, (t) => {
    housing.rotation.y = t * 0.843 + 0.83
  })
}

// A deterministic strip of ice debris, using the local road normal so the
// small pieces never cut across a bend. Larger sites reserve their own bays.
export function driftIce(sites) {
  const rand = random(663)
  for (let i = 0; i < 22; i++) {
    const root = sites.at(i * 100 + 50, 0, 0, 0, 218)
    const a = sites.build(root)
    for (let j = 0; j < 23; j++) {
      const d = i * 100 + rand() * 100
      if ((d > 492 && d < 750) || (d > 1045 && d < 1320)) continue
      const f = frame(d)
      const lane = (rand() < 0.5 ? -1 : 1) * (11 + rand() * 24)
      const size = 0.41 + Math.pow(rand(), 1.66) * 2.12
      const p = f.position.addScaledVector(f.side, lane)
      if (sites.blocked(p.x, p.z, size)) continue
      root.worldToLocal(p)
      floe(a, p.x, p.z, size, 0.63 * size, -0.67 + rand() * 0.34, rand, 6)
    }
    a.finish(false)
  }
}
