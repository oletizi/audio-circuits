/**
 * WHAT A BOARD MUST HOLD, read off the canonical model: for each designator a board carries, the part's
 * footprint (library and name, from the model's `withFootprints` assignment), every pad that footprint
 * file declares, and the net - or the deliberate NC - each numbered pad gets from the model's pins.
 *
 * `./board-model-check.ts` checks a board against it, and `./model-partition.ts` writes the committed
 * partition file from it, so the check and the file cannot disagree about what the model says. (It was also
 * the writer's derivation while boards were populated from the model; plan 2 Task 6d deleted that route.)
 *
 * A PIN'S PAD is its KiCad pin number (`pinNumberFor`, `lib/kicad/from-network.ts`): the drawn page's
 * symbol pin number, which is what KiCad matches to a footprint pad. Nothing else numbers a pin here.
 *
 * REFUSALS, each a disagreement between the model and a file that no board can repair, so none is
 * reported as a board finding:
 * - a ref no component carries, or one listed twice;
 * - a component with no footprint;
 * - a pin whose pad the footprint file does not have;
 * - two pins on one pad with different connections;
 * - a NUMBERED pad no pin reaches that the footprint's own `MECHANICAL_PADS` entry does not list
 *   (`lib/kicad/footprint-pads.ts`). An unnumbered pad needs no entry: it cannot carry a net.
 */
import path from "node:path"
import type { Component, Connection, Network } from "../../lib/model/types.ts"
import type { PinNumbers } from "../../lib/kicad/from-network.ts"
import { pinNumberFor } from "../../lib/kicad/from-network.ts"
import { footprintFilePath, footprintPads, mechanicalPads } from "../../lib/kicad/footprint-pads.ts"
import type { FootprintPad, MechanicalPadTable, ProjectFootprintLibraries } from "../../lib/kicad/footprint-pads.ts"
import { pinKey } from "../../lib/kicad/unit-pins.ts"
import { valueFor } from "../../lib/kicad/value-notation.ts"

/** What the model route needs beyond the network and its designators. Every field is the circuit's own. */
export interface ModelBoardContext {
  /** The circuit's kind-keyed pin numbers (`PIN_NUMBERS`), as its drawn pages use them. */
  readonly pinNumbers: PinNumbers
  /** Footprint libraries the circuit draws itself, nickname to `.pretty` directory. */
  readonly projectLibraries: ProjectFootprintLibraries
  /** The installed KiCad footprint root. */
  readonly footprintDir: string
  /** Per-footprint mechanical pads, by name (`MECHANICAL_PADS` in `lib/kicad/footprint-pads.ts`). */
  readonly mechanicalPads: MechanicalPadTable
  /**
   * Footprints the board carries that no model part is - a drilled mounting hole, a panel's mouse bites - by footprint
   * NAME (no library nickname), each with its reason. `./board-model-check.ts` exempts a board footprint from
   * `extraParts` only when its name is listed here AND it carries KiCad's `board_only` attribute.
   */
  readonly boardOnlyFootprints: Readonly<Record<string, string>>
}

export interface ModelPin {
  /** The pin's key as `everyPin` lists it: its name, or `<unit>/<pin>` on a multi-unit package. */
  readonly pin: string
  readonly pad: string
  readonly connection: Connection
}

export interface ModelPart {
  readonly ref: string
  readonly id: string
  /** `Library:Name`, as the model assigns it. */
  readonly fpid: string
  readonly value: string
  readonly libraryDir: string
  readonly footprintName: string
  /** Every pad of the footprint file, repeats kept. */
  readonly filePads: readonly FootprintPad[]
  readonly pins: readonly ModelPin[]
  /** Pad number -> the model's connection for it. */
  readonly padConnections: ReadonlyMap<string, Connection>
  /** Numbered pads excused by name as mechanical. */
  readonly mechanical: ReadonlySet<string>
}

/**
 * Designators in reading order: R2 before R10. Digit runs compare as numbers and everything else by code
 * unit - no locale, so the order (and `model-partition.json`'s bytes) cannot vary with the machine.
 */
export function compareRefs(a: string, b: string): number {
  const chunks = (s: string): string[] => s.match(/\d+|\D+/g) ?? []
  const x = chunks(a)
  const y = chunks(b)
  for (let i = 0; i < Math.min(x.length, y.length); i += 1) {
    const p = x[i] ?? ""
    const q = y[i] ?? ""
    if (p === q) continue
    const numeric = /^\d/.test(p) && /^\d/.test(q)
    if (numeric && Number(p) !== Number(q)) return Number(p) - Number(q)
    return p < q ? -1 : 1
  }
  if (x.length !== y.length) return x.length - y.length
  return a < b ? -1 : a > b ? 1 : 0
}

