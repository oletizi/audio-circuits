import { describe, expect, test } from "bun:test"
import { placeRows, rowPhrase, shortMissing } from "../../tools/cad/drill.ts"
import { judge, type EnclosureRules, type FitMeasurement } from "../../tools/cad/fit.ts"
import { resolveOwned } from "../../tools/cad/fit-board.ts"
import { twoNutLifts, type Control } from "../../tools/cad/fit-height.ts"
import { displayLifts, resolveModes } from "../../tools/cad/fit-modes.ts"
import { countLine } from "../../tools/cad/report.ts"

const RULES: EnclosureRules = { status: "unconfirmed", allowed_overlaps: [] }

/** A control with only the numbers the height arithmetic reads. */
function control(gap: number, nut: number, topRoom: number): Pick<Control, "gap" | "nut" | "topRoom"> & { part: { ref: string } } {
  return { part: { ref: "POT1" }, nut, gap, topRoom }
}

const at = (mode: "two nuts" | "body on the face", lift: number, hd: boolean) => ({ ref: "POT1", mode, lift, heightDependent: hd })

function row(subject: string, measured: number, min: number, mode: FitMeasurement["mode"]): FitMeasurement {
  return { check: 4, subject, measured_mm: measured, unit: "mm", hole: 3, note: "", limit: { kind: "at least", value_mm: min, valueSource: "x", stack: [] }, mode }
}

const mounting: FitMeasurement = { check: 6, subject: "POT1 mounted at a height its pins allow (hole 3)", measured_mm: null, unit: "mm", hole: 3, note: "", mounting: { ref: "POT1", ranges: "", sides: [15, 16, 17, 18] } }

describe("the heights two nuts allow", () => {
  test("a gap smaller than the lower nut leaves no lift for two nuts: lifting only shrinks the gap", () => {
    expect(twoNutLifts(control(1.32, 1.8, 2.0))).toBeNull()
  })
  test("a gap between the nut and the thread's room is fitted seated, and up to gap minus nut", () => {
    const l = twoNutLifts(control(2.37, 1.57, 4.56))
    expect(l?.lo).toBe(0)
    expect(l?.hi).toBeCloseTo(0.8, 9)
  })
  test("a gap larger than the thread's room needs a lift before the top nut finds thread", () => {
    expect(twoNutLifts(control(5, 1.57, 4.56))?.lo).toBeCloseTo(0.44, 9)
  })
})

describe("resolveModes: a control fits when one way fits at one height; one way failing is no fault when another fits", () => {
  test("two nuts failing and body on the face passing: the control passes, and the failing mode row is not counted or placed", () => {
    const r = resolveModes(judge([mounting, row("lower nut", 1.3, 1.8, at("two nuts", 0, true)), row("thread", 4.2, 2.2, at("body on the face", 1.32, false))], RULES))
    const m = r.find((x) => x.mounting !== undefined)
    expect(m?.verdict).toBe("pass")
    expect(countLine(r)).toMatch(/^1 rows: 1 pass, 0 fail/)
    expect(countLine(r)).toContain("besides 2 mounting-mode rows")
    expect(placeRows(r).byLine.get(3)?.length).toBe(1)
    expect(displayLifts(r)["POT1"]?.lift).toBe(1.32)
  })
  test("every way failing is a FAIL; where a failing row moves with the board's height, the side-hole lines are held too", () => {
    const r = resolveModes(judge([mounting, row("lower nut", 1.3, 1.8, at("two nuts", 0, true)), row("thread", 1, 2.2, at("body on the face", 1.32, false))], RULES))
    const m = r.find((x) => x.mounting !== undefined)
    expect(m?.verdict).toBe("fail")
    expect(m?.holes).toEqual([3, 15, 16, 17, 18])
    expect(m?.limitSource).toContain("NO way of mounting fits")
    expect(displayLifts(r)["POT1"]?.lift).toBe(0)
  })
  test("a failure that does not move with the board's height holds the face line only", () => {
    const r = resolveModes(judge([mounting, row("lower nut", 1.3, 1.8, at("two nuts", 0, false))], RULES))
    expect(r.find((x) => x.mounting !== undefined)?.holes).toEqual([3])
  })
  test("no way failing everywhere but none passing is not run, naming what is missing, never a pass", () => {
    const missing: FitMeasurement = { ...row("pins", 3.4, 0, at("two nuts", 0, false)), limit: { kind: "at least", value_mm: null, valueSource: "", valueMissing: "no minimum protrusion", stack: [] } }
    const r = resolveModes(judge([mounting, missing, row("thread", 1, 2.2, at("body on the face", 1.32, false))], RULES))
    const m = r.find((x) => x.mounting !== undefined)
    expect(m?.verdict).toBe("not run")
    expect(m?.missing).toContain("no minimum protrusion")
  })
  test("where both ways fit, the part is shown with its body on the face", () => {
    const r = resolveModes(judge([mounting, row("a", 2, 1, at("body on the face", 1.32, false)), row("b", 2, 1, at("two nuts", 0, false))], RULES))
    expect(displayLifts(r)["POT1"]?.why).toContain("body on the face")
  })
})

