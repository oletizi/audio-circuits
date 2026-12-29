/**
 * Readers that pull a component, or one numeric parameter of it, off a `Network`.
 *
 * Every one THROWS rather than returning `undefined` when what it was asked for is absent, so a
 * renamed component cannot turn a computation built on it into arithmetic on nothing. Moved here
 * from the test probes because analysis modules under `circuits/` need them and must not import
 * from `tests/`.
 */
import type { Component, Network } from "./types.ts"

export function componentById(network: Network, id: string): Component {
  const found = network.components.find(c => c.id === id)
  if (!found) throw new Error(`no component "${id}"`)
  return found
}

function numericParameter(network: Network, id: string, field: string): number {
  const value: unknown = Reflect.get(componentById(network, id).parameters, field)
  if (typeof value !== "number") {
    throw new Error(`component "${id}" carries no numeric "${field}" parameter`)
  }
  return value
}

/** A component's numeric `ohms`, for a computation rather than a comparison. */
export function ohmsOf(network: Network, id: string): number {
  return numericParameter(network, id, "ohms")
}

/** A component's numeric `farads`. */
export function faradsOf(network: Network, id: string): number {
  return numericParameter(network, id, "farads")
}
