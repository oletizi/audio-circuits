/**
 * The h7 Seed stack's io board, drawn (plan 2 Task 2): the zero-argument builder and the exports the page tools and
 * `make draw` read, for `boards/h7-seed-stack-io/perfboard.json`. Everything is shared across the seven boards
 * (`./networks.ts`, `./designators.ts`, `./pin-numbers.ts`); this module fixes the board. PAGE_NOTES: the io page carries the bench's USB notes, less the pin 11 line and with
 * the ESD line's jacks placed on the controls board (see PAGE_NOTES).
 */
import type { Network } from "../../../lib/model/index.ts"
import type { DrawingPage } from "../../../tools/draught/drawing-pages.ts"
import { PAGE_NOTES as BENCH_PAGE_NOTES } from "../../h7-seed-bench/board.ts"
import { benchNotes } from "./page-notes.ts"
import { drawnBoardNetwork, drawnPages } from "./networks.ts"

export { STACK_DESIGNATORS as DESIGNATORS } from "./designators.ts"
export { STACK_PIN_NUMBERS as PIN_NUMBERS } from "./pin-numbers.ts"

/** No part of the stack draws from a project symbol library (decision 10). */
export const PROJECT_SYMBOL_LIBRARIES: readonly string[] = []

/**
 * WHY THE STACK'S io NOTES DIFFER FROM THE BENCH'S (plan 2 controller ruling, Task 7 follow-up): on the bench the io block
 * shares a board with the Seed sockets and the panel jacks; on the stack it does not, and a note must not misstate where
 * things are. Two of the bench's four lines change, and the others are the bench's verbatim:
 * - The pin 11 line ("Contract pin 11 USB_EN_N drives nothing on this board: ... its Seed socket pad is the only thing on
 *   the net") is dropped: USB_EN_N is not a net of the stack's io board at all (it reaches only its Seed socket pad, on the
 *   seed board), and the seed board's page carries the line (`./seed.ts`, the bench's seed note).
 * - The ESD line's "this board's jacks" becomes "the stack's panel jacks, on the controls board" (decision 4 put them
 *   there); the rest of the line is the bench's.
 * Each change refuses if the bench's line it rests on is not found, rather than drawing the page without it.
 */
const PIN11_PREFIX = "Contract pin 11 USB_EN_N"
const BENCH_ESD_PHRASE = "is open for this board's jacks."
const STACK_ESD_PHRASE = "is open for the stack's panel jacks, on the controls board."

function stackIoNotes(bench: readonly string[]): readonly string[] {
  const pin11 = bench.filter((n) => n.startsWith(PIN11_PREFIX))
  const esd = bench.filter((n) => n.includes(BENCH_ESD_PHRASE))
  if (pin11.length !== 1 || esd.length !== 1) {
    throw new Error(
      `drawing/io.ts: the bench's io notes hold ${pin11.length} pin 11 line(s) and ${esd.length} line(s) ending "${BENCH_ESD_PHRASE}"; ` +
        "the stack's io notes are derived from exactly one of each (see PAGE_NOTES' comment), so this is refused rather than guessed",
    )
  }
  return bench.filter((n) => !n.startsWith(PIN11_PREFIX)).map((n) => n.replace(BENCH_ESD_PHRASE, STACK_ESD_PHRASE))
}

export const PAGE_NOTES: Readonly<Record<string, readonly string[]>> = { io: stackIoNotes(benchNotes(BENCH_PAGE_NOTES, "io")) }

export function h7SeedStackIo(): Network {
  return drawnBoardNetwork("io")
}

export function drawingPages(): readonly DrawingPage[] {
  return drawnPages("io")
}
