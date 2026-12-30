import * as T from 'three'

// Billboard puffs evolve in local space from elapsed race time. Their ages
// are analytic so seeking a replay never leaves a frozen or missing trail.
export function vapor(
  parent,
  x,
  y,
  z,
  {
    tint = 0xf6e1ca,
    rise = 5,
    drift = -12,
    lifetime = 2.8,
    width = 2.6,
    n = 17,
    opacity = 0.56,
    phase = 0,
  } = {},
) {
  const time = { value: 0 }
  const g = new T.InstancedBufferGeometry()
  g.copy(new T.PlaneGeometry(1, 1))
  g.setAttribute(
    'age',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: n }, (_, i) => i / n),
      1,
    ),
  )
  g.instanceCount = n
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      clock: time,
      color: { value: new T.Color(tint) },
      convection: { value: new T.Vector3(drift, rise, width) },
      density: { value: opacity },
    },
    vertexShader: `
    uniform float clock;
    uniform vec3 convection;
    attribute float age;
    varying float t,seed;
    varying vec2 q;
    void main(){
      t=fract(age+clock);
      seed=age*241.;
      vec3 p=vec3(convection.x*t,convection.y*(1.15*t-.15*t*t),0.);
      p+=t*convection.z*vec3(sin(seed),.78*cos(seed),cos(3.*seed))*.42;
      vec4 v=modelViewMatrix*vec4(p,1.);
      float a=seed+1.86*t*cos(seed);
      float c=cos(a),s=sin(a);
      q=position.xy*2.;
      v.xy+=mat2(c,s,-s,c)*q*convection.z*(.24+1.12*sqrt(t));
      gl_Position=projectionMatrix*v;
    }
   `,
    fragmentShader: `
    uniform vec3 color;
    uniform float density;
    varying vec2 q;
    varying float t,seed;
    void main(){
      vec2 p=q*4.5;
      float cloud=.37*sin(p.x*1.52+cos(seed+t*4.2))+.28*cos(p.y*1.13+sin(p.x*.9+t));
      cloud+=.24*sin(p.y*2.12+p.x*2.52+t*3.1)+.143*cos(p.x*3.42-p.y*.8+t);
      float amount=1.-smoothstep(.056,.92,length(q)+cloud*.165);
      gl_FragColor=vec4(color*(.8+cloud*.17),density*amount*(1.-t)*smoothstep(0.,.068,t));
      #include <colorspace_fragment>
    }
   `,
  })
  const p = new T.Mesh(g, material)
  p.position.set(x, y, z)
  p.frustumCulled = false
  parent.add(p)
  return (t, strength = 1) => {
    time.value = phase + t / lifetime
    material.uniforms.density.value = opacity * strength
  }
}
