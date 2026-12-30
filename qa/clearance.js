import * as T from 'three'
import { landmarks } from '../landmarks.js'
import { prepareForge } from '../forge.js'
import { selectRoute, route, frame, length } from '../track.js'

// Sweep a box along the course in the local road frame. Intersect the actual
// faces, so an arch is passable even though its bounding box spans the road.
window.testClearance = async (index) => {
  await prepareForge()
  selectRoute(index)
  const scene = new T.Scene()
  const sites = landmarks(scene)
  if (!sites) return
  const blocked = new Set()
  const contacts = new Map()
  const path = []
  const car = new T.Box3(new T.Vector3(-8.04, 0.015, -1.13), new T.Vector3(8.04, 4.35, 1.13))
  for (let d = 0; d < length; d += 2) {
    const f = frame(d)
    const transform = new T.Matrix4().makeRotationY(f.yaw).setPosition(f.position).invert()
    path.push({ d, pos: f.position, transform })
  }
  const tri = new T.Triangle(),
    matrix = new T.Matrix4(),
    world = new T.Matrix4(),
    box = new T.Box3(),
    bounds = new T.Sphere()
  let triangles = 0
  const last = new Map()
  for (const time of [0, 5.75, 16.3, 25.9]) {
    sites.update(new T.Vector3(), time, true)
    scene.updateMatrixWorld()
    scene.traverse((m) => {
      if (!m.isMesh) return
      const geo = m.geometry
      if (!geo.boundingSphere) geo.computeBoundingSphere()
      if (!geo.boundingBox) geo.computeBoundingBox()
      const { position } = geo.attributes,
        idx = geo.index?.array
      const count = idx?.length ?? position.count
      if (!position.array.every(Number.isFinite)) throw Error('Non-finite geometry in ' + route.name)
      const instances = m.isInstancedMesh ? m.count : 1
      for (let index = 0; index < instances; index++) {
        if (m.isInstancedMesh) {
          m.getMatrixAt(index, world)
          world.premultiply(m.matrixWorld)
        } else world.copy(m.matrixWorld)
        const key = m.id + '#' + index
        if (last.get(key)?.equals(world)) continue
        last.set(key, world.clone())
        if (!world.elements.every(Number.isFinite)) throw Error('Invalid pose in ' + route.name)
        bounds.copy(geo.boundingSphere).applyMatrix4(world)
        triangles += count / 3
        let points
        for (const { d, pos, transform } of path) {
          if (bounds.center.distanceToSquared(pos) > (bounds.radius + 9.4) ** 2) continue
          matrix.multiplyMatrices(transform, world)
          if (!box.copy(geo.boundingBox).applyMatrix4(matrix).intersectsBox(car)) continue
          points ??= Array.from({ length: position.count }, () => new T.Vector3())
          for (let i = 0; i < points.length; i++) {
            const v = points[i].fromBufferAttribute(position, i).applyMatrix4(matrix)
            if (!Number.isFinite(v.x + v.y + v.z)) throw Error('Non-finite geometry in ' + route.name)
          }
          for (let i = 0; i < count; i += 3) {
            const a = points[idx ? idx[i] : i],
              b = points[idx ? idx[i + 1] : i + 1],
              c = points[idx ? idx[i + 2] : i + 2]
            if (
              Math.min(a.y, b.y, c.y) > 4.35 ||
              Math.max(a.y, b.y, c.y) < 0.015 ||
              Math.min(a.z, b.z, c.z) > 1.13 ||
              Math.max(a.z, b.z, c.z) < -1.13
            )
              continue
            if (car.intersectsTriangle(tri.set(a, b, c))) {
              blocked.add(d)
              let site = m
              while (site.parent && site.parent !== scene) site = site.parent
              const label = site.name || 'scenery'
              if (!contacts.has(label)) {
                const pos = (v) =>
                  v
                    .toArray()
                    .map((n) => n.toFixed(2))
                    .join(',')
                contacts.set(
                  label,
                  'd=' + d + ' time=' + time + ' triangle=' + [a, b, c].map(pos).join(' / '),
                )
              }
              break
            }
          }
        }
      }
    })
  }
  return {
    course: route.name,
    triangles,
    blocked: [...blocked].slice(0, 40),
    ...(contacts.size ? { contacts: Object.fromEntries(contacts) } : {}),
  }
}
