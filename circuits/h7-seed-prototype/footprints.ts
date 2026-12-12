/**
 * Footprint assignment for blocks the Seed prototype reuses from models that
 * carry none. The map is explicit per component id: an id the network lacks, or
 * a component the map leaves bare, throws, because a silent gap would reach a
 * board as a part with no footprint.
 */
import type { Network } from "../../lib/model/index.ts"

export function withFootprints(network: Network, map: Readonly<Record<string, string>>): Network {
  const ids = new Set(network.components.map((c) => c.id))
  for (const id of Object.keys(map)) {
    if (!ids.has(id)) {
      throw new Error(`withFootprints: map names component "${id}", which the network does not hold; fix the id in the map`)
    }
  }
  const components = network.components.map((c) => {
    const footprint = map[c.id]
    if (footprint === undefined) {
      throw new Error(`withFootprints: component "${c.id}" has no footprint in the map; add one, it is not defaulted`)
    }
    return { ...c, part: { ...c.part, footprint } }
  })
  return { ...network, components }
}
