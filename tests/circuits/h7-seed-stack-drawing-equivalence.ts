/**
 * The drawing network against plan 1's board network (plan 2 Task 2): the same components and the same connections.
 *
 * COMPARED: every component, by id, whole except for which net each pin is on: kind, parameters (a pot's taper, a
 * switch's contacts), part (MPN, footprint, symbol, pads), provenance, units and every pin name. Then the connections: the
 * partition of every component pin into nets, `NC` pins included as their own set, and every bus net by name (its pins).
 *
 * NOT COMPARED, and nothing else is excused: block membership, block ports, port names and designators. None of those is
 * on a component, so a component compared whole carries none of them; a network's `blocks` and `ports` are not read.
 *
 * The partition is compared directly rather than through `canonicalNetwork` (circuits/h7-seed-bench/equivalence.ts),
 * because that form drops a part's MPN, footprint and symbol, which this comparison must keep.
 */
import type { Component, Network } from "../../lib/model/index.ts"

/** JSON with every object's keys sorted, so two components built in different key orders compare equal. */
export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`
  if (typeof value === "object" && value !== null) {
    const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(",")}}`
  }
  return JSON.stringify(value)
}

/** The component with each pin's connection replaced by a marker: everything about it but which net a pin is on. */
function withoutConnections(c: Component): string {
  const blank = (pins: Component["pins"]) => Object.fromEntries(Object.keys(pins).map((p) => [p, "pin"]))
  return stableJson({ ...c, pins: blank(c.pins), units: c.units.map((u) => ({ ...u, pins: blank(u.pins) })) })
}

/** `<id>/<unit or package>/<pin>` -> its net, or "NC". */
function pinNets(network: Network): Map<string, string> {
  const out = new Map<string, string>()
  for (const c of network.components) {
    const groups = [{ where: "package", pins: c.pins }, ...c.units.map((u) => ({ where: u.name, pins: u.pins }))]
    for (const { where, pins } of groups) {
      for (const [pin, conn] of Object.entries(pins)) out.set(`${c.id}/${where}/${pin}`, conn.kind === "net" ? conn.net : "NC")
    }
  }
  return out
}

/** The partition as sorted, joined pin sets: one string per net, the NC pins as one more. */
function partition(nets: ReadonlyMap<string, string>): Set<string> {
  const byNet = new Map<string, string[]>()
  for (const [pin, n] of nets) byNet.set(n, [...(byNet.get(n) ?? []), pin])
  return new Set([...byNet].map(([n, pins]) => `${n === "NC" ? "NC:" : ""}${pins.sort().join(" ")}`))
}

/** Every difference between `drawn` and `model`, each naming its component, pin set or bus net; empty when they agree. */
export function drawingDifferences(drawn: Network, model: Network, busNets: readonly string[]): string[] {
  const out: string[] = []
  const ours = new Map(drawn.components.map((c) => [c.id, c]))
  const theirs = new Map(model.components.map((c) => [c.id, c]))
  for (const id of theirs.keys()) if (!ours.has(id)) out.push(`component ${id} is in the board network and not the drawing network`)
  for (const id of ours.keys()) if (!theirs.has(id)) out.push(`component ${id} is in the drawing network and not the board network`)
  for (const [id, c] of ours) {
    const m = theirs.get(id)
    if (m !== undefined && withoutConnections(c) !== withoutConnections(m)) out.push(`component ${id} differs apart from its connections`)
  }
  const [a, b] = [pinNets(drawn), pinNets(model)]
  const [pa, pb] = [partition(a), partition(b)]
  for (const s of pb) if (!pa.has(s)) out.push(`the board network's pin set {${s}} is not a net of the drawing network`)
  for (const s of pa) if (!pb.has(s)) out.push(`the drawing network's pin set {${s}} is not a net of the board network`)
  for (const name of busNets) {
    const on = (nets: ReadonlyMap<string, string>) => [...nets].filter(([, n]) => n === name).map(([p]) => p).sort().join(" ")
    if (on(a) !== on(b)) out.push(`bus net ${name} reaches {${on(a)}} in the drawing network and {${on(b)}} in the board network`)
  }
  return out
}

/** `network` with only the components `keep` holds by id, each unchanged; ports and blocks emptied (they are not compared). */
export function projected(network: Network, keep: ReadonlySet<string>): Network {
  return { components: network.components.filter((c) => keep.has(c.id)), ports: {}, blocks: [] }
}
