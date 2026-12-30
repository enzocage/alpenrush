import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mesh, box, paint } from './world.js'

const lit = (color, specular = 0x323640) =>
  new T.MeshPhongMaterial({ color, specular, shininess: 54, side: T.DoubleSide })
const unlit = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide })
const rubber = lit(0x10121a, 0x151719)
const trim = lit(0x111726)
const black = unlit(0x03050a)
const alloy = lit(0x718094, 0xb7d2ec)
const amber = unlit(0xfaa020)
const white = unlit(0xf2fbff)

function coating(color, map, amount) {
  const mat = lit(color, 0x888888)
  mat.shininess = 112
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.alpineMap = { value: map }
    shader.uniforms.gloss = { value: amount }
    shader.fragmentShader =
      'uniform sampler2D alpineMap; uniform float gloss;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec2 uv=vec2(.5+atan(ray.x,-ray.z)/6.2831853,
        .11+.66*ray.y/max(.4,length(ray.xz)));
      vec3 sky=texture2D(alpineMap,uv,1.2).rgb;
      float horizon=smoothstep(-.02,.16,ray.y);
      vec3 env=mix(vec3(.047,.054,.072),sky,horizon);
      float rim=pow(1.-abs(dot(eye,normal)),3.2);
      outgoingLight=mix(outgoingLight,env, min(.84,gloss+rim*.5));
      outgoingLight+=pow(max(dot(ray,normalize(vec3(-.78,.53,-.42))),0.),108.)*vec3(3.,2.85,2.1);
      #include <opaque_fragment>
    `,
      )
  }
  return mat
}

const plate = new T.MeshBasicMaterial({
  map: paint(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ffcd4b'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#134bab'
    ctx.fillRect(0, 0, 49, h)
    ctx.fillStyle = 'white'
    ctx.font = '900 29px sans-serif'
    ctx.fillText('A', 12, 108)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#0c1526'
    ctx.font = '900 100px sans-serif'
    ctx.fillText('BLD 001', 278, 102)
  }),
})
const grille = new T.MeshBasicMaterial({
  map: paint(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#030509'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#293346'
    ctx.lineWidth = 1.6
    for (let i = 0; i < 45; i++)
      for (let j = 0; j < 10; j++) {
        ctx.beginPath()
        for (let k = 0; k <= 6; k++) {
          const a = (k * Math.PI) / 3
          ctx.lineTo(i * 12 + Math.cos(a) * 8, j * 14 + (i % 2) * 7 + Math.sin(a) * 8)
        }
        ctx.stroke()
      }
  }),
})
const shadow = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: paint(256, 256, (ctx) => {
    ctx.fillStyle = '#040719'
    ctx.filter = 'blur(18px)'
    ctx.fillRect(45, 34, 166, 188)
    ctx.fillRect(51, 41, 154, 174)
  }),
})
function haloTexture() {
  return paint(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.21, '#ffffff90')
    g.addColorStop(0.58, '#ffffff24')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
}
export const glow = haloTexture()
export {
  lit,
  unlit,
  rubber,
  trim,
  black,
  alloy,
  amber,
  white,
  coating,
  grille,
  shadow,
  shell,
  rounded,
  path,
  combine,
}

// Longitudinal loft with a rounded shoulder, flat deck and tapered lower sill.
function shell(parent, mat, sections) {
  const position = [],
    indices = []
  let prev
  for (const [z, w, bottom, belt, roof, ratio] of sections) {
    const half = [
      [0.81 * w, bottom],
      [0.923 * w, bottom + 0.025],
      [0.985 * w, belt - 0.12 * (belt - bottom)],
      [w, belt],
      [w * 0.982, belt + (roof - belt) * 0.47],
      [w * (0.35 + 0.65 * ratio), roof - (roof - belt) * 0.1],
      [ratio * w, roof],
    ]
    const row = [...half.map(([x, y]) => [-x, y]), [0, roof + 0.012], ...half.reverse()]
    const start = position.length / 3,
      n = row.length
    for (const [x, y] of row) position.push(x, y, z)
    if (prev !== undefined) {
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n
        indices.push(prev + j, prev + k, start + k, start + k, start + j, prev + j)
      }
    }
    prev = start
    if (z === sections[0][0] || z === sections.at(-1)[0]) {
      // Separate normals on the nearly vertical front and rear panels.
      const offset = position.length / 3
      for (const [x, y] of row) position.push(x, y, z)
      for (let j = 1; j < n - 1; j++) {
        if (z === sections[0][0]) indices.push(offset, offset + j, offset + j + 1)
        else indices.push(offset, offset + j + 1, offset + j)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(parent, geo, mat)
}
function rounded(o, mat, w, h, d, x, y, z, r = 0.035) {
  return mesh(o, new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z)
}
function path(o, mat, r, ...coords) {
  const curve = new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p)))
  return mesh(o, new T.TubeGeometry(curve, coords.length * 3, r, 6, false), mat)
}

// Keep wheels and animated lights independent. Everything else is drawn once per finish.
function combine(group) {
  const batches = new Map()
  for (const item of [...group.children]) {
    if (!item.isMesh) continue
    item.updateMatrix()
    const g = item.geometry.index ? item.geometry.toNonIndexed() : item.geometry
    if (!g.attributes.uv)
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
    g.applyMatrix4(item.matrix)
    if (!batches.has(item.material)) batches.set(item.material, [])
    batches.get(item.material).push(g)
    group.remove(item)
  }
  for (const [mat, geometries] of batches)
    mesh(group, mergeGeometries(geometries), mat).castShadow = true
}

function wheelModel(group, s, z, detail) {
  const wheel = new T.Group()
  wheel.position.set(0.968 * s, 0.351, z)
  group.add(wheel)
  function disk(mat, r, w, x) {
    mesh(wheel, new T.CylinderGeometry(r, r, w, detail ? 32 : 16), mat, s * x, 0, 0).rotation.z =
      Math.PI / 2
  }
  disk(rubber, 0.353, 0.296, 0)
  disk(trim, 0.275, 0.304, 0)
  if (!detail) {
    disk(alloy, 0.062, 0.015, 0.163)
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4
      box(
        wheel,
        alloy,
        0.013,
        0.21,
        0.038,
        s * 0.161,
        0.135 * Math.cos(a),
        0.135 * Math.sin(a),
      ).rotation.x = a
    }
  }
  if (detail) {
    disk(alloy, 0.227, 0.006, 0.155)
    disk(trim, 0.197, 0.009, 0.158)
    disk(alloy, 0.057, 0.014, 0.168)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257
      for (const offset of [-0.08, 0.08]) {
        const b = a + offset
        box(
          wheel,
          alloy,
          0.022,
          0.227,
          0.021,
          s * 0.17,
          0.134 * Math.cos(b),
          0.134 * Math.sin(b),
        ).rotation.x = b + offset
      }
    }
    for (const x of [-0.08, -0.03, 0.03, 0.08]) {
      mesh(wheel, new T.TorusGeometry(0.351, 0.003, 4, 36), black, x, 0, 0).rotation.y = Math.PI / 2
    }
  }
  combine(wheel)
  return wheel
}

export function car(scene, color, map, player = false) {
  const group = new T.Group(),
    chassis = new T.Group()
  scene.add(group)
  group.add(chassis)
  const enamel = coating(color, map, 0.072),
    glass = coating(0x091428, map, 0.37)
  const lamp = unlit(0xff1839),
    core = unlit(0xff9484)
  mesh(group, new T.PlaneGeometry(3.64, 6.42), shadow, 0, 0.033, 0).rotation.x = -Math.PI / 2
  shell(chassis, enamel, [
    [-2.32, 0.865, 0.177, 0.33, 0.495, 0.78],
    [-2.2, 1.015, 0.15, 0.46, 0.575, 0.84],
    [-1.76, 1.079, 0.12, 0.645, 0.734, 0.79],
    [-1.42, 1.083, 0.13, 0.69, 0.79, 0.78],
    [-0.83, 1.02, 0.14, 0.64, 0.755, 0.84],
    [0.16, 1.009, 0.12, 0.625, 0.756, 0.82],
    [0.89, 1.082, 0.14, 0.742, 0.841, 0.74],
    [1.385, 1.119, 0.15, 0.805, 0.931, 0.76],
    [1.73, 1.104, 0.16, 0.8, 0.93, 0.8],
    [2.075, 1.069, 0.21, 0.76, 0.9, 0.82],
    [2.216, 0.99, 0.245, 0.705, 0.865, 0.84],
  ])
  shell(chassis, glass, [
    [-1.238, 0.87, 0.7, 0.743, 0.794, 0.85],
    [-0.655, 0.89, 0.73, 0.815, 1.101, 0.79],
    [-0.322, 0.885, 0.735, 0.833, 1.246, 0.761],
    [0.08, 0.86, 0.744, 0.864, 1.298, 0.768],
    [0.56, 0.887, 0.738, 0.851, 1.263, 0.746],
    [1.035, 0.887, 0.74, 0.849, 1.125, 0.78],
    [1.615, 0.862, 0.81, 0.876, 0.923, 0.89],
  ])
  shell(chassis, enamel, [
    [-0.33, 0.68, 1.21, 1.24, 1.26, 0.905],
    [-0.11, 0.758, 1.201, 1.255, 1.304, 0.79],
    [0.266, 0.754, 1.196, 1.261, 1.313, 0.79],
    [0.57, 0.733, 1.201, 1.23, 1.278, 0.826],
  ])
  rounded(chassis, trim, 2.02, 0.339, 0.19, 0, 0.637, 2.154, 0.09)
  rounded(chassis, enamel, 2.084, 0.111, 0.21, 0, 0.458, 2.14)
  rounded(chassis, trim, 2.108, 0.198, 0.32, 0, 0.259, 2.112, 0.055)
  rounded(chassis, black, 1.201, 0.21, 0.19, 0, 0.328, 2.186, 0.042)
  mesh(chassis, new T.PlaneGeometry(1.67, 0.17), grille, 0, 0.61, 2.252)
  rounded(chassis, trim, 2.261, 0.055, 0.299, 0, 1.128, 1.91, 0.023).rotation.x = 0.057
  box(chassis, enamel, 2.24, 0.018, 0.04, 0, 1.129, 2.05)
  rounded(chassis, trim, 2.11, 0.082, 0.268, 0, 0.139, -2.206)
  rounded(chassis, black, 1.325, 0.174, 0.11, 0, 0.307, -2.279)
  const wheels = []
  const aura = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    blending: T.AdditiveBlending,
    color: 0xff1421,
    depthWrite: false,
  })
  for (const s of [-1, 1]) {
    path(
      chassis,
      enamel,
      0.059,
      [s * 0.708, 1.236, 0.44],
      [s * 0.748, 1.18, 0.715],
      [s * 0.856, 0.963, 1.31],
      [s * 0.929, 0.889, 1.719],
    )
    path(
      chassis,
      trim,
      0.026,
      [s * 0.715, 1.206, -0.25],
      [s * 0.815, 0.978, -0.792],
      [s * 0.922, 0.751, -1.15],
    )
    box(chassis, trim, 0.052, 0.319, 0.117, s * 0.646, 0.993, 1.897).rotation.x = -0.37
    rounded(chassis, trim, 0.043, 0.19, 0.407, s * 1.124, 1.143, 1.93, 0.017).rotation.x = 0.12
    box(chassis, enamel, 0.051, 0.041, 0.395, s * 1.125, 1.225, 1.947).rotation.x = 0.12
    box(chassis, trim, 0.24, 0.051, 0.088, s * 0.987, 0.887, -0.662)
    rounded(chassis, enamel, 0.245, 0.132, 0.178, s * 1.092, 0.928, -0.641, 0.065)
    box(chassis, trim, 0.163, 0.08, 0.063, s * 1.1, 0.928, -0.572)
    rounded(chassis, trim, 0.165, 0.086, 2.37, s * 0.988, 0.147, 0.05)
    rounded(chassis, black, 0.102, 0.301, 0.442, s * 1.006, 0.472, 0.802).rotation.x = -0.42
    path(
      chassis,
      white,
      0.022,
      [s * 0.55, 0.508, -2.239],
      [s * 0.893, 0.567, -2.153],
      [s * 1.015, 0.635, -1.872],
    )
    path(
      chassis,
      lamp,
      0.031,
      [s * 0.087, 0.714, 2.255],
      [s * 0.556, 0.714, 2.256],
      [s * 0.95, 0.736, 2.225],
      [s * 1.048, 0.759, 2.09],
    )
    path(
      chassis,
      core,
      0.009,
      [s * 0.09, 0.718, 2.281],
      [s * 0.556, 0.718, 2.283],
      [s * 0.945, 0.739, 2.251],
      [s * 1.056, 0.766, 2.109],
    )
    for (let j = 0; j < 4; j++)
      box(chassis, lamp, 0.057, 0.091, 0.022, s * (0.63 + j * 0.076), 0.603, 2.268).rotation.z =
        -s * 0.36
    box(chassis, amber, 0.101, 0.022, 0.015, s * 0.903, 0.405, 2.248)
    mesh(group, new T.PlaneGeometry(1.18, 0.385), aura, s * 0.706, 0.692, 2.307)
    for (let j = 0; j < 2; j++) {
      const x = s * (0.748 + j * 0.185)
      mesh(chassis, new T.CylinderGeometry(0.091, 0.087, 0.166, 24), alloy, x, 0.296, 2.221).rotation.x =
        Math.PI / 2
      mesh(chassis, new T.CircleGeometry(0.073, 24), black, x, 0.296, 2.308)
    }
    for (const z of [-1.425, 1.416]) wheels.push(wheelModel(group, s, z, player))
  }
  for (let j = -3; j <= 3; j++)
    box(chassis, trim, 0.028, 0.112, 0.279, j * 0.176, 0.148, 2.176).rotation.x = -0.27
  for (let j = 0; j < 5; j++)
    rounded(
      chassis,
      trim,
      1.338 + j * 0.027,
      0.029,
      0.083,
      0,
      1.2 - 0.054 * j,
      0.895 + j * 0.155,
      0.014,
    ).rotation.x = 0.32
  mesh(chassis, new T.PlaneGeometry(0.438, 0.111), plate, 0, 0.371, 2.288)
  box(chassis, alloy, 0.086, 0.086, 0.029, 0, 0.694, 2.261).rotation.z = Math.PI / 4
  box(chassis, black, 0.043, 0.043, 0.032, 0, 0.694, 2.264).rotation.z = Math.PI / 4
  combine(chassis)
  return {
    group,
    chassis,
    wheels,
    enamel,
    lamp,
    core,
    glass,
    update(d, brake, steer = 0, roll = 0, pitch = 0) {
      for (const wheel of wheels) {
        wheel.rotation.order = 'YXZ'
        wheel.rotation.x = -d / 0.353
        if (wheel.position.z < 0) wheel.rotation.y = -steer * 0.24
      }
      chassis.rotation.z = roll
      chassis.rotation.x = pitch
      lamp.color.setHex(brake ? 0xff483a : 0xff0730)
      core.color.setHex(brake ? 0xfffae0 : 0xff7566)
      aura.opacity = brake ? 0.98 : 0.44
    },
  }
}
