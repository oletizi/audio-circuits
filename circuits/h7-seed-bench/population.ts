/**
 * The h7 Seed bench board's population manifest and its check (h7 Seed prototype plan, Task 2).
 *
 * WHY THIS BOARD DOES NOT USE THE PEDAL'S CONVENTION. The h7-pedal model is its default fitted
 * build, with not-fitted parts left out (CR-PEDAL-POPULATION, `circuits/h7-platform/pedal-population.ts`).
 * This board carries parts the prototype build leaves off, so its model holds every part with a
 * footprint on the board, and a manifest says what is fitted in each of the board's two
 * configurations (spec `docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md`,
 * "The model is the whole physical board, and population is a checked list").
 *
 * `fittedNetwork` derives one configuration's fitted network:
 * - it removes every `notFitted` id, and every id of an alternative's unchosen options that the
 *   chosen option does not also name. A part the chosen option names is fitted, because the choice
 *   says to fit it; if an unchosen option names it too, the manifest contradicts itself, and
 *   `populationFindings` reports that alternative as having both options fitted rather than this
 *   function silently picking one reading;
 * - it joins each selector header's centre pin to the pin of the side its setting names, by merging
 *   the two nets. A selector header is a `connector` whose pin "1" is the Seed side, "2" the centre
 *   and "3" the codec side (plan Task 7);
 * - it throws on a manifest id the network lacks, on an alternative a configuration makes no choice
 *   for, on a choice naming no option, and on `usbLinks` "fitted" (below).
 *
 * USB DATA LINKS. `usbLinks` is carried for the board test ("Seed default leaves the USB data links
 * off"). The manifest names no links header or pin pairs, so this function cannot join them, and the
 * "off" state is the network as modelled (each link pin on its own net). "fitted" therefore throws
 * rather than returning a network that claims links it never joined.
 *
 * SIGNAL PATHS ARE WAYPOINT CHAINS, not a graph search (review on issue 36, plan finding 1): a search
 * over fitted parts reaches nearly any node through a bleed resistor, a shunt capacitor, an op-amp's
 * feedback or the relay's bypass. A `Waypoint` is ONE pin (controller ruling, Task 2 dispatch).
 * Consecutive waypoints k and k+1 hold when either
 *   (a) both pins are on the same net in the fitted network, or
 *   (b) they are two pins of the same fitted component, on the same unit, meaning the signal passes
 *       through that part: a series resistor is two waypoints (its `a` then its `b`), an op-amp stage
 *       is `in+` (or `in-`) then `out` of one unit.
 * Every waypoint's component must be on the board and fitted. Rule (b) is refused for a `connector`:
 * a header's or socket's pins are joined only by something outside it (a shunt, a cable, the Seed),
 * so a path stepping across one would pass whatever the shunt did, and a path never runs through the
 * Seed socket (plan Task 2). Path authors still keep a path from stepping through a codec IC; this
 * check cannot tell a codec from any other `ic`.
 *
 * TWO OUTPUTS ON ONE NET. `AudioPaths.drivers` lists the output pins the selectors and alternatives
 * keep apart: each selector-facing output (a Seed-side level amplifier's, a difference amplifier's)
 * and every oscillator output. In each configuration, no net of the fitted network may carry two
 * fitted drivers. This one list catches both selector sides joined at once (the two sides' nets merge)
 * and two oscillators fitted together (both outputs land on the clock net). The list is an interface
 * addition beyond the plan's `AudioPaths`, made because the network itself does not say which pin of
 * an `ic` is an output.
 */
import { UnionFind } from "../../lib/model/union-find.ts"
import type { Component, Connection, Network, Unit } from "../../lib/model/index.ts"
import { isThroughHole, type ProjectFootprintLibraries } from "../../lib/kicad/footprint-pads.ts"

export type Configuration = "seed-default" | "board-codec"

export const CONFIGURATIONS: readonly Configuration[] = ["seed-default", "board-codec"]

export interface SelectorSetting {
  readonly header: string
  readonly side: "seed" | "codec"
}

/** One physical choice on the board; each option names the component ids it fits (may be empty). */
export interface Alternative {
  readonly id: string
  readonly options: Readonly<Record<string, readonly string[]>>
}

export interface PopulationManifest {
  readonly notFitted: Readonly<Record<Configuration, readonly string[]>>
  readonly alternatives: readonly Alternative[]
  readonly choices: Readonly<Record<Configuration, Readonly<Record<string, string>>>>
  readonly selectors: Readonly<Record<Configuration, readonly SelectorSetting[]>>
  readonly usbLinks: Readonly<Record<Configuration, "fitted" | "off">>
}

export interface Waypoint {
  readonly component: string
  readonly unit?: string
  readonly pin: string
}

