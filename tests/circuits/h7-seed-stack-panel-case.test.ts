/**
 * The stack panel's standard and case data (h7 Seed stack plan 3, Task 1): every figure cited, Doepfer's own figures
 * reproduced, the slots placed by Doepfer's rule, and the owner's standard thickness (G353) within what the panel parts'
 * threads take, read from the decision record rather than retyped.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { DOEPFER_ACTUAL_WIDTHS, PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import type { Cited } from "../../circuits/h7-seed-stack/panel/case.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const SOURCES = fs.readFileSync(path.join(ROOT, "docs/h7-seed-stack/panel/sources/README.md"), "utf8")
const DECISIONS = fs.readFileSync(path.join(ROOT, "docs/h7-seed-stack/decisions.md"), "utf8")
const SOURCE_IDS = [...SOURCES.matchAll(/^## ([a-z0-9-]+)$/gm)].map((m) => m[1])

function isCited(v: unknown): v is Cited<unknown> {
  return typeof v === "object" && v !== null && "value" in v && "source" in v
}

const cited = Object.entries(PANEL_CASE).flatMap(([name, v]) => (isCited(v) ? [{ name, source: String(v.source) }] : []))

/** The calculated-less-actual reductions in Doepfer's table at `fromHp` and above. */
const reductions = (fromHp: number): number[] =>
  Object.entries(DOEPFER_ACTUAL_WIDTHS).filter(([hp]) => Number(hp) >= fromHp).map(([hp, w]) => Math.round((Number(hp) * 5.08 - w) * 1000) / 1000)

const TABLE_HPS_WITH_SLOTS = Object.keys(DOEPFER_ACTUAL_WIDTHS).map(Number).filter((hp) => Number.isInteger(hp) && hp >= 12)

describe("the stack panel's case data", () => {
  test("every figure is cited, and every source id it names is in the sources record", () => {
    expect(cited.length).toBeGreaterThan(8)
    const uncited = cited.filter((c) => !/^(controller ruling: |derived: |G\d+|[a-z0-9]+-[a-z0-9-]+: |[a-z0-9]+-[a-z0-9-]+ \(|circuits\/)/.test(c.source))
    expect(uncited).toEqual([])
    const named = cited.flatMap((c) => [...c.source.matchAll(/\b([a-z0-9]+-[a-z0-9]+(?:-[a-z0-9]+)*)(?=[: (])/g)].map((m) => m[1]))
      .filter((id): id is string => id !== undefined && /^(doepfer|sdiy|fasteners)-/.test(id))
    expect([...new Set(named)].filter((id) => !SOURCE_IDS.includes(id))).toEqual([])
  })

  test("the width reproduces Doepfer's table, and the rule for the other widths lies inside the table's own reductions", () => {
    for (const [hp, w] of Object.entries(DOEPFER_ACTUAL_WIDTHS)) {
      if (Number.isInteger(Number(hp))) expect({ hp, w: PANEL_CASE.widthForHp(Number(hp)) }).toEqual({ hp, w })
    }
    const r = reductions(10)
    expect(PANEL_CASE.widthReduction.value).toBeGreaterThanOrEqual(Math.min(...r))
    expect(PANEL_CASE.widthReduction.value).toBeLessThanOrEqual(Math.max(...r))
    expect(PANEL_CASE.widthForHp(26)).toBe(Math.round((26 * 5.08 - PANEL_CASE.widthReduction.value) * 1000) / 1000)
  })

  test("a width that is not a whole number of HP, 1 or more, is refused", () => {
    expect(() => PANEL_CASE.widthForHp(26.5)).toThrow(/whole number of HP/)
    expect(() => PANEL_CASE.widthForHp(0)).toThrow(/whole number of HP/)
  })

  test("four slots on Doepfer's rows, the spacing a whole number of HP, the right pair as far in as the left", () => {
    for (const hp of [...TABLE_HPS_WITH_SLOTS, 26, 30]) {
      const slots = PANEL_CASE.mountingSlots(hp)
      const width = PANEL_CASE.widthForHp(hp)
      expect(slots.length).toBe(4)
      expect([...new Set(slots.map((s) => s.centre.y))]).toEqual([3, 125.5])
      const xs = [...new Set(slots.map((s) => s.centre.x))]
      expect(xs[0]).toBe(7.5)
      const pitches = ((xs[1] ?? 0) - 7.5) / 5.08
      expect(Math.abs(pitches - Math.round(pitches))).toBeLessThan(1e-9)
      const rightInset = Math.round((width - (xs[1] ?? 0)) * 1000) / 1000
      expect({ hp, near: rightInset >= 7.3 && rightInset <= 7.65 }).toEqual({ hp, near: true })
      for (const s of slots) {
        expect(s.centre.x - s.length / 2).toBeGreaterThan(0)
        expect(s.centre.x + s.length / 2).toBeLessThan(width)
      }
    }
    expect(() => PANEL_CASE.mountingSlots(10)).toThrow(/two mounting holes/)
  })

  test("the front keep-out is the slot row plus the screw head's radius, and the rail aperture fits inside the panel", () => {
    const band = PANEL_CASE.slotRowInset.value + PANEL_CASE.screwHead.value / 2
    expect(PANEL_CASE.railKeepout.value).toEqual({ top: band, bottom: band })
    expect(PANEL_CASE.railAperture.value).toBeLessThan(PANEL_CASE.height.value - 2 * band)
  })

  test("the standard thickness (G353) is within what the pot's and the button's threads take, as the decision record cites them", () => {
    // Bourns PTV09A-6 (CR-STACK-PANEL-PARTS): "5.0 of thread", "hex nut 11.0 across the flats and 2.0 thick", "washer 15.0 OD and 0.4 thick".
    const thread = Number(/M9 x 0\.75, ([\d.]+) of thread/.exec(DECISIONS)?.[1])
    const nut = Number(/hex nut [\d.]+ across the flats and ([\d.]+) thick/.exec(DECISIONS)?.[1])
    const washer = Number(/washer [\d.]+ OD and ([\d.]+) thick/.exec(DECISIONS)?.[1])
    // NKK MB2011 (CR-STACK-PANEL-PARTS): "C76 (bushing S1, panel up to 3.9 with the standard hardware".
    const nkk = Number(/panel up to\s+([\d.]+) with the standard hardware/.exec(DECISIONS)?.[1])
    expect([thread, nut, washer, nkk].every((v) => Number.isFinite(v) && v > 0)).toBe(true)
    expect(PANEL_CASE.thickness.value).toBeLessThanOrEqual(thread - nut - washer)
    expect(PANEL_CASE.thickness.value).toBeLessThanOrEqual(nkk)
    expect(PANEL_CASE.thickness.source).toContain("G353")
  })
})
