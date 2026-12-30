import * as T from 'three'
import { mesh, random } from './world.js'
import { frame } from './track.js'
import { lamp, PI, TAU } from './architecture.js'
import { loc, sides, navy, blue } from './nordic.js'

// The entire formation uses the same world coordinates for the coloured
// pressure bands and frost grains. Different angles expose different layers.
function blueIce(sites) {
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  const time = { value: 0 }
  sites.animate(sites.scene, (t) => {
    time.value = t
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time
    shader.uniforms.iceFrost = { value: sites.weatherMap }
    shader.vertexShader =
      'varying vec3 iceWorld;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       iceWorld=(modelMatrix*vec4(transformed,1.)).xyz;
     `,
      )
    shader.fragmentShader =
      'varying vec3 iceWorld;uniform sampler2D iceFrost;uniform float seconds;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       vec3 p=iceWorld;
       vec3 face=normalize(cross(dFdx(p),dFdy(p)));
       vec3 view=normalize(cameraPosition-p);
       float facing=clamp(abs(dot(face,view)),0.,1.);
       vec2 st=vec2(dot(p.xz,vec2(.121,.082)),p.y*.133+p.x*.027-p.z*.053);
       vec4 frost=texture2D(iceFrost,st);
       float slope=sin(p.x*.237+p.z*.161)+.397*sin(p.z*.623+.176*p.x);
       float layer=p.y+.33*slope+p.x*.072-p.z*.102+frost.r*.147;
       float band=sin(layer*1.325+.67*cos(.578*layer))+.32*cos(layer*5.116);
       float vein=smoothstep(.924,1.,cos(layer*.93+sin(p.x*.58+p.y*.23)+slope*.26));
       float split=smoothstep(.987,1.,cos(p.x*.842+p.z*1.447+p.y*.321+slope*.523+cos(1.116*p.y+.921*layer)*.34));
       float rim=pow(1.-facing,3.);
       float side=.6+.35*abs(dot(face,vec3(-.72,.47,.51)));
       vec3 base=outgoingLight;
       float white=smoothstep(.39,.91,base.r);
       vec3 edge=vec3(.195,.636,.897)*rim;
       vec3 bubbles=vec3(.45,.674,.841)*(.344*frost.b+.134*vein+.21*split);
       float fine=dot(frost.rg*2.-1.,vec2(.43,-.65));
       float flare=pow(max(0.,dot(reflect(-view,face),normalize(vec3(.139,.65,-.749)))),27.);
       float shaft=sin(p.x*.557+p.z*.25+.36*sin(p.y*.54)+seconds*.473);
       float sun=smoothstep(0.,1.,.51+shaft*.47);
       vec3 glow=vec3(.008,.113,.196)*sun*sun;
       outgoingLight=base*(side+.061*band+.139*fine)+mix(glow+bubbles+edge,vec3(.076),white);
       outgoingLight+=vec3(.68,.921,1.)*(.44*flare+.286*white);
       #include <opaque_fragment>
     `,
      )
  }
  return mat
}

