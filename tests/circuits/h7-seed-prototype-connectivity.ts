/**
 * The h7 Seed prototype's connectivity as sets of pin sets (plan Task 10b): what a symbol assignment must leave
 * exactly as it was. Each net is the sorted set of `<component id>.<pin key>` on it (`pinKey`: `<unit>/<pin>` for a
 * unit pin of a multi-unit package, the pin's own name otherwise), the nets sorted, and net NAMES dropped, since a
 * rename is not a connectivity change. Every no-connect pin is listed too, so a pin moved from a net to `NC` (or
 * back) is a difference as well.
 *
 * Keyed by component id and model pin, not by designator and symbol pin number, on purpose: at the commit the
 * fixture was captured at, the dual op-amps carried no `symbolPins`, so no `REF.<number>` netlist of the board could
 * be computed there at all. A model pin that moves to another net changes one of these sets; a symbol pin map that
 * is wrong does not, and `integration/circuits/h7-seed-prototype-symbols.test.ts` checks those against the data sheets.
 */
import type { Network } from "../../lib/model/types.ts"
import { pinKey } from "../../lib/kicad/unit-pins.ts"

export interface Connectivity {
  readonly nets: readonly (readonly string[])[]
  readonly noConnect: readonly string[]
}

export function connectivity(network: Network): Connectivity {
  const nets = new Map<string, string[]>()
  const noConnect: string[] = []
  for (const component of network.components) {
    const groups = [{ unit: undefined, pins: component.pins }, ...component.units.map((unit) => ({ unit, pins: unit.pins }))]
    for (const group of groups) {
      for (const [pin, connection] of Object.entries(group.pins)) {
        const member = `${component.id}.${pinKey(component, group.unit, pin)}`
        if (connection.kind === "nc") {
          noConnect.push(member)
          continue
        }
        const members = nets.get(connection.net) ?? []
        members.push(member)
        nets.set(connection.net, members)
      }
    }
  }
  const sets = [...nets.values()].map((m) => [...m].sort())
  sets.sort((a, b) => {
    const x = a.join(" ")
    const y = b.join(" ")
    return x < y ? -1 : x > y ? 1 : 0
  })
  return { nets: sets, noConnect: noConnect.sort() }
}
