import { expect, test } from "bun:test"
import { SHEET_CONTINUATIONS, SHEET_INVENTORY } from "../../circuits/cat22/sheet/inventory.ts"

// The designator-only inventory of src-loc-cat22-schematic (AOC441/3 Issue 4). It records
// what is printed on the sheet and where, and no values, so the value readings are checked
// against a list they did not write.

// The sheet's border scale: columns A-W, rows 1-14, 16, 17 (no row 15 is printed).
const GRID = /^[A-W](1[0-4]|1[67]|[1-9])$/
const UNREADABLE = /^\?[A-W](1[0-4]|1[67]|[1-9])-[1-9][0-9]*$/
const PRINTED = /^(R|C|Q|D|ZD|S)[1-9][0-9]{2}$|^S[1-9]$/

const designators = SHEET_INVENTORY.map((e) => e.designator)
const regions = new Set(SHEET_INVENTORY.map((e) => e.region))

// Designators already named by docs/cat22 (manuals.md, modification.md, coverage.md P1) and
// by the later reading tasks' cross-checks. Each must be on the sheet as read.
const BAND_RECORDED = ["R?06", "R?08", "R?09", "R?35", "R?36", "R?37", "R?38", "R?39", "R?40",
  "C?04", "C?05", "D?00", "D?01"]
const ALREADY_RECORDED = [
  "R180", "R181", "C180", "C181", "R182", "R185", "R186", "Q180", "Q181", "Q182",
  "R280", "R282", "R287", "R288", "R289", "C280", "C281", "Q283",
  "C380", "C381", "R380", "R381", "R382", "Q380", "Q381",
  "C480", "C481", "R480", "R481", "R482", "Q480", "Q481",
  "R506", "C503", "R507", "C504", "R510", "R511", "C505", "C506", "R502",
  ...[1, 2, 3, 4].flatMap((n) => BAND_RECORDED.map((d) => d.replace("?", String(n)))),
  "R117", "R317", "R583", "D530", "D531", "D532", "C530", "R537", "Q530", "Q531", "Q540",
  "C802", "C803",
]

test("the inventory is not empty", () => {
  expect(SHEET_INVENTORY.length).toBeGreaterThan(0)
  expect(SHEET_CONTINUATIONS.length).toBeGreaterThan(0)
})

test("designators are unique", () => {
  const seen = new Set<string>()
  const dupes = designators.filter((d) => (seen.has(d) ? true : (seen.add(d), false)))
  expect(dupes).toEqual([])
})

test("every designator is printed-form or the unreadable form ?<grid>-<n>", () => {
  const bad = designators.filter((d) => !PRINTED.test(d) && !UNREADABLE.test(d))
  expect(bad).toEqual([])
})

test("every entry has a grid square on the sheet's scale and a region", () => {
  const bad = SHEET_INVENTORY.filter((e) => !GRID.test(e.grid) || e.region.length === 0)
  expect(bad).toEqual([])
})

test("every continuation has a label, a grid square and a region the inventory reads", () => {
  const bad = SHEET_CONTINUATIONS.filter(
    (c) => c.label.length === 0 || !GRID.test(c.grid) || !regions.has(c.region),
  )
  expect(bad).toEqual([])
})

test("every designator already recorded in docs/cat22 is present", () => {
  const have = new Set(designators)
  expect(ALREADY_RECORDED.filter((d) => !have.has(d))).toEqual([])
})

test("the regions later tasks read are all present", () => {
  const expected = ["input_stages", "filter_driver", "band1_filter", "band2_derivation",
    "band3_filter", "band4_filter", "compressor_band1", "compressor_band2", "compressor_band3",
    "compressor_band4", "summation", "output2_amplifier", "line_amplifier", "meter_amplifier",
    "oscillator", "power_supply"]
  expect(expected.filter((r) => !regions.has(r))).toEqual([])
})
