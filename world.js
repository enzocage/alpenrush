import * as T from 'three'
import { frame, length, mapPoints, route } from './track.js'
import alps from './assets/alps.jpg'
import city from './assets/city.jpg'
import desert from './assets/desert.jpg'
import polar from './assets/polar.jpg'

const lighting = {
  alps: {
    src: alps,
    horizon: 0x398fd6,
    mist: 0xafd2e7,
    far: 325,
    sun: 0xffeed2,
    strength: 2.4,
    ambient: 0xe4f6ff,
    fill: 0xd3c2b5,
    intensity: 1.58,
  },
  city: {
    src: city,
    horizon: 0x150934,
    mist: 0x482458,
    far: 377,
    sun: 0xedbfff,
    strength: 1.45,
    ambient: 0x97beff,
    fill: 0xff4aab,
    intensity: 1.23,
    rim: 0x29f2ff,
  },
  desert: {
    src: desert,
    horizon: 0x387ece,
    mist: 0xf4af7e,
    far: 386,
    sun: 0xffdb94,
    strength: 2.74,
    ambient: 0xffecdf,
    fill: 0xec8d59,
    intensity: 1.42,
  },
  polar: {
    src: polar,
    horizon: 0x0b2052,
    mist: 0x437aab,
    far: 359,
    sun: 0xc2ecff,
    strength: 1.85,
    ambient: 0xbecbff,
    fill: 0x55faec,
    intensity: 1.46,
    rim: 0x64ffea,
  },
}

export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function paint(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material)
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
export function box(parent, material, w, h, d, x, y, z) {
  return mesh(parent, new T.BoxGeometry(w, h, d), material, x, y, z)
}

export async function atmosphere(scene, maxSize) {
  const light = lighting[route.id]
  const map = await new T.TextureLoader().loadAsync(light.src)
  if (maxSize < map.image.width) {
    const canvas = document.createElement('canvas')
    canvas.width = maxSize
    canvas.height = (maxSize * 3) / 16
    canvas.getContext('2d').drawImage(map.image, 0, 0, canvas.width, canvas.height)
    map.image = canvas
  }
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.repeat.x = -1
  map.offset.x = 1
  const sky = mesh(
    scene,
    new T.CylinderGeometry(900, 900, 1152, 256, 1, true),
    new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, depthWrite: false }),
  )
  sky.renderOrder = 10
  const aurora = route.id === 'polar' ? northernLights(sky) : null
  scene.background = new T.Color(light.horizon)
  scene.fog = new T.Fog(light.mist, 32, light.far)
  const sunlight = new T.DirectionalLight(light.sun, light.strength)
  sunlight.castShadow = true
  Object.assign(sunlight.shadow.camera, {
    left: -32,
    right: 32,
    bottom: -32,
    top: 32,
    near: 1,
    far: 170,
  })
  sunlight.shadow.mapSize.set(2048, 2048)
  sunlight.shadow.normalBias = 0.018
  sunlight.shadow.bias = -0.00015
  scene.add(sunlight, sunlight.target, new T.HemisphereLight(light.ambient, light.fill, light.intensity))
  if (light.rim) {
    const rim = new T.DirectionalLight(light.rim, 1.14)
    rim.position.set(1, 0.26, 0.7)
    scene.add(rim)
  }
  const sunVec = new T.Vector3(-78, route.id === 'desert' ? 28 : 53, -42)
  const updateWeather = weather(scene, route.id)
  return {
    map,
    update(camera, time, progress) {
      sky.position.copy(camera.position)
      sky.position.y += 450
      aurora?.(time)
      updateWeather?.(camera.position, time, progress)
      camera.getWorldDirection(sunlight.target.position).multiplyScalar(15).add(camera.position)
      sunlight.position.copy(sunlight.target.position).add(sunVec)
    },
  }
}

