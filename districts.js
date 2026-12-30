import * as T from 'three'
import { frame, length, mapPoints, bounds } from './track.js'
import { random, paint, mesh, box } from './world.js'

// Per-cell instance batches keep a city block, a cactus grove or an ice field
// cheap to draw. Culling is independent of the player's progress on the track.
export function district(scene, range) {
  const tiles = new Map()
  const transform = new T.Object3D()
  const cube = new T.BoxGeometry()
  const white = new T.MeshBasicMaterial({ color: 0xffffff })
  const stone = new T.MeshLambertMaterial({ color: 0xffffff })
  function put(g, m, color, x, y, z, w = 1, h = 1, d = 1, ry = 0, rx = 0, rz = 0) {
    const key = Math.floor(x / 110) + ',' + Math.floor(z / 110) + ':' + m.id + ':' + g.id
    if (!tiles.has(key)) tiles.set(key, { g, m, instances: [] })
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(rx, ry, rz, 'YXZ')
    transform.updateMatrix()
    tiles.get(key).instances.push([transform.matrix.clone(), new T.Color(color)])
  }
  function finish() {
    const sets = []
    for (const { g, m, instances } of tiles.values()) {
      const batch = new T.InstancedMesh(g, m, instances.length)
      instances.forEach(([matrix, color], i) => {
        batch.setMatrixAt(i, matrix)
        batch.setColorAt(i, color)
      })
      batch.computeBoundingSphere()
      scene.add(batch)
      sets.push(batch)
    }
    tiles.clear()
    return (pos) => {
      for (const set of sets) {
        const ball = set.boundingSphere
        set.visible = ball.center.distanceToSquared(pos) < (range + ball.radius) ** 2
      }
    }
  }
  return { put, cube, white, stone, finish }
}

export function verge(x, z) {
  let nearest = Infinity
  for (const p of mapPoints) nearest = Math.min(nearest, (p.x - x) ** 2 + (p.z - z) ** 2)
  return Math.sqrt(nearest) - 0.4
}

function towerTexture(rand, variant) {
  const map = paint(512, 1024, (ctx, w, h) => {
    const tint = ['#172549', '#1e1646', '#1e3765', '#341951'][variant]
    ctx.fillStyle = tint
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 32) {
      const on = rand() < 0.72
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = '#070e28'
        ctx.fillRect(x, y, 21, 28)
        const bright = rand()
        if (on && bright > 0.42) {
          ctx.globalAlpha = 0.25 + 0.75 * rand()
          ctx.fillStyle =
            bright > 0.89 ? '#ffcd8b' : ['#6ae7ee', '#fe7fcc', '#fff2c0', '#a297ff'][variant]
          ctx.fillRect(x + 2, y + 2, 18, 19)
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(x + 2, y + 2, 18, 3)
          ctx.fillStyle = tint
          ctx.fillRect(x + 2, y + 12, 18, 2)
          ctx.globalAlpha = 1
        }
      }
      if (rand() < 0.098) {
        ctx.fillStyle = variant % 2 ? '#ee4bac' : '#3be5ed'
        ctx.fillRect(0, y + 26, w, 3)
      }
    }
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#3f78e33b')
    g.addColorStop(0.71, '#04021d40')
    g.addColorStop(1, '#0e071be6')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
  return new T.MeshBasicMaterial({ map })
}

function makeSign(label, accent) {
  return new T.MeshBasicMaterial({
    side: T.DoubleSide,
    map: paint(1024, 256, (ctx, w, h) => {
      ctx.fillStyle = '#0a0a23'
      ctx.fillRect(0, 0, w, h)
      ctx.lineWidth = 7
      ctx.strokeStyle = accent
      ctx.strokeRect(7, 7, w - 14, h - 14)
      ctx.shadowColor = accent
      ctx.shadowBlur = 27
      ctx.fillStyle = accent
      ctx.font = 'italic 900 142px Exo'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, w / 2, h / 2 - 9, w * 0.87)
      ctx.shadowBlur = 2
      ctx.fillStyle = 'white'
      ctx.fillText(label, w / 2, h / 2 - 9, w * 0.87)
      ctx.fillStyle = '#11062452'
      for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2)
    }),
  })
}

