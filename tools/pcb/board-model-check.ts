/**
 * A BOARD AGAINST THE MODEL, pad by pad. This replaces KiCad's schematic parity for a board written from
 * the model (`./update-from-model.ts`), which parity cannot check: the drawn pages are one schematic for
 * the whole circuit, and a board may hold only part of it.
 *
 * For every ref the board should hold - fitted, not fitted and alternative alike, since nothing here
 * knows or asks which - it reports:
 * - `missingParts` / `extraParts`: a ref absent, or a footprint whose ref the board should not hold
 *   (a second footprint with one ref is extra too);
 * - `footprintMismatches`: the footprint's `Library:Name` is not the model's assignment;
 * - `missingPads` / `extraPads`: a TWO-WAY pad inventory against the model's footprint file on disk,
 *   counted per pad, so a number repeated on two pads must appear twice;
 * - `padNetMismatches`: a numbered pad whose net is not the model's - every pad of a repeated number
 *   is compared, not only the first;
 * - `ncConnected`: a pad the model leaves NC that carries a net. Its pad must be present and on none.
 * - `exemptPadsNetted`: an UNNUMBERED pad, or a mechanical pad its footprint's entry excuses, that carries
 *   a net. Excused from needing a model pin is not excused from copper: no model pin puts a net there, so
 *   one there came from somewhere else (review M3, plan 2 Task 5 fix round 1).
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
  readonly pads: readonly BoardPadReading[]
}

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

function comparePads(part: ModelPart, footprint: BoardFootprint, result: ModelCheck): void {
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
      if (pad.net !== "") result.ncConnected.push({ ref: part.ref, pad: pad.number, net: pad.net })
    } else if (pad.net !== connection.net) {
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
  const onBoard = new Map<string, BoardFootprint>()
  for (const footprint of readBoardFootprints(boardPath)) {
    if (onBoard.has(footprint.ref) || !refs.includes(footprint.ref)) result.extraParts.push(footprint.ref)
    else onBoard.set(footprint.ref, footprint)
  }
  for (const part of parts) {
    const footprint = onBoard.get(part.ref)
    if (footprint === undefined) {
      result.missingParts.push(part.ref)
      continue
    }
    if (footprint.fpid !== part.fpid) result.footprintMismatches.push({ ref: part.ref, board: footprint.fpid, model: part.fpid })
    comparePads(part, footprint, result)
  }
  result.extraParts.sort(compareRefs)
  return result
}
