import { reef } from './aquarium.js'
import { circuit } from './circuit.js'
import { backbone } from './geology.js'
import { cliffTown } from './pueblo.js'
import { mine } from './mine.js'
import { fossils } from './fossils.js'
import { roadhouse } from './roadhouse.js'
import { oasis } from './oasis.js'
import { airfield } from './airfield.js'
import { midway } from './midway.js'
import { port, span } from './harbor.js'
import { route } from './track.js'
import { sitesFor } from './architecture.js'
import { alpine } from './alpine.js'
import { bazaar, lights, monorail } from './neon.js'

function city(sites) {
  lights(sites)
  monorail(sites)
  bazaar(sites)
  port(sites)
  span(sites)
  midway(sites)
  reef(sites)
  circuit(sites)
}

function desert(sites) {
  backbone(sites)
  cliffTown(sites)
  mine(sites)
  fossils(sites)
  roadhouse(sites)
  oasis(sites)
  airfield(sites)
}

export function landmarks(scene) {
  const populate = { alps: alpine, city, desert }[route.id]
  if (!populate) return null
  const sites = sitesFor(scene)
  populate(sites)
  return sites
}
