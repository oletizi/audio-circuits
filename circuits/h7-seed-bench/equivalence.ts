/**
 * The canonical form of a network (CR-BENCH-FORK-SNAPSHOT): what two networks must agree on to be the same circuit, and
 * nothing else, so one can be compared to a committed pin of the other.
 *
 * KEPT: id, kind, the electrical value (a resistor's ohms, a capacitor's farads, an inductor's henries), every pin's net
 * or "NC" (package pins and each unit's), a switching part's positions and contacts, and a potentiometer's taper and ohms.
 * A switching part's contacts are normalised: each pair sorted, the pairs of a position sorted, the positions sorted.
 *
 * DROPPED: footprint, MPN, symbol, provenance and every other part field. A footprint-only difference is not an
 * equivalence finding; footprints are checked on the board by the model check instead (the ruling's cost).
 * An inductor's `taps` and a switch's `gang` are not carried either: nothing on this board sets one, and a board
 * that does has to add the field here with a test rather than have it quietly compared or quietly ignored.
 */
import type { Component, Connection, Network } from "../../lib/model/types.ts"

export interface CanonicalComponent {
  readonly id: string
  readonly kind: string
  readonly value: string | null
  /** Package pins: pin name to its net, or "NC". */
  readonly pins: Readonly<Record<string, string>>
  /** Unit name to that unit's pins, each a net or "NC". */
  readonly units: Readonly<Record<string, Readonly<Record<string, string>>>>
  /** Position name to its normalised contact pairs; null when the part is not a switching part. */
  readonly switching: Readonly<Record<string, readonly (readonly [string, string])[]>> | null
  /** Null when the part is not a potentiometer. `taper` is "linear" or "log:<curveConstant>". */
  readonly pot: { readonly taper: string; readonly ohms: number } | null
}

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

function sortedRecord<T>(entries: readonly (readonly [string, T])[]): Record<string, T> {
  return Object.fromEntries([...entries].sort(([a], [b]) => compare(a, b)))
}

function netOf(connection: Connection): string {
  return connection.kind === "net" ? connection.net : "NC"
}

function pinNets(pins: Readonly<Record<string, Connection>>): Record<string, string> {
  return sortedRecord(Object.entries(pins).map(([pin, connection]) => [pin, netOf(connection)] as const))
}

function numberField(component: Component, field: string): number | null {
  const p = component.parameters
  if (!(field in p)) return null
  const v: unknown = Reflect.get(p, field)
  if (typeof v !== "number") {
    throw new Error(`component "${component.id}": parameter "${field}" is not a number, so it has no canonical value; fix the part's parameters rather than defaulting it`)
  }
  return v
}

/** The parameter that is each two-terminal passive's electrical value. */
const VALUE_FIELD: ReadonlyMap<string, string> = new Map([["resistor", "ohms"], ["capacitor", "farads"], ["inductor", "henries"]])

function valueOf(component: Component): string | null {
  const field = VALUE_FIELD.get(component.kind)
  if (field === undefined) return null
  const v = numberField(component, field)
  if (v === null) throw new Error(`${component.kind} "${component.id}" has no ${field} parameter, so it has no canonical value; not defaulted to zero`)
  return String(v)
}

function switchingOf(component: Component): CanonicalComponent["switching"] {
  if (component.kind !== "switch") return null
  const p = component.parameters
  if (!("contacts" in p)) throw new Error(`switch "${component.id}" has no contacts parameter; a switching part is canonicalised by its contacts, not defaulted to none`)
  const pairs = (position: string, list: readonly (readonly [string, string])[]) =>
    [position, list.map(([a, b]): readonly [string, string] => (compare(a, b) <= 0 ? [a, b] : [b, a]))
      .sort(([a1, b1], [a2, b2]) => compare(a1, a2) || compare(b1, b2))] as const
  return sortedRecord(Object.entries(p.contacts).map(([position, list]) => pairs(position, list)))
}

function potOf(component: Component): CanonicalComponent["pot"] {
  if (component.kind !== "potentiometer") return null
  const p = component.parameters
  if (!("taper" in p)) throw new Error(`potentiometer "${component.id}" has no taper parameter; a taper is never defaulted to linear`)
  const ohms = numberField(component, "ohms")
  if (ohms === null) throw new Error(`potentiometer "${component.id}" has no ohms parameter; not defaulted`)
  const taper = p.taper.type === "linear" ? "linear" : `log:${p.taper.curveConstant}`
  return { taper, ohms }
}

function canonicalComponent(component: Component): CanonicalComponent {
  return {
    id: component.id,
    kind: component.kind,
    value: valueOf(component),
    pins: pinNets(component.pins),
    units: sortedRecord(component.units.map((u) => [u.name, pinNets(u.pins)] as const)),
    switching: switchingOf(component),
    pot: potOf(component),
  }
}

/** Every component in canonical form, sorted by id. Independent of component, pin, position and contact order. */
export function canonicalNetwork(network: Network): readonly CanonicalComponent[] {
  return network.components.map(canonicalComponent).sort((a, b) => compare(a.id, b.id))
}
