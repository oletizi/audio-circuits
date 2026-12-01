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

  test("the nulls no line establishes as structural are exactly these", () => {
    const open = classifyContractNulls(TEXT)
      .filter((n) => n.status === "open")
      .map((n) => `${n.pin}.${n.key}`)
    expect(open).toEqual([
      "20.maxSourceCurrent",
      "20.maxSinkCurrent",
      "21.maxSourceCurrent",
      "38.maxSourceCurrent",
      "39.maxSinkCurrent",
      "40.maxSourceCurrent",
      "40.maxSinkCurrent",
    ])
  })

  test("the contract lines the open entries cite hold the rail limits they name", () => {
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