describe("how a mounting row and a missing datum read", () => {
  test("the mounting row's phrase gives each way's failing rows and margins, never a missing limit", () => {
    const r = resolveModes(judge([mounting, row("lower nut", 1.3, 1.8, at("two nuts", 0, true)), row("thread", 1, 2.2, at("body on the face", 1.32, false))], RULES))
    const m = r.find((x) => x.mounting !== undefined)
    if (m === undefined) throw new Error("no mounting row")
    const p = rowPhrase(m)
    expect(p).not.toContain("missing limit")
    expect(p).toContain("FAIL: no way of holding it fits")
    expect(p).toContain("lower nut: 1.3 against 1.8: margin -0.5")
    expect(p).toContain("body on the face at lift 1.32: fail")
  })
  test("one datum named in two wordings is one missing item", () => {
    const bare = 'neutrik-nmj6hcd2 has no datum "ferrule_shank_dia" (record it)'
    const worded = 'the jacks\' radial float in their 12.5 side holes: neutrik-nmj6hcd2 has no datum "ferrule_shank_dia" (record it)'
    expect(shortMissing(worded)).toBe(shortMissing(bare))
  })
  test("a row another check owns is shown but neither counted nor placed on a line", () => {
    const owned: FitMeasurement = { check: 1, subject: "POT1 to the enclosure body (nearest point)", measured_mm: 0, unit: "mm", hole: 3, note: "", ownedBy: "checks 1, 2, 3 and 5", limit: { kind: "at least", value_mm: 0, valueSource: "a clearance", stack: [] } }
    const r = judge([owned, row("thread", 4.2, 2.2, undefined)], RULES)
    expect(countLine(r)).toMatch(/^1 rows: 1 pass, 0 fail/)
    expect(countLine(r)).toContain("1 wall rows on a part's own hole")
    expect(placeRows(r).byLine.get(3)?.length).toBe(1)
  })
  test("an own-hole wall row is counted unless a counted owning row already fails on that contact", () => {
    const wall = (ref: string, hole: number): FitMeasurement => ({ check: 1, subject: `${ref} to the enclosure body (nearest point)`, measured_mm: 0.5, unit: "mm", hole, note: "", ownedBy: "checks 1, 2, 3 and 5", limit: { kind: "at least", value_mm: 0, valueSource: "a clearance", stack: [] } })
    const hit: FitMeasurement = { check: 1, subject: "POT1 x enclosure-body", measured_mm: 2, unit: "mm3", hole: 3, note: "", overlap: { a: "POT1", b: "enclosure-body", volume_mm3: 2 } }
    const r = resolveOwned(judge([wall("POT1", 3), hit, wall("J4", 15)], RULES))
    expect(r[0]?.ownedBy).toContain("POT1 x enclosure-body")
    expect(r[2]?.ownedBy).toBeUndefined()
  })
})
