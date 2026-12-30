import * as T from 'three'
import { PI } from './architecture.js'
import { snow, zinc, navy, light, loc, sides, blue } from './nordic.js'
import { berg } from './icefield.js'

// Twin inclined arches follow the road sweep. The curved hanger layout is
// sampled from the track itself so the deck and the moving light stay aligned.
function span(sites, d, length, height, phase) {
  const root = sites.at(d + length / 2, 0, 0, 0, 325)
  const a = sites.build(root),
    glow = sites.build(root)
  const samples = 28
  const sag = (t) => Math.max(0, Math.sin(t * PI)) ** 0.744
  const u = (t, x, y) => loc(root, d + length * t, x, y)
  const p = (s, t, offset = 0, dy = 0) =>
    u(t, s * (14.287 - 8.225 * sag(t) + offset), height * sag(t) + dy + 0.879)
  for (const s of sides) {
    for (let i = 0; i < samples; i++) {
      const t = i / samples,
        b = (i + 1) / samples
      a.rod(navy, p(s, t), p(s, b), 0.686, 10)
      a.rod(snow, p(s, t, -0.287, 0.496), p(s, b, -0.287, 0.496), 0.407, 10)
      a.rod(0x2d98b5, p(s, t, 1.077, 0.117), p(s, b, 1.077, 0.117), 0.391, 10)
      glow.rod(blue, p(s, t, -0.659, 0.129), p(s, b, -0.659, 0.129), 0.147, 7)
      a.beam(zinc, u(t, s * 9.944, 0.396), u(b, s * 9.944, 0.396), 0.84, 0.695)
      const base = u(t, s * 10.062, 0.581)
      if (i % 2 === 0 && i > 0) {
        const target = p(s, t, 0.631, -0.147)
        a.rod(snow, base, target, 0.084, 6)
        a.rod(zinc, u(b, s * 10.053, 0.581), target, 0.052, 6)
        a.rod(navy, base, u(t, s * 10.062, 1.451), 0.297)
        a.rod(light, u(t, s * 10.062, 1.448), u(t, s * 10.062, 1.865), 0.166)
        a.rod(zinc, p(s, t), p(s, t, 1.08, 0.111), 0.159)
      }
      if (i % 4 === 0 && i > 0) {
        a.rod(navy, p(s, t), p(-s, t), 0.257)
        glow.rod(blue, p(s, t, 0, -0.244), p(-s, t, 0, -0.244), 0.088)
        a.rod(zinc, p(s, t), p(-s, b), 0.094)
      }
      if (i % 4 === 0) {
        const f = new T.Vector3().fromArray(base)
        root.localToWorld(f)
        sites.reserve(f.x, f.z, 6.2)
      }
    }
    for (const t of [0, 1]) {
      a.rod(navy, u(t, 14.191 * s, -2.962), u(t, 14.191 * s, 2.073), 2.46, 12)
      a.rod(zinc, u(t, 14.191 * s, 1.818), u(t, 14.191 * s, 2.161), 2.694, 12)
      a.rod(blue, u(t, 14.191 * s, 0.291), u(t, 14.191 * s, 0.519), 2.58, 12)
    }
  }
  a.finish()
  const leds = glow.finish(false).children[0]
  const clock = { value: 0 }
  const material = new T.MeshBasicMaterial()
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = clock
    shader.vertexShader =
      'varying vec3 arch;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\narch=position;')
    shader.fragmentShader =
      'uniform float seconds;varying vec3 arch;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float z=arch.z*.266+seconds*3.3;
      float pulse=pow(.5+.5*cos(z),3.);
      vec3 strip=mix(vec3(.002,.788,.819),vec3(.522,.129,1.),.5+.5*cos(.48*z+arch.y*.165));
      outgoingLight=strip+vec3(.785,.531,.676)*pulse;
      #include <opaque_fragment>
   `,
      )
  }
  leds.material = material
  sites.animate(root, (t) => (clock.value = t + phase))
}

export function crossing(sites) {
  span(sites, 1632, 92, 24.498, 0.78)
  span(sites, 1729, 103, 30.007, 2.279)
  span(sites, 1837, 77, 18.336, 4.36)
  for (const [d, x, h, r] of [
    [1624, -36, 23, 16],
    [1710, 49, 32, 28],
    [1740, -56, 31, 26],
    [1817, -35, 26, 17],
    [1892, 55, 34, 30],
  ]) {
    const root = sites.at(d, x, 0, r * 0.91, 391)
    berg(sites, root, 0, 0, r, h, r * 0.788, d, 0.413)
  }
}