export function metropolis(scene, sites) {
  const rand = random(9141)
  const { put, cube, white, finish } = district(scene, 385)
  const faces = [0, 1, 2, 3].map((i) => towerTexture(rand, i))
  const ground = mesh(
    scene,
    new T.PlaneGeometry(1900, 1900),
    new T.MeshBasicMaterial({ color: 0x100b23 }),
    0,
    -3,
    0,
  )
  ground.rotation.x = -Math.PI / 2
  const signs = ['RUSH', 'NOVA', 'NIGHT  07', 'FLUX', 'VECTOR', 'NEON BAY'].map((name, i) =>
    makeSign(name, i % 2 ? '#20ebff' : '#fa297b'),
  )
  const panel = new T.PlaneGeometry(1, 1)
  const [west, north, width, depth] = bounds
  for (let x = west - 150; x < west + width + 150; x += 42)
    for (let z = north - 150; z < north + depth + 150; z += 42) {
      const X = x + rand() * 7,
        Z = z + rand() * 7
      const dist = verge(X, Z)
      if (dist < 33 || sites.blocked(X, Z, 17) || (dist < 65 && rand() < 0.26)) continue
      const w = 17 + 15 * rand(),
        d = 18 + 15 * rand(),
        h = 22 + rand() ** 1.46 * 107
      const tint = rand() > 0.5 ? 0xff2e9b : 0x33faff
      const facade = faces[Math.floor(rand() * faces.length)]
      put(cube, facade, 0xffffff, X, h / 2 - 3, Z, w, h, d)
      put(cube, white, 0x191833, X, h - 2, Z, w * 0.66, 4, d * 0.75)
      for (const s of [-1, 1]) {
        put(cube, white, tint, X + s * w * 0.5, h / 2 - 3, Z + d / 2, 0.32, h, 0.32)
        if (rand() > 0.74) put(cube, white, tint, X, h - 3, Z + (s * d) / 2, w, 0.59, 0.63)
      }
      if (rand() > 0.4) {
        put(cube, white, 0x231e40, X, h + 3, Z, 0.36, 13, 0.36)
        put(cube, white, 0xff264f, X, h + 9.4, Z, 0.76, 0.76, 0.76)
      }
    }
  for (let i = 0; i < length; i += 19) {
    if (
      (i >= 50 && i <= 320) ||
      (i >= 365 && i < 604) ||
      (i > 812 && i < 1106) ||
      (i >= 1140 && i < 1570) ||
      (i > 1615 && i < 2350)
    )
      continue
    const f = frame(i)
    for (const s of [-1, 1]) {
      const p = f.position.clone().addScaledVector(f.side, s * 10.4)
      const tint = s === 1 ? 0x48f8ff : 0xff338c
      put(cube, white, 0x0b0a1e, p.x, 3.98, p.z, 0.23, 8, 0.23, f.yaw)
      put(cube, white, tint, p.x, 4.35, p.z, 0.257, 5.5, 0.257, f.yaw)
      p.addScaledVector(f.side, -s * 1.65)
      put(cube, white, 0x312645, p.x, 8, p.z, 3.8, 0.17, 0.42, f.yaw)
      put(cube, white, 0xebfcff, p.x, 7.86, p.z, 2.88, 0.18, 0.38, f.yaw)
      if (i % 57 === 0) {
        p.addScaledVector(f.side, s * 7)
        put(
          panel,
          signs[Math.floor(rand() * 6)],
          0xffffff,
          p.x,
          6.12,
          p.z,
          10.5,
          2.62,
          1,
          f.yaw - s * 0.92,
        )
        put(cube, white, 0x1c1730, p.x, 2, p.z, 0.55, 6, 0.45)
      }
    }
  }
  return finish()
}

