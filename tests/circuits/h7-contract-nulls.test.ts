/**
 * CONTRACT-FREEZE blocker 10 (docs/h7-platform/open-items.md, the CONTRACT-FREEZE row):
 * every null in module-interface.json, enumerated and classified on every run, so no
 * count of them lives in prose.
 */
import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { CONTRACT_PATH, enumerateContractNulls } from "../../tools/h7-contract/contract-nulls.ts"
import { classifyContractNulls } from "../../tools/h7-contract/contract-null-classes.ts"

const TEXT = readFileSync(CONTRACT_PATH, "utf8")
const LINES = TEXT.split("\n")

function countNulls(v: unknown): number {
  if (v === null) return 1
  if (Array.isArray(v)) return v.reduce((s: number, x: unknown) => s + countNulls(x), 0)
  if (typeof v === "object") return Object.values(v).reduce((s: number, x: unknown) => s + countNulls(x), 0)
  return 0
}

describe("the contract's nulls (CONTRACT-FREEZE blocker 10)", () => {
  test("the scanner finds as many nulls as JSON.parse holds", () => {
    const parsed: unknown = JSON.parse(TEXT)
    expect(enumerateContractNulls(TEXT).length).toBe(countNulls(parsed))
  })

  test("each null sits on the line it is reported on, as the value of its key", () => {
    for (const n of enumerateContractNulls(TEXT)) {
      expect(LINES[n.line - 1]).toContain(`"${n.key}": null`)
    }
  })

  test("a null inside a string is not counted", () => {
    expect(enumerateContractNulls('{"a": "null", "b": null, "c": ["x \\"null\\""]}').map((n) => n.path)).toEqual(["b"])
  })

  test("every null is inside pins[] and classified", () => {
    const all = classifyContractNulls(TEXT)
    expect(all.every((n) => n.pin !== null)).toBe(true)
    expect(all.every((n) => n.basis.length > 0)).toBe(true)
  })

  const withStatus = (s: string): string[] =>
    classifyContractNulls(TEXT)
      .filter((n) => n.status === s)
      .map((n) => `${n.pin}.${n.key}`)

  // Blocker 10 is closed when no null is missing. These 19 were missing under SPLIT line 475's
  // literal "power and NC" and the per-pin current fields' "Where relevant"; the owner decision
  // OWNER-CONTRACT-PIN-NULLS (decisions.md, 2026-11-30) settles them: a null current on a power,
  // reference or ground pin means the rail's limit in rails[], and a null port field means no
  // MCU port. Pinned so a new missing null, or one the ruling does not cover, shows up here.
  test("no null is missing", () => {
    expect(withStatus("missing")).toEqual([])
  })

  test("the nulls the owner's ruling settles are exactly these, each citing it", () => {
    const ruled = classifyContractNulls(TEXT).filter((n) => n.status === "ruled")
    expect(ruled.every((n) => n.basis.startsWith("OWNER-CONTRACT-PIN-NULLS"))).toBe(true)
    expect(withStatus("ruled")).toEqual([
      "20.maxSourceCurrent",
      "20.maxSinkCurrent",
      "20.seedMcuPin",
      "20.moduleMcuPin",
      "20.function",
      "20.resetState",
      "21.maxSourceCurrent",
      "21.seedMcuPin",
      "21.moduleMcuPin",
      "21.function",
      "21.resetState",
      "38.maxSourceCurrent",
      "39.maxSinkCurrent",
      "40.maxSourceCurrent",
      "40.maxSinkCurrent",
      "40.seedMcuPin",
      "40.moduleMcuPin",
      "40.function",
      "40.resetState",
    ])
  })

  // Derived nulls rest on a step this classifier's author chose. They are not a closure:
  // each stands only once a reviewer who did not class it accepts it (controller ruling 15).
  // ACCEPTED: the final whole-branch review of the h7 carrier loopback plan, which classed
  // none of them, accepted all 21 below on 2026-11-30 (final-review.md, in the plan's
  // execution record), asking only for the extra citations pins 38 and 39 now carry.
  // The acceptance is of exactly this list: pinned so that any reclass, or any new derived
  // null, shows up as a change here and needs an independent reviewer again.
  test("the nulls classed derived, accepted by the final whole-branch review on 2026-11-30, are exactly these", () => {
    expect(withStatus("derived")).toEqual([
      "16.maxSourceCurrent",
      "16.maxSinkCurrent",
      "16.resetState",
      "17.maxSourceCurrent",
      "17.maxSinkCurrent",
      "17.resetState",
      "18.maxSourceCurrent",
      "18.maxSinkCurrent",
      "18.resetState",
      "19.maxSourceCurrent",
      "19.maxSinkCurrent",
      "19.resetState",
      "21.maxSinkCurrent",
      "38.maxSinkCurrent",
      "38.moduleMcuPin",
      "38.function",
      "38.resetState",
      "39.maxSourceCurrent",
      "39.moduleMcuPin",
      "39.function",
      "39.resetState",
    ])
  })

  test("the contract lines the missing entries cite hold the rail limits they name", () => {
    const at = (line: number): string => LINES[line - 1] ?? ""
    expect(at(144)).toContain('"maxSteadyCurrentMa"')
    expect(at(150)).toContain('"maxPeakCurrentMa"')
    expect(at(246)).toContain('"maxContinuousMa"')
    expect(at(312)).toContain('"maxContinuousMa"')
    expect(at(318)).toContain('"maxTransientMa"')
  })

  test("the architecture.md lines the classification cites still say what it reads from them", () => {
    const arch = readFileSync(new URL("../../docs/h7-platform/architecture.md", import.meta.url), "utf8").split("\n")
    expect(arch[190]).toContain("40 pins − 5 power, reference and ground")
    expect(arch[269]).toContain("For each signal pin")
    expect(arch[275]).toContain("a reason when reserved")
    expect(arch[287]).toContain("no signal, no function, no port")
    expect(arch[288]).toContain("VREF_A takes only")
    expect(arch[289]).toContain("3V3_D takes only")
    expect(arch[290]).toContain("VIN_MOD is driven only")
  })
})
