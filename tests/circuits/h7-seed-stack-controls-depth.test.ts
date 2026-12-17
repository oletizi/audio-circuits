/**
 * The controls board's depth (plan 4 Task 2): every direct panel part has a cited seating range or is named as missing,
 * the intersection is computed, and on the recorded figures no one distance seats them all.
 */
import { describe, expect, test } from "bun:test"
import { CONTROLS_SEATING, SEATING_NOT_RECORDED, seatingRange } from "../../circuits/h7-seed-stack/layout/controls-depth.ts"
import { PANEL_INVENTORY, directItems } from "../../circuits/h7-seed-stack/panel/inventory.ts"

describe("the controls board's depth", () => {
  test("every direct panel part has a cited seating range, or is named as not recorded", () => {
    const mpns = new Set(PANEL_INVENTORY.flatMap((p) => directItems(p).map((i) => i.mpn)))
    const covered = new Set([...CONTROLS_SEATING.map((r) => r.mpn), ...SEATING_NOT_RECORDED.map((r) => r.mpn)])
    expect([...mpns].sort()).toEqual([...covered].sort())
    for (const r of CONTROLS_SEATING) {
      expect(r.source.length).toBeGreaterThan(20)
      expect(r.max).toBeGreaterThanOrEqual(r.min)
    }
  })

  test("synthetic ranges: an overlap gives one distance; none names the deepest and shallowest and groups the rest", () => {
    const r = (mpn: string, min: number, max: number) => ({ mpn, min, max, source: "synthetic" })
    expect(seatingRange([r("a", 2, 6), r("b", 4, 9)])).toEqual({ kind: "one-distance", min: 4, max: 6 })
    const none = seatingRange([r("a", 2, 3), r("b", 10, 12), r("c", 2.5, 11)])
    expect(none.kind).toBe("none")
    if (none.kind !== "none") return
    expect(none.deepest.mpn).toBe("b")
    expect(none.shallowest.mpn).toBe("a")
    expect(none.groups).toEqual([["a", "c"], ["b"]])
    expect(() => seatingRange([])).toThrow(/no parts/)
  })

  test("on the recorded figures no one distance seats every part: the pots and DC jack against the jacks and buttons", () => {
    const o = seatingRange(CONTROLS_SEATING)
    expect(o.kind).toBe("none")
    if (o.kind !== "none") return
    expect(o.deepest.mpn).toBe("ACJS-MV-5")
    expect(o.groups).toEqual([["WP7113ID", "PJ-011A", "PTV09A-6 B10K"], ["MB2011SS1G03", "ACJS-MV-5"]])
  })
})
