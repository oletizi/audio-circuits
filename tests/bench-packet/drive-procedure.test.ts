import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { renderMarkdown } from "../../tools/bench-packet/markdown.ts"
import { noteFiveFloorOhms, recommendedMinOhms } from "../circuits/pt2399-datasheet.ts"

const BENCH = "docs/vco-current-drive/BENCH.md"

test("the two off-page figures are printed inline with their attribution", () => {
  // The procedure tells him to compare 21.2K against noteFiveFloorOhms() and
  // recommendedMinOhms() with no number beside either, and the packet cannot
  // require a screen. Resolved and recorded in the design: 1000 and 9200.
  const src = readFileSync(BENCH, "utf8")
  expect(src).toMatch(/1000\s*(ohms|Ω)/i)
  expect(src).toMatch(/9200\s*(ohms|Ω)/i)
})

test("the inline figures equal what the datasheet reader derives", () => {
  // Not a transcription with a date on it: this re-derives both on every run.
  expect(noteFiveFloorOhms()).toBe(1000)
  expect(recommendedMinOhms()).toBe(9200)
})

test("the J1 pin 3 handoff step exists and follows the resistors-to-ground step", () => {
  const src = readFileSync(BENCH, "utf8")
  expect(src).toMatch(/J1 pin 3/)
  expect(src.indexOf("J1 pin 3")).toBeGreaterThan(src.indexOf("resistor from pin 6 to ground"))
})

test("the handoff says to remove the measurement load before attaching", () => {
  expect(readFileSync(BENCH, "utf8")).toMatch(/remove .*load/i)
})

test("the amended file still renders with no refusal", () => {
  expect(() => renderMarkdown(readFileSync(BENCH, "utf8"), BENCH)).not.toThrow()
})
