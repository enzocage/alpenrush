import { part } from './forge.js'

// These rigs share the indexed Bloodshot meshes. Only uniforms change
// during play. Animating by replay time makes reversals frame-accurate.
const skin = {
  manta: `
  float f=abs(position.x),p=3.55*swimTime-f*1.82;
  float lift=.42*pow(f,1.57)*sin(p);
  transformed.y+=lift;
  transformed.x*=1.-.103*f*abs(sin(p));
  transformed.y+=.059*sin(swimTime*3.55+position.z*5.)*smoothstep(.26,1.15,-position.z);
 `,
  whale: `
  float t=swimTime*1.94;
  float ratio=smoothstep(.03,1.12,-position.z);
  transformed.y+=.249*ratio*sin(t+position.z*2.7);
  transformed.y+=.072*smoothstep(.2,.52,abs(position.x))*sin(t*.72);
  transformed.z+=.048*ratio*abs(sin(t+position.z*2.7));
 `,
  jelly: `
  float b=swimTime*3.08;
  float bell=smoothstep(.06,.22,position.y);
  float q=sin(b+position.y*1.1);
  transformed.xz*=1.+.118*q*bell;
  transformed.y+=.057*(1.-q)*bell;
  float r=smoothstep(.0,.97,-position.y);
  transformed.x+=.174*r*sin(4.72*position.y+b+position.z*4.);
  transformed.z+=.116*r*cos(3.43*position.y+b+position.x*5.);
 `,
}
export function animal(root, kind, x, y, z, scale, phase = 0) {
  const obj = part(kind, root, x, y, z, scale)
  const clock = { value: 0 }
  obj.traverse((o) => {
    if (!o.isMesh) return
    const mat = (o.material = o.material.clone())
    if (mat.emissive.getHex() === 0) {
      mat.emissive.copy(mat.color).multiplyScalar(kind === 'jelly' ? 0.98 : 0.32)
      mat.metalness = 0.09
    }
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.swimTime = clock
      shader.vertexShader =
        'uniform float swimTime;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + skin[kind])
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       float rim = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.7);
       outgoingLight+=vec3(.11,.47,.552)*rim;
       #include <opaque_fragment>
     `,
      )
    }
    mat.customProgramCacheKey = () => kind
  })
  return {
    obj,
    animate(t) {
      clock.value = t + phase
    },
  }
}
