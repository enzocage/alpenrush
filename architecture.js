import * as T from 'three'
import { frame } from './track.js'
import { paint, random, mesh } from './world.js'

// Coordinates are metres. A site faces the oncoming drivers, with local X
// across the road and negative Z following the direction of travel.
export const PI = Math.PI,
  TAU = PI * 2
export const lamp = (c) => [c, -1],
  timber = (c) => [c, 1],
  masonry = (c) => [c, 2],
  sheet = (c) => [c, 3],
  tile = (c) => [c, 4]

function surfaceAtlas() {
  const rand = random(8245)
  return paint(2048, 2048, (ctx, w, h) => {
    const tone = (v) => 'rgb(' + v + ' ' + v + ' ' + v + ')'
    const swatch = (x, y, w, h, light) => {
      ctx.fillStyle = tone(Math.floor(light))
      ctx.fillRect(x, y, w, h)
    }
    // Horizontal timber boards and fine grain.
    for (let i = 0; i < 16; i++) {
      const y = i * 64,
        l = 204 + rand() * 39
      swatch(0, y, 1024, 64, l)
      swatch(0, y, 1024, 4, 126)
      swatch(0, y + 4, 1024, 3, 253)
      for (let j = 0; j < 175; j++) {
        const x = rand() * 1024,
          t = y + 6 + rand() * 57
        ctx.strokeStyle = tone(Math.floor(l + (rand() - 0.6) * 52))
        ctx.lineWidth = rand() * 2.2
        ctx.beginPath()
        ctx.moveTo(x, t)
        ctx.quadraticCurveTo(x + 66, t + rand() * 9 - 4, x + rand() * 230, t - 1)
        ctx.stroke()
      }
    }
    // Coursed stone blocks. Every stone has a bevel, mottling and a mortar gap.
    ctx.save()
    ctx.translate(1024, 0)
    swatch(0, 0, 1024, 1024, 135)
    for (let y = 0; y < 1024; y += 64) {
      let x = 0
      while (x < 1024) {
        const size = Math.min(1024 - x, 77 + Math.floor(rand() * 96))
        const l = 195 + rand() * 50
        swatch(x + 3, y + 3, size - 6, 58, l - 42)
        swatch(x + 3, y + 2, size - 7, 54, 252)
        swatch(x + 7, y + 6, size - 11, 49, l)
        for (let i = 0; i < 43; i++)
          swatch(
            x + 5 + rand() * (size - 14),
            y + 9 + rand() * 43,
            rand() * 8,
            rand() * 3,
            l + rand() * 33 - 24,
          )
        x += size
      }
    }
    ctx.restore()
    // Stamped metal panels. Double rivets and recessed service grooves.
    ctx.save()
    ctx.translate(0, 1024)
    for (let x = 0; x < 1024; x += 256)
      for (let y = 0; y < 1024; y += 256) {
        swatch(x, y, 256, 256, 139)
        swatch(x + 3, y + 3, 252, 252, 254)
        swatch(x + 6, y + 6, 249, 249, 226 + rand() * 15)
        for (const i of [15, 239])
          for (const j of [15, 239]) {
            swatch(x + i - 3, y + j - 3, 7, 9, 142)
            swatch(x + i - 3, y + j - 4, 6, 6, 255)
          }
        if (rand() < 0.2)
          for (let j = 0; j < 7; j++) {
            swatch(x + 47, y + 46 + j * 15, 146, 7, 157)
            swatch(x + 47, y + 52 + j * 15, 146, 2, 248)
          }
      }
    // Overlapping ceramic / slate roof tiles.
    ctx.translate(1024, 0)
    for (let y = 0; y < 1024; y += 64)
      for (let x = 0; x < 1024; x += 32) {
        swatch(x, y, 32, 64, 126)
        swatch(x + 2, y, 30, 58, 197 + rand() * 44)
        swatch(x + 3, y, 5, 57, 246)
        swatch(x + 24, y, 5, 58, 163)
        swatch(x + 2, y + 55, 28, 3, 241)
      }
    ctx.restore()
    const pix = ctx.getImageData(0, 0, w, h)
    for (let i = 0; i < pix.data.length; i += 4) {
      const noise = (rand() - 0.5) * 24
      pix.data[i] = pix.data[i + 1] = pix.data[i + 2] = pix.data[i] + noise
    }
    ctx.putImageData(pix, 0, 0)
  })
}

