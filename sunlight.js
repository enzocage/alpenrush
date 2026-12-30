import * as T from 'three'

// Rasterise the actual silhouette of the stationary scenery along the sun
// vector. One single-channel map keeps the arches open and the narrow beams
// visible even on devices without the close-up dynamic shadow pass.
export function sunMask(scene, lowSun) {
  const size = 3072,
    metres = 1024,
    scale = size / metres
  const pixels = new Uint8Array(size * size).fill(255)
  const dx = 78 / (lowSun ? 28 : 53),
    dz = 42 / (lowSun ? 28 : 53)
  const point = new T.Vector3(),
    world = new T.Matrix4()
  function scan(y0, y1, x0, s0, x1, s1) {
    const from = Math.max(0, Math.ceil(y0)),
      to = Math.min(size, Math.ceil(y1))
    for (let y = from; y < to; y++) {
      const a = x0 + (y - y0) * s0,
        b = x1 + (y - y0) * s1
      const l = Math.max(0, Math.ceil(Math.min(a, b))),
        r = Math.min(size, Math.ceil(Math.max(a, b)))
      if (l < r) pixels.fill(0, size * y + l, size * y + r)
    }
  }
  function triangle(x0, y0, x1, y1, x2, y2) {
    if (y0 > y1) {
      const x = x0,
        y = y0
      x0 = x1
      y0 = y1
      x1 = x
      y1 = y
    }
    if (y1 > y2) {
      const x = x1,
        y = y1
      x1 = x2
      y1 = y2
      x2 = x
      y2 = y
    }
    if (y0 > y1) {
      const x = x0,
        y = y0
      x0 = x1
      y0 = y1
      x1 = x
      y1 = y
    }
    if (Math.ceil(y0) >= Math.ceil(y2) || y2 <= 0 || y0 >= size) return
    const s = (x2 - x0) / (y2 - y0)
    if (y1 > y0) scan(y0, y1, x0, s, x0, (x1 - x0) / (y1 - y0))
    if (y2 > y1) scan(y1, y2, x0 + s * (y1 - y0), s, x1, (x2 - x1) / (y2 - y1))
  }
  function cast(m) {
    if (m.userData.moving) return
    if (m.isMesh && m.castShadow) {
      const geo = m.geometry,
        p = geo.attributes.position,
        index = geo.index?.array
      const xy = new Float32Array(p.count * 2),
        height = new Float32Array(p.count)
      for (let j = 0; j < (m.isInstancedMesh ? m.count : 1); j++) {
        if (m.isInstancedMesh) {
          m.getMatrixAt(j, world)
          world.premultiply(m.matrixWorld)
        } else world.copy(m.matrixWorld)
        for (let i = 0; i < p.count; i++) {
          point.fromBufferAttribute(p, i).applyMatrix4(world)
          height[i] = point.y
          xy[i * 2] = (point.x + Math.max(point.y, 0) * dx + 342) * scale - 0.5
          xy[i * 2 + 1] = (point.z + Math.max(point.y, 0) * dz + 480) * scale - 0.5
        }
        const count = index?.length ?? p.count
        for (let i = 0; i < count; i += 3) {
          const a = index ? index[i] : i,
            b = index ? index[i + 1] : i + 1,
            c = index ? index[i + 2] : i + 2
          if (height[a] <= 0.025 && height[b] <= 0.025 && height[c] <= 0.025) continue
          triangle(xy[a * 2], xy[a * 2 + 1], xy[b * 2], xy[b * 2 + 1], xy[c * 2], xy[c * 2 + 1])
        }
      }
    }
    for (const child of m.children) cast(child)
  }
  scene.updateMatrixWorld(true)
  cast(scene)
  const map = new T.DataTexture(pixels, size, size, T.RedFormat)
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  function shaded(material) {
    const prepare = material.onBeforeCompile
    const key = prepare.toString()
    material.customProgramCacheKey = () => key + ' / sun ' + lowSun
    material.onBeforeCompile = (shader, renderer) => {
      prepare.call(material, shader, renderer)
      shader.uniforms.stationaryShade = { value: map }
      shader.uniforms.skyFill = {
        value: new T.Vector3(...(lowSun ? [0.356, 0.498, 0.682] : [0.443, 0.58, 0.76])),
      }
      shader.vertexShader =
        'varying vec2 groundUV;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        groundUV=((modelMatrix*vec4(transformed,1.)).xz+vec2(342.,480.))/1024.;
      `,
        )
      shader.fragmentShader =
        'varying vec2 groundUV; uniform sampler2D stationaryShade; uniform vec3 skyFill;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float visible=texture2D(stationaryShade,groundUV,.47).r;
        outgoingLight*=mix(skyFill,vec3(1.),visible);
        #include <opaque_fragment>
      `,
        )
    }
    return material
  }
  return { shaded, dispose: () => map.dispose() }
}
