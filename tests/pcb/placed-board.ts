/**
 * THE AGENT-PRODUCED pt2399-core BOARD, AS A COMMITTED FIXTURE, for the tests
 * whose subject is what this repository's tooling produces.
 *
 * `circuits/pt2399-core/pt2399-core.kicad_pcb` is the OWNER'S file: he adopted
 * the routed candidate on 2026-11-17 to hand-edit it in KiCad. A test that reads
 * it for a byte-level or zone-level property is reading a file a person edits
 * and KiCad reformats on every save, so it will go red on an edit that broke
 * nothing. `../fixtures/pcb/pt2399-core-placed/NOTES.txt` records the eight
 * tests that did exactly that, and what each was really asking about.
 *
 * THE DIVIDING LINE, and it is worth stating because it decides which path a new
 * test should take rather than leaving it to whichever was copied last:
 *
 *   - A test of the TOOLING - "does the placer reproduce the settled geometry",
 *     "does the pour reader measure an unbroken plane correctly" - takes its
 *     subject from HERE. Its input must be fixed, or the test is about whatever
 *     the board happens to be today.
 *
 *   - A test of the DELIVERABLE - "does the board we are sending out meet the
 *     fab standard", "does it still match its schematic", "does it still satisfy
 *     the owner's 2 mm spacing" - takes the LIVE board, and must keep taking it.
 *     Those are the ones that have to fail when a hand edit breaks a rule. They
 *     are the make targets in `make/pcb.mk` plus
 *     `tests/pcb/silkscreen-widths.test.ts`.
 *
 * NOTHING HERE ASSERTS ANYTHING, and the reader opens the file on every call
 * rather than caching it at import time - the same contract
 * `./settled-board.ts` states, and for the same reason.
 * `./placed-board-fixture.test.ts` is what holds the fixture to its provenance.
 */
import fs from "node:fs"
import path from "node:path"

export const PLACED_BOARD = path.resolve(
  import.meta.dir,
  "../fixtures/pcb/pt2399-core-placed/pt2399-core.kicad_pcb",
)

export const placedBoardText = (): string => fs.readFileSync(PLACED_BOARD, "utf8")

/**
 * The fixture COPIED INTO `dir` with the project file, library table and
 * mounting-hole footprint beside it, and the staged board's path returned.
 *
 * WHY STAGING IS NEEDED AT ALL: the fixture directory holds the board and its
 * `NOTES.txt` and nothing else, but `kicad-cli` and the pinned engine's grader
 * both read a board's netclasses out of the `.kicad_pro` NEXT TO IT, and KiCad
 * resolves footprints through `fp-lib-table`. Without those a grader run reports
 * default clearances rather than this board's, which is the quiet kind of wrong:
 * it still prints a verdict.
 *
 * The project file and the library come from `circuits/` because they are not
 * what any test using this is asking about - they are what makes the board
 * loadable - and because a second copy of them would be a second thing to keep
 * in step. The board is the fixture; its settings are the circuit's.
 */
export function stagePlacedBoard(dir: string): string {
  const circuit = path.resolve(import.meta.dir, "../../circuits/pt2399-core")
  const board = path.join(dir, "placed.kicad_pcb")
  fs.copyFileSync(PLACED_BOARD, board)
  for (const file of ["pt2399-core.kicad_pro", "fp-lib-table"]) {
    fs.copyFileSync(path.join(circuit, file), path.join(dir, file.replace("pt2399-core", "placed")))
  }
  const library = path.join(dir, "pt2399-core.pretty")
  fs.mkdirSync(library, { recursive: true })
  for (const module of fs.readdirSync(path.join(circuit, "pt2399-core.pretty"))) {
    fs.copyFileSync(path.join(circuit, "pt2399-core.pretty", module), path.join(library, module))
  }
  return board
}
