import * as T from 'three'
import { mesh, random } from './world.js'
import { glow } from './car.js'

// Wheel tracks are stored in world coordinates, so a change of view, a
// countersteer or a camera shake never moves the rubber on the tarmac.
function skidmarks(scene) {
  const capacity = 480
  const buffer = new T.BufferGeometry()
  const vertices = new T.BufferAttribute(new Float32Array(capacity * 6 * 3), 3)
  vertices.setUsage(T.DynamicDrawUsage)
  buffer.setAttribute('position', vertices)
  const mat = new T.MeshBasicMaterial({
    color: 0x10111a,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.63,
    depthWrite: false,
  })
  const marks = mesh(scene, buffer, mat)
  marks.frustumCulled = false
  marks.renderOrder = -2
  let last = [],
    cursor = 0
  return (car, active, reset) => {
    if (reset) {
      cursor = 0
      buffer.setDrawRange(0, 0)
    }
    if (!active || reset) {
      last = []
      return
    }
    const points = []
    for (const side of [-1, 1])
      for (const offset of [-0.125, 0.125]) {
        const { track, rear } = car.userData.design
        const p = new T.Vector3(side * track + offset, 0.041, rear).applyMatrix4(car.matrixWorld)
        points.push(p)
      }
    if (last.length && points[0].distanceToSquared(last[0]) < 0.045) return
    if (last.length) {
      for (const wheel of [0, 2]) {
        const v = [last[wheel], last[wheel + 1], points[wheel], points[wheel + 1]]
        const k = (cursor % capacity) * 6
        ;[0, 1, 2, 1, 2, 3].forEach((j, i) => vertices.setXYZ(k + i, v[j].x, v[j].y, v[j].z))
        cursor++
      }
      buffer.setDrawRange(0, Math.min(cursor, capacity) * 6)
      vertices.needsUpdate = true
    }
    last = points
  }
}

