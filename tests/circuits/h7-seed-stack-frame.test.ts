/**
 * The frame every h7 Seed stack board shares (plan 4 Task 1): the outline inside the rails and the panel, the pitch the
 * ESQ -14 seats at, the height limit, the turn into a backwards-facing board's KiCad frame, and the stand-in footprint's
 * hole against the ESQ's tail.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import { PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import {
  BOARD_THICKNESS, ESQ_14, STANDOFF, busHeaderPose, heightLimit, insertionAt, outline, pitch, pitchRange, toBoardFrame, toStackFrame,
} from "../../circuits/h7-seed-stack/layout/frame.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-stack/footprint-library.ts"
import { BUS_HEADER_PARTS } from "../../circuits/h7-seed-stack/bus.ts"
import { loadRules } from "../../tools/stack/panel-rules.ts"

const RULES = loadRules()
const BOARD = outline(RULES.apertureMargin.value, RULES.backEdgeMargin.value)

describe("the stack frame", () => {
  test("the outline is 129.5 x 106, inside the rail aperture and the 26 HP panel with the approved margins", () => {
    expect(BOARD.width).toBe(129.5)
    expect(BOARD.height).toBe(106)
    const panelWidth = PANEL_CASE.widthForHp(26)
    expect(BOARD.origin.x).toBeGreaterThanOrEqual(RULES.backEdgeMargin.value)
    expect(BOARD.origin.x + BOARD.width).toBeLessThanOrEqual(panelWidth - RULES.backEdgeMargin.value)
    const apTop = (PANEL_CASE.height.value - PANEL_CASE.railAperture.value) / 2
    expect(BOARD.origin.y).toBeCloseTo(apTop + RULES.apertureMargin.value, 9)
    expect(BOARD.origin.y + BOARD.height).toBeCloseTo(apTop + PANEL_CASE.railAperture.value - RULES.apertureMargin.value, 9)
  })

  test("the pitch is the standoff plus the board, inside the range the ESQ -14 seats at, and the tail seats within F-226's depth", () => {
    expect(pitchRange()).toEqual({ min: 16.89, max: 19.56 })
    expect(pitch()).toBe(STANDOFF.value + BOARD_THICKNESS.value)
    const depth = insertionAt(pitch())
    expect(depth).toBeGreaterThanOrEqual(ESQ_14.insertion.value.min)
    expect(depth).toBeLessThanOrEqual(ESQ_14.insertion.value.max)
  })

  test("a PC/104 0.6 in spacer is refused: the tail would seat past F-226's 6.35", () => {
    expect(insertionAt(15.24 + BOARD_THICKNESS.value)).toBeCloseTo(6.4, 6)
    expect(() => pitch(15.24)).toThrow(/outside the 16.89..19.56/)
  })

  test("the height limit is the standoff less the lead protrusion and the clearance, and the ESQ body is within it", () => {
    expect(heightLimit()).toBe(13.6)
    expect(ESQ_14.body.value).toBeLessThanOrEqual(heightLimit())
  })

  test("a backwards-facing board is mirrored in x, a forwards-facing one is not, and both turn back exactly", () => {
    const p = { x: BOARD.origin.x + 10, y: BOARD.origin.y + 20 }
    expect(toBoardFrame(p, BOARD, "front-to-panel")).toEqual({ x: 10, y: 20 })
    expect(toBoardFrame(p, BOARD, "back-to-panel")).toEqual({ x: BOARD.width - 10, y: 20 })
    for (const facing of ["front-to-panel", "back-to-panel"] as const) expect(toStackFrame(toBoardFrame(p, BOARD, facing), BOARD, facing)).toEqual(p)
  })

  test("the stand-in footprints' holes clear the ESQ's square tail across its diagonal", () => {
    const dir = defaultFootprintDir(defaultKicadCli())
    for (const part of BUS_HEADER_PARTS) {
      const text = fs.readFileSync(footprintFilePath(part.footprint, dir, PROJECT_FOOTPRINT_LIBRARIES), "utf8")
      const drills = [...text.matchAll(/\(drill ([\d.]+)\)/g)].map((m) => Number(m[1]))
      expect(drills.length).toBe(part.columns * 2)
      for (const d of drills) expect(d).toBeGreaterThan(ESQ_14.tailSquare.value * Math.SQRT2)
    }
  })

  test("the bus header's pose is refused until the controls board's parts are locked", () => {
    expect(() => busHeaderPose()).toThrow(/plan 4 Task 4/)
  })
})
