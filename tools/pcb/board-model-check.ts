/**
 * A BOARD AGAINST THE MODEL, pad by pad: the second, independent check on a board KiCad's schematic parity also
 * checks (plan 2 Task 6d). Parity compares the board with the drawn pages; this compares it with the canonical model
 * the pages were drawn from, so a fault the pages and the board share is caught here and nowhere else.
 *
 * For every ref the board should hold - fitted, not fitted and alternative alike, since nothing here
 * knows or asks which - it reports:
 * - `missingParts` / `extraParts`: a ref absent, or a footprint whose ref the board should not hold
 *   (a second footprint with one ref is extra too). A footprint NAMED in the context's `boardOnlyFootprints`
 *   and carrying KiCad's `board_only` attribute (a drilled hole, a mouse bite) is board hardware, not a part,
 *   and is not extra;
 * - `footprintMismatches`: the footprint's `Library:Name` is not the model's assignment;
 * - `missingPads` / `extraPads`: a TWO-WAY pad inventory against the model's footprint file on disk,
 *   counted per pad, so a number repeated on two pads must appear twice;
 * - `padNetMismatches`: a numbered pad that breaks the model's CONNECTIVITY - every pad of a repeated number
 *   is compared, not only the first;
 * - `ncConnected`: a pad the model leaves NC that carries a net, other than KiCad's own name for an
 *   unconnected pin (`unconnected-(...)`) carried by that pad alone, which is how the schematic's netlist
 *   writes an NC pin and how KiCad's board updater nets it;
 * - `exemptPadsNetted`: an UNNUMBERED pad, or a mechanical pad its footprint's entry excuses, that carries
 *   a net. Excused from needing a model pin is not excused from copper: no model pin puts a net there, so
 *   one there came from somewhere else (review M3, plan 2 Task 5 fix round 1).
 *
 * NETS ARE COMPARED BY CONNECTIVITY, NOT BY NAME. A board populated from the schematic carries the schematic's
 * net names (`/GND`, `Net-(U1-OUT)`), which are not the model's; matching the NAMES is KiCad parity's job. Here each
 * model net is paired with the board net most of its pads carry (`netCorrespondence`), one to one, and a pad off
 * its net's pair is a mismatch - which catches a split, a merge and a pad on the wrong net, and is blind only to a
 * consistent renaming, which is not a connectivity fault.
 *
 * A pad is excused from the net comparison only when it is UNNUMBERED (KiCad's empty number, as on an
 * NPTH hole) or listed by name in its footprint's `MECHANICAL_PADS` entry; `./model-board.ts` refuses any
 * other numbered pad no model pin reaches, before a board is read at all.
 *
 * Read off the bytes on disk with `lib/kicad/sexpr.ts`. KiCad 10 writes a pad's net as `(net "<name>")`,
 * name only; a pad on no net has no `(net ...)` child (see `./board-survey.ts`).
 */
import fs from "node:fs"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import type { SNode } from "../../lib/kicad/sexpr.ts"
import type { Network } from "../../lib/model/types.ts"
import { compareRefs, modelParts } from "./model-board.ts"
import type { ModelBoardContext, ModelPart } from "./model-board.ts"

export interface ModelCheck {
  missingParts: string[]
  extraParts: string[]
  footprintMismatches: { ref: string; board: string; model: string }[]
  missingPads: { ref: string; pad: string }[]
  extraPads: { ref: string; pad: string }[]
  padNetMismatches: { ref: string; pad: string; board: string; model: string }[]
  ncConnected: { ref: string; pad: string; net: string }[]
  /** An unnumbered or excused mechanical pad on a net; `pad` is "" for an unnumbered one. */
  exemptPadsNetted: { ref: string; pad: string; net: string }[]
}

export interface BoardPadReading {
  readonly number: string
  /** The pad's net name; empty when it is on none. */
  readonly net: string
}

export interface BoardFootprint {
  readonly ref: string
  readonly fpid: string
  /** KiCad's "Not in schematic" attribute. */
  readonly boardOnly: boolean
  readonly pads: readonly BoardPadReading[]
}

/** KiCad's name for the net of a pin the schematic leaves unconnected: `unconnected-(<ref>-<pin>...)`. */
const UNCONNECTED_NET = /^unconnected-\(/

function referenceOf(footprint: SNode): string {
  const property = children(footprint, "property").find((p) => p.atoms[0] === "Reference")
  const ref = property?.atoms[1]
  if (ref === undefined) {
    throw new Error(`a footprint (${footprint.atoms[0] ?? "unnamed"}) on the board has no Reference property, so it cannot be matched to the model.`)
  }
  return ref
}

/** Every footprint on the board with its ref, its `Library:Name` and its pads, read off the file. */
export function readBoardFootprints(boardPath: string): readonly BoardFootprint[] {
  const board = parseSexpr(fs.readFileSync(boardPath, "utf8"))
  return children(board, "footprint").map((footprint) => ({
    ref: referenceOf(footprint),
    fpid: footprint.atoms[0] ?? "",
    boardOnly: (child(footprint, "attr")?.atoms ?? []).includes("board_only"),
    pads: children(footprint, "pad").map((pad) => ({
      number: pad.atoms[0] ?? "",
      net: child(pad, "net")?.atoms[0] ?? "",
    })),
  }))
}

function tally(numbers: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const n of numbers) counts.set(n, (counts.get(n) ?? 0) + 1)
  return counts
}

