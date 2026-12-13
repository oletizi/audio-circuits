/**
 * The h7 Seed prototype's board depth under the PTV09A-6 pots (docs/known-gaps.md G329-G331; CR-SEED-BOARD-DEPTH in
 * docs/h7-seed-prototype/decisions.md), and every figure derived from it.
 *
 * The figures below are transcribed from the datasheet and the small-pot impact survey's section 2 table, not read from
 * box.ts, so a wrong depth cannot pass by agreeing with itself. The three questions the new depth opened (the hung
 * boards' stack, the button stem, the LEDs) are asserted as REFUSALS: a figure nobody settled is never computed here.
 */
import { describe, expect, test } from "bun:test"
import { BOX } from "../../circuits/h7-seed-prototype/layout/box.ts"
import {
  ACTUATORS, BUILDS, COLLAR_ALLOWANCE, SCREW, SWITCHES, restGap, switchTopBelowPanel,
} from "../../circuits/h7-seed-prototype/layout/footswitch.ts"
import { FIXED_VOLUMES } from "../../circuits/h7-seed-prototype/layout/clearances.ts"
import { HEIGHT_CHECK_DATA } from "../../circuits/h7-seed-prototype/layout/height-check-data.ts"
import { OPEN_AT_BOARD_DEPTH } from "../../circuits/h7-seed-prototype/layout/open-at-board-depth.ts"

/** Bourns PTV09 Series REV. 01/25 p. 3, PTV09A-6 side view: 8.4 from the rear plane to the body's front face. */
const DS_REAR_TO_FRONT_FACE = 8.4

describe("the board depth (CR-SEED-BOARD-DEPTH)", () => {
  test("the top face is 8.4 below the panel's inner face, cited to the PTV09A-6's side view", () => {
    expect(BOX.topFaceBelowPanel.value).toBe(DS_REAR_TO_FRONT_FACE)
    expect(BOX.topFaceBelowPanel.source).toContain("DS p. 3")
    expect(BOX.topFaceBelowPanel.source).toContain("CR-SEED-BOARD-DEPTH")
    expect(BOX.z.panelInnerFace.value).toBe(DS_REAR_TO_FRONT_FACE)
    expect(BOX.z.panelInnerFace.source).toContain("CR-SEED-BOARD-DEPTH")
  })

  test("the faces below the board and the rooms follow: 21.0, 18.0, 20.0 (impact survey section 2)", () => {
    expect(BOX.z.underside.value).toBeCloseTo(-1.6, 9)
    expect(BOX.z.lipTop.value).toBeCloseTo(8.4 - 28.0, 9)
    expect(BOX.z.rim.value).toBeCloseTo(8.4 - 30.0, 9)
    expect(BOX.z.backPlateCentreFace.value).toBeCloseTo(8.4 - 31.0, 9)
    expect(BOX.rooms.centre.room.value).toBeCloseTo(21.0, 9)
    expect(BOX.rooms.lipBand.room.value).toBeCloseTo(18.0, 9)
    expect(BOX.rooms.rim.room.value).toBeCloseTo(20.0, 9)
    for (const room of Object.values(BOX.rooms)) {
      expect(room.room.source).toContain("CR-SEED-BOARD-DEPTH")
      expect(room.room.source).not.toContain("10.7")
    }
  })

  test("the collar allowance is the depth less the collar's underside less 1: 0.31 (build B), 2.40 (build A)", () => {
    // MC:375-385 FIG-FOOTSWITCH-BUILDS: collar underside 7.09 (build B, PBS) and 5.00 (build A, Alpha) below the panel.
    expect(COLLAR_ALLOWANCE.B).toBeCloseTo(8.4 - 7.09 - 1, 9)
    expect(COLLAR_ALLOWANCE.A).toBeCloseTo(8.4 - 5.0 - 1, 9)
    for (const v of FIXED_VOLUMES) {
      expect(v.zMin).toBeCloseTo(0.31, 9)
      expect(v.zMax).toBe(8.4)
      expect(v.source).not.toContain("10.7")
    }
  })
})

describe("the three open questions refuse, never default (CR-SEED-BOARD-DEPTH)", () => {
  test("the hung boards' stack: the switch top and the rest gap refuse, naming the question", () => {
    expect(() => switchTopBelowPanel(BUILDS.B, SWITCHES.b3f)).toThrow(/OPEN OWNER QUESTION, the hung footswitch boards at board depth 8.4/)
    expect(() => restGap(BUILDS.B, ACTUATORS.alpha, SWITCHES.b3f)).toThrow(/OPEN OWNER QUESTION, the hung footswitch boards/)
    expect(() => restGap(BUILDS.A, ACTUATORS.pbs, SWITCHES.b3f)).toThrow(/impact survey, section 2/)
  })

  test("the hung boards' z is stated open in the height data, not given a figure", () => {
    expect(HEIGHT_CHECK_DATA.hungBoards.length).toBe(2)
    for (const h of HEIGHT_CHECK_DATA.hungBoards) expect(h.zTop).toEqual({ open: OPEN_AT_BOARD_DEPTH.hungStack })
  })

  test("the standoff screw heads under build B's collar no longer fit, and that is the open question, not a pass", () => {
    expect(SCREW.headHeight).toBeGreaterThan(COLLAR_ALLOWANCE.B)
    expect(OPEN_AT_BOARD_DEPTH.hungStack).toContain("screw heads")
  })

  test("the push-button's pass through the panel is open, not through-panel", () => {
    const button = HEIGHT_CHECK_DATA.throughPanel.find((t) => t.footprint === "Button_Switch_THT:SW_PUSH_6mm")
    expect(button).toEqual({ footprint: "Button_Switch_THT:SW_PUSH_6mm", source: expect.stringContaining("EC-BUTTON"), open: OPEN_AT_BOARD_DEPTH.buttonStem })
  })

  test("the LEDs' question names D8, D9 and the 7.4 the panel leaves, and the height data carries it on their footprint", () => {
    expect(OPEN_AT_BOARD_DEPTH.leds).toContain("D8 and D9")
    expect(OPEN_AT_BOARD_DEPTH.leds).toContain("7.4")
    expect(HEIGHT_CHECK_DATA.openFits).toEqual([{ footprint: "LED_THT:LED_D5.0mm", open: OPEN_AT_BOARD_DEPTH.leds }])
  })
})
