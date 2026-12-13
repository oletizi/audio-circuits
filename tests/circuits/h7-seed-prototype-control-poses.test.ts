/**
 * The control positions' parts as the owner posed them (docs/known-gaps.md G330, G331; plan 2's pot swap): the six
 * PTV09A-6 pots with each row's pin row facing the other row, and the six buttons turned a quarter turn about their
 * stems. Each pad is read from its footprint file on disk and placed with its anchor's pose; each shaft or stem axis is
 * the footprint's F.Fab circle(s), the same reading tests/circuits/h7-seed-prototype-layout-data.test.ts holds to
 * layout B's figures (with G331's front row) - which is where the axes themselves are checked.
 */
import { describe, expect, test } from "bun:test"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { h7SeedPrototype } from "../../circuits/h7-seed-prototype/board.ts"
import { DESIGNATORS } from "../../circuits/h7-seed-prototype/designators.ts"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-prototype/footprint-library.ts"
import { ANCHORS, type Anchor } from "../../circuits/h7-seed-prototype/layout/anchors.ts"
import { placeLocal, type Point } from "../../circuits/h7-seed-prototype/layout/pose.ts"
import { readFootprintGeometry, type FootprintGeometry } from "../../circuits/h7-seed-prototype/layout/footprint-geometry.ts"

const near = (a: number, b: number, tol = 0.01): boolean => Math.abs(a - b) <= tol + 1e-9
const network = h7SeedPrototype()
const idOf: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(DESIGNATORS).map(([id, ref]) => [ref, id]))
const FP_DIR = defaultFootprintDir(defaultKicadCli())
/** G331: the front row moves 3.441 toward the rear wall from MC:270's y 49. */
const FRONT_ROW_Y = 49 - 3.441

function geometryOf(ref: string): FootprintGeometry {
  const fp = network.components.find((c) => c.id === idOf[ref])?.part?.footprint
  if (fp === undefined) throw new Error(`${ref} has no footprint in h7SeedPrototype()`)
  return readFootprintGeometry(footprintFilePath(fp, FP_DIR, PROJECT_FOOTPRINT_LIBRARIES))
}
function anchor(ref: string): Anchor {
  const a = ANCHORS.find((x) => x.ref === ref)
  if (a === undefined) throw new Error(`no anchor ${ref}`)
  return a
}
/** The shaft or stem axis: the footprint's F.Fab circles, which must share one centre. */
function centreOf(ref: string): Point {
  const [c, ...rest] = geometryOf(ref).fabCircles
  if (c === undefined) throw new Error(`${ref}: no F.Fab circle`)
  for (const o of rest) if (!near(o.cx, c.cx, 1e-9) || !near(o.cy, c.cy, 1e-9)) throw new Error(`${ref}: F.Fab circles not concentric`)
  return placeLocal(anchor(ref), { x: c.cx, y: c.cy })
}

/**
 * THE POTS' POSE, the owner's (docs/known-gaps.md G330 and G331): six Bourns PTV09A-6, the pin rows of each row facing
 * the other row - the rear row's (RV5-RV7) 7.0 forward of the shaft, the front row's (RV8-RV10) 7.0 rearward - with
 * the lug slots on the line through the shaft, 4.4 either side (Bourns PTV09 Series REV. 01/25 p. 1, RECOMMENDED PCB
 * LAYOUT). G324's quarter turns are superseded. Transcribed here, not read from the anchor file, so a pose that
 * differs from G330/G331 cannot pass by agreeing with itself.
 */
const PIN_ROW_DIRECTION: Readonly<Record<string, Point>> = {
  RV5: { x: 0, y: 1 }, RV6: { x: 0, y: 1 }, RV7: { x: 0, y: 1 }, RV8: { x: 0, y: -1 }, RV9: { x: 0, y: -1 }, RV10: { x: 0, y: -1 },
}
const across = (ref: string, p: Point): number => {
  const dir = PIN_ROW_DIRECTION[ref]
  if (dir === undefined) throw new Error(`${ref} is not a control pot`)
  const shaft = centreOf(ref)
  return Math.round(((p.x - shaft.x) * dir.y - (p.y - shaft.y) * dir.x) * 1000) / 1000
}
const along = (ref: string, p: Point): number => {
  const dir = PIN_ROW_DIRECTION[ref]
  if (dir === undefined) throw new Error(`${ref} is not a control pot`)
  const shaft = centreOf(ref)
  return (p.x - shaft.x) * dir.x + (p.y - shaft.y) * dir.y
}