/**
 * Each model net paired with one board net: the board net most of its numbered pads carry (ties to the name that
 * sorts first), and no board net paired twice - when two model nets would take the same board net, the one with more
 * pads on it keeps it (ties to the model name that sorts first) and the other is paired with nothing, so every one of
 * its pads is reported. A model net none of whose pads carries a net is paired with nothing.
 */
export function netCorrespondence(parts: readonly ModelPart[], footprints: readonly BoardFootprint[]): ReadonlyMap<string, string> {
  const byRef = new Map(footprints.map((f) => [f.ref, f]))
  const votes = new Map<string, Map<string, number>>()
  for (const part of parts) {
    const footprint = byRef.get(part.ref)
    if (footprint === undefined) continue
    for (const pad of footprint.pads) {
      const connection = part.padConnections.get(pad.number)
      if (connection === undefined || connection.kind === "nc" || pad.net === "") continue
      const tally = votes.get(connection.net) ?? new Map<string, number>()
      tally.set(pad.net, (tally.get(pad.net) ?? 0) + 1)
      votes.set(connection.net, tally)
    }
  }
  const best = [...votes.entries()].map(([model, tally]) => {
    const top = [...tally.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]
    if (top === undefined) throw new Error(`netCorrespondence: model net ${model} has a tally with no entry, which it is only created with`)
    return { model, board: top[0], count: top[1] }
  }).sort((a, b) => b.count - a.count || (a.model < b.model ? -1 : 1))
  const taken = new Set<string>()
  const out = new Map<string, string>()
  for (const { model, board } of best) {
    if (taken.has(board)) continue
    taken.add(board)
    out.set(model, board)
  }
  return out
}

function comparePads(
  part: ModelPart,
  footprint: BoardFootprint,
  pairs: ReadonlyMap<string, string>,
  netSizes: ReadonlyMap<string, number>,
  result: ModelCheck,
): void {
  const expected = tally(part.filePads.map((p) => p.number))
  const actual = tally(footprint.pads.map((p) => p.number))
  for (const [pad, want] of expected) {
    for (let i = actual.get(pad) ?? 0; i < want; i += 1) result.missingPads.push({ ref: part.ref, pad })
  }
  for (const [pad, have] of actual) {
    for (let i = expected.get(pad) ?? 0; i < have; i += 1) result.extraPads.push({ ref: part.ref, pad })
  }
  for (const pad of footprint.pads) {
    if (pad.number === "" || part.mechanical.has(pad.number)) {
      if (pad.net !== "") result.exemptPadsNetted.push({ ref: part.ref, pad: pad.number, net: pad.net })
      continue
    }
    const connection = part.padConnections.get(pad.number)
    // A numbered pad the model does not reach is not in the footprint file; extraPads has it already.
    if (connection === undefined) continue
    if (connection.kind === "nc") {
      const keptApart = UNCONNECTED_NET.test(pad.net) && netSizes.get(pad.net) === 1
      if (pad.net !== "" && !keptApart) result.ncConnected.push({ ref: part.ref, pad: pad.number, net: pad.net })
    } else if (pad.net === "" || pad.net !== pairs.get(connection.net)) {
      result.padNetMismatches.push({ ref: part.ref, pad: pad.number, board: pad.net, model: connection.net })
    }
  }
}

export function boardAgainstModel(
  boardPath: string,
  network: Network,
  designators: Readonly<Record<string, string>>,
  refs: readonly string[],
  context: ModelBoardContext,
): ModelCheck {
  const parts = modelParts(network, designators, refs, context)
  const result: ModelCheck = {
    missingParts: [],
    extraParts: [],
    footprintMismatches: [],
    missingPads: [],
    extraPads: [],
    padNetMismatches: [],
    ncConnected: [],
    exemptPadsNetted: [],
  }
  const footprints = readBoardFootprints(boardPath)
  const onBoard = new Map<string, BoardFootprint>()
  for (const footprint of footprints) {
    const name = footprint.fpid.slice(footprint.fpid.indexOf(":") + 1)
    if (footprint.boardOnly && context.boardOnlyFootprints[name] !== undefined && !refs.includes(footprint.ref)) continue
    if (onBoard.has(footprint.ref) || !refs.includes(footprint.ref)) result.extraParts.push(footprint.ref)
    else onBoard.set(footprint.ref, footprint)
  }
  const pairs = netCorrespondence(parts, [...onBoard.values()])
  const netSizes = tally(footprints.flatMap((f) => f.pads.map((p) => p.net)).filter((n) => n !== ""))
  for (const part of parts) {
    const footprint = onBoard.get(part.ref)
    if (footprint === undefined) {
      result.missingParts.push(part.ref)
      continue
    }
    if (footprint.fpid !== part.fpid) result.footprintMismatches.push({ ref: part.ref, board: footprint.fpid, model: part.fpid })
    comparePads(part, footprint, pairs, netSizes, result)
  }
  result.extraParts.sort(compareRefs)
  return result
}
