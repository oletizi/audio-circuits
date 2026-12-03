/**
 * Which board each part of `h7SeedPrototype()` is on (plan 2, Task 5): the main board and the two hung
 * footswitch boards, keyed by designator. Every model part is on exactly one board
 * (tests/circuits/h7-seed-prototype-boards.test.ts).
 *
 * A HUNG BOARD holds its footswitch and the header it hangs from, and nothing else: SW7 (`panel_sw_fsw1`,
 * the Omron B3F-1000) with J13 (`panel_j_fsw1_hung`), and SW8 with J15 likewise. Their mates on the main
 * board, J12 and J14, stay on the main board with the rest of the panel block. The ids are checked against
 * DESIGNATORS here, so a renumbering refuses rather than moving a different part onto a hung board.
 *
 * EVERYTHING ELSE IS ON THE MAIN BOARD, not-fitted parts and every alternative's options included, with
 * their full nets: the seed-default configuration leaves the codec path unfitted, and its footprints are
 * there so it can be fitted later (`../manifest.ts`).
 */
import { DESIGNATORS } from "../designators.ts"
import { compareRefs } from "../../../tools/pcb/model-board.ts"

export type BoardName = "main" | "fsw1" | "fsw2"

/** Model id -> designator, for each hung board's two parts. */
export const HUNG_BOARD_PARTS: Readonly<Record<"fsw1" | "fsw2", Readonly<Record<string, string>>>> = {
  fsw1: { panel_sw_fsw1: "SW7", panel_j_fsw1_hung: "J13" },
  fsw2: { panel_sw_fsw2: "SW8", panel_j_fsw2_hung: "J15" },
}

function hungRefs(board: "fsw1" | "fsw2"): readonly string[] {
  return Object.entries(HUNG_BOARD_PARTS[board]).map(([id, ref]) => {
    const actual = DESIGNATORS[id]
    if (actual !== ref) {
      throw new Error(
        `partition.ts puts ${id} on ${board} as ${ref}, but DESIGNATORS gives it ${actual ?? "no designator"}. ` +
          "Fix HUNG_BOARD_PARTS to the model's designator; it is not inferred, because a hung board holding the wrong part is a wrong board.",
      )
    }
    return ref
  }).sort(compareRefs)
}

const FSW1 = hungRefs("fsw1")
const FSW2 = hungRefs("fsw2")
const HUNG = new Set([...FSW1, ...FSW2])

export const BOARD_PARTITION: Readonly<Record<BoardName, readonly string[]>> = {
  main: Object.values(DESIGNATORS).filter((ref) => !HUNG.has(ref)).sort(compareRefs),
  fsw1: FSW1,
  fsw2: FSW2,
}