export interface SignalPath {
  readonly name: string
  readonly waypoints: readonly Waypoint[]
}

export interface AudioPaths {
  readonly seed: readonly SignalPath[]
  readonly codec: readonly SignalPath[]
  readonly digital: readonly SignalPath[]
  /** Output pins that must never share a net in a fitted network (header comment). */
  readonly drivers: readonly Waypoint[]
}

/** Selector header pin names (plan Task 7): 1 the Seed side, 2 the centre, 3 the codec side. */
const SELECTOR_PIN: Readonly<Record<"seed" | "centre" | "codec", string>> = { seed: "1", centre: "2", codec: "3" }

function requireOnBoard(ids: ReadonlySet<string>, id: string, where: string): void {
  if (!ids.has(id)) {
    throw new Error(
      `population manifest: ${where} names component "${id}", which the network does not hold. ` +
      "The model is the whole physical board, so a not-fitted part is still in it; fix the id in the manifest or add the part to the model",
    )
  }
}

/** The ids `config` removes: its not-fitted list, and unchosen options' ids the chosen option does not name. */
function removedIds(network: Network, manifest: PopulationManifest, config: Configuration): Set<string> {
  const ids = new Set(network.components.map((c) => c.id))
  const removed = new Set<string>()
  for (const id of manifest.notFitted[config]) {
    requireOnBoard(ids, id, `notFitted["${config}"]`)
    removed.add(id)
  }
  const declared = new Set(manifest.alternatives.map((a) => a.id))
  for (const altId of Object.keys(manifest.choices[config])) {
    if (!declared.has(altId)) {
      throw new Error(`population manifest: choices["${config}"] names alternative "${altId}", which manifest.alternatives does not declare; declare it or remove the choice`)
    }
  }
  for (const alt of manifest.alternatives) {
    for (const [option, optionIds] of Object.entries(alt.options)) {
      for (const id of optionIds) requireOnBoard(ids, id, `alternative "${alt.id}" option "${option}"`)
    }
    const chosen = manifest.choices[config][alt.id]
    if (chosen === undefined) {
      throw new Error(
        `population manifest: configuration "${config}" makes no choice for alternative "${alt.id}"; ` +
        `add choices["${config}"]["${alt.id}"] naming one of ${Object.keys(alt.options).join(", ")}. It is not defaulted, because every alternative has exactly one option fitted`,
      )
    }
    const chosenIds = alt.options[chosen]
    if (chosenIds === undefined) {
      throw new Error(`population manifest: configuration "${config}" chooses option "${chosen}" for alternative "${alt.id}", which has only ${Object.keys(alt.options).join(", ")}; fix the choice`)
    }
    for (const [option, optionIds] of Object.entries(alt.options)) {
      if (option === chosen) continue
      for (const id of optionIds) if (!chosenIds.includes(id)) removed.add(id)
    }
  }
  return removed
}

function selectorNets(header: Component): { seed: string; centre: string; codec: string } {
  const unit = header.units.length === 1 ? header.units[0] : undefined
  if (header.kind !== "connector" || unit === undefined) {
    throw new Error(`population manifest: selector "${header.id}" is not a single-unit connector; a selector is a 1 x 3 header (plan Task 7)`)
  }
  const netAt = (pin: string): string => {
    const conn = unit.pins[pin]
    if (conn === undefined || conn.kind !== "net") {
      throw new Error(`population manifest: selector "${header.id}" has no net on pin "${pin}"; pin 1 is the Seed side, 2 the centre, 3 the codec side (plan Task 7)`)
    }
    return conn.net
  }
  return { seed: netAt(SELECTOR_PIN.seed), centre: netAt(SELECTOR_PIN.centre), codec: netAt(SELECTOR_PIN.codec) }
}

function allNets(network: Network): Set<string> {
  const nets = new Set<string>(Object.values(network.ports))
  for (const c of network.components) {
    for (const conn of Object.values(c.pins)) if (conn.kind === "net") nets.add(conn.net)
    for (const u of c.units) for (const conn of Object.values(u.pins)) if (conn.kind === "net") nets.add(conn.net)
  }
  return nets
}

