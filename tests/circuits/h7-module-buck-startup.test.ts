/**
 * CONTRACT-FREEZE blocker 7, start-up half (R-18; open-items.md MODULE-BUCK-LOOP-STARTUP):
 * the module buck's soft-start demand with the module's whole 3V3 capacitance plus the
 * contract's external capacitance, against its current-limited output (SLUSEA4D Eq. 11, 12).
 * The loop-stability half is not computed: SLUSEA4D gives no model for it.
 */
import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { h7Module } from "../../circuits/h7-platform/module-board.ts"
import { LOOP_STABILITY_MISSING, contractExternalCapacitance_F, moduleBuckStartup } from "../../circuits/h7-platform/module-buck-startup.ts"

const CONTRACT = join(import.meta.dir, "../../circuits/h7-platform/module-interface.json")

describe("module 3V3 buck start-up with the contract's external capacitance (blocker 7)", () => {
  test("the external capacitance is read from the contract's 3V3_D and VREF_A rails", () => {
    const lines = readFileSync(CONTRACT, "utf8").split("\n")
    expect(lines[257]).toContain('"maxExternalCapacitanceUf"')
    expect(lines[258]).toContain('"value": 10')
    expect(lines[329]).toContain('"maxExternalCapacitanceUf"')
    expect(lines[330]).toContain('"value": 4')
    expect(contractExternalCapacitance_F(CONTRACT).map((e) => [e.net, Math.round(e.farads * 1e12) / 1e6])).toEqual([
      ["3V3_D", 10],
      ["VREF_A", 4],
    ])
  })

  test("the soft-start demand at its worst corner stays under the current-limited output at its minimum", () => {
    const b = moduleBuckStartup(h7Module(), CONTRACT)
    expect(b.moduleCapacitance_F).toBeLessThanOrEqual(150e-6)
    expect(b.demand_A).toBeLessThan(b.outputLimitMin_A)
    console.log(
      `module ${(b.moduleCapacitance_F * 1e6).toFixed(1)} uF + external ${(b.externalCapacitance_F * 1e6).toFixed(1)} uF, x1.2 = ${(b.worstCapacitance_F * 1e6).toFixed(1)} uF; ` +
        `tSS fastest ${(b.tssFastest_s * 1e3).toFixed(3)} ms; charge ${(b.chargeCurrent_A * 1e3).toFixed(1)} mA + load 1338 mA = ${(b.demand_A * 1e3).toFixed(0)} mA; ` +
        `ripple ${b.rippleMax_A.toFixed(3)} A; limit min ${b.outputLimitMin_A.toFixed(3)} A`,
    )
  })

  test("the loop-stability half says what the data sheet lacks", () => {
    expect(LOOP_STABILITY_MISSING).toContain("no small-signal model")
  })
})
