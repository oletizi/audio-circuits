/**
 * The h7 Seed prototype's height-check data beyond the part heights (plan 2 Tasks 9 and 9b), as
 * tools/pcb/height-rules.ts reads it from `heights` in `./layout-data.ts`. Nothing here is a new figure: each is an export
 * of the module that owns it, or a transcription from the ruling or document its `source` names.
 *
 * - `potBodies`: the PTV09A-6's body, which sits on the board (its rear plane on the top face, Bourns PTV09 REV. 01/25
 *   DS p. 3), so nothing fits under it: any part or lead tail inside its plan is a collision (CR-SEED-POT-PTV09). Plan:
 *   the footprint's F.Fab body rectangle, 10.0 x 12.0 (DS p. 3 front view), read from the footprint file.
 * - `throughPanel` (controller ruling R43, each on its cited source): the pots, whose body's front face seats on the
 *   top panel (CR-SEED-BOARD-DEPTH), and the buttons, which pass it (EC-BUTTON) - but whose fit at this depth is the
 *   owner's open question (`OPEN_AT_BOARD_DEPTH.buttonStem`), so the check reports them open. The LEDs are NOT here:
 *   no source in the repository puts them through or onto the panel (G-L1). Their fit at this depth is the owner's
 *   open question, carried in `openFits` (`OPEN_AT_BOARD_DEPTH.leds`) so their `exceeds` finding names it.
 * - `referenceFit` (R43): the five 1/4 in jacks of layout B by reference, the only parts FIG-JACKS-OVER-LIP lets rest
 *   on the owner's reference fit, and only over the lip band; any other NMJ6, or these anywhere else, is judged net.
 * - `bodyBlocks` (review M4): the NMJ6HCD2 as its two blocks, so a lead over it is judged in z.
 * - `hungBoards` (R42): each footswitch board's panel outline and its panel translation. Its z is OPEN at this board
 *   depth (`OPEN_AT_BOARD_DEPTH.hungStack`): the stack CR-SEED-HUNG-STANDOFF chose was for 10.7.
 * - `seed`: the Seed's body volume (`seedVolumes`, `./clearances.ts`) and its bottom-side parts' reach (`SEED`).
 * - `leadOverBodyExemptions`: G322 with the owner's words, applied by the footprint names it binds (R38), only where
 *   its condition holds, which the check tests against `bodyBlocks`. G319 ("the pots are suspended above the board")
 *   lost its premise with the RV16AF-41 and is gone (CR-SEED-POT-PTV09).
 */
import path from "node:path"
import { LAYOUT_B_ANCHORS } from "./anchors.ts"
import { BOX } from "./box.ts"
import { NMJ6_REAR_TAB } from "./clearances.ts"
import { readFootprintGeometry } from "./footprint-geometry.ts"
import { OPEN_AT_BOARD_DEPTH } from "./open-at-board-depth.ts"
import { HUNG_BOARD_TRANSFORM, HUNG_BOARDS, HUNG_PANEL_OUTLINE } from "./panel.ts"
import { SEED } from "./seed.ts"
import { H7_SEED_PROTOTYPE_LIBRARY } from "../footprint-library.ts"

const POT_NAME = "Potentiometer_Bourns_PTV09A-6_Single_Vertical"
const POT = `h7_seed_prototype:${POT_NAME}`
/** The PTV09A-6's F.Fab drawing: the body rectangle and, inside it, the bushing and boss circles. Its bounds are the body. */
const POT_BODY_PLAN = readFootprintGeometry(path.join(H7_SEED_PROTOTYPE_LIBRARY, `${POT_NAME}.kicad_mod`)).fabBounds
const NMJ6 = "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal"
const MC = "docs/h7-platform/mechanical-and-controls.md"

/** The NMJ6's front face and axis in its footprint (anchors.ts JACK_FP: F.Fab front face x 16.70, line 339; axis y 8.115). */
const JACK_FRONT_X = 16.7
const JACK_AXIS_Y = 8.115
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4

/** The five 1/4 in jacks of layout B (MC:273-274; `LAYOUT_B_ANCHORS`, ./anchors.ts): J6, J7, J16 on the left wall, J4, J5 on the right. */
const REFERENCE_FIT_JACKS: readonly string[] = LAYOUT_B_ANCHORS.filter((a) => ["J4", "J5", "J6", "J7", "J16"].includes(a.ref)).map((a) => a.ref)
if (REFERENCE_FIT_JACKS.length !== 5) throw new Error(`height-check-data.ts: layout B's anchors carry ${REFERENCE_FIT_JACKS.length} of the five 1/4 in jacks J4, J5, J6, J7, J16; FIG-JACKS-OVER-LIP names five`)

