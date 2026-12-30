import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { vehicle } from './vehicles.js'
import { opponents, cssColor } from './roster.js'
import { frame, length, curvature } from './track.js'
import { rivalCount } from './simulation.js'

// Two exhausts per rival in one instanced draw. The lower, blue flame
// shows a short dash, while the longer orange plume signals a rocket.
function makePlumes(scene) {
  const strip = new T.PlaneGeometry(0.94, 1, 1, 12)
  strip.translate(0, 0.5, 0)
  strip.rotateX(Math.PI / 2)
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    side: T.DoubleSide,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 at;
      varying float rocket;
      uniform float time;
      void main(){
        at=uv;
        rocket=step(2.,length(instanceMatrix[2].xyz));
        vec3 p=position;
        p.y+=uv.y*.14+.032*sin(uv.y*17.-time*52.)*uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec2 at;
      varying float rocket;
      uniform float time;
      void main(){
        float u=abs(at.x-.5)*2.;
        float v=at.y;
        float fire=exp(-6.*u*u/(1.-v*.88))*(1.-v);
        float heat=.9+.1*sin(40.*v-68.*time);
        vec3 tint=mix(vec3(.008,.26,1.),vec3(1.,.165,.007),rocket);
        gl_FragColor=vec4((tint*2.+pow(fire,4.))*heat,fire);
        #include <colorspace_fragment>
      }
    `,
  })
  const plumes = new T.InstancedMesh(strip, material, rivalCount * 2)
  plumes.frustumCulled = false
  plumes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(plumes)
  const nozzle = new T.Matrix4()
  return {
    reset(t) {
      plumes.count = 0
      material.uniforms.time.value = t
    },
    add(group, ai, design) {
      if (ai.stun || ai.brake || (!ai.rocket && !ai.dash)) return
      group.updateMatrix()
      for (const side of [-1, 1]) {
        nozzle.makeScale(
          1,
          1,
          (ai.rocket ? 3.7 : 1.75) * (1 + 0.08 * Math.sin(79 * material.uniforms.time.value + side)),
        )
        nozzle.setPosition(side * design.pipeX, design.pipeY, design.tail)
        plumes.setMatrixAt(plumes.count++, nozzle.premultiply(group.matrix))
      }
    },
    finish() {
      plumes.visible = plumes.count > 0
      plumes.instanceMatrix.needsUpdate = true
    },
  }
}

// Merge dissimilar parts of each competitor into one draw for the body
// and one per rotating wheel. Keep the grille, livery, ID plate and lights.
function batchRival(model, map) {
  const braking = { value: 0 }
  const coat = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 62,
    specular: 0x535363,
  })
  coat.onBeforeCompile = (shader) => {
    shader.uniforms.braking = braking
    shader.uniforms.skyCar = { value: map }
    shader.vertexShader =
      'attribute float coatType; varying float finishKind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfinishKind=coatType;',
      )
    shader.fragmentShader =
      'varying float finishKind; uniform float braking; uniform sampler2D skyCar;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        if(finishKind>2.5){
          outgoingLight=finishKind>3.5?mix(diffuseColor.rgb,vec3(1.,.38,.215),braking):diffuseColor.rgb;
        }else if(finishKind>.5){
          vec3 eye=normalize(vViewPosition);
          vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          vec2 uv=vec2(.5+atan(ray.x,-ray.z)/6.2831853,.11+.66*ray.y/max(.4,length(ray.xz)));
          vec3 sky=mix(vec3(.047,.054,.072),texture2D(skyCar,uv,1.2).rgb,smoothstep(-.02,.16,ray.y));
          float reflection=(finishKind>1.5?.38:.073)+pow(1.-abs(dot(eye,normal)),3.2)*.5;
          outgoingLight=mix(outgoingLight,sky,min(.84,reflection));
        }
        #include <opaque_fragment>
      `,
      )
  }
  for (const assembly of [model.chassis, ...model.wheels]) {
    const parts = []
    for (const obj of [...assembly.children]) {
      if (!obj.isMesh || obj.material.map) continue
      const g = obj.geometry,
        m = obj.material
      const count = g.attributes.position.count
      const color = new Float32Array(count * 3)
      for (let j = 0; j < count; j++) m.color.toArray(color, j * 3)
      const kind =
        m === model.lamp || m === (model.mat?.core ?? model.core)
          ? 4
          : m.isMeshBasicMaterial
            ? 3
            : m === (model.mat?.glass ?? model.glass)
              ? 2
              : m === model.enamel
                ? 1
                : 0
      g.setAttribute('color', new T.BufferAttribute(color, 3))
      g.setAttribute('coatType', new T.BufferAttribute(new Float32Array(count).fill(kind), 1))
      parts.push(g)
      assembly.remove(obj)
    }
    const batch = new T.Mesh(mergeGeometries(parts), coat)
    batch.castShadow = true
    assembly.add(batch)
    for (const g of parts) g.dispose()
  }
  model.braking = braking
  return model
}

export function fleet(scene, map, selected, dots) {
  const plumes = makePlumes(scene)
  const racers = opponents(selected).map((design, i) => {
    dots[i].setAttribute('fill', cssColor(design.paint))
    return batchRival(vehicle(scene, design.id, map, false), map)
  })
  function update(race, dots, camera) {
    plumes.reset(race.elapsed)
    for (const [i, model] of racers.entries()) {
      const { group, spec } = model,
        ai = race.rivals[i]
      const f = frame(ai.distance)
      group.position.copy(f.position).addScaledVector(f.side, ai.lane)
      group.rotation.y = f.yaw - ai.lateral * 0.022
      dots[i].setAttribute('cx', group.position.x)
      dots[i].setAttribute('cy', group.position.z)
      const charging = race.warning > 0 && race.sender === i
      dots[i].setAttribute(
        'stroke',
        charging ? '#ff3add' : ai.shield ? '#5eebff' : ai.stun ? '#632b79' : 'none',
      )
      dots[i].setAttribute('stroke-width', charging ? 15 : 6)
      const relative = (ai.distance - race.distance) % length
      const separation = Math.min(Math.abs(relative), length - Math.abs(relative))
      group.visible = separation < 250 && group.position.distanceToSquared(camera.position) < 215 ** 2
      if (!group.visible) continue
      plumes.add(group, ai, spec)
      const turn = T.MathUtils.clamp(curvature(ai.distance) * 14 + ai.lateral * 0.073, -1, 1)
      model.braking.value = ai.brake || ai.stun ? 1 : 0
      model.update(
        ai.distance,
        model.braking.value,
        turn,
        turn * 0.028,
        ai.stun ? 0 : ai.brake ? -0.042 : ai.rocket ? 0.05 : ai.dash ? 0.034 : 0,
      )
    }
    plumes.finish()
  }
  return { racers, update }
}
