import * as T from 'three'
import { frame, length, route } from './track.js'
import { atmosphere, landscape, mesh, box, paint, random } from './world.js'
import { metropolis, wilderness } from './districts.js'
import { reflections } from './reflection.js'
import { landmarks } from './landmarks.js'
import { prepareForge } from './forge.js'
import { sunMask } from './sunlight.js'
import frostSrc from './assets/forge/frost.webp'
import windSrc from './assets/forge/wind.webp'

// Batch the static, flat-shaded scenery by material, not by tree or kerb.
function batch() {
  const xyz = [],
    rgb = []
  function tri(a, b, c, color) {
    xyz.push(...a, ...b, ...c)
    const col = new T.Color(color).toArray()
    rgb.push(...col, ...col, ...col)
  }
  function quad(a, b, c, d, color) {
    tri(a, b, c, color)
    tri(c, d, a, color)
  }
  function finish(parent, fog = true) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    return mesh(parent, geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog }))
  }
  return { tri, quad, finish }
}

function asphalt() {
  const rand = random(591)
  const ice = route.id === 'polar',
    night = route.id === 'city',
    desert = route.id === 'desert'
  const tex = paint(2048, 2048, (ctx, w, h) => {
    const data = ctx.createImageData(w, h)
    const strips = Array.from({ length: w }, (_, x) => {
      const line = (x / w - 0.5) * 14
      return (
        83 +
        2 * Math.sin(x * 0.044) +
        1.2 * Math.sin(x * 0.091) +
        4 * rand() -
        11 * Math.exp(-(((Math.abs(line) - 3) / 1.66) ** 4)) -
        19 * Math.exp(-((7 - Math.abs(line)) * 1.15))
      )
    })
    for (let i = 0; i < w * h; i++) {
      const l = strips[i % w] + (rand() - 0.5) * 34 + (rand() - 0.5) * 11
      const k = i * 4
      data.data[k] = night ? l * 0.44 : desert ? l + 22 : ice ? l + 3 : l - 5
      data.data[k + 1] = night ? l * 0.45 : desert ? l + 5 : ice ? l + 60 : l - 1
      data.data[k + 2] = night ? l * 0.73 : desert ? l - 3 : ice ? l + 92 : l + 6
      data.data[k + 3] = 255
    }
    ctx.putImageData(data, 0, 0)
    for (let i = 0; i < 3200; i++) {
      ctx.fillStyle = 'rgba(16,21,30,' + rand() * 0.097 + ')'
      ctx.fillRect(rand() * w, rand() * h, rand() * 5, rand() * 980)
    }
    for (let i = 0; i < 180; i++) {
      const x = rand() * w
      ctx.fillStyle = '#b9b8a730'
      ctx.fillRect(x, rand() * h, rand() * 3, rand() * 4)
    }
    if (ice) {
      for (let j = 0; j < 74; j++) {
        let x = rand() * w,
          y = rand() * h
        let a = rand() * Math.PI * 2
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let i = 0; i < 6; i++) {
          x += Math.sin(a) * 58
          y += Math.cos(a) * 63
          ctx.lineTo(x, y)
          a += (rand() - 0.5) * 1.61
        }
        ctx.strokeStyle = '#cdffff4c'
        ctx.lineWidth = 0.5 + rand() * 2.2
        ctx.stroke()
      }
    }
  })
  tex.wrapT = T.RepeatWrapping
  return tex
}

