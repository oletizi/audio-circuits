/**
 * A PARITY TYPE AT KiCad's CAP (controller ruling R44, CR-SEED-PARITY-CAP): KiCad 10.0.5 reports at most 199 findings
 * of one type. When a type comes back at exactly 199, `schematic-parity` passes only if its detail states the
 * truncation AND `model-parity-drc` ran and passed on the same board; otherwise it is `refused`.
 */
import { describe, expect, test } from "bun:test"
import type { ReportItem } from "../../tools/pcb/drc-report.ts"
import { applyParityCap, cappedTypes, KICAD_PER_TYPE_CAP, PARITY_CAP_NOTE, type CheckResult } from "../../tools/pcb/run-checks.ts"

const item = (type: string): ReportItem => ({ description: "x", severity: "warning", type })
const parity = (status: CheckResult["status"]): CheckResult => ({ name: "schematic-parity", status, detail: "199 parity finding(s)" })
const modelParity = (status: CheckResult["status"]): CheckResult => ({ name: "model-parity-drc", status, detail: "model" })

describe("a parity type at KiCad's cap (R44)", () => {
  test("a type at exactly the cap is found, and one under it is not", () => {
    expect(KICAD_PER_TYPE_CAP).toBe(199)
    const items = [...Array.from({ length: 199 }, () => item("net_conflict")), ...Array.from({ length: 3 }, () => item("extra_footprint"))]
    expect(cappedTypes(items)).toEqual(["net_conflict"])
    expect(cappedTypes(items.slice(1))).toEqual([])
  })

  test("at the cap, parity passes only with the truncation stated and model-parity-drc passed", () => {
    const passed = applyParityCap([parity("pass"), modelParity("pass")], ["net_conflict"])
    const p = passed.find((c) => c.name === "schematic-parity")
    expect(p?.status).toBe("pass")
    expect(p?.detail).toContain(PARITY_CAP_NOTE)
    expect(PARITY_CAP_NOTE).toBe("KiCad reported 199, its per-type cap; the rest are judged by model-parity-drc")

    for (const status of ["fail", "refused"] as const) {
      const out = applyParityCap([parity("pass"), modelParity(status)], ["net_conflict"]).find((c) => c.name === "schematic-parity")
      expect({ status, result: out?.status }).toEqual({ status, result: "refused" })
      expect(out?.detail).toContain(PARITY_CAP_NOTE)
    }
    const missing = applyParityCap([parity("pass")], ["net_conflict"]).find((c) => c.name === "schematic-parity")
    expect(missing?.status).toBe("refused")

    // A failing parity stays failing; no cap leaves the result as it was.
    expect(applyParityCap([parity("fail"), modelParity("pass")], ["net_conflict"]).find((c) => c.name === "schematic-parity")?.status).toBe("fail")
    expect(applyParityCap([parity("pass"), modelParity("fail")], [])).toEqual([parity("pass"), modelParity("fail")])
  })
})
