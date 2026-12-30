import * as T from 'three'
import { paint } from './world.js'

// Large strip softboxes reflected in the clear coat. The V coordinate
// matches the cylindrical panorama sampling used in the racing shader.
export function studioMap() {
  const env = paint(2048, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    for (const [p, c] of [
      [0, '#1a2331'],
      [0.47, '#4c4652'],
      [0.58, '#100d17'],
      [0.8, '#263143'],
      [0.895, '#0c0d12'],
      [1, '#384054'],
    ])
      g.addColorStop(p, c)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    for (const [x, y, a, b, color] of [
      [90, 777, 388, 47, '#e1fbff'],
      [510, 572, 230, 127, '#fef5df'],
      [1077, 717, 364, 79, '#dae9fa'],
      [1336, 338, 284, 136, '#fffaf5'],
      [1730, 768, 220, 43, '#e1faff'],
      [810, 806, 190, 17, '#6adaff'],
      [1630, 682, 42, 183, '#f7f8ff'],
    ]) {
      ctx.shadowColor = color
      ctx.shadowBlur = 41
      ctx.fillStyle = color
      ctx.fillRect(x, y, a, b)
      ctx.fillRect(x, y + b + 15, a, 6)
    }
  })
  env.wrapS = T.RepeatWrapping
  return env
}
export function studioLight(scene) {
  scene.add(new T.HemisphereLight(0xe4f2ff, 0xd4c0af, 1.42))
  function key(x, y, z, color, power) {
    const light = new T.DirectionalLight(color, power)
    light.position.set(x, y, z)
    scene.add(light)
    return light
  }
  key(-3, 4, -3, 0xffead9, 1.8)
  key(4, 2, -1, 0xaccaff, 1.47)
  key(-2, 1.6, 4, 0xe0f3ff, 1.31)
}
