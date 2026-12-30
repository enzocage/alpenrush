import * as T from 'three'
import { frame, length } from './track.js'
import { mesh, paint } from './world.js'
import { glow } from './car.js'
import { part } from './forge.js'

export const powers = [
  {
    name: 'Schild',
    part: 'shield',
    color: '#4adfff',
    path: 'M12 2 L21 6 V12 Q20 19 12 23 Q4 19 3 12 V6 Z M8 12 L11 15 L16 9',
  },
  {
    name: 'Impuls',
    part: 'pulse',
    color: '#ed75ff',
    path: 'M4 5 Q-2 12 4 19 M8 8 Q4 12 8 16 M12 11 V13 M16 8 Q20 12 16 16 M20 5 Q26 12 20 19',
  },
  {
    name: 'Rakete',
    part: 'rocket',
    color: '#ffb228',
    path: 'M4 11 L12 3 L20 11 M4 17 L12 9 L20 17 M4 23 L12 15 L20 23',
  },
]
function badge({ color, path }) {
  return paint(512, 512, (ctx) => {
    ctx.scale(2, 2)
    const fill = ctx.createRadialGradient(103, 95, 20, 128, 128, 126)
    fill.addColorStop(0, '#1c3551')
    fill.addColorStop(1, '#03081b')
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(128, 128, 127, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = color
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.save()
    ctx.clip()
    ctx.globalAlpha = 0.13
    ctx.lineWidth = 1.5
    for (let i = 0; i < 32; i++) {
      ctx.beginPath()
      ctx.moveTo(0, i * 8)
      ctx.lineTo(256, i * 8)
      ctx.stroke()
    }
    ctx.restore()
    ctx.scale(7, 7)
    ctx.translate(6.3, 6.3)
    ctx.lineWidth = 2.15
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.shadowColor = color
    ctx.shadowBlur = 27
    ctx.stroke(new Path2D(path))
    ctx.lineWidth = 0.92
    ctx.strokeStyle = '#ffffff'
    ctx.stroke(new Path2D(path))
  })
}
function pickup(scene, spec) {
  const group = new T.Group()
  scene.add(group)
  const base = new T.MeshBasicMaterial({ color: spec.color, side: T.DoubleSide })
  const halo = new T.MeshBasicMaterial({
    color: spec.color,
    map: glow,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const spinner = part(spec.part, group, 0, 0, 0, 0.98)
  mesh(group, new T.PlaneGeometry(4.55, 4.55), halo, 0, 0, -0.26)
  const face = new T.MeshBasicMaterial({ map: badge(spec) })
  mesh(group, new T.CircleGeometry(0.611, 60), face, 0, 0, 0.182)
  const floor = mesh(scene, new T.RingGeometry(0.75, 0.862, 36), base)
  floor.rotation.x = -Math.PI / 2
  return { group, spinner, floor }
}

function shield(parent, color) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color(color) }, opacity: { value: 1 }, time: { value: 0 } },
    vertexShader: `
      varying float rim;
      varying vec2 uv0;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz)));
        uv0=uv;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float rim;
      varying vec2 uv0;
      uniform vec3 tint;
      uniform float time,opacity;
      void main(){
        float wave=pow(.5+.5*cos(time*6.-uv0.y*26.),15.);
        gl_FragColor=vec4(tint,opacity*(.024+pow(rim,2.4)*.85+.22*wave));
        #include <colorspace_fragment>
      }`,
  })
  const sphere = mesh(parent, new T.SphereGeometry(1, 36, 22), mat, 0, 0.56, 0)
  const tall = [5, 10].includes(parent.userData.design?.id)
  sphere.scale.set(tall ? 1.82 : 1.69, tall ? 1.8 : 1.46, 2.94)
  if (tall) sphere.position.y = 0.78
  return (time, remaining, tint, shocked) => {
    sphere.visible = remaining > 0
    if (!sphere.visible) return
    mat.uniforms.tint.value.set(tint)
    mat.uniforms.opacity.value = Math.min(1, remaining * 1.6)
    if (shocked) mat.uniforms.opacity.value *= 0.85 + 0.22 * Math.sin(time * 29)
    mat.uniforms.time.value = time * (shocked ? 2 : 1)
  }
}

export function items(scene, cars) {
  const racks = powers.map((spec) => pickup(scene, spec))
  const shells = cars.map((v, i) => shield(v.group, powers[i === cars.length - 1 ? 0 : 1].color))
  const pulse = mesh(
    scene,
    new T.TorusGeometry(1, 0.014, 6, 100),
    new T.MeshBasicMaterial({
      color: 0xe657ff,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  pulse.rotation.x = -Math.PI / 2
  const ripple = pulse.clone()
  ripple.material = pulse.material.clone()
  scene.add(ripple)
  const indicator = mesh(
    scene,
    new T.OctahedronGeometry(0.42),
    new T.MeshBasicMaterial({ color: 0xff4bdf, wireframe: true }),
  )
  return (race) => {
    const f = frame(race.nextBox)
    const gap = race.nextBox - race.distance
    for (let i = 0; i < 3; i++) {
      const { group, spinner, floor } = racks[(race.rack + i) % 3]
      group.visible = floor.visible =
        gap < 206 && race.nextBox < race.gate + length * race.laps && !race.item
      if (!group.visible) continue
      group.position.copy(f.position).addScaledVector(f.side, 4 * (i - 1))
      floor.position.copy(group.position)
      floor.position.y += 0.034
      group.position.y += 1.36 + Math.sin(4 * race.elapsed + i) * 0.147
      group.rotation.y = f.yaw + Math.sin(race.elapsed * 2 + i) * 0.195
      spinner.rotation.z = race.elapsed * (spinner.name.endsWith('rocket') ? -3.2 : 1.75)
    }
    shells.forEach((show, i) => {
      const state = race.rivals[i] ?? race
      show(race.elapsed, state.stun || state.shield, state.stun ? 0xe451ff : 0x42ccff, state.stun)
    })
    indicator.visible = race.warning > 0
    if (indicator.visible) {
      indicator.position.copy(cars[race.sender].group.position)
      indicator.position.y += 2.34 + 0.16 * Math.sin(race.elapsed * 6)
      indicator.rotation.y = race.elapsed * 4.62
    }
    if (race.pulse > 0) {
      pulse.position.copy(frame(race.pulseOrigin).position)
      pulse.position.y += 0.48
      ripple.position.copy(pulse.position)
      ripple.position.y += 0.48
    }
    pulse.visible = ripple.visible = race.pulse > 0
    pulse.scale.setScalar(1.7 + (1 - race.pulse) ** 1.1 * (race.enemyPulse ? 78 : 135))
    pulse.material.opacity = race.pulse
    ripple.scale.copy(pulse.scale).multiplyScalar(0.76)
    ripple.material.opacity = race.pulse * 0.58
  }
}