function road(scene, race, shaded, weatherMap) {
  const { gate } = race
  const night = route.id === 'city',
    ice = route.id === 'polar',
    desert = route.id === 'desert'
  const margin = night ? 0x241e44 : ice ? 0xc0e8fa : desert ? 0xdf8c4d : 0x4f9851
  const kerb = ice ? 0x1767ad : desert ? 0xcc4023 : 0xe72720
  const edges = batch(),
    xyz = [],
    uv = [],
    indices = []
  const n = Math.ceil(length / 2)
  for (let i = 0; i <= n; i++) {
    const d = (i * length) / n
    const a = frame(d),
      b = frame(((i + 1) * length) / n)
    xyz.push(...point(a, -7, 0), ...point(a, 7, 0))
    uv.push(0, i / 8, 1, i / 8)
    if (i === n) break
    const k = i * 2
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    function stripe(x, y, w, h, color) {
      edges.quad(point(a, x, y), point(b, x, y), point(b, x + w, y + h), point(a, x + w, y + h), color)
    }
    if (i % 6 < 2) stripe(-0.067, 0.011, 0.134, 0, night ? 0xffba39 : 0xeeeede)
    const inGrid = d < 95 || d > length - 33
    for (const s of [-1, 1]) {
      const neon = s === 1 ? 0x51f9ff : 0xff2791
      stripe(s * 6.67, 0.01, s * 0.17, 0, night ? neon : 0xf5f6ed)
      stripe(s * 7, 0, s * 0.86, 0.081, night ? (i % 2 ? 0x3f3b69 : 0x0b102b) : i % 2 ? 0xf6f3eb : kerb)
      stripe(s * 7.86, 0.081, s * 1.52, -0.088, margin)
      stripe(s * 8.96, 0.023, s * 0.43, 0, night ? neon : 0x59645f)
      if (night || ice) {
        stripe(s * 9.36, -1.7, 0, 2.52, night ? 0x171427 : 0x245385)
        stripe(s * 9.36, 0.82, s * 0.42, 0, night ? neon : 0xe0ffff)
        stripe(s * 9.34, 0.51, 0, 0.115, night ? neon : 0x67ffff)
        if (i % 4 === 0) stripe(s * 9.34, 0.08, 0, 0.15, night ? 0x968dff : 0xff8c32)
      } else if (inGrid) {
        stripe(s * 9.36, 0, 0, 1.03, i % 9 < 3 ? kerb : 0xd9dede)
        stripe(s * 9.36, 1.03, s * 0.45, 0, 0xffffff)
        stripe(s * 9.35, 0.04, 0, 0.14, 0x283345)
        stripe(s * 9.35, 0.28, 0, 0.035, 0x7d8c93)
        if (i % 4 === 0) stripe(s * 9.35, 0.81, 0, 0.06, 0x18202d)
      } else {
        stripe(s * 9.38, 0.26, 0, 0.63, 0x899398)
        stripe(s * 9.36, 0.26, 0, 0.14, 0x414951)
        stripe(s * 9.36, 0.48, 0, 0.047, 0xe3e9ec)
        stripe(s * 9.36, 0.72, 0, 0.1, 0x414951)
        stripe(s * 9.36, 0.82, 0, 0.056, 0xe0e7e8)
        if (i % 2 === 0)
          edges.quad(
            point(a, s * 9.48, 0),
            point(a, s * 9.63, 0),
            point(a, s * 9.63, 0.88),
            point(a, s * 9.48, 0.88),
            0x52636c,
          )
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const material = shaded(new T.MeshPhongMaterial({ map: asphalt(), shininess: 15, specular: 0x25242b }))
  if (night || ice) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.neon = { value: night ? 1 : 0 }
      shader.uniforms.frostMap = { value: ice ? weatherMap : null }
      shader.fragmentShader =
        'uniform float neon; uniform sampler2D frostMap;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec2 st=vMapUv;
        float rough=texture2D(map,st).r;
        float scatter=0.;
        float edge=abs(st.x-.5)*2.;
        float stripe=sin(st.y*5.31+sin(134.*st.x)*rough)+.27*sin(st.y*19.86);
        float sheen=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
        if(neon>.5){
          vec3 color=mix(vec3(.83,.013,.26),vec3(.025,.68,1.),smoothstep(.2,.8,st.x));
          float puddle=pow(edge,.9)*(.24+.068*stripe)*(.43+rough*29.);
          float shaft=exp(-abs(edge-.73-rough)*29.)*(1.+stripe*.6);
          outgoingLight+=color*(puddle+.25*shaft)*(.42+sheen)+sheen*vec3(.04,.026,.1);
        }else{
          vec4 crystals=texture2D(frostMap,st*vec2(1.7,2.1));
          float drift=.23+.72*smoothstep(.57,.98,edge);
          scatter=crystals.a*drift;
          float tips=dot(crystals.rg*2.-1.,vec2(-.52,.68));
          outgoingLight*=vec3(1.+tips*drift*.379);
          outgoingLight=mix(outgoingLight,vec3(.616,.897,.98),.514*drift*crystals.b);
          outgoingLight+=vec3(.04,.22,.33)*(.35+sheen)*(.6+stripe*.09+rough);
          float metres=st.y*15.963;
          float roof=smoothstep(506.,521.,metres)*(1.-smoothstep(596.,608.,metres))+
            smoothstep(621.,635.,metres)*(1.-smoothstep(719.,732.,metres));
          outgoingLight*=mix(vec3(1.),vec3(.167,.332,.53),roof);
          outgoingLight+=roof*pow(edge,3.)*vec3(.011,.184,.198)*(.7+.24*stripe);
        }
        #include <opaque_fragment>
      `,
        )
    }
  }
  const surface = mesh(scene, geo, material)
  surface.receiveShadow = true

  function mark(d, x, w, l, col) {
    const a = frame(d),
      b = frame(d + l)
    edges.quad(
      point(a, x, 0.021),
      point(b, x, 0.021),
      point(b, x + w, 0.021),
      point(a, x + w, 0.021),
      col,
    )
  }
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 3; j++)
      mark(gate + j * 0.56, (i - 12) * 0.56, 0.56, 0.56, (i + j) % 2 ? 0x162234 : 0xffffff)
  // Use the actual Blood starting positions, including staggered front rows.
  for (const { distance: d, lane: x } of [race, ...race.rivals]) {
    mark(d + 2.6, x - 1.6, 3.2, 0.13, 0xeeeeeb)
    for (const side of [-1, 1]) {
      mark(d + 1.6, x + side * 1.6 - 0.064, 0.128, 1, 0xeeeeeb)
      mark(d - 2.6, x + side * 1.6 - 0.064, 0.128, 1, 0xeeeeeb)
    }
  }
  const lines = edges.finish(scene)
  shaded(lines.material)
  return night || ice ? reflections(surface, night) : null
}
function point(f, x, y) {
  return [f.position.x + x * f.side.x, f.position.y + y, f.position.z + x * f.side.z]
}
function signs(scene, gate) {
  const dark = new T.MeshBasicMaterial({ color: 0x101d30 })
  const yellow = new T.MeshBasicMaterial({ color: route.accent })
  const banner = paint(2048, 256, (ctx, w, h) => {
    ctx.fillStyle = '#101d30'
    ctx.fillRect(0, 0, w, h)
    ctx.transform(1, 0, -0.26, 1, 0, 0)
    ctx.font = 'italic 900 166px Exo'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'right'
    ctx.fillStyle = 'white'
    ctx.fillText('ALPEN', 1090, 118)
    ctx.textAlign = 'left'
    ctx.fillStyle = route.accent
    ctx.fillText('RUSH', 1102, 118)
    for (let i = 0; i < 4; i++) for (const x of [0, 1770]) ctx.fillRect(x + 102 * i, 0, 56, h)
  })
  const arch = new T.Group()
  const f = frame(gate)
  arch.position.copy(f.position)
  arch.rotation.y = f.yaw
  scene.add(arch)
  for (const s of [-1, 1]) {
    box(arch, dark, 1, 7, 1, s * 8.6, 3.5, 0).castShadow = true
    for (let j = 0; j < 3; j++) box(arch, yellow, 1.04, 0.22, 1.04, s * 8.6, 1 + j * 0.41, 0)
  }
  box(arch, dark, 18.3, 2.25, 1, 0, 7, 0).castShadow = true
  mesh(arch, new T.PlaneGeometry(18.3, 2.25), new T.MeshBasicMaterial({ map: banner }), 0, 7, 0.51)
  box(arch, yellow, 18.3, 0.09, 1, 0, 5.86, 0)
  const flagMat = [true, false].map(
    (lime) =>
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        map: paint(256, 1024, (ctx, w, h) => {
          ctx.fillStyle = lime ? route.accent : '#101d30'
          ctx.fillRect(0, 0, w, h)
          ctx.fillStyle = lime ? '#101d30' : '#ffffff'
          ctx.scale(2, 2)
          ctx.translate(64, 256)
          ctx.rotate(-Math.PI / 2)
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.font = 'italic 900 66px Exo'
          ctx.fillText(route.name.toUpperCase(), 0, 0, 460)
        }),
      }),
  )
  for (let j = 0; j < 4; j++)
    for (const s of [-1, 1]) {
      const f = frame(8 + j * 9)
      const p = f.position.addScaledVector(f.side, s * 9.85)
      const pole = box(scene, dark, 0.08, 6, 0.08, p.x, 3, p.z)
      pole.rotation.y = f.yaw
      const flag = mesh(scene, new T.PlaneGeometry(1.25, 5), flagMat[j % 2], p.x, 3.55, p.z)
      flag.rotation.y = f.yaw - s * 0.48
      flag.translateX(s * 0.65)
    }
}

export async function scenery(scene, race, maxSize) {
  const image = { desert: windSrc, polar: frostSrc }[route.id]
  const [sky, weatherMap] = await Promise.all([
    atmosphere(scene, maxSize),
    image ? new T.TextureLoader().loadAsync(image) : null,
    prepareForge(),
  ])
  if (weatherMap) {
    weatherMap.wrapS = weatherMap.wrapT = T.RepeatWrapping
    weatherMap.colorSpace = T.NoColorSpace
    weatherMap.anisotropy = 4
  }
  const sites = landmarks(scene, weatherMap)
  const land =
    route.id === 'alps'
      ? landscape(scene, sites)
      : route.id === 'desert'
        ? sunMask(scene, true)
        : { shaded: (material) => material }
  if (route.id !== 'alps')
    land.update =
      route.id === 'city'
        ? metropolis(scene, sites)
        : wilderness(scene, route.id === 'polar', sites, land.shaded, weatherMap)
  const mirror = road(scene, race, land.shaded, weatherMap)
  signs(scene, race.gate)
  return {
    map: sky.map,
    update(camera, time, progress) {
      sky.update(camera, time, progress)
      land.update(camera.position, time)
      sites?.update(camera.position, time)
    },
    reflect(renderer, camera, enabled) {
      mirror?.render(renderer, scene, camera, enabled)
    },
    dispose() {
      weatherMap?.dispose()
      land.dispose?.()
      mirror?.dispose()
    },
  }
}
