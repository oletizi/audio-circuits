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
import { DESIGNATORS as CORE_DESIGNATORS, PIN_NUMBERS as CORE_PIN_NUMBERS } from "../../circuits/pt2399-core/pt2399-core.ts"
import { DESIGNATORS as LFO_DESIGNATORS } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts"
import { PIN_NUMBERS as LFO_PIN_NUMBERS } from "../../circuits/cmos-chaos-lfo/parts.ts"
import { DESIGNATORS as DRIVE_DESIGNATORS } from "../../circuits/vco-current-drive/vco-current-drive.ts"
import { PIN_NUMBERS as DRIVE_PIN_NUMBERS } from "../../circuits/vco-current-drive/parts.ts"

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
  const pin = pins[0]
  if (pins.length !== 1 || pin === undefined) {
    throw new Error(
      `${HEADER_ID} has ${pins.length} pins on net ${net}; the hookup needs exactly one, the pin the ` +
        "wire is run to. Fix the header's pin map in circuits/pt2399-core/pt2399-core.ts; one is not chosen here.",
    )
  }
  return { ref: HEADER_ID, pin }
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

type PinNumbers = Readonly<Record<string, Readonly<Record<string, string>>>>

/** Each rig prefix with its circuit's designators and its canonical pin -> KiCad pin number tables. */
const CIRCUITS: readonly { prefix: string; designators: Readonly<Record<string, string>>; pinNumbers: PinNumbers }[] = [
  { prefix: LFO_PREFIX, designators: LFO_DESIGNATORS, pinNumbers: LFO_PIN_NUMBERS },
  { prefix: DRIVE_PREFIX, designators: DRIVE_DESIGNATORS, pinNumbers: DRIVE_PIN_NUMBERS },
  { prefix: CORE_PREFIX, designators: CORE_DESIGNATORS, pinNumbers: CORE_PIN_NUMBERS },
]

/** Which board a prefix names, in the words the page uses: derived from the rig prefix, never typed. */
const onBoard = (prefix: string): string => `on the ${prefix} board`

/**
 * A component endpoint as the board and the parts list name it: the circuit's designator, the
 * KiCad pin number, the model's pin name in parentheses where it differs from the number
 * (`RV5 pin 3 (cw)`), and the board it is on. THE BOARD IS ALWAYS PRINTED: the three boards share
 * designators, so a bare one is ambiguous. A component id that resolves to no designator, or a pin
 * that resolves to no number, refuses and is never printed raw: an internal id or a pin name is
 * not a pin number, and nothing here substitutes one for the other.
 */
function boardName(rig: Network, e: HookupEndpoint): string {
  const circuit = CIRCUITS.find((c) => e.ref.startsWith(`${c.prefix}_`))
  const local = circuit === undefined ? undefined : e.ref.slice(circuit.prefix.length + 1)
  const designator = circuit === undefined || local === undefined ? undefined : circuit.designators[local]
  const component = rig.components.find((c) => c.id === e.ref)
  if (circuit === undefined || designator === undefined || component === undefined) {
    throw new Error(
      `component id ${e.ref} resolves to no reference designator: it needs a rig prefix (${CIRCUITS.map((c) => c.prefix).join(", ")}) ` +
        "and an entry in that circuit's DESIGNATORS. The hookup prints board designators and does " +
        "not fall back to the internal id; add the designator to the circuit's DESIGNATORS.",
    )
  }
  const where = onBoard(circuit.prefix)
  const mapped = circuit.pinNumbers[component.kind]
  if (mapped === undefined) {
    // A kind with no mapping (ic, connector, switch) names its pins by number already.
    if (!/^\d+$/.test(e.pin)) {
      throw new Error(
        `${e.ref} (${designator}) pin "${e.pin}" is not a pin number and its kind ${component.kind} has no ` +
          "PIN_NUMBERS entry to translate it. Add the mapping to the circuit's PIN_NUMBERS; a pin name is not printed where a number belongs.",
      )
    }
    return `${designator} pin ${e.pin} ${where}`
  }
  const number = mapped[e.pin]
  if (number === undefined) {
    throw new Error(
      `${e.ref} (${designator}) has no PIN_NUMBERS entry for pin "${e.pin}" of kind ${component.kind}. ` +
        "Add it to the circuit's PIN_NUMBERS; a pin name is not printed where a number belongs.",
    )
  }
  return number === e.pin ? `${designator} pin ${number} ${where}` : `${designator} pin ${number} (${e.pin}) ${where}`
}

const isBlock = (e: HookupEndpoint): boolean => (BLOCKS as readonly string[]).includes(e.ref)

/** A rail's block endpoint is a net name on a block, not a component. */
function named(rig: Network, e: HookupEndpoint): string {
  return isBlock(e) ? `${e.pin} ${onBoard(e.ref)}` : boardName(rig, e)
}

/**
 * The endpoints a row INSTRUCTS, as data. A deferred row instructs only the header's pin: the rest
 * of its net is named in the note. Every other row instructs all of its endpoints.
 */
export function instructedEndpoints(row: HookupRow): readonly HookupEndpoint[] {
  return row.deferred ? row.endpoints.filter((e) => e.ref === HEADER_ID) : row.endpoints
}

function rowCells(rig: Network, row: HookupRow): [string, string, string, string] {
  const instructed = instructedEndpoints(row)
  const connect = instructed.map((e) => named(rig, e)).join("; ")
  if (row.deferred) {
    const others = row.endpoints.filter((e) => !instructed.includes(e))
    return [
      row.net,
      connect,
      "Made last, after the drive procedure. The same net also reaches " +
        `${others.map((e) => named(rig, e)).join(", ")}; those are named here and not instructed, because ` +
        `${connect} is the external header point for it.`,
      "waits for the drive procedure",
    ]
  }
  const isRail = row.endpoints.some((e) => e.ref === HEADER_ID)
  return [
    row.net,
    connect,
    isRail
      ? "Source on the header; each block's own net named, with no pin inside a block chosen."
      : "Both ends are on the one net.",
    "",
  ]
}

/** Markdown in the bench packet's closed set: a bold paragraph and one pipe table. `rig` is the rig the rows came from. */
export function renderHookup(rows: readonly HookupRow[], rig: Network): string {
  const out = [
    "**Hookup**",
    "",
    "Each row is one net. It names the pins that are on it and states no order or topology: " +
      "daisy chain, star or rail is placement, and yours to choose at the bench.",
    "",
    HEADER_COLUMNS,
    "| --- | --- | --- | --- |",
  ]
  for (const row of rows) out.push(`| ${rowCells(rig, row).join(" | ")} |`)
  out.push("")
  return out.join("\n")
}