// Irregular stone ledges and tide-sculpted ice cliffs use their own profiles.
function outcrop(rand, ice) {
  const shape = ice
    ? [
        [1.03, -0.35],
        [1.04, 0.04],
        [0.88, 0.18],
        [0.92, 0.26],
        [0.71, 0.89],
        [0.49, 1],
        [0.08, 1.05],
        [0, 1.04],
      ]
    : [
        [1.12, -0.1],
        [1, 0.08],
        [0.74, 0.22],
        [0.72, 0.34],
        [0.65, 0.37],
        [0.61, 0.49],
        [0.57, 0.58],
        [0.54, 0.87],
        [0.52, 0.9],
        [0.465, 0.94],
        [0.43, 0.97],
        [0.38, 1],
        [0, 1],
      ]
  const vertex = [],
    color = []
  const n = ice ? 11 : 22
  const radii = Array.from({ length: n }, () => 0.85 + 0.28 * rand())
  const tops = Array.from({ length: n }, () => (ice ? 0.54 + 0.54 * rand() : 0.94 + 0.08 * rand()))
  const layers = shape.map(([radius, h], row) =>
    radii.map((r, j) => {
      const a = (2 * Math.PI * j) / n
      const scale = radius * (r + rand() * 0.07)
      return [scale * Math.cos(a) + h * 0.05, h * tops[j], scale * Math.sin(a)]
    }),
  )
  const colors = ice
    ? [0x0853bc, 0x06c1e1, 0x37edfa, 0x67c7eb, 0xb7e5ff, 0xdaf8ff, 0xf1fdff, 0xffffff]
    : [
        0xa14526, 0xcd5e33, 0xea9752, 0xdf7039, 0xc05827, 0xd57036, 0xb44e23, 0xb84120, 0xf49454,
        0xb04c2d, 0xc45528, 0xee8d53, 0xffcb70,
      ]
  for (let i = 1; i < layers.length; i++) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n
      const shade = 0.79 + 0.3 * rand()
      const a = layers[i - 1][j],
        b = layers[i - 1][k],
        c = layers[i][j],
        d = layers[i][k]
      const col = new T.Color(colors[i - 1]).multiplyScalar(shade)
      const top = new T.Color(colors[i]).multiplyScalar(shade)
      vertex.push(...a, ...c, ...b, ...c, ...d, ...b)
      for (const v of [col, top, col, top, top, col]) color.push(...v.toArray())
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertex, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.computeVertexNormals()
  return geo
}

