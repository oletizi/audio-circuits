/**
 * Which nets of a network cross between boards. Generic: it knows nothing of any circuit; the caller says which board
 * holds each component. A net crosses when its connected pins (package pins and unit pins; NC excluded) belong to
 * components on two or more boards.
 */
import type { Component, Connection, Network } from "../../lib/model/index.ts"

export interface CrossingNet {
  readonly net: string
  /** Sorted. */
  readonly boards: readonly string[]
}

function netsOf(pins: Readonly<Record<string, Connection>>): readonly string[] {
  return Object.values(pins).flatMap((c) => (c.kind === "net" ? [c.net] : []))
}

export function crossingNets(network: Network, boardOf: (c: Component) => string): readonly CrossingNet[] {
  const boardsByNet = new Map<string, Set<string>>()
  for (const c of network.components) {
    const board = boardOf(c)
    for (const n of [...netsOf(c.pins), ...c.units.flatMap((u) => netsOf(u.pins))]) {
      const set = boardsByNet.get(n) ?? new Set<string>()
      set.add(board)
      boardsByNet.set(n, set)
    }
  }
  return [...boardsByNet.entries()]
    .filter(([, boards]) => boards.size >= 2)
    .map(([n, boards]) => ({ net: n, boards: [...boards].sort() }))
    .sort((a, b) => (a.net < b.net ? -1 : a.net > b.net ? 1 : 0))
}