// Each particle has an independent lifetime and ballistic trajectory.
// Draw the whole pool with one call, including per-particle size and fade.
function makeParticles(scene, renderer) {
  const count = 240
  const geo = new T.BufferGeometry()
  const xyz = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const params = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', xyz)
  geo.setAttribute('params', params)
  const uniforms = { scale: { value: 1 } }
  const shader = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
    uniform float scale;
    attribute vec3 params;
    varying float power,kind;
    void main(){
      vec4 pos=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*pos;
      gl_PointSize=clamp(scale*params.x/max(.01,-pos.z),1.,220.);
      power=params.y; kind=params.z;
    }`,
    fragmentShader: `
    varying float power,kind;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r=dot(p,p);
      if(r>1.||power<=0.)discard;
      vec3 color=kind>.5?vec3(1.,.51,.062):vec3(.67,.732,.799);
      gl_FragColor=vec4(color,power*(1.-r)*(1.-r));
      #include <colorspace_fragment>
    }`,
  })
  const cloud = new T.Points(geo, shader)
  cloud.frustumCulled = false
  scene.add(cloud)
  const slots = Array.from({ length: count }, () => ({
    age: 1,
    life: 0,
    p: new T.Vector3(),
    v: new T.Vector3(),
  }))
  const rand = random(104)
  let index = 0,
    previous = 0
  const dim = new T.Vector2()
  function emit(car, spark) {
    const s = slots[index++ % count]
    s.age = 0
    s.life = 0.33 + rand() * 0.45
    s.spark = spark
    const { track, rear } = car.userData.design
    s.p.set((rand() < 0.5 ? 1 : -1) * track, 0.14, rear).applyMatrix4(car.matrixWorld)
    s.v.set((rand() - 0.5) * 5, spark ? rand() * 5 : 1 + rand() * 1.7, -rand() * 6)
    if (spark) s.v.multiplyScalar(2)
    s.v.applyQuaternion(car.quaternion)
    s.size = spark ? 0.05 + rand() * 0.16 : 1 + rand() * 1.9
  }
  return (car, dt, smoke, race, camera, reset) => {
    if (reset) {
      for (const s of slots) s.life = 0
      index = 0
      previous = race.hits
    }
    if (smoke) for (let i = 0; i < Math.ceil(dt * 89); i++) emit(car, false)
    if (race.hits > previous) for (let i = 0; i < 39; i++) emit(car, true)
    previous = race.hits
    let visible = false
    slots.forEach((s, i) => {
      if (s.age >= s.life) {
        params.setY(i, 0)
        return
      }
      visible = true
      s.age += dt
      const t = Math.min(1, s.age / s.life)
      s.v.y -= dt * (s.spark ? 17 : 1)
      s.p.addScaledVector(s.v, dt)
      if (s.spark && s.p.y < 0.03) {
        s.p.y = 0.03
        s.v.y *= -0.42
      }
      xyz.setXYZ(i, s.p.x, s.p.y, s.p.z)
      params.setXYZ(i, s.size * (s.spark ? 1 : t + 0.2), (1 - t) * (s.spark ? 1.48 : 0.59), +s.spark)
    })
    cloud.visible = visible
    if (visible) {
      uniforms.scale.value =
        renderer.getDrawingBufferSize(dim).y * camera.projectionMatrix.elements[5] * 0.5
      xyz.needsUpdate = params.needsUpdate = true
    }
  }
}

function exhaust(group) {
  const { pipeX, pipeY, tail } = group.userData.design
  const assembly = new T.Group()
  group.add(assembly)
  const jets = []
  function luminous(color, opacity) {
    return new T.MeshBasicMaterial({
      color,
      map: glow,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity,
      side: T.DoubleSide,
    })
  }
  const flare = luminous(0x10a8ff, 0.96),
    pool = luminous(0x258afa, 0.58)
  const flame = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, intensity: { value: 0 }, power: { value: 0 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 at;
      uniform float t;
      void main(){
        at=uv;
        vec3 p=position;
        p.x+=sin(uv.y*13.-t*49.)*uv.y*uv.y*.05;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec2 at;
      uniform float t,intensity,power;
      void main(){
        float z=at.y;
        float center=2.*abs(at.x-.5);
        float heat=sin(z*39.-t*41.)*.068+sin(z*23.-t*87.)*.095+sin(z*91.-t*53.)*.046;
        float plume=(.32+.25*sin(3.14*pow(z,.66))+.13*power+heat*z)*(1.-z*.78);
        float x=center/max(.05,plume);
        float white=exp(-x*x*7.)*(1.-smoothstep(.2,.82,z));
        float body=exp(-x*x*2.7)*(1.-z);
        float edge=exp(-x*x*.77)*(1.-z)*(1.-z);
        float waves=pow(.5+.5*cos(z*24.-t*9.),3.)*.28;
        vec3 base=mix(vec3(.026,.32,1.),vec3(1.,.139,.004),power);
        vec3 core=mix(vec3(.06,.68,1.),vec3(1.,.62,.066),power);
        vec3 result=base*edge*.68+core*body*(1.15+waves)+vec3(1.)*white*1.6;
        gl_FragColor=vec4(result,intensity*.86*(1.-smoothstep(.7,1.,z)));
        #include <colorspace_fragment>
      }
    `,
  })
  const strip = new T.PlaneGeometry(0.61, 1, 1, 25)
  strip.translate(0, 0.5, 0)
  strip.rotateX(Math.PI / 2)
  for (const s of [-1, 1]) {
    mesh(assembly, new T.PlaneGeometry(1.37, 0.91), flare, s * pipeX, pipeY, tail + 0.079)
    const light = mesh(assembly, new T.PlaneGeometry(2.45, 5.25), pool, s * pipeX, 0.04, tail + 1.24)
    light.rotation.x = -Math.PI / 2
    for (let i = 0; i < 2; i++) {
      const jet = new T.Group()
      assembly.add(jet)
      jet.position.set(s * (pipeX + (i - 0.5) * Math.min(0.185, pipeX * 0.28)), pipeY, tail)
      jet.rotation.y = s * (i ? 0.039 : -0.023)
      mesh(jet, strip, flame)
      mesh(jet, strip, flame).rotation.z = Math.PI / 2
      jets.push(jet)
    }
  }
  return (force, time, rocket) => {
    assembly.visible = force > 0.015
    if (!assembly.visible) return
    flare.opacity = force
    pool.opacity = force * (rocket ? 0.91 : 0.52)
    flare.color.setHex(rocket ? 0xff932d : 0x10a8ff)
    pool.color.setHex(rocket ? 0xff5718 : 0x258afa)
    flame.uniforms.t.value = time
    flame.uniforms.intensity.value = force
    flame.uniforms.power.value = rocket ? 1 : 0
    jets.forEach((jet, i) => {
      jet.scale.z =
        force *
        (rocket ? 3.2 : 1.55) *
        (1 + 0.12 * Math.sin(i + time * 103) + 0.09 * Math.sin(33 * time + i))
    })
  }
}

export function effects(scene, renderer, car) {
  const marks = skidmarks(scene),
    dust = makeParticles(scene, renderer),
    jets = exhaust(car)
  let t = 0,
    kick = 0
  return (race, camera, braking) => {
    car.updateMatrixWorld()
    const reset = !race.elapsed || race.elapsed < t || race.elapsed - t > 0.25
    const dt = reset ? 0 : Math.max(0, Math.min(0.15, race.elapsed - t))
    t = race.elapsed
    kick = reset ? race.boost : T.MathUtils.damp(kick, race.boost, 12, dt)
    const skid = race.wheelspin > 0.58 || Math.abs(race.slide) > 0.28 || (race.speed > 22 && braking)
    marks(car, skid, reset)
    dust(car, dt, skid, race, camera, reset)
    jets(kick, t, race.rocket)
    return kick
  }
}
