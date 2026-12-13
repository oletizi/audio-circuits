/**
 * The h7 Seed stack's audio_out board, drawn (plan 2 Task 2): the zero-argument builder and the exports the page tools and
 * `make draw` read, for `boards/h7-seed-stack-audio-out/perfboard.json`. Everything is shared across the seven boards
 * (`./networks.ts`, `./designators.ts`, `./pin-numbers.ts`); this module fixes the board. PAGE_NOTES: no page carries a note.
 */
import type { Network } from "../../../lib/model/index.ts"
import type { DrawingPage } from "../../../tools/draught/drawing-pages.ts"
import { drawnBoardNetwork, drawnPages } from "./networks.ts"

export { STACK_DESIGNATORS as DESIGNATORS } from "./designators.ts"
export { STACK_PIN_NUMBERS as PIN_NUMBERS } from "./pin-numbers.ts"

/** No part of the stack draws from a project symbol library (decision 10). */
export const PROJECT_SYMBOL_LIBRARIES: readonly string[] = []

export const PAGE_NOTES: Readonly<Record<string, readonly string[]>> = {}

export function h7SeedStackAudioOut(): Network {
  return drawnBoardNetwork("audio_out")
}

export function drawingPages(): readonly DrawingPage[] {
  return drawnPages("audio_out")
}