function balloons(scene) {
  const balloons = []
  const envelope = new T.LatheGeometry(
    [
      [0.8, 0],
      [1, 0.45],
      [3, 2],
      [5, 4.4],
      [5.3, 6.6],
      [4.66, 8.81],
      [3.3, 10.22],
      [1.25, 10.94],
      [0, 11],
    ].map((p) => new T.Vector2(...p)),
    32,
  )
  for (const [x, y, z, shade] of [
    [-60, 41, -136, 0xff413d],
    [37, 32, -84, 0xffb019],
    [186, 53, 102, 0x31c8e0],
    [279, 82, -239, 0xed3641],
  ]) {
    const group = new T.Group()
    scene.add(group)
    const map = paint(512, 512, (ctx) => {
      ctx.fillStyle = '#ffedad'
      ctx.fillRect(0, 0, 512, 512)
      ctx.fillStyle = '#' + shade.toString(16).padStart(6, '0')
      for (let j = 0; j < 8; j++) ctx.fillRect(j * 64, 0, 40, 512)
      ctx.fillStyle = '#5b1d32'
      ctx.fillRect(0, 286, 512, 57)
      ctx.fillRect(0, 269, 512, 7)
    })
    mesh(group, envelope, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
    const rope = new T.MeshBasicMaterial({ color: 0x5e3432 })
    for (const s of [-1, 1]) box(group, rope, 0.06, 2, 0.06, s * 0.66, -0.91, 0)
    box(group, rope, 1.4, 1.1, 1.4, 0, -2.16, 0)
    group.position.set(x, y, z)
    group.scale.setScalar(1.4)
    balloons.push({ group, x, y, z })
  }
  return (time) =>
    balloons.forEach(({ group, x, y, z }) => {
      group.position.set(
        x + 16 * Math.sin(0.056 * time + x),
        y + 1.6 * Math.cos(0.42 * time + z),
        z + 8 * Math.cos(0.042 * time + y),
      )
      group.rotation.z = 0.048 * Math.sin(time * 0.49 + z)
    })
}

export function wilderness(scene, ice, sites, shade, weatherMap) {
  const rand = random(ice ? 220 : 415)
  const { put, cube, white, stone, finish } = district(scene, 354)
  const [west, north, width, depth] = bounds
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const profiles = Array.from({ length: 5 }, () => outcrop(rand, ice))
  const floorTex = paint(512, 512, (ctx, w, h) => {
    ctx.fillStyle = ice ? '#104578' : '#e29650'
    ctx.fillRect(0, 0, w, h)
    for (let j = 0; j < 14500; j++) {
      ctx.fillStyle = rand() > 0.5 ? '#ffcd8833' : '#6d342e2a'
      ctx.fillRect(rand() * w, rand() * h, rand() * 5, rand() * 2.2)
    }
  })
  floorTex.wrapT = floorTex.wrapS = T.RepeatWrapping
  floorTex.repeat.set(78, 78)
  const timeUniform = { value: 0 }
  const ground = new T.MeshBasicMaterial({ map: floorTex })
  if (ice)
    ground.onBeforeCompile = (shader) => {
      shader.uniforms.seconds = timeUniform
      shader.fragmentShader =
        'uniform float seconds;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      vec2 p=vMapUv*31.;
      float waves=sin(p.x*.4+p.y+seconds)+.41*sin(p.x*3.1-p.y+seconds*2.)+.23*sin(p.y*6.-seconds*3.);
      outgoingLight=mix(vec3(.006,.043,.15),vec3(.024,.369,.481),.34+.16*waves);
      outgoingLight+=smoothstep(1.23,1.6,waves)*vec3(.14,.41,.38);
      #include <opaque_fragment>
    `,
        )
    }
  if (!ice) {
    ground.onBeforeCompile = (shader) => {
      shader.uniforms.windRelief = { value: weatherMap }
      shader.fragmentShader =
        'uniform sampler2D windRelief;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec2 st=vMapUv;
        vec2 land=mat2(.754,.654,-.654,.754)*st;
        vec3 ripple=texture2D(windRelief,land*1.41).rgb;
        vec3 dune=texture2D(windRelief,land*.297).rgb;
        float a=dot(ripple.rg*2.-1.,vec2(-.73,.63));
        float b=dot(dune.rg*2.-1.,vec2(-.73,.63));
        outgoingLight*=clamp(.721+.37*a+.27*b+.236*ripple.b+.183*dune.b,.34,1.35);
        outgoingLight+=vec3(.084,.026,.004)*dune.b;
        #include <opaque_fragment>
      `,
        )
    }
    shade(ground)
  }
  mesh(scene, new T.PlaneGeometry(1840, 1840), ground, 100, ice ? -1.26 : -0.045, 100).rotation.x =
    -Math.PI / 2
  for (let i = 0; i < 366; i++) {
    const x = west - 120 + rand() * (width + 240),
      z = north - 120 + rand() * (depth + 240)
    const margin = verge(x, z) - 14
    if (margin < 5) continue
    const w = Math.min(margin * 0.71, (ice ? 7 : 12) + rand() * (ice ? 27 : 54))
    const h = (0.38 + rand() ** 2 * (ice ? 1.8 : 1.55)) * w
    if (sites?.blocked(x, z, w * 0.92)) continue
    put(profiles[i % 5], mat, 0xffffff, x, ice ? -1.58 : -0.4, z, w, h, w * 0.85, rand() * 6.28)
  }
  const trunk = new T.CylinderGeometry(0.24, 0.29, 1, 7)
  const dome = new T.SphereGeometry(0.253, 7, 3)
  const pebble = new T.IcosahedronGeometry(1, 0)
  const coasts = random(52137)
  for (let i = 0; i < length; i += ice ? 5 : 3) {
    const f = frame(i)
    for (const s of [-1, 1]) {
      const p = f.position.clone().addScaledVector(f.side, s * (12 + rand() * (ice ? 23 : 10)))
      const w = 0.41 + rand() * (ice ? 3.7 : 1.79)
      if (verge(p.x, p.z) < 9.3 + w * 1.14 || sites?.blocked(p.x, p.z, w)) continue
      if (ice) {
        put(
          profiles[Math.floor(rand() * 5)],
          mat,
          0xffffff,
          p.x,
          -1.34,
          p.z,
          w,
          w * (rand() > 0.6 ? 0.22 : 1.6),
          w,
          rand() * 6,
        )
      } else {
        const tint = coasts() > 0.5 ? 0xd98249 : 0xae5838
        put(pebble, stone, tint, p.x, -0.09, p.z, w, w * 0.49, w * 0.81, rand() * 5, coasts() * 0.32)
        if (coasts() > 0.61)
          put(
            pebble,
            stone,
            0xeca264,
            p.x + w * 0.87,
            0.04,
            p.z - 0.6,
            w * 0.34,
            w * 0.19,
            w * 0.45,
            coasts() * 6,
          )
        if (rand() < 0.74) continue
        const height = 2.2 + rand() * 2.5
        const verdant = rand() > 0.5 ? 0x286347 : 0x4e814e
        put(trunk, stone, verdant, p.x, height / 2, p.z, 1, height, 1)
        put(dome, stone, verdant, p.x, height, p.z)
        for (const a of [-1, 1]) {
          const y = height * (0.26 + rand() * 0.29)
          put(trunk, stone, verdant, p.x + a * 0.41, y, p.z, 0.8, 0.88, 0.8, 0, 0, Math.PI / 2)
          put(trunk, stone, verdant, p.x + a * 0.797, y + 0.46, p.z, 0.84, 1.12, 0.84)
          put(dome, stone, verdant, p.x + a * 0.797, y + 1.02, p.z, 0.84, 0.84, 0.84)
        }
      }
    }
  }
  if (ice) {
    for (let i = 0; i < length; i += 15) {
      const f = frame(i)
      for (const side of [-1, 1]) {
        const p = f.position.clone().addScaledVector(f.side, side * 9.39)
        put(cube, white, 0x123469, p.x, 1.23, p.z, 0.34, 2.77, 0.34, f.yaw)
        put(cube, white, 0x79ffff, p.x, 2.29, p.z, 0.37, 0.73, 0.37, f.yaw)
      }
    }
    for (const d of [191, 911, 1387, 1790])
      for (let i = 0; i < 10; i++) {
        const f = frame(d + i * 6)
        const center = f.position
        for (const side of [-1, 1]) {
          const p = center.clone().addScaledVector(f.side, side * 12.7)
          put(profiles[i % 4], mat, 0xffffff, p.x, -1.6, p.z, 4.52, 20 + rand() * 15, 6.28, f.yaw)
        }
        put(profiles[i % 4], mat, 0x92e4ff, center.x, 23, center.z, 16.9, 10.5, 9, f.yaw, Math.PI)
      }
  }
  const fly = ice ? null : balloons(scene)
  const cull = finish()
  return (pos, time) => {
    cull(pos)
    timeUniform.value = time
    fly?.(time)
  }
}