function iceShell(sites, root) {
  const pos = [],
    rgb = [],
    idx = []
  const color = new T.Color()
  function point(p, c, m = 1) {
    const j = pos.length / 3
    pos.push(...p)
    color.set(c)
    rgb.push(color.r * m, color.g * m, color.b * m)
    return j
  }
  function face(a, b, c, d) {
    idx.push(a, b, c)
    if (d !== undefined) idx.push(c, d, a)
  }
  function band(row, next, loop = true) {
    for (let i = 0; i < row.length - (loop ? 0 : 1); i++) {
      const j = (i + 1) % row.length
      face(row[i], row[j], next[j], next[i])
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geo.setIndex(idx)
    sites.iceMaterial ??= blueIce(sites)
    return mesh(root, geo, sites.iceMaterial)
  }
  return { point, face, band, finish }
}

// Offset drift fractures and capped shelves. Adjacent columns share a
// prevailing lean but have independent fracture heights and snow thicknesses.
export function berg(sites, parent, x, z, r, h, w, seed, style = 0.4) {
  const rand = random(6514 + seed * 129)
  const tilt = (rand() - 0.5) * 0.49
  const crest = rand() * TAU
  const g = iceShell(sites, parent)
  const count = h > 19 ? 10 : 7
  for (let j = 0; j < count; j++) {
    const a = crest + (j * TAU) / (count - 1)
    const center = j === 0
    const px = x + (center ? 0 : r * 0.595 * Math.cos(a)),
      pz = z + (center ? 0 : w * 0.588 * Math.sin(a))
    const b = center ? 0.778 : 0.291 + rand() * 0.215
    const height = h * (center ? 1 : 0.25 + rand() * 0.599)
    const top = style + 0.133 * rand()
    const n = center ? 15 : 9
    const twist = rand() - 0.5
    const sample = Array.from({ length: n }, (_, i) => {
      const k = (TAU * (i + 0.22 * rand())) / n
      return [
        Math.cos(k),
        Math.sin(k),
        0.79 + rand() * 0.273,
        (rand() - 0.5) * 0.156 + 0.096 * Math.sin(2 * k + crest),
      ]
    })
    let last
    for (const [f, width, c] of [
      [-0.157, 1.14, 0x13507e],
      [0.04, 1, 0x0a7395],
      [0.167, 0.992, 0x21979f],
      [0.339, 0.891, 0x188fa1],
      [0.74, top + 0.182, 0x5099bc],
      [0.835, top + 0.191, 0x66c2d7],
      [0.944, top + 0.025, 0x9fe5f6],
      [0.962, top + 0.046, 0xe3fbff],
      [1, top * 0.869, 0xf5ffff],
    ]) {
      const row = sample.map(([u, v, k, fault]) => {
        const offset = Math.max(0, f)
        const reach = (width + twist * offset * 0.17) * b * k
        const X = px + r * (u * reach + offset * tilt)
        const Y = f < 0 ? -2.451 : height * (f + fault * offset * offset) - 0.949
        const Z = pz + w * (v * reach + offset * twist * 0.186)
        return g.point([X, Y, Z], c, 0.83 + 0.27 * rand())
      })
      if (last) g.band(last, row)
      last = row
    }
    const cap = g.point([px + r * tilt, height - 0.818, pz + w * twist * 0.186], 0xf5ffff)
    for (let i = 0; i < n; i++) g.face(last[i], last[(i + 1) % n], cap)
  }
  return g.finish()
}

function needles(g, root, d, x, y, rise, thick, lean, rand) {
  const k = TAU * rand()
  let prev
  for (const [f, r, c] of [
    [0, 1.15, 0x2778ae],
    [0.53, 0.738, 0x42cfe2],
    [0.831, 0.447, 0x84f2fd],
    [1, 0.013, 0xeefeff],
  ]) {
    const ring = Array.from({ length: 6 }, (_, i) => {
      const a = (i * TAU) / 6 + k
      return g.point(
        loc(root, d + Math.cos(a) * thick * r, x + Math.sin(a) * thick * r + lean * f, y + rise * f),
        c,
        0.691 + rand() * 0.512,
      )
    })
    if (prev) g.band(prev, ring)
    prev = ring
  }
}

function cavern(sites, from, to, phase) {
  const d0 = (from + to) / 2
  const root = sites.at(d0, 0, 0, 0, 327)
  const rand = random(66534 + from)
  const g = iceShell(sites, root)
  const rows = Math.ceil((to - from) * 0.55),
    n = 25
  let inner, outer
  for (let j = 0; j <= rows; j++) {
    const d = from + ((to - from) * j) / rows
    const f = frame(d)
    if (j % 4 === 0) sites.reserve(f.position.x, f.position.z, 22)
    const wave = Math.cos(d * 0.126 + phase)
    const width = 11.578 + 0.627 * Math.sin(d * 0.263) + 0.593 * wave
    const h = 14.332 + 1.79 * wave + 1.72 * Math.cos(0.32 * d)
    const inRow = [],
      outRow = []
    for (let i = 0; i <= n; i++) {
      const a = (i * PI) / n
      const ca = Math.cos(a),
        sa = Math.sin(a)
      const t = Math.sin(i * 1.496 + d * 0.116) + Math.cos(i * 0.496 + 0.41 * d)
      const jitter = rand() - 0.5
      const dx = width + 0.452 * jitter + 0.274 * t
      const y = -1.85 + sa * (h + 0.749 * t + 0.931 * jitter)
      // Keep the sidewalls outside the shoulders until above camera height.
      const skirt = 9.49 * Math.max(0, 1 - Math.max(0, y - 4.9) / 4.3)
      const x = Math.sign(ca) * Math.max(Math.abs(ca * dx), skirt)
      const c = i < 3 || i > n - 3 ? 0x0d6087 : sa > 0.76 ? 0x0b306b : 0x155097
      const rim = j === 0 || j === rows
      inRow.push(g.point(loc(root, d, x, y), rim ? 0x72d9e7 : c, 0.837 + rand() * 0.294 + 0.241 * t))
      outRow.push(
        g.point(
          loc(root, d, ca * (22.73 + 1.081 * t), -1.813 + sa * (29 + wave * 4.12 + 3.455 * t)),
          sa > 0.83 ? 0xd4f4ff : 0x64adc7,
          0.88 + 0.188 * jitter,
        ),
      )
    }
    if (inner) {
      g.band(inner, inRow, false)
      g.band(outer, outRow, false)
    }
    if (j === 0 || j === rows) g.band(inRow, outRow, false)
    inner = inRow
    outer = outRow
    for (const s of sides) {
      const x = s * (4.56 + rand() * 4.445)
      const y = Math.max(8.7, h * Math.sqrt(1 - (x / width) ** 2) + 1.02)
      for (let k = 0; k < 3; k++) {
        const low = 5.896 + 3.684 * rand()
        needles(
          g,
          root,
          d + 0.633 * k,
          x + 0.361 * k,
          y + 2,
          -Math.max(1.41, y + 2 - low),
          0.418 + rand() * 0.924,
          rand() - 0.5,
          rand,
        )
      }
      if (j % 2 === 0)
        needles(g, root, d, 10.03 * s, -1.47, 2.38 + rand() * 5.331, 0.681, 0.466 * s, rand)
    }
  }
  g.finish()
  const a = sites.build(root)
  for (let d = from + 3; d < to; d += 4.2) {
    for (const s of sides) {
      const p = (u, y) => loc(root, d + u, s * 8.679, y)
      a.beam(navy, p(-2.154, 0.17), p(2.145, 0.17), 0.296)
      a.rod(blue, p(-1.944, 0.368), p(1.681, 0.368), 0.064)
      if (s === -1 && d > from + 8 && d < to - 5) {
        for (const flip of [-1, 1])
          a.beam(lamp(0xbaffd0), p(-1.201, 1.71 + flip * 0.778), p(0.571, 1.71), 0.164, 0.164)
        a.rod(navy, p(-1.24, 0.281), p(-1.24, 2.577), 0.065, 6)
      }
    }
  }
  a.finish(false)
}

export function icefield(sites) {
  const rand = random(99223)
  cavern(sites, 514, 602, 0)
  cavern(sites, 628, 726, 1)
  for (let i = 0; i < 16; i++) {
    const d = 475 + i * 17.82
    for (const s of sides) {
      const r = 9.349 + rand() * 7.031
      const q = sites.at(d, (r + 10.933) * s, 0, r * 0.86)
      berg(sites, q, 0, 0, r, 18.55 + rand() * 31.01, r * 0.83, 795 + i + 24 * s, 0.24 + rand() * 0.359)
    }
  }
}
