import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'
import { LOD } from 'three'
import shield from './assets/forge/shield.glb'
import pulse from './assets/forge/pulse.glb'
import rocket from './assets/forge/rocket.glb'
import turbine from './assets/forge/turbine.glb'
import dish from './assets/forge/dish.glb'
import shieldFar from './assets/forge/shield-far.glb'
import pulseFar from './assets/forge/pulse-far.glb'
import rocketFar from './assets/forge/rocket-far.glb'
import turbineFar from './assets/forge/turbine-far.glb'
import dishFar from './assets/forge/dish-far.glb'
import manta from './assets/forge/manta.glb'
import whale from './assets/forge/whale.glb'
import jelly from './assets/forge/jelly.glb'
import mantaFar from './assets/forge/manta-far.glb'
import whaleFar from './assets/forge/whale-far.glb'
import jellyFar from './assets/forge/jelly-far.glb'
import hoist from './assets/forge/hoist.glb'
import hoistFar from './assets/forge/hoist-far.glb'
import sundial from './assets/forge/sundial.glb'
import sundialFar from './assets/forge/sundial-far.glb'
import yucca from './assets/forge/yucca.glb'
import yuccaFar from './assets/forge/yucca-far.glb'
import puffin from './assets/forge/puffin.glb'
import puffinFar from './assets/forge/puffin-far.glb'
import buoy from './assets/forge/buoy.glb'
import buoyFar from './assets/forge/buoy-far.glb'
import snowcat from './assets/forge/snowcat.glb'
import snowcatFar from './assets/forge/snowcat-far.glb'
import rotor from './assets/forge/rotor.glb'
import rotorFar from './assets/forge/rotor-far.glb'

// The distributed game carries the original GLBs. No HTTP load or copy
// of vertex data per instance is necessary when changing tracks.
const library = new Map()
let loading
export function prepareForge() {
  if (loading) return loading
  const loader = new GLTFLoader()
  loading = Promise.all(
    Object.entries({
      shield,
      pulse,
      rocket,
      turbine,
      dish,
      shieldFar,
      pulseFar,
      rocketFar,
      turbineFar,
      dishFar,
      manta,
      whale,
      jelly,
      mantaFar,
      whaleFar,
      jellyFar,
      hoist,
      hoistFar,
      sundial,
      sundialFar,
      yucca,
      yuccaFar,
      puffin,
      puffinFar,
      buoy,
      buoyFar,
      snowcat,
      snowcatFar,
      rotor,
      rotorFar,
    }).map(async ([name, raw]) => {
      const source = raw[0] === 0x67 ? raw : unzlibSync(raw)
      const { scene } = await loader.parseAsync(
        source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength),
        '',
      )
      scene.name = 'Bloodshot / ' + name
      scene.traverse((m) => {
        if (!m.isMesh) return
        m.geometry.computeBoundingSphere()
        const mat = m.material
        // The unlit inserts are authored in scene-linear units in Bloodshot.
        // Keep their colour on displays that have no HDR output.
        if (mat.emissive.getHex() !== 0) {
          mat.emissiveIntensity = 0.9 / Math.max(0.01, mat.emissive.r, mat.emissive.g, mat.emissive.b)
          mat.color.multiplyScalar(0.23)
        }
      })
      library.set(name, scene)
    }),
  )
  return loading
}
export function part(name, parent, x = 0, y = 0, z = 0, scale = 1) {
  const rig = new LOD()
  rig.name = 'Bloodshot / ' + name
  rig.addLevel(library.get(name).clone(), 0)
  rig.addLevel(library.get(name + 'Far').clone(), scale * 25, 0.09)
  rig.position.set(x, y, z)
  rig.scale.setScalar(scale)
  parent.add(rig)
  return rig
}
