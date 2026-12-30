import { challenger } from './challenger.js'
import { car } from './car.js'
import { Coachwork } from './coachwork.js'
import { roster } from './roster.js'
import { vector, laguna, nova } from './sports.js'
import { mantis, orbit, eclipse } from './prototypes.js'
import { rift, fjord, tempest, dune } from './rally.js'

const designs = {
  1: vector,
  2: challenger,
  3: mantis,
  4: laguna,
  5: rift,
  6: fjord,
  7: nova,
  8: orbit,
  9: tempest,
  10: dune,
  11: eclipse,
}

export function vehicle(scene, id, map, detail = true) {
  const spec = roster[id]
  if (!id) {
    const original = car(scene, spec.paint, map, detail)
    original.spec = spec
    original.group.name = spec.name
    original.group.userData.design = spec
    return original
  }
  const coach = new Coachwork(scene, spec, map, detail)
  designs[id](coach)
  const model = coach.finish()
  model.group.userData.design = spec
  return model
}
