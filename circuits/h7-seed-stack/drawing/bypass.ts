/**
 * The h7 Seed stack's bypass board, drawn (plan 2 Task 2): the zero-argument builder and the exports the page tools and
 * `make draw` read, for `boards/h7-seed-stack-bypass/perfboard.json`. Everything is shared across the seven boards
 * (`./networks.ts`, `./designators.ts`, `./pin-numbers.ts`); this module fixes the board. PAGE_NOTES: no page carries a note.
 */
import type { Network } from "../../../lib/model/index.ts"
import type { DrawingPage } from "../../../tools/draught/drawing-pages.ts"
import { drawnBoardNetwork, drawnPages } from "./networks.ts"
import { PROJECT_SYMBOL_LIBRARY } from "../../h7-platform/parts.ts"

export { STACK_DESIGNATORS as DESIGNATORS } from "./designators.ts"
export { STACK_PIN_NUMBERS as PIN_NUMBERS } from "./pin-numbers.ts"

/**
 * The bypass relay's symbol is KiCad 10.0.5's `Relay:G6K-2`, held in the h7-platform project library as
 * `h7-platform:G6K-2` (G351; circuits/h7-seed-bench/parts.ts RELAY_DPDT), so this is the one stack board that draws from
 * a project symbol library; decision 10 holds for the others.
 */
export const PROJECT_SYMBOL_LIBRARIES: readonly string[] = [PROJECT_SYMBOL_LIBRARY]

export const PAGE_NOTES: Readonly<Record<string, readonly string[]>> = {}

export function h7SeedStackBypass(): Network {
  return drawnBoardNetwork("bypass")
}

export function drawingPages(): readonly DrawingPage[] {
  return drawnPages("bypass")
}
