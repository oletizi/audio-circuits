/**
 * The one reader for `docs/pt2399-core/DATASHEET.md`. Every PT2399 figure the
 * bench experiment circuits use enters the code through this module, so these
 * tests pin each figure to the document and pin the refusal when its anchor
 * is gone.
 */
import { test, expect, afterAll } from "bun:test"
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import {
  DATASHEET,
  delayMillisecondsFor,
  iccMaxMilliamps,
  noteFiveFloorOhms,
  pin6Volts,
  recommendedMinOhms,
  resetMilliseconds,
  tableOne,
  vccRecommended,
} from "./pt2399-datasheet.ts"

test("note 5's floor is read from the note and not written down", () => {
  expect(noteFiveFloorOhms()).toBe(1000)
})
test("the recommended-conditions minimum resistance is read from the bounds sentence", () => {
  expect(recommendedMinOhms()).toBe(9200)
})
test("the auto-reset window is read from the datasheet section", () => {
  expect(resetMilliseconds()).toBe(400)
})
test("Icc's maximum is read from the characteristics row", () => {
  expect(iccMaxMilliamps()).toBe(30)
})
test("the recommended supply range is read as three figures", () => {
  expect(vccRecommended()).toEqual({ min: 4.5, typical: 5, max: 5.5 })
})
test("pin 6's working voltage is derived over Table 1's fine span", () => {
  expect(tableOne().filter((r) => r.ohms >= 2000)).toHaveLength(19)
  expect(pin6Volts()).toBeCloseTo(2.492, 3)
})
test("the delay law inverts the current law the fit states", () => {
  expect(delayMillisecondsFor(28.65 / (68.02 - 29.7))).toBeCloseTo(68.02, 1)
})

afterAll(cleanUpTempScratch)

/** A copy of the real document with every line containing `needle` removed. */
function copyWithout(needle: string): string {
  const kept = readFileSync(DATASHEET, "utf8")
    .split("\n")
    .filter((line) => !line.includes(needle))
    .join("\n")
  const file = path.join(freshTempScratch("pt2399-datasheet-"), "DATASHEET.md")
  writeFileSync(file, kept)
  return file
}

test("every reader throws by name when its anchor is gone", () => {
  const cases: ReadonlyArray<readonly [string, (doc: string) => unknown, string]> = [
    ["We do not recommend", noteFiveFloorOhms, "We do not recommend"],
    ["if you stay inside recommended conditions", recommendedMinOhms, "if you stay inside recommended conditions"],
    ["Reset Time", resetMilliseconds, "Reset Time"],
    ["| Supply current | Icc | - |", iccMaxMilliamps, "Supply current | Icc"],
    ["| Supply voltage | Vcc | 4.5 | 5 |", vccRecommended, "Supply voltage | Vcc"],
    ["## Table 1: VCO frequency vs delay time", tableOne, "## Table 1: VCO frequency vs delay time"],
    ["## Table 1: VCO frequency vs delay time", pin6Volts, "## Table 1: VCO frequency vs delay time"],
  ]
  for (const [removed, reader, named] of cases) {
    const file = copyWithout(removed)
    let message = ""
    try {
      reader(file)
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    expect(message).toContain(named)
    expect(message).toContain(file)
  }
})
