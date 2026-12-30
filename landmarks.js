import { observatory } from './observatory.js'
import { crossing } from './aurora.js'
import { whaleBay } from './whaleBay.js'
import { geothermal } from './geothermal.js'
import { fishing } from './fishing.js'
import { station } from './station.js'
import { icefield } from './icefield.js'
import { inlet } from './icebreaker.js'
import { driftIce } from './nordic.js'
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

function polar(sites) {
  inlet(sites)
  station(sites)
  icefield(sites)
  fishing(sites)
  geothermal(sites)
  whaleBay(sites)
  crossing(sites)
  observatory(sites)
  driftIce(sites)
}

export function landmarks(scene, weatherMap = null) {
  const populate = { alps: alpine, city, desert, polar }[route.id]
  if (!populate) return null
  const sites = sitesFor(scene)
  sites.weatherMap = weatherMap
  populate(sites)
  return sites
}
