/**
 * The bring-up carrier's drawing: one page per `include()`d block (design change C3), as
 * `pedal-board.ts` draws the pedal. Everything in each page's intent - refs, symbols, values, pins,
 * the port nets - is derived from carrier-board.ts by tools/draught/drawing-pages.ts; the captions
 * are carrier-board.ts's `PAGE_GROUPS`.
 *
 * Until the loopback plan's Task 3 the carrier was one flat page drafted from a `drawingIntent()`
 * here. The committed page under `drafted/h7-platform/h7-carrier/` is that flat page; the plan's
 * Task 5 redraws the carrier as a hierarchical project from these pages.
 *
 * The intents name `h7-platform:TS3USB221RSER`, a project symbol (spec C4), so a draft of them must
 * pass `PROJECT_SYMBOL_LIBRARY` to `draftWithCopperhead`'s `projectSymbolLibraries`.
 */
import { drawingPagesFromNetwork, type DrawingPage } from "../../tools/draught/drawing-pages.ts"
import { DESIGNATORS, PAGE_GROUPS, PIN_NUMBERS, h7Carrier } from "./carrier-board.ts"

/** One page per block (design change C3). */
export function drawingPages(): readonly DrawingPage[] {
  return drawingPagesFromNetwork(h7Carrier(), DESIGNATORS, PIN_NUMBERS, PAGE_GROUPS)
}
