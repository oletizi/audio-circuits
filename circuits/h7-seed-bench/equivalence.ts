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
 *
 * `parseCanonical` reads a committed snapshot back, field by field. `benchDifferences` (plan Task 3) compares the bench's
 * fitted rig (`./rig.ts`) with a snapshot and reports every difference, part and pin named; `NOT_CARRIED`
 * (CR-BENCH-NOT-CARRIED) and the junctions are its only exemptions, and `NAMED_DIFFERENCES` is where a meant circuit change
 * would be listed (anti-goal 2: none is).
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

// ---- reading a committed snapshot ---------------------------------------------------------------------------------------

const isObject = (v: unknown): v is object => typeof v === "object" && v !== null && !Array.isArray(v)

function stringRecord(v: unknown, where: string): Readonly<Record<string, string>> {
  if (!isObject(v)) throw new Error(`snapshot: ${where} is not an object`)
  return Object.fromEntries(Object.entries(v).map(([k, s]) => {
    if (typeof s !== "string") throw new Error(`snapshot: ${where}.${k} is not a string`)
    return [k, s]
  }))
}

function pairList(v: unknown, where: string): readonly (readonly [string, string])[] {
  if (!Array.isArray(v)) throw new Error(`snapshot: ${where} is not a list`)
  return v.map((pair: unknown, i): readonly [string, string] => {
    if (!Array.isArray(pair) || pair.length !== 2) throw new Error(`snapshot: ${where}[${i}] is not a pair`)
    const [a, b]: unknown[] = pair
    if (typeof a !== "string" || typeof b !== "string") throw new Error(`snapshot: ${where}[${i}] is not two pin names`)
    return [a, b]
  })
}

function field(v: object, name: string, where: string): unknown {
  if (!(name in v)) throw new Error(`snapshot: ${where} has no "${name}"; a snapshot is written by circuits/h7-seed-bench/fork/snapshot.ts, never by hand`)
  return Reflect.get(v, name)
}

function parseComponent(v: unknown, i: number): CanonicalComponent {
  if (!isObject(v)) throw new Error(`snapshot: entry ${i} is not an object`)
  const id = field(v, "id", `entry ${i}`)
  const kind = field(v, "kind", `entry ${i}`)
  const value = field(v, "value", `entry ${i}`)
  if (typeof id !== "string" || typeof kind !== "string" || (value !== null && typeof value !== "string")) {
    throw new Error(`snapshot: entry ${i} has no string id and kind, or a value that is neither a string nor null`)
  }
  const units = field(v, "units", id)
  if (!isObject(units)) throw new Error(`snapshot: ${id}.units is not an object`)
  const switching = field(v, "switching", id)
  const pot = field(v, "pot", id)
  let canonicalPot: CanonicalComponent["pot"] = null
  if (pot !== null) {
    if (!isObject(pot)) throw new Error(`snapshot: ${id}.pot is neither null nor an object`)
    const taper = field(pot, "taper", `${id}.pot`)
    const ohms = field(pot, "ohms", `${id}.pot`)
    if (typeof taper !== "string" || typeof ohms !== "number") throw new Error(`snapshot: ${id}.pot needs a string taper and numeric ohms`)
    canonicalPot = { taper, ohms }
  }
  return {
    id, kind, value,
    pins: stringRecord(field(v, "pins", id), `${id}.pins`),
    units: Object.fromEntries(Object.entries(units).map(([u, pins]) => [u, stringRecord(pins, `${id}.units.${u}`)])),
    switching: switching === null ? null : Object.fromEntries(Object.entries(stringKeyed(switching, `${id}.switching`)).map(([p, list]) => [p, pairList(list, `${id}.switching.${p}`)])),
    pot: canonicalPot,
  }
}

function stringKeyed(v: unknown, where: string): Readonly<Record<string, unknown>> {
  if (!isObject(v)) throw new Error(`snapshot: ${where} is neither null nor an object`)
  return Object.fromEntries(Object.entries(v))
}

