import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3, Vector3 } from 'three'

const reader = new GLTFLoader()
const counts = new Map()
for (const name of [
  'shield',
  'pulse',
  'rocket',
  'turbine',
  'dish',
  'manta',
  'whale',
  'jelly',
  'hoist',
  'sundial',
  'yucca',
  'puffin',
  'buoy',
  'snowcat',
  'rotor',
].flatMap((n) => [n, n + '-far'])) {
  const bytes = await readFile(new URL('../assets/forge/' + name + '.glb', import.meta.url))
  const { scene } = await reader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  )
  const box = new Box3().setFromObject(scene, true),
    size = box.getSize(new Vector3())
  let faces = 0,
    lamps = 0
  scene.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry
    for (const a of ['position', 'normal', 'uv']) {
      const data = g.getAttribute(a)
      assert.ok(data && data.array.every(Number.isFinite), name + ' missing or malformed ' + a)
    }
    const count = g.attributes.position.count
    if (g.index)
      assert.ok(
        g.index.array.every((i) => i < count),
        name + ' index overflow',
      )
    faces += (g.index?.count ?? count) / 3
    assert.ok(m.material.isMeshStandardMaterial)
    if (m.material.emissive.getHex() !== 0) lamps++
  })
  console.log(
    name,
    bytes.length,
    faces,
    lamps,
    size
      .toArray()
      .map((x) => x.toFixed(3))
      .join(' × '),
  )
  if (/puffin/.test(name)) assert.ok(size.x > 0.71 && size.y > 1.2 && size.z > 1.37)
  else if (/buoy|rotor/.test(name)) assert.ok(size.x > 0.87 && size.y > 1.7 && size.z > 0.88)
  else if (/snowcat/.test(name)) assert.ok(size.x > 1.33 && size.y > 0.95 && size.z > 1.67)
  else if (/(manta|whale|jelly|yucca)/.test(name)) assert.ok(size.x > 1 && size.y > 0.18 && size.z > 0.9)
  else
    assert.ok(
      size.x > 1.7 && size.x < 2.6 && size.y > 1.7 && size.y < 2.6 && size.z > 0.18 && size.z < 1.6,
    )
  assert.ok(lamps >= 1 && faces >= 300 && faces <= 20000, name + ' mesh budget')
  if (name.endsWith('-far'))
    assert.ok(faces < counts.get(name.slice(0, -4)), name + ' LOD must reduce the triangle count')
  counts.set(name, faces)
}