export function fittedNetwork(network: Network, manifest: PopulationManifest, config: Configuration): Network {
  if (manifest.usbLinks[config] === "fitted") {
    throw new Error(
      `population manifest: usbLinks["${config}"] is "fitted", but the manifest names no links header or pin pairs, so fittedNetwork cannot join them; ` +
      "name the header and its pin pairs in the manifest before a configuration fits the links",
    )
  }
  const removed = removedIds(network, manifest, config)
  const byId = new Map(network.components.map((c) => [c.id, c]))
  const centres = new Set<string>()
  const joins: Array<readonly [string, string]> = []
  for (const setting of manifest.selectors[config]) {
    const header = byId.get(setting.header)
    if (header === undefined) {
      requireOnBoard(new Set(byId.keys()), setting.header, `selectors["${config}"]`)
      continue
    }
    if (removed.has(header.id)) {
      throw new Error(`population manifest: configuration "${config}" sets selector "${header.id}" but does not fit it; fit the header or drop the setting`)
    }
    const nets = selectorNets(header)
    centres.add(nets.centre)
    joins.push([nets.centre, nets[setting.side]])
  }
  const uf = new UnionFind(allNets(network), (a, b) => (centres.has(a) && !centres.has(b) ? b : a))
  for (const [a, b] of joins) uf.union(a, b)
  const rename = (conn: Connection): Connection => conn.kind === "net" ? { kind: "net", net: uf.find(conn.net) } : conn
  const renamePins = (pins: Readonly<Record<string, Connection>>): Record<string, Connection> =>
    Object.fromEntries(Object.entries(pins).map(([pin, conn]) => [pin, rename(conn)]))
  const components = network.components
    .filter((c) => !removed.has(c.id))
    .map((c): Component => ({
      ...c,
      pins: renamePins(c.pins),
      units: c.units.map((u): Unit => ({ ...u, pins: renamePins(u.pins) })),
    }))
  const renameMap = (m: Readonly<Record<string, string>>): Record<string, string> =>
    Object.fromEntries(Object.entries(m).map(([k, n]) => [k, uf.find(n)]))
  return {
    components,
    ports: renameMap(network.ports),
    blocks: network.blocks.map((b) => ({
      ...b,
      componentIds: b.componentIds.filter((id) => !removed.has(id)),
      ports: renameMap(b.ports),
    })),
  }
}

interface ResolvedPin {
  readonly component: Component
  readonly unit: string | undefined
  readonly conn: Connection
}

function label(w: Waypoint): string {
  return w.unit === undefined ? `${w.component}.${w.pin}` : `${w.component}.${w.unit}.${w.pin}`
}

/** Resolves a waypoint's pin on a fitted component, or returns why it cannot. */
function resolvePin(component: Component, w: Waypoint): ResolvedPin | string {
  if (w.unit !== undefined) {
    const unit = component.units.find((u) => u.name === w.unit)
    if (unit === undefined) return `component "${w.component}" has no unit "${w.unit}"`
    const conn = unit.pins[w.pin] ?? component.pins[w.pin]
    if (conn === undefined) return `component "${w.component}" unit "${w.unit}" has no pin "${w.pin}"`
    return { component, unit: unit.pins[w.pin] === undefined ? undefined : unit.name, conn }
  }
  const units = component.units.filter((u) => u.pins[w.pin] !== undefined)
  const packagePin = component.pins[w.pin]
  if (units.length > 1) return `pin "${w.pin}" is on units ${units.map((u) => u.name).join(", ")} of "${w.component}"; name the unit`
  const only = units[0]
  if (only !== undefined) {
    const conn = only.pins[w.pin]
    if (conn !== undefined) return { component, unit: only.name, conn }
  }
  if (packagePin !== undefined) return { component, unit: undefined, conn: packagePin }
  return `component "${w.component}" has no pin "${w.pin}"`
}

interface Context {
  readonly config: Configuration
  readonly onBoard: ReadonlySet<string>
  readonly fitted: ReadonlyMap<string, Component>
}

function locate(ctx: Context, w: Waypoint): ResolvedPin | string {
  if (!ctx.onBoard.has(w.component)) return `component "${w.component}" is not on the board`
  const component = ctx.fitted.get(w.component)
  if (component === undefined) return `component "${w.component}" is not fitted in ${ctx.config}`
  return resolvePin(component, w)
}