export const HEIGHT_CHECK_DATA = {
  potBodies: [{
    footprint: POT, plan: POT_BODY_PLAN, zBottom: 0,
    source: `CR-SEED-POT-PTV09: the PTV09A-6's rear plane sits on the board (Bourns PTV09 REV. 01/25 DS p. 3, side view), so its body leaves no room under it; plan the footprint's F.Fab body, ${r4(POT_BODY_PLAN.xMax - POT_BODY_PLAN.xMin)} x ${r4(POT_BODY_PLAN.yMax - POT_BODY_PLAN.yMin)} (DS p. 3 front view, 10.0 x 12.0)`,
  }],
  throughPanel: [
    {
      footprint: "Button_Switch_THT:SW_PUSH_6mm", source: `EC-BUTTON (${MC} §EC-BUTTON): the TC-6610-17-100G on the top face with no extension, through a Ø4.0 drilled panel hole`,
      open: OPEN_AT_BOARD_DEPTH.buttonStem,
    },
    { footprint: POT, source: `R43; CR-SEED-BOARD-DEPTH: the board's top face sits ${BOX.topFaceBelowPanel.value} below the panel's inner face, set by the PTV09A-6 pots, whose body's front face seats on the top panel and whose M9 bushing passes it` },
  ],
  /** The LEDs' fit at this board depth is the owner's open question (OPEN_AT_BOARD_DEPTH.leds): their finding names it. */
  openFits: [{ footprint: "LED_THT:LED_D5.0mm", open: OPEN_AT_BOARD_DEPTH.leds }],
  referenceFit: [{
    footprint: NMJ6,
    refs: REFERENCE_FIT_JACKS,
    source: `R43; FIG-JACKS-OVER-LIP (${MC} §FIG-JACKS-OVER-LIP, on R-62): the jacks' bottom 0.03 above the lip's top, -0.97 under the tolerance rule; "Layout B names the five jacks as the only parts allowed to rest on the reference fit; any other part within the tolerance of the lip over the band is a violation"`,
  }],
  bodyBlocks: [{
    footprint: NMJ6,
    blocks: [
      { xMin: -3.91, xMax: JACK_FRONT_X, yMin: -0.985, yMax: 17.215, offFace: 0, source: "the NMJ6 main body, F.Fab -3.91..16.70 x -0.985..17.215 (anchors.ts JACK_FP), seated on the board face" },
      {
        xMin: r4(JACK_FRONT_X - NMJ6_REAR_TAB.behindFront.max), xMax: r4(JACK_FRONT_X - NMJ6_REAR_TAB.behindFront.min),
        yMin: r4(JACK_AXIS_Y - NMJ6_REAR_TAB.halfWidth), yMax: r4(JACK_AXIS_Y + NMJ6_REAR_TAB.halfWidth),
        offFace: NMJ6_REAR_TAB.offFace.min,
        source: `the NMJ6 rear tab (NMJ6_REAR_TAB, clearances.ts, CR-SEED-NMJ6-REAR-EXTENT: ${NMJ6_REAR_TAB.offFace.min} off the board face)`,
      },
    ],
  }],
  hungBoards: HUNG_BOARDS.map((b) => ({
    name: b, outline: HUNG_PANEL_OUTLINE[b], dx: HUNG_BOARD_TRANSFORM[b].dx, dy: HUNG_BOARD_TRANSFORM[b].dy,
    zTop: { open: OPEN_AT_BOARD_DEPTH.hungStack }, thickness: BOX.boardThickness.value,
    source: `CR-SEED-HUNG-STANDOFF and CR-SEED-FOOTSWITCH-STACKUP: hung from the main board's underside (z ${BOX.z.underside.value}) on a standoff stack that is OPEN at this board depth (CR-SEED-BOARD-DEPTH), ${BOX.boardThickness.value} thick; plan ${HUNG_BOARD_TRANSFORM[b].source}`,
  })),
  seed: {
    bodyVolume: "Seed body",
    bottomSideDepth: -SEED.bottomSide.envelope.zMin,
    source: `${SEED.bottomSide.envelope.source}; the Seed seated face-down under SEED_SEATED (./seed.ts)`,
  },
  leadOverBodyExemptions: [
    {
      decision: "G322", leadFootprint: POT, bodyFootprint: NMJ6,
      words: "RV7's interference with the input jack seems like a similar courtyard issue. The part of the input jack's courtyard that rv7 interferes with is a) on the other side of the board from the pot legs and b) represents the overhang of the barrel bushing that is suspended above the board. I doubt they actually collide in real light.",
      source: "docs/known-gaps.md G322, binding \"a pot leg and an underside jack is not a defect where the lead's trimmed end is above the jack body in z\"",
    },
  ],
}