// Wrap particles in a box around the camera. The world positions stay
// continuous when the player moves through them at racing speed.
function weather(scene, id) {
  if (id === 'alps') return
  const snow = id === 'polar',
    dust = id === 'desert'
  const rand = random(132),
    count = snow ? 1650 : dust ? 560 : 1250
  const points = new Float32Array(count * 3)
  for (let i = 0; i < points.length; i++) points[i] = rand() * 60
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(points, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      at: { value: new T.Vector3() },
      t: { value: 0 },
      tint: { value: new T.Color(snow ? 0xe8ffff : dust ? 0xffd681 : 0xafceff) },
      speed: {
        value: new T.Vector3(dust ? 7 : 1.5, snow ? -1.28 : dust ? 0.26 : -16, dust ? 1.7 : 0.6),
      },
      mode: { value: snow ? 0 : dust ? 1 : 2 },
    },
    vertexShader: `
      uniform vec3 at,speed;
      uniform float t,mode;
      varying float strength;
      void main(){
        vec3 span=vec3(60.,mode==1.?7.:19.,60.);
        vec3 p=position+speed*t+vec3(sin(position.z+t),0.,0.);
        vec3 local=mod(p-at+.5*span,span)-.5*span;
        p=local+at;
        vec4 mv=viewMatrix*vec4(p,1.);
        float distanceFromEye=length(local);
        strength=smoothstep(.15,2.,p.y)*smoothstep(2.,6.,distanceFromEye)*(1.-smoothstep(17.,29.,distanceFromEye));
        gl_PointSize=clamp((mode==2.?97.:33.)/max(-mv.z,.15),1.25,14.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float strength;
      uniform vec3 tint;
      uniform float mode;
      void main(){
        vec2 p=gl_PointCoord-.5;
        if(mode==2.)p.x=(p.x+.13*p.y)*5.;
        float alpha=(1.-smoothstep(.15,.5,length(p)))*strength*(mode==0.?.81:.38);
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }`,
  })
  const fx = new T.Points(g, mat)
  fx.frustumCulled = false
  scene.add(fx)
  return (pos, time, progress) => {
    fx.visible = !(id === 'city' && progress > 1652 && progress < 1886)
    mat.uniforms.at.value.copy(pos)
    mat.uniforms.t.value = time
  }
}

// Grow the silhouette in layers from shaded lower boughs to sunlit needles.
function spruce(ctx, w, h) {
  const rand = random(8134)
  const trunk = ctx.createLinearGradient(w * 0.48, 0, w * 0.52, 0)
  trunk.addColorStop(0, '#846050')
  trunk.addColorStop(0.6, '#503930')
  trunk.addColorStop(1, '#241e1b')
  ctx.fillStyle = trunk
  ctx.beginPath()
  ctx.moveTo(w * 0.466, h)
  ctx.lineTo(w * 0.5, h * 0.02)
  ctx.lineTo(w * 0.534, h)
  ctx.fill()
  ctx.lineCap = 'round'
  for (let i = 0; i < 146; i++) {
    const a = rand() * Math.PI * 2
    const age = 1 - i / 146
    const base = age * 0.835 + 0.013
    const len = (0.035 + Math.pow(age, 0.72) * 0.43) * (0.7 + 0.4 * rand())
    const dx = Math.cos(a) * len
    const dy = (0.47 + Math.sin(a) * 0.5) * len * 0.27 - 0.012
    const l = 15 + 11 * (1 - age) + 7 * rand() - Math.cos(a) * 5
    const hue = 130 + rand() * 22
    const x = (t) => w * (0.5 + dx * t)
    const y = (t) => h * (base + dy * t + 0.023 * age * Math.sin(t * 3))
    ctx.strokeStyle = '#32312a'
    ctx.lineWidth = 1 + 3 * age
    ctx.beginPath()
    ctx.moveTo(x(0), y(0))
    ctx.lineTo(x(0.5), y(0.5))
    ctx.lineTo(x(1), y(1))
    ctx.stroke()
    for (let n = 0; n < 36; n++) {
      const t = rand()
      const px = x(t),
        py = y(t)
      const reach = (0.22 + age * 0.78) * (0.35 + rand() * 0.65) * (1.3 - t * 0.7)
      const tx = px + (rand() - 0.5) * 122 * reach
      const ty = py + (rand() - 0.23) * 74 * reach
      ctx.strokeStyle = 'hsl(' + hue + ',36%,' + (l - 7 + rand() * 7) + '%)'
      ctx.lineWidth = 3 + 8 * reach
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(tx, ty)
      ctx.stroke()
      ctx.lineWidth = 1 + 2 * reach
      ctx.strokeStyle = 'hsl(' + (hue - 18) + ',33%,' + (l + rand() * 7) + '%)'
      ctx.beginPath()
      for (let j = 0; j < 7; j++) {
        const f = rand(),
          u = px + f * (tx - px),
          v = py + f * (ty - py)
        ctx.moveTo(u, v)
        ctx.lineTo(u + reach * (rand() - 0.5) * 30, v + reach * (rand() - 0.65) * 23)
      }
      ctx.stroke()
    }
  }
}