function surfaces() {
  const material = new T.MeshPhongMaterial({
    map: surfaceAtlas(),
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 27,
    specular: 0x15191f,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float panel; varying float surfaceType;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsurfaceType=panel;',
      )
    shader.fragmentShader =
      'varying float surfaceType;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        if(surfaceType>.5){
          float n=floor(surfaceType+.5)-1.;
          vec2 offset=vec2(mod(n,2.),floor(n/2.));
          vec2 coord=vMapUv;
          vec2 address=(offset+vec2(.003)+fract(coord)*.994)*.5;
          float grain=textureGrad(map,address,dFdx(coord)*.5,dFdy(coord)*.5).r;
          diffuseColor.rgb*=.17+grain*1.11;
        }
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        if(surfaceType<-.5)outgoingLight=diffuseColor.rgb;
        #include <opaque_fragment>
      `,
        )
  }
  return material
}

const cube = new T.BoxGeometry()
const unitY = new T.Vector3(0, 1, 0)
const cylinderCache = new Map()
const ball = new T.SphereGeometry(1, 10, 7)
const pos = new T.Vector3(),
  normal = new T.Vector3(),
  direction = new T.Vector3(),
  origin = new T.Vector3()
const axes = new T.Euler(),
  rotation = new T.Quaternion(),
  dimensions = new T.Vector3(),
  tint = new T.Color()

// Merge opaque geometry in object space. Lamps, masonry, windows and beams
// share a vertex stream and a single material, even on a moving assembly.
class Model {
  points = []
  normals = []
  rgb = []
  uv = []
  kinds = []
  faces = []
  constructor(sites, group) {
    this.sites = sites
    this.group = group
  }
  add(g, color, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, ry = 0, rz = 0, rx = 0) {
    const type = Array.isArray(color) ? color[1] : 0
    tint.set(type ? color[0] : color)
    const q = ry?.isQuaternion ? ry : rotation.setFromEuler(axes.set(rx, ry, rz, 'YXZ'))
    dimensions.set(w, h, d)
    const start = this.points.length / 3,
      a = g.attributes
    for (let i = 0; i < a.position.count; i++) {
      pos.fromBufferAttribute(a.position, i).multiply(dimensions)
      normal.fromBufferAttribute(a.normal, i).divide(dimensions).normalize()
      if (type > 0) {
        const side = Math.abs(normal.x) > 0.7,
          top = Math.abs(normal.y) > 0.7
        const scale = type === 4 ? 5.4 : type === 2 ? 6.6 : type === 1 ? 4.6 : 8
        this.uv.push((side ? pos.z : pos.x) / scale, (top ? pos.z : pos.y) / scale)
      } else this.uv.push(0, 0)
      pos.applyQuaternion(q)
      normal.applyQuaternion(q)
      this.points.push(pos.x + x, pos.y + y, pos.z + z)
      this.normals.push(normal.x, normal.y, normal.z)
      this.rgb.push(tint.r, tint.g, tint.b)
      this.kinds.push(type)
    }
    if (g.index) {
      const arr = g.index.array
      for (let i = 0; i < arr.length; i++) this.faces.push(start + arr[i])
    } else for (let i = 0; i < a.position.count; i++) this.faces.push(start + i)
    return this
  }
  box(c, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
    return this.add(cube, c, x, y, z, w, h, d, ry, rz, rx)
  }
  sphere(c, x, y, z, w, h = w, d = w) {
    return this.add(ball, c, x, y, z, w, h, d)
  }
  cyl(c, x, y, z, r, h, top = r, n = 16, rz = 0, rx = 0) {
    const ratio = top / r,
      key = ratio + ':' + n
    let shape = cylinderCache.get(key)
    if (!shape) {
      shape = new T.CylinderGeometry(ratio, 1, 1, n)
      cylinderCache.set(key, shape)
    }
    return this.add(shape, c, x, y, z, r, h, r, 0, rz, rx)
  }
  beam(c, a, b, width, depth = width) {
    origin.fromArray(a)
    direction.fromArray(b).sub(origin)
    const len = direction.length()
    if (len < 0.00001) return this
    origin.addScaledVector(direction, 0.5)
    rotation.setFromUnitVectors(unitY, direction.normalize())
    return this.add(cube, c, origin.x, origin.y, origin.z, width, len, depth, rotation)
  }
  rod(c, a, b, r, segments = 8) {
    origin.fromArray(a)
    direction.fromArray(b).sub(origin)
    const len = direction.length()
    if (len < 0.00001) return this
    origin.addScaledVector(direction, 0.5)
    rotation.setFromUnitVectors(unitY, direction.normalize())
    const key = '1:' + segments
    if (!cylinderCache.has(key)) cylinderCache.set(key, new T.CylinderGeometry(1, 1, 1, segments))
    return this.add(cylinderCache.get(key), c, origin.x, origin.y, origin.z, r, len, r, rotation)
  }
  face(c, a, b, d, e) {
    const start = this.points.length / 3
    normal.fromArray(b).sub(origin.fromArray(a)).cross(direction.fromArray(d).sub(origin)).normalize()
    const type = Array.isArray(c) ? c[1] : 0
    tint.set(type ? c[0] : c)
    const side = Math.abs(normal.x) > 0.7,
      top = Math.abs(normal.y) > 0.7
    for (const p of e ? [a, b, d, e] : [a, b, d]) {
      this.points.push(...p)
      this.normals.push(normal.x, normal.y, normal.z)
      this.rgb.push(tint.r, tint.g, tint.b)
      this.kinds.push(type)
      this.uv.push((side ? p[2] : p[0]) / 6.6, (top ? p[2] : p[1]) / 6.6)
    }
    this.faces.push(start, start + 1, start + 2)
    if (e) this.faces.push(start, start + 2, start + 3)
    return this
  }
  finish(shadow = true) {
    if (!this.faces.length) return this.group
    const g = new T.BufferGeometry()
    for (const [name, list, width] of [
      ['position', this.points, 3],
      ['normal', this.normals, 3],
      ['color', this.rgb, 3],
      ['uv', this.uv, 2],
      ['panel', this.kinds, 1],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(list, width))
    g.setIndex(this.faces)
    g.computeBoundingSphere()
    const body = mesh(this.group, g, this.sites.material)
    body.castShadow = shadow
    body.receiveShadow = true
    // Do not retain the authoring arrays through animation closures.
    this.points = this.normals = this.rgb = this.uv = this.kinds = this.faces = null
    return this.group
  }
}

export function groupAt(parent, x = 0, y = 0, z = 0, ry = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.y = ry
  parent.add(g)
  return g
}

// Keep the cars inside the open section of track, including in reflections
// and when seen from a different bend behind either tunnel portal.
export function railLimits(bridge, train, limit) {
  bridge.updateWorldMatrix(true, false)
  const toBridge = bridge.matrixWorld.clone().invert()
  const variants = new Map()
  train.traverse((obj) => {
    if (!obj.isMesh) return
    const base = obj.material
    if (!variants.has(base)) {
      const m = base.clone()
      m.customProgramCacheKey = () => base.customProgramCacheKey() + '-tunnel'
      m.onBeforeCompile = (shader, renderer) => {
        base.onBeforeCompile(shader, renderer)
        shader.uniforms.toBridge = { value: toBridge }
        shader.uniforms.limit = { value: limit }
        shader.vertexShader =
          'uniform mat4 toBridge; varying float railPosition;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nrailPosition=(toBridge*modelMatrix*vec4(transformed,1.)).x;',
          )
        shader.fragmentShader =
          'uniform float limit; varying float railPosition;\n' +
          shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',
            '#include <clipping_planes_fragment>\nif(abs(railPosition)>limit)discard;',
          )
      }
      variants.set(base, m)
    }
    obj.material = variants.get(base)
  })
}

export function sitesFor(scene) {
  const reserved = [],
    updates = [],
    shadows = [],
    objects = []
  const sites = {
    scene,
    material: surfaces(),
    build(parent, x = 0, y = 0, z = 0, ry = 0) {
      return new Model(sites, groupAt(parent, x, y, z, ry))
    },
    at(distance, lane = 0, angle = 0, clear = 0, range = 360) {
      const f = frame(distance)
      const p = f.position.addScaledVector(f.side, lane)
      if (clear) sites.reserve(p.x, p.z, clear)
      const g = groupAt(scene, p.x, p.y, p.z, f.yaw + angle)
      g.name = routeSiteName(distance, lane)
      objects.push([g, range * range])
      return g
    },
    reserve(x, z, r) {
      reserved.push([x, z, r])
    },
    blocked(x, z, r = 0) {
      for (const [u, v, s] of reserved) if ((x - u) ** 2 + (z - v) ** 2 < (s + r) ** 2) return true
      return false
    },
    shadow(group, w, d, height, x = 0, z = 0, base = 0) {
      const corners = []
      for (const dx of [-w / 2, w / 2])
        for (const dz of [-d / 2, d / 2]) {
          const v = group.localToWorld(new T.Vector3(x + dx, 0, z + dz))
          corners.push([v.x + 1.47 * base, v.z + 0.79 * base])
        }
      shadows.push([corners, height - base])
    },
    paintShadows(ctx) {
      ctx.save()
      ctx.fillStyle = '#7483a3'
      for (const [quad, h] of shadows) {
        const far = quad.map(([x, z]) => [x + 1.47 * h, z + 0.79 * h])
        const polygon = (points) => {
          ctx.beginPath()
          ctx.moveTo(...points[0])
          points.slice(1).forEach((p) => ctx.lineTo(...p))
          ctx.closePath()
          ctx.fill()
        }
        polygon([quad[0], quad[1], quad[3], quad[2]])
        for (const [a, b] of [
          [0, 1],
          [1, 3],
          [3, 2],
          [2, 0],
        ])
          polygon([quad[a], quad[b], far[b], far[a]])
      }
      ctx.restore()
    },
    animate(group, fn) {
      updates.push([group, fn])
    },
    update(pos, t, includeDistant = false) {
      for (const [group, limit] of objects)
        group.visible = includeDistant || group.position.distanceToSquared(pos) < limit
      for (const [group, fn] of updates) if (group.visible) fn(t, pos)
    },
  }
  return sites
}

function routeSiteName(distance, lane) {
  return Math.round(distance) + ' m / ' + lane.toFixed(1) + ' m'
}
