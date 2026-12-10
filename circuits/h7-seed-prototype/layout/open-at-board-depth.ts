/**
 * THE THREE OWNER QUESTIONS THE BOARD'S NEW DEPTH OPENED (CR-SEED-BOARD-DEPTH in docs/h7-seed-prototype/decisions.md).
 *
 * The PTV09A-6 pots the owner adopted (docs/known-gaps.md G329-G331) put the main board's top face 8.4 below the panel's
 * inner face instead of 10.7 (`./box.ts`). Three figures that were settled at 10.7 are not settled at 8.4, and each is
 * the owner's to settle, not this repository's to default (the small-pot impact survey, section 2, measured each):
 *
 * - `hungStack`: the hung footswitch boards' standoff and shim stack, the rest gap it gives, and the standoff screw
 *   heads under build B's collar;
 * - `buttonStem`: the TC-6610 push-button's stem length, which sets how far it stands proud of the panel;
 * - `leds`: the 5 mm LEDs D8 and D9, which stand 9.85 on the top face, above the 7.4 the panel now leaves.
 *
 * Code that needs one of these figures calls `refuseOpen`, which throws with the question; the height check states
 * one as an `open` figure, which refuses its verdict. Nothing here is a figure.
 */

export type OpenAtBoardDepth = "hungStack" | "buttonStem" | "leds"

const WHERE = "docs/h7-seed-prototype/decisions.md CR-SEED-BOARD-DEPTH; the small-pot impact survey, section 2"

export const OPEN_AT_BOARD_DEPTH: Readonly<Record<OpenAtBoardDepth, string>> = {
  hungStack:
    `OPEN OWNER QUESTION, the hung footswitch boards at board depth 8.4 (${WHERE}, "Hung footswitch boards"): the standoff and shim stack ` +
    "(CR-SEED-HUNG-STANDOFF's 6.0 standoff and one shim were chosen for 10.7), the rest gap it gives (-0.80 / -0.89 for build B at 8.4, " +
    "outside the window) and the standoff screw heads under build B's collar (2.40 against an allowance of 0.31) are not settled. " +
    "Not defaulted, because a guessed stack puts the hung boards and the switch at a height nobody chose",
  buttonStem:
    `OPEN OWNER QUESTION, the push-button stem at board depth 8.4 (${WHERE}, "TC-6610 stem length"): the TC-6610-17-100G stands 6.35 ` +
    "proud of the panel at 8.4 (4.05 at 10.7, FIG-BUTTON-FIT); whether that, the TC-6610-13-260G's 2.35, or another stem is acceptable " +
    "is the owner's call. Not defaulted, because a button that passes the panel is not thereby a button that fits",
  leds:
    `OPEN OWNER QUESTION, the LEDs at board depth 8.4 (${WHERE}, "Top-face parts above 8.4 - 1"): D8 and D9 (WP7113ID on LED_D5.0mm) ` +
    "stand 9.85 on the top face, above the 7.4 left under the panel's inner face net of the 1 mm tolerance; their mounting (spacer, " +
    "panel hole, G-L1) is not settled. Not defaulted, because a seated LED here meets the panel",
}

/** Throws the open question by name; `what` says which computation needed it. */
export function refuseOpen(question: OpenAtBoardDepth, what: string): never {
  throw new Error(`${what}: ${OPEN_AT_BOARD_DEPTH[question]}`)
}
