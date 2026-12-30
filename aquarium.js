import * as T from 'three'
import { lamp, sheet, PI, TAU } from './architecture.js'
import { frame } from './track.js'
import { animal } from './marine.js'
import { mesh, random } from './world.js'
const sides = [-1, 1]
const blue = lamp(0x43faff),
  white = lamp(0xe4fdff),
  lilac = lamp(0xa880ff),
  navy = 0x143457,
  blueSteel = 0x2479a6

// A curved gallery follows the samples of the road. The water surface is a
// separate shell, leaving a volume between the glass ribs for the animals.
function tank(sites, parent, local, from, to) {
  const xyz = [],
    index = []
  const n = 36,
    rows = 98
  for (let row = 0; row <= rows; row++) {
    const d = from + ((to - from) * row) / rows
    for (let j = 0; j <= n; j++) {
      const a = (PI * j) / n
      xyz.push(...local(d, 18.425 * Math.cos(a), 18.4 * Math.sin(a) - 0.256))
      if (row < rows && j < n) {
        const i = row * (n + 1) + j
        index.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(index)
  const time = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: { time },
    side: T.DoubleSide,
    vertexShader: `
    varying vec3 at;
    void main(){vec4 world=modelMatrix*vec4(position,1.);at=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}
  `,
    fragmentShader: `
    uniform float time;
    varying vec3 at;
    float ripples(vec2 uv,float t){
       uv+=.21*vec2(sin(1.82*uv.y+t),sin(1.67*uv.x-t))+.07*vec2(sin(3.13*uv.x+1.91*t),sin(3.13*uv.y-t));
       vec2 p=uv*vec2(1.28,1.62);
       float a=sin(p.x+.69*t+1.02*cos(p.y+t))+cos(p.y-t+1.14*sin(p.x*1.381+t));
       return pow(max(0.,1.-abs(a)*.67),11.);
    }
    void main(){
       vec3 p=at*.31;
       float t=time*.52;
       float y=clamp(at.y/18.4,0.,1.);
       vec2 uv=p.xz+vec2(.13,.25)*p.y;
       float pool=ripples(uv,t)*.73+ripples(uv*1.56,-.44*t)*.46;
       float ray=sin(p.x*1.81+p.y*.63+sin(p.z*.71)*1.48-t)+.44*sin(p.x*2.7+.317*p.y+p.z+t);
       float caustic=pow(y,4.)*pool;
       vec3 sea=mix(vec3(.0015,.008,.077),vec3(.006,.45,.594),y*y);
       sea+=vec3(.013,.175,.203)*max(ray,0.)*(.101+y*.725);
       sea+=vec3(.423,.788,.661)*caustic;
       float dist=length(at-cameraPosition);
       gl_FragColor=vec4(mix(sea,vec3(.026,.109,.219),smoothstep(26.,110.,dist)),1.);
       #include <colorspace_fragment>
    }
  `,
  })
  mesh(parent, g, mat)
  sites.animate(parent, (t) => {
    time.value = t
  })
}
function frameArch(sites, d, end) {
  const root = sites.at(d, 0, 0, end ? 17 : 0, 218)
  const a = sites.build(root)
  const n = 20
  // The outside of the aquarium is also visible from the last hairpin.
  const outer = (i, radius, depth = 0) => [
    radius * Math.cos((i * PI) / n),
    radius * Math.sin((i * PI) / n) - 0.256,
    depth,
  ]
  for (let i = 0; i < n; i++) {
    a.beam(blueSteel, outer(i, 18.48), outer(i + 1, 18.48), 0.51, 0.72)
    a.beam(i % 5 === 0 ? white : lilac, outer(i, 18.786), outer(i + 1, 18.786), 0.126, 0.21)
  }
  for (const s of sides) {
    a.box(sheet(navy), s * 18.31, 0.54, 0, 1.66, 6.6, 2.4)
    a.box(blue, s * 19.22, 2.13, 0, 0.165, 2.66, 0.47)
  }
  const pos = (t, r, z = 0) => [
    Math.cos((t * PI) / n) * r,
    1.037 + Math.sin((t * PI) / n) * r * 0.798,
    z,
  ]
  for (let j = 0; j < n; j++) {
    const c = j % 5 === 0 ? blueSteel : navy
    a.beam(c, pos(j, 10.76), pos(j + 1, 10.76), end ? 1.19 : 0.521, end ? 1.523 : 0.616)
    a.beam(
      j % 5 === 0 ? white : blue,
      pos(j, 10.442, end ? 0.848 : 0.331),
      pos(j + 1, 10.442, end ? 0.848 : 0.331),
      end ? 0.193 : 0.091,
    )
    if (end) {
      a.beam(sheet(0x34507b), pos(j, 13.43), pos(j + 1, 13.43), 1.188, 1.41)
      a.beam(lilac, pos(j, 13.48, 0.751), pos(j + 1, 13.48, 0.751), 0.187)
      a.beam(0x405778, pos(j, 10.599), pos(j + 1, 13.57), 0.496, 0.578)
    }
  }
  for (const s of sides) {
    a.box(navy, s * 10.817, 0.467, 0, 1.56, 2.214, end ? 2 : 0.73)
    if (end) {
      a.cyl(sheet(0x32669b), s * 13.383, 3.664, 0, 1.245, 9.992, 1.133, 12)
      for (let j = 0; j < 5; j++)
        a.cyl(j % 2 ? blue : white, s * 13.383, 2.175 + j * 0.771, 0, 1.315, 0.17, 1.315, 12)
    }
  }
  if (end) {
    a.box(0x07192c, 0, 9.92, 1.107, 11.925, 3.181, 0.836)
    sites.panel(root, 10, 0, 9.88, 1.552, 11.621, 2.926)
    sites.flare(root, 0x27eaff, 0, 10.132, 1.806, 19, 7, 0, 0.543)
  }
  a.finish(false)
}

function shoal(sites, root, x, y) {
  const rand = random(847 + Math.round(y * 80))
  const n = 70
  // Diamond tails, fins and bodies share a single instance batch.
  const g = new T.BufferGeometry()
  const p = []
  const nose = [0, 0, 0.66],
    tail = [0, 0, -0.489]
  const belt = [
    [0.122, 0, 0.04],
    [0, 0.2, 0.04],
    [-0.122, 0, 0.04],
    [0, -0.177, 0.04],
  ]
  for (let i = 0; i < 4; i++)
    p.push(...nose, ...belt[i], ...belt[(i + 1) % 4], ...tail, ...belt[(i + 1) % 4], ...belt[i])
  p.push(...tail, 0, 0.211, -0.737, 0, -0.211, -0.737)
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const m = new T.InstancedMesh(g, mat, n)
  root.add(m)
  const data = Array.from({ length: n }, (_, i) => {
    m.setColorAt(i, new T.Color(i % 5 === 0 ? 0xffbb39 : 0x99ecff))
    const z = (rand() - 0.5) * 17
    return [rand() - 0.5, (rand() - 0.5) * 2.57, z, 0.29 + rand() * 0.713]
  })
  const tmp = new T.Object3D()
  m.frustumCulled = false
  sites.animate(root, (t) => {
    for (const [i, [ox, oy, z, r]] of data.entries()) {
      tmp.position.set(
        x + ox * 3.89 + Math.sin(t * 1.733 + z) * 0.537,
        y + oy + Math.sin(t * 1.144 + i) * 0.467,
        ((z + 8.5 + t * 2.144) % 17) - 8.5,
      )
      tmp.rotation.y = 0.283 * Math.sin(z + t * 3.4)
      tmp.scale.setScalar(r)
      tmp.updateMatrix()
      m.setMatrixAt(i, tmp.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
}
export function reef(sites) {
  const from = 1652,
    to = 1886
  const root = sites.at(1769, 0, 0, 0, 344)
  const local = (d, x, y) => {
    const f = frame(d)
    f.position.addScaledVector(f.side, x)
    f.position.y = y
    return root.worldToLocal(f.position).toArray()
  }
  tank(sites, root, local, from, to)
  const coralBase = new T.IcosahedronGeometry(1, 1)
  const coralTip = new T.IcosahedronGeometry(1)
  for (const [d, s] of [
    [1694, -1],
    [1776, 1],
    [1826, 1],
  ]) {
    const sign = sites.at(d, s * 18.72, s * PI * 0.5, 0, 235)
    const backing = sites.build(sign)
    backing.box(navy, 0, 8.35, 0, 19.34, 5.08, 0.864)
    for (const x of [-7, 7]) backing.box(blueSteel, x, 3.8, 0, 0.63, 11.3, 0.57)
    backing.finish(false)
    sites.panel(sign, 10, 0, 8.35, 0.46, 19, 4.75)
  }
  for (let i = 0; i <= 13; i++) frameArch(sites, from + i * 18, i === 0 || i === 13)
  // Each segment sits in a separate road frame rather than stretching one
  // straight building around the hairpin.
  for (let k = 0; k < 13; k++) {
    const d = from + k * 18 + 9
    const section = sites.at(d, 0, 0, 17, 144)
    const walls = sites.build(section)
    for (const s of sides) {
      const x = s * 11.54
      walls.box(sheet(0x085066), x, 0.627, 0, 2.4, 1.951, 19.65)
      walls.box(k % 2 === 0 ? blue : lilac, x - s * 1.173, 1.602, 0, 0.172, 0.143, 19.64)
      walls.box(white, x - s * 1.235, 0.966, 0, 0.127, 0.097, 19.64)
      for (let j = 0; j < 12; j++) {
        const z = (j - 5.5) * 1.48
        const h = 1.86 + 0.84 * Math.cos(1.63 * j + k)
        walls.add(coralBase, 0x116c79, s * 13.483, h - 0.735, z, 1.332, h * 0.683, 1.127)
        walls.cyl(j % 2 ? 0xd5816d : 0x5695a3, s * 13.671, h + 0.639, z, 0.201, 1.586, 0.096, 6)
        for (let p = 0; p < 3; p++) {
          const q = (p - 1) * 0.485
          walls.rod(
            p % 2 ? 0x88aa97 : 0xe78c82,
            [s * 13.671, h + 0.946, z],
            [s * 13.5 + q, h + 1.771, z + q],
            0.087,
            5,
          )
          walls.add(coralTip, j % 2 ? lilac : blue, s * 13.49 + q, h + 1.777, z + q, 0.121, 0.121, 0.121)
        }
      }
    }
    walls.finish(false)
    if (k % 2 === 0) shoal(sites, section, (k % 4 === 0 ? -1 : 1) * 11.743, 3.98)
    if ([1, 4, 8, 11].includes(k)) {
      const fish = animal(
        section,
        k === 4 ? 'whale' : 'manta',
        0,
        8.35,
        0,
        k === 4 ? 6.605 : 4.39,
        k * 0.545,
      )
      const dir = k % 2 ? -1 : 1
      sites.animate(section, (t) => {
        fish.animate(t)
        fish.obj.rotation.y = dir * (k === 4 ? 1.312 : 0.41) + Math.sin(t * 0.252) * 0.176
        fish.obj.rotation.z = 0.137 * Math.cos(0.92 * t + k)
        fish.obj.position.x = 2.274 * Math.sin(t * 0.54 + k)
        fish.obj.position.y = 8.023 + Math.sin(0.746 * t + k) * 0.446
        fish.obj.position.z = 3.715 * Math.sin(t * 0.319 + k)
      })
    }
    if (k % 3 === 0)
      for (let j = 0; j < 3; j++) {
        const x = (k % 2 ? 1 : -1) * (11.728 + j * 0.722)
        const jelly = animal(
          section,
          'jelly',
          x,
          5 + j - 0.61,
          4.4 - j * 4.52,
          1.136 + j * 0.441,
          j * 1.7,
        )
        const halo = sites.flare(
          section,
          0xff38eb,
          x,
          5 + j,
          4.41 - j * 4.52,
          4.327,
          5.104,
          PI * 0.32,
          0.4,
        )
        sites.animate(section, (t) => {
          jelly.animate(t)
          jelly.obj.position.y = halo.position.y = 5.263 + j + 0.416 * Math.sin(t * 1.49 + j)
          jelly.obj.rotation.z = 0.28 * Math.cos(0.77 * t)
        })
      }
  }
}