function componentsByRef(network: Network, designators: Readonly<Record<string, string>>): ReadonlyMap<string, Component> {
  const byRef = new Map<string, Component>()
  for (const component of network.components) {
    const ref = designators[component.id]
    if (ref === undefined) {
      throw new Error(`model component "${component.id}" has no designator. Add it to the circuit's DESIGNATORS; a part without one cannot be put on a board.`)
    }
    const previous = byRef.get(ref)
    if (previous !== undefined) {
      throw new Error(`components "${previous.id}" and "${component.id}" both map to designator "${ref}"; give each its own.`)
    }
    byRef.set(ref, component)
  }
  return byRef
}

function sameConnection(a: Connection, b: Connection): boolean {
  if (a.kind === "nc" || b.kind === "nc") return a.kind === b.kind
  return a.net === b.net
}

function modelPart(ref: string, component: Component, context: ModelBoardContext): ModelPart {
  const fpid = component.part?.footprint
  if (fpid === undefined) {
    throw new Error(`${ref} ("${component.id}") has no part.footprint. Assign it in the model (withFootprints or the part spec); nothing is placed without one.`)
  }
  const file = footprintFilePath(fpid, context.footprintDir, context.projectLibraries)
  const filePads = footprintPads(fpid, context.footprintDir, context.projectLibraries)
  const numbers = new Set(filePads.map((p) => p.number).filter((n) => n !== ""))
  const pins: ModelPin[] = []
  const padConnections = new Map<string, Connection>()
  const groups = [{ unit: undefined, pins: component.pins }, ...component.units.map((unit) => ({ unit, pins: unit.pins }))]
  for (const group of groups) {
    for (const [name, connection] of Object.entries(group.pins)) {
      const pin = pinKey(component, group.unit, name)
      const pad = pinNumberFor(component, pin, context.pinNumbers)
      if (!numbers.has(pad)) {
        throw new Error(
          `${ref} ("${component.id}") pin "${pin}" is numbered "${pad}", and its footprint ${fpid} has no pad "${pad}" ` +
            `(it has: ${[...numbers].sort(compareRefs).join(", ")}). The model's pin numbers and the footprint disagree; fix whichever is wrong.`,
        )
      }
      const previous = padConnections.get(pad)
      if (previous !== undefined && !sameConnection(previous, connection)) {
        throw new Error(`${ref} ("${component.id}") puts two pins with different connections on pad "${pad}"; one pad carries one net.`)
      }
      padConnections.set(pad, connection)
      pins.push({ pin, pad, connection })
    }
  }
  const mechanical = mechanicalPads(fpid, context.mechanicalPads)
  for (const listed of mechanical) {
    if (!numbers.has(listed)) {
      throw new Error(`MECHANICAL_PADS lists pad "${listed}" for ${fpid}, which has no such pad; remove the stale entry.`)
    }
    if (padConnections.has(listed)) {
      throw new Error(`MECHANICAL_PADS lists pad "${listed}" for ${fpid}, but ${ref}'s model puts a pin on it; a lead is not a mechanical pad.`)
    }
  }
  const unreached = [...numbers].filter((n) => !padConnections.has(n) && !mechanical.has(n))
  if (unreached.length > 0) {
    throw new Error(
      `${ref} ("${component.id}"): footprint ${fpid} has numbered pad(s) ${unreached.join(", ")} that no model pin reaches. ` +
        "Either the model is missing a pin (declare it, NC if it is unconnected) or the pad is mechanical - then list it " +
        "by name in that footprint's MECHANICAL_PADS entry (lib/kicad/footprint-pads.ts). It is not excused by default, " +
        "because a pad excused by a rule is a lead nobody checked.",
    )
  }
  return {
    ref,
    id: component.id,
    fpid,
    value: valueFor(component),
    libraryDir: path.dirname(file),
    footprintName: path.basename(file, ".kicad_mod"),
    filePads,
    pins,
    padConnections,
    mechanical,
  }
}

/** The model's parts for `refs`, in reading order. */
export function modelParts(
  network: Network,
  designators: Readonly<Record<string, string>>,
  refs: readonly string[],
  context: ModelBoardContext,
): readonly ModelPart[] {
  const byRef = componentsByRef(network, designators)
  const seen = new Set<string>()
  for (const ref of refs) {
    if (seen.has(ref)) throw new Error(`ref "${ref}" is listed twice for one board; a part is on a board once.`)
    seen.add(ref)
    if (!byRef.has(ref)) throw new Error(`ref "${ref}" names no model component; check the board's partition against DESIGNATORS.`)
  }
  return [...refs].sort(compareRefs).map((ref) => {
    const component = byRef.get(ref)
    if (component === undefined) throw new Error(`ref "${ref}" names no model component.`)
    return modelPart(ref, component, context)
  })
}
