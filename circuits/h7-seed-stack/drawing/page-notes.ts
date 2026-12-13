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

/** The six control positions' ports, POS1-POS6, in order. */
export const CONTROL_POSITIONS: readonly number[] = [1, 2, 3, 4, 5, 6]

/**
 * The one-fit note's lines, worded as the h7 pedal's controls pages word theirs (`controls_page.py`'s `note`: two lines,
 * then one per position naming its parts by this board's designators). Each position's parts are the stack's panel
 * block's (`panel_rv_pos<n>`, `panel_sw_btn<n>`, `panel_r_pu<n>`, `panel_r_btn<n>`, `panel_r_pos<n>`, `panel_c_pos<n>`),
 * named through `designators` (`STACK_DESIGNATORS`); a missing designator refuses, since a note naming a guessed part
 * misdirects the builder. The pull-up is the button fit's, as on the pedal: on the bench a position's button option fits
 * `panel_r_pu<n>` (circuits/h7-seed-bench/manifest.ts, CONTROL_FIT_COMBINATIONS' comment).
 *
 * The pedal's second line ends "open row CONTROL-POSITION-VARIANTS": that row is about the h7 pedal board's overlapping
 * pot and button footprints and its KiCad design-variant export (docs/h7-platform/open-items.md, "h7-pedal control
 * positions"), not this board's, so the stack's line names the two rulings alone. No plan-internal reference is on the
 * page (plan 2 Task 2 review).
 */
export function controlsPageNote(designators: Readonly<Record<string, string>>): readonly string[] {
  const ref = (id: string): string => {
    const d = designators[id]
    if (d === undefined) throw new Error(`drawing/page-notes.ts: the panel part "${id}" has no designator, so the one-fit note cannot name it; give it one in drawing/designators.ts`)
    return d
  }
  return [
    "Each control position is fitted per effect with a pot or a button: exactly one fit is placed per position.",
    "Both fits are drawn (CR-PEDAL-POPULATION, variant positions; CR-PEDAL-CONTROL-NODE).",
    ...CONTROL_POSITIONS.map((n) =>
      `- POS${n}: pot fit ${ref(`panel_rv_pos${n}`)}; button fit ${ref(`panel_sw_btn${n}`)} with its pull-up ${ref(`panel_r_pu${n}`)}; ` +
      `always fitted ${ref(`panel_r_btn${n}`)}, ${ref(`panel_r_pos${n}`)}, ${ref(`panel_c_pos${n}`)}.`),
  ]
}