/** A committed snapshot's text, checked field by field into canonical components (a malformed file throws, naming where). */
export function parseCanonical(text: string): readonly CanonicalComponent[] {
  const parsed: unknown = JSON.parse(text)
  if (!Array.isArray(parsed)) throw new Error("snapshot: the file is not a list of components")
  return parsed.map((v: unknown, i) => parseComponent(v, i))
}

// ---- the bench rig against the fork point (plan Task 3) ------------------------------------------------------------------

/** A fork part the bench leaves out, and why that changes no connectivity (CR-BENCH-NOT-CARRIED). */
export interface NotCarried {
  readonly id: string
  readonly reason: string
}

const LEAD_END = "a connector at one end of the footswitch's two-wire lead (the fork's panel.ts:137, :143); the bench wires the tact switch straight to its junction, and every net it held, FSW<f>_SW and GND, is held by the pull-up, capacitor and series resistor that stay"

export const NOT_CARRIED: readonly NotCarried[] = [1, 2].flatMap((f) => [
  { id: `panel_j_fsw${f}`, reason: `J${10 + 2 * f}, the main-board header: ${LEAD_END.replace("<f>", String(f))}` },
  { id: `panel_j_fsw${f}_hung`, reason: `J${11 + 2 * f}, the hung board's solder pads: ${LEAD_END.replace("<f>", String(f))}` },
])

/** A circuit difference from the fork point that is meant (anti-goal 2): it is listed here with its reason or the test fails. */
export interface NamedDifference {
  readonly component: string
  readonly pin: string
  readonly fork: string
  readonly bench: string
  readonly reason: string
}

export const NAMED_DIFFERENCES: readonly NamedDifference[] = []

/** One difference as benchDifferences reports it: the part, what differs (a pin, its contacts, its taper...), both sides. */
export function differenceLine(component: string, what: string, fork: string, bench: string): string {
  return `${component} ${what}: fork ${fork}, bench ${bench}`
}

export interface Exemptions {
  /** Rig parts the fork does not have: the junctions. Each must be a connector. */
  readonly benchOnly: readonly string[]
  /** Fork parts the rig leaves out. Each must be a connector whose every net a carried fork part also holds. */
  readonly notCarried: readonly string[]
  /**
   * Bench net name -> the fork's name for the same net: the nets of the block ports the bench pruned after G343 (ruling
   * R37e, `./uncrossed-ports.ts`), a change of name and not of connectivity. Refused unless one-to-one and unless the
   * fork's name is not also a bench net, so a rename can never hide two nets merged.
   */
  readonly renamed: ReadonlyMap<string, string>
}

const pinLines = (c: CanonicalComponent): ReadonlyMap<string, string> => new Map([
  ...Object.entries(c.pins).map(([pin, net]) => [`pin ${pin}`, net] as const),
  ...Object.entries(c.units).flatMap(([unit, pins]) => Object.entries(pins).map(([pin, net]) => [unit === "MAIN" ? `pin ${pin}` : `pin ${unit}/${pin}`, net] as const)),
])

const nets = (c: CanonicalComponent): readonly string[] => [...pinLines(c).values()].filter((n) => n !== "NC")

function refuseExemptions(rig: ReadonlyMap<string, CanonicalComponent>, fork: ReadonlyMap<string, CanonicalComponent>, exempt: Exemptions): void {
  for (const id of exempt.benchOnly) {
    const c = rig.get(id)
    if (c === undefined) throw new Error(`benchDifferences: bench-only "${id}" is not in the rig; exempt only what the bench adds`)
    if (c.kind !== "connector") throw new Error(`benchDifferences: bench-only "${id}" is a ${c.kind}, not a connector; only a junction may be added, a part with behaviour is a circuit change to name in NAMED_DIFFERENCES`)
    if (fork.has(id)) throw new Error(`benchDifferences: bench-only "${id}" is in the fork point, so it is not bench-only`)
  }
  const notCarried = new Set(exempt.notCarried)
  const carriedNets = new Set([...fork.values()].filter((c) => !notCarried.has(c.id)).flatMap(nets))
  for (const id of exempt.notCarried) {
    const c = fork.get(id)
    if (c === undefined) throw new Error(`benchDifferences: not-carried "${id}" is not in the fork point`)
    if (c.kind !== "connector") throw new Error(`benchDifferences: not-carried "${id}" is a ${c.kind}, not a connector; leaving out a part with behaviour is a circuit change`)
    if (rig.has(id)) throw new Error(`benchDifferences: not-carried "${id}" is in the rig; a part is carried or not`)
    const lonely = nets(c).filter((n) => !carriedNets.has(n))
    if (lonely.length > 0) {
      throw new Error(`benchDifferences: not-carried "${id}" holds ${lonely.join(", ")}, which no carried part holds, so leaving it out changes connectivity (CR-BENCH-NOT-CARRIED)`)
    }
  }
}