describe("the pots' pin rows face each other (G330, G331)", () => {
  test("every pin lies 7.0 off its shaft toward the other row, the three across it at 0 and 2.5 either side", () => {
    for (const ref of Object.keys(PIN_ROW_DIRECTION)) {
      const pins = geometryOf(ref).pads.filter((p) => p.number !== "MP")
      expect(pins.map((p) => p.number)).toEqual(["1", "2", "3"])
      for (const pad of pins) {
        const p = placeLocal(anchor(ref), pad)
        expect({ ref, pad: pad.number, along: near(along(ref, p), 7.0) }).toEqual({ ref, pad: pad.number, along: true })
      }
      expect({ ref, across: pins.map((pad) => across(ref, placeLocal(anchor(ref), pad))).sort((a, b) => a - b) }).toEqual({ ref, across: [-2.5, 0, 2.5] })
    }
  })
  test("the two lug slots sit on the line through the shaft, 4.4 either side", () => {
    for (const ref of Object.keys(PIN_ROW_DIRECTION)) {
      const lugs = geometryOf(ref).pads.filter((p) => p.number === "MP")
      expect(lugs.length).toBe(2)
      for (const pad of lugs) expect({ ref, along: near(along(ref, placeLocal(anchor(ref), pad)), 0) }).toEqual({ ref, along: true })
      expect({ ref, across: lugs.map((pad) => across(ref, placeLocal(anchor(ref), pad))).sort((a, b) => a - b) }).toEqual({ ref, across: [-4.4, 4.4] })
    }
  })
  test("pad 2, the wiper, 7.0 toward the other row: the rear row at y 29, the front row at y 38.559", () => {
    for (const [ref, want] of Object.entries({ RV5: { x: 28.5, y: 29 }, RV6: { x: 56.33, y: 29 }, RV7: { x: 84.16, y: 29 }, RV8: { x: 28.5, y: FRONT_ROW_Y - 7 }, RV9: { x: 56.33, y: FRONT_ROW_Y - 7 }, RV10: { x: 84.16, y: FRONT_ROW_Y - 7 } })) {
      const pad = geometryOf(ref).pads.find((p) => p.number === "2")
      if (pad === undefined) throw new Error(`${ref} has no pad 2`)
      const p = placeLocal(anchor(ref), pad)
      expect({ ref, x: near(p.x, want.x), y: near(p.y, want.y), at: p }).toEqual({ ref, x: true, y: true, at: p })
    }
  })
  test("pin 1 is on the side KiCad's PTV09A-1 numbering puts it: +x of the shaft in the rear row, -x in the front row", () => {
    for (const ref of Object.keys(PIN_ROW_DIRECTION)) {
      const pad = geometryOf(ref).pads.find((p) => p.number === "1")
      if (pad === undefined) throw new Error(`${ref} has no pad 1`)
      const dx = placeLocal(anchor(ref), pad).x - centreOf(ref).x
      expect({ ref, dx: Math.round(dx * 1000) / 1000 }).toEqual({ ref, dx: ref === "RV5" || ref === "RV6" || ref === "RV7" ? 2.5 : -2.5 })
    }
  })
})

/**
 * THE BUTTONS' QUARTER TURN (G331): each of SW1-SW6 turns a quarter turn about its own stem axis, so its 6.5 pad span
 * runs along y and the pot's lug slots clear it. Its axis is the control position's (checked above).
 */
describe("the buttons turned a quarter turn (G331)", () => {
  test("each button's four pads sit 2.25 either side of the axis in x and 3.25 either side in y", () => {
    for (const ref of ["SW1", "SW2", "SW3", "SW4", "SW5", "SW6"]) {
      const c = centreOf(ref)
      const offsets = geometryOf(ref).pads.map((pad) => {
        const p = placeLocal(anchor(ref), pad)
        return `${Math.round((p.x - c.x) * 100) / 100},${Math.round((p.y - c.y) * 100) / 100}`
      })
      expect({ ref, offsets: [...offsets].sort() }).toEqual({ ref, offsets: ["-2.25,-3.25", "-2.25,3.25", "2.25,-3.25", "2.25,3.25"] })
    }
  })
})
