/**
 * The h7 Seed prototype's height-check data beyond the part heights (plan 2 Tasks 9 and 9b), as
 * tools/pcb/height-rules.ts reads it from `heights` in `./layout-data.ts`. Nothing here is a new figure: each is an export
 * of the module that owns it, or a transcription from the ruling or document its `source` names.
 *
 * - `potBodies`: the RV16AF-41's can, suspended above the board. Plan: the footprint's F.Fab circle, centre (5, -16),
 *   radius 8.5 (footprints.pretty/Potentiometer_Alpha_RV16AF-41_Vertical.kicad_mod line 99), the Ø17 plan
 *   CR-SEED-LEAD-TRIM trims under (the catalogue's can is Ø16.5). It starts 1.6 above the top face (R27,
 *   CR-SEED-UNDER-POT-ROOM); the room under it is that net of the box's 1 mm tolerance, 0.6 (R39, and R45's amendment
 *   of R27), the same 0.6 the underside leads under it are trimmed to.
 * - `throughPanel` (controller ruling R43, each on its cited source): the pots, whose mounting face seats on the top panel
 *   (EC-BOARD-HEIGHT), and the buttons, which pass it (EC-BUTTON). The LEDs are NOT here: no source in the repository
 *   puts them through or onto the panel (the LED panel hole and the LED spacers are open, G-L1).
 * - `referenceFit` (R43): the five 1/4 in jacks of layout B by reference, the only parts FIG-JACKS-OVER-LIP lets rest
 *   on the owner's reference fit, and only over the lip band; any other NMJ6, or these anywhere else, is judged net.
 * - `bodyBlocks` (review M4): the NMJ6HCD2 as its two blocks, so a lead over it is judged in z.
 * - `hungBoards` (R42): each footswitch board's panel outline, its panel translation and its own z frame.
 * - `seed`: the Seed's body volume (`seedVolumes`, `./clearances.ts`) and its bottom-side parts' reach (`SEED`).
 * - `leadOverBodyExemptions`: G319 and G322 with the owner's words, applied by the footprint names they bind (R38);
 *   G322 only where its condition holds, which the check tests against `bodyBlocks`.
 */
import { LAYOUT_B_ANCHORS } from "./anchors.ts"
import { BOX } from "./box.ts"
import { NMJ6_REAR_TAB } from "./clearances.ts"
import { BUILDS, CHOSEN_BUILD, SHIM_WASHER } from "./footswitch.ts"
import { HUNG_BOARD_TRANSFORM, HUNG_BOARDS, HUNG_PANEL_OUTLINE } from "./panel.ts"
import { SEED } from "./seed.ts"

const POT = "h7_seed_prototype:Potentiometer_Alpha_RV16AF-41_Vertical"
const NMJ6 = "Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal"
const MC = "docs/h7-platform/mechanical-and-controls.md"

/** The NMJ6's front face and axis in its footprint (anchors.ts JACK_FP: F.Fab front face x 16.70, line 339; axis y 8.115). */
const JACK_FRONT_X = 16.7
const JACK_AXIS_Y = 8.115
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4

/** The five 1/4 in jacks of layout B (MC:273-274; `LAYOUT_B_ANCHORS`, ./anchors.ts): J6, J7, J16 on the left wall, J4, J5 on the right. */
const REFERENCE_FIT_JACKS: readonly string[] = LAYOUT_B_ANCHORS.filter((a) => ["J4", "J5", "J6", "J7", "J16"].includes(a.ref)).map((a) => a.ref)
if (REFERENCE_FIT_JACKS.length !== 5) throw new Error(`height-check-data.ts: layout B's anchors carry ${REFERENCE_FIT_JACKS.length} of the five 1/4 in jacks J4, J5, J6, J7, J16; FIG-JACKS-OVER-LIP names five`)

const build = BUILDS[CHOSEN_BUILD]
const HUNG_TOP_Z = r4(BOX.z.underside.value - build.standoff - build.shims * SHIM_WASHER.thickness)

export const HEIGHT_CHECK_DATA = {
  potBodies: [{
    footprint: POT, centre: { x: 5, y: -16 }, diameter: 17, zBottom: 1.6,
    source: "CR-SEED-UNDER-POT-ROOM (R27): the can starts 1.6 above the top face (pot-terminals/catalogue.ts canDepth 9.1 against legToBoard 10.7); the room under it is net of the 1 mm tolerance (R39); plan the footprint's F.Fab circle (5, -16) r 8.5, CR-SEED-LEAD-TRIM's Ø17",
  }],
  throughPanel: [
    { footprint: "Button_Switch_THT:SW_PUSH_6mm", source: `EC-BUTTON (${MC} §EC-BUTTON): the TC-6610-17-100G on the top face with no extension, through a Ø4.0 drilled panel hole` },
    { footprint: POT, source: `R43; EC-BOARD-HEIGHT (${MC} §EC-BOARD-HEIGHT): the board's top face sits 10.7 below the panel's inner face, set by the RV16AF-41 pots (D = 10.7), whose mounting face seats on the top panel` },
  ],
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
    zTop: HUNG_TOP_Z, thickness: BOX.boardThickness.value,
    source: `CR-SEED-HUNG-STANDOFF and CR-SEED-FOOTSWITCH-STACKUP (build ${CHOSEN_BUILD}): hung from the main board's underside (z ${BOX.z.underside.value}) on the ${build.standoff} standoff and ${build.shims} x ${SHIM_WASHER.thickness} shim (footswitch.ts BUILDS, SHIM_WASHER), so its top face at z ${HUNG_TOP_Z} (18.80 below the panel) and its underside 20.40 below it, ${BOX.boardThickness.value} thick; plan ${HUNG_BOARD_TRANSFORM[b].source}`,
  })),
  seed: {
    bodyVolume: "Seed body",
    bottomSideDepth: -SEED.bottomSide.envelope.zMin,
    source: `${SEED.bottomSide.envelope.source}; the Seed seated face-down under SEED_SEATED (./seed.ts)`,
  },
  leadOverBodyExemptions: [
    {
      decision: "G319", leadFootprint: "Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical", bodyFootprint: POT,
      words: "there's a reported collision between the headers and the courtyard for the second row of pots. That's not actually a physical collision, since the pots are suspended above the board, so parts *will* fit under them, plus the pots are mounted to the front and the daisy/module will be mounted to the back.",
      source: "docs/known-gaps.md G319; the socket tails trimmed to 0.6 above the board (EC-LEAD-TRIM)",
    },
    {
      decision: "G322", leadFootprint: POT, bodyFootprint: NMJ6,
      words: "RV7's interference with the input jack seems like a similar courtyard issue. The part of the input jack's courtyard that rv7 interferes with is a) on the other side of the board from the pot legs and b) represents the overhang of the barrel bushing that is suspended above the board. I doubt they actually collide in real light.",
      source: "docs/known-gaps.md G322, binding \"a pot leg and an underside jack is not a defect where the lead's trimmed end is above the jack body in z\"",
    },
  ],
}