function refuseRenames(bench: ReadonlyMap<string, CanonicalComponent>, renamed: ReadonlyMap<string, string>): void {
  const benchNets = new Set([...bench.values()].flatMap(nets))
  const targets = [...renamed.values()]
  if (new Set(targets).size !== targets.length) throw new Error(`benchDifferences: two bench nets are renamed to one fork net (${targets.join(", ")}); a rename is one-to-one`)
  for (const [from, to] of renamed) {
    if (!benchNets.has(from)) throw new Error(`benchDifferences: renamed bench net "${from}" is on no part of the rig; exempt only a rename the bench made`)
    if (benchNets.has(to)) throw new Error(`benchDifferences: renamed "${from}" maps to "${to}", which is also a bench net, so the rename would merge two nets`)
  }
}

/** A canonical component with its pins' nets renamed. */
function withRenames(c: CanonicalComponent, renamed: ReadonlyMap<string, string>): CanonicalComponent {
  const map = (n: string): string => renamed.get(n) ?? n
  const mapPins = (pins: Readonly<Record<string, string>>): Record<string, string> => Object.fromEntries(Object.entries(pins).map(([p, n]) => [p, map(n)]))
  return { ...c, pins: mapPins(c.pins), units: Object.fromEntries(Object.entries(c.units).map(([u, pins]) => [u, mapPins(pins)])) }
}

function partDifferences(f: CanonicalComponent, b: CanonicalComponent): string[] {
  const out: string[] = []
  const line = (what: string, fork: string, bench: string) => { if (fork !== bench) out.push(differenceLine(f.id, what, fork, bench)) }
  line("kind", f.kind, b.kind)
  line("value", f.value ?? "none", b.value ?? "none")
  line("contacts", JSON.stringify(f.switching), JSON.stringify(b.switching))
  line("taper", f.pot?.taper ?? "none", b.pot?.taper ?? "none")
  line("ohms", String(f.pot?.ohms ?? "none"), String(b.pot?.ohms ?? "none"))
  const fp = pinLines(f)
  const bp = pinLines(b)
  for (const pin of [...new Set([...fp.keys(), ...bp.keys()])].sort(compare)) line(pin, fp.get(pin) ?? "absent", bp.get(pin) ?? "absent")
  return out
}

/**
 * Every way `rig` (fitted) differs from the fork point: per part, its kind, value, contacts, taper and each pin's net, and a
 * part on one side only. Each line names the part, the pin (or what else differs), the fork's side and the bench's. The
 * exemptions are refused unless they are connectors that change no connectivity (see `Exemptions`).
 */
export function benchDifferences(rig: Network, forkPoint: readonly CanonicalComponent[], exempt: Exemptions): readonly string[] {
  const raw = new Map(canonicalNetwork(rig).map((c) => [c.id, c]))
  refuseRenames(raw, exempt.renamed)
  const bench = new Map([...raw].map(([id, c]) => [id, withRenames(c, exempt.renamed)]))
  const fork = new Map(forkPoint.map((c) => [c.id, c]))
  refuseExemptions(bench, fork, exempt)
  const skip = new Set([...exempt.benchOnly, ...exempt.notCarried])
  const out: string[] = []
  for (const id of [...new Set([...fork.keys(), ...bench.keys()])].sort(compare)) {
    if (skip.has(id)) continue
    const f = fork.get(id)
    const b = bench.get(id)
    if (f === undefined) out.push(differenceLine(id, "part", "absent", "present"))
    else if (b === undefined) out.push(differenceLine(id, "part", "present", "absent"))
    else out.push(...partDifferences(f, b))
  }
  return out
}