export function landscape(scene, sites) {
  const rand = random(421),
    chunks = new Map()
  const pine = paint(512, 1024, spruce)
  const needles = new T.MeshBasicMaterial({
    map: pine,
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.47,
  })
  const shadows = []
  function plant(x, z, h) {
    if (sites?.blocked(x, z, h * 0.09)) return
    const key = Math.floor(x / 50) + ',' + Math.floor(z / 50)
    if (!chunks.has(key)) chunks.set(key, { points: [], uv: [], rgb: [], faces: [] })
    const { points, uv, rgb, faces } = chunks.get(key)
    const color = new T.Color().setHSL(0.19 + rand() * 0.11, 0.14 + rand() * 0.19, 0.48 + rand() * 0.29)
    const yaw = rand() * Math.PI,
      width = h * (0.177 + rand() * 0.082)
    for (let i = 0; i < 3; i++) {
      const angle = yaw + (i * Math.PI) / 3
      const dx = width * Math.cos(angle),
        dz = width * Math.sin(angle)
      const k = points.length / 3
      points.push(x - dx, -0.15, z - dz, x + dx, -0.15, z + dz, x + dx, h, z + dz, x - dx, h, z - dz)
      faces.push(k, k + 1, k + 2, k, k + 2, k + 3)
      uv.push(0, 0, 1, 0, 1, 1, 0, 1)
      for (let j = 0; j < 4; j++) rgb.push(...color.toArray())
    }
    shadows.push([x, z, h, width])
  }
  for (let i = 0; i < 4300; i++) {
    const x = rand() * 900 - 360,
      z = rand() * 904 - 345
    let dist = Infinity
    for (const p of mapPoints) dist = Math.min(dist, (p.x - x) ** 2 + (p.z - z) ** 2)
    if (dist > 18 ** 2) plant(x, z, 4 + rand() * 15)
  }
  for (let i = 0; i < length; i += 4 + rand() * 6) {
    const f = frame(i)
    for (const side of [-1, 1]) {
      const t = f.position.clone().addScaledVector(f.side, (12 + rand() * 14) * side)
      plant(t.x, t.z, 6 + rand() * 14)
    }
  }
  const stands = Array.from(chunks.values(), ({ points, rgb, uv, faces }) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(faces)
    g.computeBoundingSphere()
    return mesh(scene, g, needles)
  })
  // Project static crowns into a single atlas shared by tarmac, grass and walls.
  const shade = paint(4096, 4096, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.scale(w / 1024, h / 1024)
    ctx.translate(412, 412)
    ctx.fillStyle = '#7390be'
    for (const [x, z, height, width] of shadows) {
      ctx.save()
      ctx.translate(x, z)
      ctx.rotate(0.494 + Math.PI * 0.5)
      ctx.drawImage(pine.image, -width, -height * 1.67, width * 2, height * 1.67)
      ctx.restore()
    }
    sites?.paintShadows(ctx)
  })
  shade.flipY = false
  const grass = paint(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#89b453'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 43000; i++) {
      ctx.fillStyle = rand() < 0.52 ? '#3046295e' : '#f7ef7748'
      ctx.fillRect(rand() * w, rand() * h, rand() * 3, rand() * 9)
    }
  })
  grass.wrapS = grass.wrapT = T.RepeatWrapping
  grass.repeat.set(100, 100)
  const floor = mesh(
    scene,
    new T.PlaneGeometry(1250, 1250),
    shaded(new T.MeshBasicMaterial({ map: grass })),
    100,
    -0.05,
    100,
  )
  floor.rotation.x = -Math.PI / 2

  function shaded(material) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.shadowAtlas = { value: shade }
      shader.vertexShader =
        'varying vec2 worldXZ;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nworldXZ=(modelMatrix*vec4(position,1.)).xz;',
        )
      shader.fragmentShader =
        'varying vec2 worldXZ; uniform sampler2D shadowAtlas;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight*=mix(vec3(1.),texture2D(shadowAtlas,(worldXZ+412.)/1024.).rgb,.79);\n#include <opaque_fragment>',
        )
    }
    return material
  }
  return {
    shaded,
    dispose() {
      shade.dispose()
    },
    update(pos) {
      for (const tree of stands) {
        const a = tree.geometry.boundingSphere
        tree.visible = a.center.distanceToSquared(pos) < (317 + a.radius) ** 2
      }
    },
  }
}

// Keep the rock skyline locked to its panorama. The curtain above it is
// continuous around the azimuth seam and moves in both directions in replays.
function northernLights(sky) {
  const time = { value: 0 }
  sky.material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time
    shader.fragmentShader =
      'uniform float seconds;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
     vec2 skyUv=vMapUv;
     float height=skyUv.y;
     float mask=smoothstep(.193,.377,height);
     float t=seconds*.37;
     float a=skyUv.x*6.2831853;
     float bend=sin(4.*a+t)+.441*cos(13.*a+1.41*t+height*4.4);
     vec2 flowing=skyUv+mask*vec2(.008*bend+.003*cos(33.*a+height*21.+t),.022*sin(3.*a+height*2.7-t));
     vec3 pano=texture2D(map,flowing).rgb;
     float ribbon=.234+.142*sin(3.*a+t*.39)+.051*cos(8.*a+t)+.016*bend;
     float halo=exp(-abs(height-ribbon)*11.)*mask;
     float streamer=.55+.263*sin(413.*a+2.*t+height*4.)+.18*sin(227.*a+13.*height-t);
     pano*=1.+mask*.142*bend;
     pano+=halo*streamer*mix(vec3(.169,.071,.556),vec3(.039,.589,.261),.5+.5*sin(a*7.+t));
     diffuseColor*=vec4(pano,1.);
   `,
      )
  }
  return (t) => {
    time.value = t
  }
}
