/**
 * The hookup section of the bench packet: the wires run between the three boards.
 *
 * WHAT THE RIG CONTAINS AND WHAT THE PAPER INSTRUCTS ARE TWO SETS. The `VCO` rig net
 * contains the delay IC's pin 6, and that is true; the paper instructs the core board's
 * external header instead, J1 pin 3. So the external end of a row is selected BY
 * COMPONENT ID, the header's, and its pin number is then read off that component. A net
 * is never walked to take a pin as the instruction: that is how a leg of an IC in its
 * socket reached a design revision as the place to attach a wire.
 *
 * Rail rows instruct the header's source pin and name each block's own rail net, and
 * choose no pin inside a block. A net prints as one row and states no topology: daisy
 * chain, star or rail is placement, and the builder's call at the bench.
 *
 * The nets are named as the rig names them (circuits/vco-current-drive/rig-pt2399-core.ts):
 * the rail is `+5V` here although the drive's own model calls the same conductor `VCC`.
 */
import type { Component, Network } from "../../lib/model/index.ts"
import {
  CORE_PREFIX, DRIVE_PREFIX, LFO_PREFIX, rigPt2399Core,
} from "../../circuits/vco-current-drive/rig-pt2399-core.ts"
import { DESIGNATORS as CORE_DESIGNATORS } from "../../circuits/pt2399-core/pt2399-core.ts"

export interface HookupEndpoint { readonly ref: string; readonly pin: string }
export interface HookupRow {
  readonly net: string
  readonly endpoints: readonly HookupEndpoint[]
  readonly deferred: boolean
}

// The rig's own net names. They are looked up in the rig, and a rig without one refuses.
const RAIL = "+5V"
const GROUND = "GND"
const CV = "CV"
const VCO = "VCO"

const HEADER_KEY = "power_signal_header"
const HEADER_ID = `${CORE_PREFIX}_${HEADER_KEY}`
const BLOCKS = [LFO_PREFIX, DRIVE_PREFIX] as const

const HEADER_COLUMNS = "| Net | Connect | Note | Done |"

function pinsOf(component: Component): [string, string][] {
  const out: [string, string][] = []
  const all = [component.pins, ...(component.units ?? []).map((u) => u.pins)]
  for (const pins of all) {
    for (const [pin, connection] of Object.entries(pins)) {
      if (connection.kind === "net") out.push([pin, connection.net])
    }
  }
  return out
}

function requireNet(rig: Network, net: string): void {
  if (!rig.components.some((c) => pinsOf(c).some(([, n]) => n === net))) {
    throw new Error(
      `the rig has no net ${net}. The hookup names the rig's nets (rig-pt2399-core.ts); a rename ` +
        "there is made here too, and a row is not invented for a net that is not there.",
    )
  }
}

/** The header's pin whose net is `net`. Read off the header component, never off the net. */
function headerPin(header: Component, net: string): HookupEndpoint {
  const pins = pinsOf(header).filter(([, n]) => n === net).map(([pin]) => pin)
  if (pins.length !== 1) {
    throw new Error(
      `${HEADER_ID} has ${pins.length} pins on net ${net}; the hookup needs exactly one, the pin the ` +
        "wire is run to. Fix the header's pin map in circuits/pt2399-core/pt2399-core.ts; one is not chosen here.",
    )
  }
  return { ref: HEADER_ID, pin: pins[0] ?? "" }
}

/** A block's own endpoint on a rail: its prefix and the rail's name, after checking the block is on it. */
function blockRail(rig: Network, prefix: string, net: string): HookupEndpoint {
  const onNet = rig.components.some((c) => c.id.startsWith(`${prefix}_`) && pinsOf(c).some(([, n]) => n === net))
  if (!onNet) {
    throw new Error(
      `no component of block ${prefix} (id starting ${prefix}_) has a pin on net ${net}. The rail row ` +
        `names each block's own ${net}; a block that is not on it is a rig fault, not a row to drop.`,
    )
  }
  return { ref: prefix, pin: net }
}

/** Every pin on `net`, as endpoints. A part with two units sharing a pin name cannot be keyed, so it refuses. */
function netPins(rig: Network, net: string): HookupEndpoint[] {
  const out: HookupEndpoint[] = []
  const seen = new Set<string>()
  for (const c of rig.components) {
    for (const [pin, n] of pinsOf(c)) {
      if (n !== net) continue
      const k = `${c.id}:${pin}`
      if (seen.has(k)) {
        throw new Error(
          `net ${net}: ${k} names more than one unit's pin, so a ref:pin endpoint is not unique. ` +
            "The hookup does not key multi-unit pins; extend it with a unit field and a test.",
        )
      }
      seen.add(k)
      out.push({ ref: c.id, pin })
    }
  }
  return out
}

export function hookupRowsFrom(rig: Network): readonly HookupRow[] {
  const header = rig.components.find((c) => c.id === HEADER_ID)
  if (header === undefined) {
    throw new Error(
      `the rig has no component with id ${HEADER_ID}: the core board's external header, where the ` +
        "boards are wired together. Restore it in circuits/pt2399-core/pt2399-core.ts; a net's pin is " +
        "not taken in its place, because that would instruct a pin of an IC in its socket.",
    )
  }
  for (const net of [RAIL, GROUND, CV, VCO]) requireNet(rig, net)
  const rail = (net: string): HookupRow => ({
    net,
    endpoints: [headerPin(header, net), ...BLOCKS.map((b) => blockRail(rig, b, net))],
    deferred: false,
  })
  const railRows = [rail(RAIL), rail(GROUND)]
  const cv = netPins(rig, CV)
  if (cv.length !== 2) {
    throw new Error(
      `net ${CV} has ${cv.length} pins and is a two-ended wire between the LFO and the drive; ` +
        "the hookup row for it is not defined for any other count.",
    )
  }
  return [
    ...railRows,
    { net: CV, endpoints: cv, deferred: false },
    // Made last: it waits for the drive procedure.
    { net: VCO, endpoints: [headerPin(header, VCO), ...netPins(rig, VCO).filter((e) => e.ref !== HEADER_ID)], deferred: true },
  ]
}

