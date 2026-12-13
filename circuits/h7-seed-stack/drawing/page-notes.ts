/**
 * The stack's page notes (plan 2 Task 2): the lines a page's repair pass writes on it, as the bench's `PAGE_NOTES`
 * (circuits/h7-seed-bench/board.ts) are. The seed and io pages carry the bench's own lines; controls' panel page carries the
 * one-fit note, worded as the h7 pedal's controls pages word it
 * (drafted/h7-platform/h7-pedal/repair/tools/controls_page.py, `note`), because it draws both fits of each position as they
 * do (decision 3).
 */

/** The bench's lines for `block`; refuses a block the bench gives none, rather than drawing a page without its note. */
export function benchNotes(notes: Readonly<Record<string, readonly string[]>>, block: string): readonly string[] {
  const lines = notes[block]
  if (lines === undefined || lines.length === 0) {
    throw new Error(`drawing/page-notes.ts: the bench's PAGE_NOTES has no lines for "${block}", which the stack's ${block} page carries; restore them in circuits/h7-seed-bench/board.ts`)
  }
  return lines
}

export const CONTROLS_PAGE_NOTE: readonly string[] = [
  "Each control position is fitted per effect with a pot or a button: exactly one fit is placed per position.",
  "Both fits are drawn (plan 2 decision 3; CR-PEDAL-POPULATION, variant positions; CR-PEDAL-CONTROL-NODE).",
]
