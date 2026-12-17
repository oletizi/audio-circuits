/**
 * Reference designators for the h7 Seed stack's seven boards (plan 2 decision 5): one numbering across the whole stack, so
 * a part keeps its designator on every page it appears on.
 *
 * - Every part the bench keeps on its board takes the bench's designator (`circuits/h7-seed-bench/designators.ts`). The
 *   bench's junctions are not on the stack, so their designators (J22-J37) are not carried.
 * - The panel parts the bench moved off its board (its off-board items, both fits of each control position) take back the
 *   box version's designators (`circuits/h7-seed-prototype/designators.ts`): the bench retired those numbers for its own
 *   board only. They are read from the box version's map, not retyped.
 * - Every board's bus header is J38 (the 2 x 15 audio part) and J39 (the 2 x 31 digital part), G360's split by function.
 *
 * Refuses an off-board part the box version does not designate, or one the bench already designates: either would be a
 * part numbered by guess.
 */
import { DESIGNATORS as BENCH_DESIGNATORS } from "../../h7-seed-bench/designators.ts"
import { JUNCTIONS, junctionBoardId } from "../../h7-seed-bench/junctions.ts"
import { OFF_BOARD } from "../../h7-seed-bench/off-board.ts"
import { DESIGNATORS as BOX_DESIGNATORS } from "../../h7-seed-prototype/designators.ts"
import { headerIds } from "../boards.ts"
import { STACK_BOARDS } from "../ownership.ts"

/** The header parts' designators, in `BUS_HEADER_PARTS` order. */
const HEADER_DESIGNATORS: readonly string[] = ["J38", "J39"]

function movedPartDesignators(): Record<string, string> {
  const ids = [...new Set(OFF_BOARD.flatMap((item) => Object.values(item.fits).map((f) => f.component.id)))]
  return Object.fromEntries(ids.map((id) => {
    const box = BOX_DESIGNATORS[id]
    if (box === undefined || BENCH_DESIGNATORS[id] !== undefined) {
      throw new Error(
        `drawing/designators.ts: the moved panel part "${id}" ${box === undefined ? "has no designator in the box version's map" : "already has a bench designator"}. ` +
          "Decision 5 gives a moved part the box version's number; not defaulted, because a guessed designator names a part no page or board knows by it",
      )
    }
    return [id, box]
  }))
}

function headerDesignators(): Record<string, string> {
  return Object.fromEntries(STACK_BOARDS.flatMap((board) => headerIds(board).map((id, i) => {
    const ref = HEADER_DESIGNATORS[i]
    if (ref === undefined) throw new Error(`drawing/designators.ts: header part ${i + 1} has no entry in HEADER_DESIGNATORS`)
    return [id, ref]
  })))
}

const JUNCTION_IDS: ReadonlySet<string> = new Set(JUNCTIONS.map(junctionBoardId))

export const STACK_DESIGNATORS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.entries(BENCH_DESIGNATORS).filter(([id]) => !JUNCTION_IDS.has(id))),
  ...movedPartDesignators(),
  ...headerDesignators(),
}