export function hookupRows(): readonly HookupRow[] {
  return hookupRowsFrom(rigPt2399Core())
}

const keyOf = (e: HookupEndpoint): string => `${e.ref}:${e.pin}`

/**
 * Throws, naming each difference, unless `rows` equal what the rig itself gives. The
 * expectation is re-resolved from rigPt2399Core() and never from `rows`: derived from
 * its own argument, every exchange of two endpoints would satisfy it.
 */
export function assertHookup(rows: readonly HookupRow[]): void {
  const want = hookupRowsFrom(rigPt2399Core())
  const problems: string[] = []
  const got = new Map(rows.map((r) => [r.net, r]))
  for (const w of want) {
    const g = got.get(w.net)
    if (g === undefined) {
      problems.push(`net ${w.net} is in the rig and has no hookup row`)
      continue
    }
    if (g.deferred !== w.deferred) problems.push(`net ${w.net}: deferred is ${g.deferred}, the rig's hookup has ${w.deferred}`)
    const wk = w.endpoints.map(keyOf).sort()
    const gk = g.endpoints.map(keyOf).sort()
    for (const k of wk.filter((x) => !gk.includes(x))) problems.push(`net ${w.net}: ${k} is expected and is not in the row`)
    for (const k of gk.filter((x) => !wk.includes(x))) problems.push(`net ${w.net}: ${k} is in the row and is not expected on it`)
    if (wk.length === gk.length && wk.join() !== gk.join() && !problems.some((p) => p.startsWith(`net ${w.net}:`))) {
      problems.push(`net ${w.net}: endpoint multiplicity differs`)
    }
  }
  for (const r of rows) {
    if (!want.some((w) => w.net === r.net)) problems.push(`net ${r.net} has a hookup row and is not in the rig's hookup`)
  }
  const deferredAt = rows.findIndex((r) => r.deferred)
  if (deferredAt >= 0 && rows.slice(deferredAt).some((r) => !r.deferred)) {
    problems.push("a deferred row is followed by a row that is not deferred; deferred rows print last")
  }
  if (problems.length > 0) {
    throw new Error(
      `the hookup rows differ from the rig:\n  ${problems.join("\n  ")}\n` +
        "Fix hookupRowsFrom in tools/bench-packet/hookup.ts or the rig; the rows are not adjusted to fit.",
    )
  }
}

const DESIGNATOR_BY_ID: ReadonlyMap<string, string> = new Map(
  Object.entries(CORE_DESIGNATORS).map(([id, ref]) => [`${CORE_PREFIX}_${id}`, ref]),
)

function designator(ref: string): string {
  const d = DESIGNATOR_BY_ID.get(ref)
  if (d === undefined) {
    throw new Error(
      `no reference designator for ${ref} in DESIGNATORS (circuits/pt2399-core/pt2399-core.ts); ` +
        "the hookup prints the board's own designators and does not make one up.",
    )
  }
  return d
}

/** How an endpoint reads aloud and as a key: a header pin as "J1 pin 3" and `ref:pin`. */
function instruction(e: HookupEndpoint): string {
  if (e.ref === HEADER_ID) return `${designator(e.ref)} pin ${e.pin} \`${keyOf(e)}\``
  return `\`${keyOf(e)}\``
}

/** An endpoint named in a note: never in backticks, so it cannot be read as an instruction. */
function inNote(e: HookupEndpoint): string {
  return DESIGNATOR_BY_ID.has(e.ref) ? `${designator(e.ref)} pin ${e.pin}` : `${e.ref} pin ${e.pin}`
}

function rowCells(row: HookupRow): [string, string, string, string] {
  if (row.deferred) {
    const header = row.endpoints.filter((e) => e.ref === HEADER_ID)
    const others = row.endpoints.filter((e) => e.ref !== HEADER_ID)
    return [
      row.net,
      header.map(instruction).join(" "),
      "Made last, after the drive procedure. The same net also reaches " +
        `${others.map(inNote).join(", ")}; those are named here and not instructed, because ` +
        `${header.map(inNote).join(", ")} is the core board's external point for it.`,
      "waits for the drive procedure",
    ]
  }
  const isRail = row.endpoints.some((e) => e.ref === HEADER_ID)
  return [
    row.net,
    row.endpoints.map(instruction).join(" "),
    isRail
      ? "Source on the header; each block's own net named, with no pin inside a block chosen."
      : "Both ends are on the one net.",
    "",
  ]
}

/** Markdown in the bench packet's closed set: a bold paragraph and one pipe table. */
export function renderHookup(rows: readonly HookupRow[]): string {
  const out = [
    "**Hookup**",
    "",
    "Each row is one net. It names the pins that are on it and states no order or topology: " +
      "daisy chain, star or rail is placement, and yours to choose at the bench.",
    "",
    HEADER_COLUMNS,
    "| --- | --- | --- | --- |",
  ]
  for (const row of rows) out.push(`| ${rowCells(row).join(" | ")} |`)
  out.push("")
  return out.join("\n")
}
