import * as T from 'three'
import { mesh, paint, random } from './world.js'
import { TAU } from './architecture.js'

// Periodic noise at several physical scales, shared by every cliff in the scene.
export function rockSurface() {
  const rand = random(6514)
  const map = paint(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#dedede'
    ctx.fillRect(0, 0, w, h)
    for (const n of [8, 16, 32, 64, 128, 512, 1024]) {
      const src = document.createElement('canvas')
      src.width = src.height = n
      const layer = src.getContext('2d')
      const data = layer.createImageData(n, n)
      for (let j = 0; j < data.data.length; j += 4) {
        const l = Math.round(rand() * 255)
        data.data[j] = data.data[j + 1] = data.data[j + 2] = l
        data.data[j + 3] = 255
      }
      layer.putImageData(data, 0, 0)
      ctx.globalAlpha = n < 64 ? 0.22 : 0.145
      ctx.drawImage(src, 0, 0, w, h)
    }
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = 0.37
    ctx.fillStyle = '#e7e7e7'
    ctx.fillRect(0, 0, w, h)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshLambertMaterial({ vertexColors: true, map, side: T.DoubleSide })
}

export const alpineRock = [0x6b8d3c, 0x829344, 0x756657, 0x948979, 0x726958, 0x85934c, 0x91ac59]
export const redRock = [0xc46435, 0xd87947, 0x9b442d, 0xc35f36, 0xee9853, 0xba4c24, 0xf2bd7a]
export const glacier = [0x1762ae, 0x328cce, 0x3ba9ce, 0x97e2f5, 0xb6efff, 0xe4fdff, 0xffffff]

// Profile rings with correlated ridges. The rim is always buried below the
// ground so neighbouring formations can be composed without open seams.
export function ridge(sites, root, x, y, z, rx, h, rz, seed, palette = alpineRock, flat = 0) {
  const n = 48,
    rows = 18,
    coords = [],
    indices = [],
    uv = [],
    rgb = []
  const rand = random(seed * 859 + 781)
  const twist = rand() * TAU
  const p1 = rand() * TAU,
    p2 = rand() * TAU
  const phase = Array.from({ length: n }, () => rand() - 0.5)
  const color = new T.Color(),
    next = new T.Color()
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    const base = 1 - Math.pow(t, 1.3) * (1 - flat)
    const rise = Math.sin(t * Math.PI * 0.5)
    const tilt = 0.105 * rx * rise
    for (let i = 0; i <= n; i++) {
      const a = (i * TAU) / n
      const wind = phase[i % n]
      const vein = a * 7 + twist + 0.63 * Math.cos(t * 4.8 + a)
      const r =
        base *
        (0.933 +
          0.07 * Math.sin(a * 3 + twist) +
          0.055 * Math.cos(vein) +
          0.11 * wind +
          0.032 * Math.sin(16 * a + p1 + t))
      const cliff = Math.sin(6 * Math.PI * t + Math.cos(a * 2 + p2)) * 0.027
      const rock =
        h * (0.84 + 0.025 * Math.sin(a * 7 + p2) + 0.052 * Math.cos(a * 4 + p1) + wind * 0.075) * rise
      const px = rx * Math.cos(a) * (r + cliff * base) + tilt
      const pz = rz * Math.sin(a) * (r + cliff * base)
      const py = j === 0 ? -2 : rock * (1 - Math.pow(t, 5)) + h * Math.pow(t, 5)
      coords.push(px, py, pz)
      const u = (palette.length - 1.01) * t
      color.set(palette[Math.floor(u)]).lerp(next.set(palette[Math.ceil(u)]), u % 1)
      color.multiplyScalar((1.28 + rand() * 0.29 + 0.27 * wind) * (1 + 0.094 * Math.sin(vein)))
      rgb.push(color.r, color.g, color.b)
      uv.push((i / n) * Math.max(1, Math.round((rx + rz) * 0.19)), t * h * 0.138)
      if (i < n && j < rows) {
        const k = i + j * (n + 1)
        indices.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2)
      }
    }
  }
  if (flat > 0) {
    const start = rows * (n + 1)
    for (let i = 1; i < n - 1; i++) indices.push(start, start + i + 1, start + i)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  sites.stone ??= rockSurface()
  const cliff = mesh(root, geo, sites.stone, x, y, z)
  cliff.receiveShadow = cliff.castShadow = true
  return cliff
}

// Animated ripples with a rough Fresnel lobe. Local UVs stay attached to
// the shore and only the small wave normals move as the camera passes.
export function water(sites, root, x, y, z, rx, rz, tint, reflection, harbor = false) {
  const geometry = harbor ? new T.PlaneGeometry(rx * 2, rz * 2) : new T.CircleGeometry(1, 108)
  if (!harbor) geometry.scale(rx, rz, 1)
  const time = { value: 0 }
  const material = new T.MeshBasicMaterial({
    color: tint,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time
    shader.uniforms.skyTint = { value: new T.Color(reflection) }
    shader.vertexShader =
      'varying vec3 at;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nat=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 at; uniform float seconds; uniform vec3 skyTint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 eye=normalize(cameraPosition-at);
        vec2 st=at.xz;
        float t=seconds;
        float v=sin(st.x*.68+st.y*.22+.75*t)*.48+sin(st.y*2.7+st.x*.74+t*1.33)*.22;
        float ribs=sin(st.x*1.9-st.y*.94+1.6*t+v*1.6)+sin(st.y*4.2+v*2.1-.83*t)*.48;
        vec3 normalSea=normalize(vec3(.12*v,1.,.08*ribs));
        vec3 sun=normalize(vec3(-.72,.24,-.56));
        vec3 reflected=reflect(-eye,normalSea);
        float sheen=pow(1.-clamp(dot(eye,normalSea),0.,1.),4.);
        float sparkle=pow(max(0.,dot(reflected,sun)),130.);
        float foam=smoothstep(1.22,1.48,ribs)*smoothstep(.05,.46,v);
        outgoingLight=mix(diffuseColor.rgb,skyTint,.15+sheen*.62+v*.11);
        outgoingLight+=vec3(.69,.89,.98)*(sparkle*.85+foam*.47);
        #include <opaque_fragment>
      `,
      )
  }
  sites.animate(root, (t) => {
    time.value = t
  })
  const lake = mesh(root, geometry, material, x, y, z)
  lake.rotation.x = -Math.PI / 2
  return lake
}
