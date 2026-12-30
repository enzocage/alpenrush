import * as T from 'three'
import { studioLight, studioMap } from '../studio.js'
import { vehicle } from '../vehicles.js'

const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
const scene = new T.Scene()
studioLight(scene)
const map = studioMap()
const camera = new T.PerspectiveCamera(26, 1.88, 0.02, 50)
const canvas = renderer.domElement
document.body.appendChild(canvas)
let model
window.shot = (id, angle, detail = true, size = 724) => {
  if (id !== model?.spec.id) {
    if (model) scene.remove(model.group)
    model = vehicle(scene, id, map, detail)
    model.update(0, false)
    scene.updateMatrixWorld(true)
    model.group.traverse((o) => {
      if (!o.isMesh) return
      if (
        !o.geometry.attributes.position.array.every(Number.isFinite) ||
        !o.matrixWorld.elements.every(Number.isFinite)
      )
        throw Error('Invalid mesh on ' + model.spec.name + ' in ' + o.material.type)
    })
  }
  const height = Math.ceil(size * 0.54)
  renderer.setSize(size, height)
  camera.aspect = size / height
  const obj = model.group
  const tall = [5, 10].includes(id)
  const x = (angle * Math.PI) / 180
  camera.position.set(Math.sin(x) * 7.46, tall ? 2.77 : 2.39, -Math.cos(x) * 7.46)
  camera.lookAt(0, tall ? 0.83 : 0.59, 0)
  camera.fov = angle === 90 ? 22 : 24.6
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
  const calls = renderer.info.render
  return [canvas.toDataURL('image/webp', 0.94).split(',')[1], calls.calls, calls.triangles]
}
