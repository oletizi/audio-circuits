import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import { renderMarkdown } from "../../tools/bench-packet/markdown.ts"
import { noteFiveFloorOhms, recommendedMinOhms } from "../circuits/pt2399-datasheet.ts"

const BENCH = "docs/vco-current-drive/BENCH.md"

// The procedure tells him to compare 21.2K against noteFiveFloorOhms() and
// recommendedMinOhms(), and the packet cannot require a screen, so each figure
// is printed beside its function name. These tests bind the number printed
// directly after each function name to the value that function returns now,
// computed on every run. They check only these two figures; the other figures
// in the file (21.2K, 1188 ohms, 2.4920 V) are not checked here.
const printedAfterName = (name: string, value: number): string => `\`${name}()\`, ${value} ohms`

test("the figure printed beside noteFiveFloorOhms() is what it returns", () => {
  expect(readFileSync(BENCH, "utf8")).toContain(printedAfterName("noteFiveFloorOhms", noteFiveFloorOhms()))
})

test("the figure printed beside recommendedMinOhms() is what it returns", () => {
  expect(readFileSync(BENCH, "utf8")).toContain(printedAfterName("recommendedMinOhms", recommendedMinOhms()))
})

test("the J1 pin 3 handoff step exists and follows the resistors-to-ground step", () => {
  const src = readFileSync(BENCH, "utf8")
  expect(src).toMatch(/J1 pin 3/)
  expect(src.indexOf("J1 pin 3")).toBeGreaterThan(src.indexOf("resistor from pin 6 to ground"))
})

test("the handoff says to remove the measurement load before attaching", () => {
  expect(readFileSync(BENCH, "utf8")).toContain("Remove the measurement load from pin 6, the resistor to ground")
})

test("the amended file still renders with no refusal", () => {
  expect(() => renderMarkdown(readFileSync(BENCH, "utf8"), BENCH)).not.toThrow()
})