function pathFindings(ctx: Context, path: SignalPath): string[] {
  const out: string[] = []
  const where = `path "${path.name}" in ${ctx.config}`
  if (path.waypoints.length < 2) out.push(`${where}: has ${path.waypoints.length} waypoint(s); a path runs from one pin to another`)
  const resolved = path.waypoints.map((w, k) => {
    const r = locate(ctx, w)
    if (typeof r === "string") out.push(`${where}: waypoint ${k} (${label(w)}) is broken: ${r}`)
    return typeof r === "string" ? undefined : r
  })
  for (let k = 0; k + 1 < resolved.length; k += 1) {
    const here = resolved[k]
    const next = resolved[k + 1]
    const hw = path.waypoints[k]
    const nw = path.waypoints[k + 1]
    if (here === undefined || next === undefined || hw === undefined || nw === undefined) continue
    if (here.component.id === next.component.id) {
      if (here.component.kind === "connector") {
        out.push(`${where}: waypoints ${k} (${label(hw)}) and ${k + 1} (${label(nw)}) step through connector "${here.component.id}", whose pins only a shunt or cable joins; route the path through the net beyond it`)
      } else if (here.unit !== next.unit) {
        out.push(`${where}: waypoints ${k} (${label(hw)}) and ${k + 1} (${label(nw)}) are on different units of "${here.component.id}", so the signal does not pass through one part`)
      }
      continue
    }
    const a = here.conn.kind === "net" ? here.conn.net : undefined
    const b = next.conn.kind === "net" ? next.conn.net : undefined
    if (a === undefined || b === undefined || a !== b) {
      out.push(`${where}: waypoints ${k} (${label(hw)}, net ${a ?? "nc"}) and ${k + 1} (${label(nw)}, net ${b ?? "nc"}) share no net, so the path is broken there`)
    }
  }
  return out
}

function driverFindings(ctx: Context, drivers: readonly Waypoint[]): string[] {
  const out: string[] = []
  const byNet = new Map<string, string[]>()
  for (const w of drivers) {
    if (!ctx.onBoard.has(w.component)) {
      out.push(`driver ${label(w)}: component "${w.component}" is not on the board`)
      continue
    }
    if (!ctx.fitted.has(w.component)) continue
    const r = locate(ctx, w)
    if (typeof r === "string") {
      out.push(`driver ${label(w)} in ${ctx.config}: ${r}`)
      continue
    }
    if (r.conn.kind !== "net") continue
    byNet.set(r.conn.net, [...(byNet.get(r.conn.net) ?? []), label(w)])
  }
  for (const [netName, labels] of byNet) {
    if (labels.length > 1) out.push(`${ctx.config}: two outputs on one net "${netName}": ${labels.join(", ")}; a selector or alternative must keep them apart`)
  }
  return out
}

function alternativeFindings(ctx: Context, manifest: PopulationManifest): string[] {
  const out: string[] = []
  for (const alt of manifest.alternatives) {
    const chosen = manifest.choices[ctx.config][alt.id]
    if (chosen === undefined) continue
    const missing = (alt.options[chosen] ?? []).filter((id) => !ctx.fitted.has(id))
    if (missing.length > 0) {
      out.push(`alternative "${alt.id}" in ${ctx.config}: chosen option "${chosen}" is not fitted whole; ${missing.join(", ")} not fitted`)
    }
    for (const [option, ids] of Object.entries(alt.options)) {
      if (option === chosen) continue
      const present = ids.filter((id) => ctx.fitted.has(id))
      if (present.length > 0) {
        out.push(`alternative "${alt.id}" in ${ctx.config}: both option "${chosen}" (chosen) and option "${option}" are fitted, through ${present.join(", ")}; an id in two options is fitted whichever is chosen`)
      }
    }
  }
  return out
}

function throughHoleFindings(ctx: Context, footprintDir: string, projectLibraries: ProjectFootprintLibraries): string[] {
  const out: string[] = []
  for (const c of ctx.fitted.values()) {
    const fp = c.part?.footprint
    if (fp === undefined) out.push(`${ctx.config} fits "${c.id}", which has no footprint, so it cannot be shown through-hole`)
    else if (!isThroughHole(fp, footprintDir, projectLibraries)) out.push(`${ctx.config} fits "${c.id}" with footprint ${fp}, which is not through-hole; every part the Seed default fits is through-hole`)
  }
  return out
}

/** Every way the manifest and paths fail the spec's population requirements; empty is a pass. */
export function populationFindings(
  network: Network,
  manifest: PopulationManifest,
  footprintDir: string,
  paths: AudioPaths,
  /** Project footprint libraries by nickname, for footprints the KiCad install does not ship (Task 10); an unknown nickname throws in `isThroughHole`. */
  projectLibraries: ProjectFootprintLibraries = {},
): string[] {
  const onBoard = new Set(network.components.map((c) => c.id))
  const findings: string[] = []
  for (const config of CONFIGURATIONS) {
    const fitted = fittedNetwork(network, manifest, config)
    const ctx: Context = { config, onBoard, fitted: new Map(fitted.components.map((c) => [c.id, c])) }
    if (config === "seed-default") {
      findings.push(...throughHoleFindings(ctx, footprintDir, projectLibraries))
      for (const p of paths.seed) findings.push(...pathFindings(ctx, p))
    } else {
      for (const p of [...paths.codec, ...paths.digital]) findings.push(...pathFindings(ctx, p))
    }
    findings.push(...driverFindings(ctx, paths.drivers))
    findings.push(...alternativeFindings(ctx, manifest))
  }
  return findings
}
