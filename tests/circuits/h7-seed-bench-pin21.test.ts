/**
 * Seed pin 21 (VREF_A): the load this board puts on it, against the contract's VREF_A limits as the reference
 * (final review M3; CR-SEED-PIN21-LOAD in docs/h7-seed-prototype/decisions.md; `circuits/h7-seed-bench/pin21.ts`).
 */
import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import path from "node:path"
import type { Network } from "../../lib/model/index.ts"
import { capacitor, diode, resistor } from "../../circuits/h7-platform/pedal/build.ts"
import { h7SeedBench } from "../../circuits/h7-seed-bench/board.ts"
import { CERAMIC_100N, LED_KEPT } from "../../circuits/h7-seed-bench/parts.ts"
import { PIN21_BUDGET_V, PIN21_NET, VREF_A_LIMITS, pin21Budget } from "../../circuits/h7-seed-bench/pin21.ts"
import { benchRig } from "../../circuits/h7-seed-bench/rig.ts"

/** The all-pots rig: the pots are off the bench board, wired to the junctions (bench plan Task 3), so this is where they are. */
const BOARD = benchRig(["pot", "pot", "pot", "pot", "pot", "pot"])
const FP = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal"

function withExtra(n: Network, extra: Network["components"][number]): Network {
  return { ...n, components: [...n.components, extra] }
}

describe("the load on Seed pin 21", () => {
  const b = pin21Budget(BOARD, PIN21_BUDGET_V)

  test("pin 21's net is the contract's VREF_A", () => {
    expect(PIN21_NET).toBe("VREF_A")
  })

  test("every load is counted: six pot tops, the ring reference, U_EXP, C_EXP and the HW_REV divider; the six junction pads and the VREF_A test pad draw nothing of their own", () => {
    const roles = b.rows.map((r) => r.role).sort()
    expect(roles).toEqual([
      "decoupling", "divider to HW_REV", "expression follower supply", "expression ring reference",
      ...Array<string>(6).fill("junction pad"),
      "pot top", "pot top", "pot top", "pot top", "pot top", "pot top", "test pad",
    ])
  })

  test("the figures at 3.513 V: 5.838 mA continuous, 9.387 mA peak, 0.1 uF", () => {
    // Pots 6 x 3.513 / 8.0k = 2.635; ring (3.513 + 5) / 3.267k + 100 uA = 2.706; U_EXP 2 x 170 uA = 0.340;
    // HW_REV 3.513 / 22.27k = 0.158. Peak adds U_EXP charging its 1.00k / 100 nF filter, 3.513 / 0.99k = 3.548.
    expect(b.continuousA * 1e3).toBeCloseTo(5.838, 3)
    expect(b.peakA * 1e3).toBeCloseTo(9.387, 3)
    expect(b.capacitanceF * 1e6).toBeCloseTo(0.1, 9)
  })

  test("inside the contract's VREF_A limits: x 1.5 under 10 mA, the peak under 15 mA, the capacitance under 4 uF", () => {
    expect(b.continuousA * VREF_A_LIMITS.margin).toBeLessThanOrEqual(VREF_A_LIMITS.maxContinuousA)
    expect(b.peakA).toBeLessThanOrEqual(VREF_A_LIMITS.maxTransientA)
    expect(b.capacitanceF).toBeLessThanOrEqual(VREF_A_LIMITS.maxExternalCapacitanceF)
  })

  test("VREF_A_LIMITS are module-interface.json's VREF_A limits", () => {
    const raw: unknown = JSON.parse(readFileSync(path.join(import.meta.dir, "../../circuits/h7-platform/module-interface.json"), "utf8"))
    const found = JSON.stringify(raw).match(/"net":"VREF_A","pin":21[\s\S]*?"limits":(\{[\s\S]*?"maxExternalCapacitanceUf":\{"value":([0-9.]+))/)
    if (found === null) throw new Error("module-interface.json has no VREF_A limits block")
    const block = found[1] ?? ""
    const value = (key: string): number => {
      const m = block.match(new RegExp(`"${key}":\\{"value":([0-9.]+)`))
      if (m?.[1] === undefined) throw new Error(`module-interface.json VREF_A limits lack ${key}`)
      return Number(m[1])
    }
    expect(value("maxContinuousMa") / 1e3).toBe(VREF_A_LIMITS.maxContinuousA)
    expect(value("maxTransientMa") / 1e3).toBe(VREF_A_LIMITS.maxTransientA)
    expect(value("maxTransientMs") / 1e3).toBe(VREF_A_LIMITS.maxTransientS)
    expect(value("maxExternalCapacitanceUf") / 1e6).toBe(VREF_A_LIMITS.maxExternalCapacitanceF)
  })
})

describe("negative controls", () => {
  test("the bare board, whose pots are off it, is refused naming a junction rather than budgeted with no pots", () => {
    expect(() => pin21Budget(h7SeedBench(), PIN21_BUDGET_V)).toThrow(/panel_jn_pos1.*panel_rv_pos1/)
  })

  test("a load with no stated role on pin 21 is refused, naming it", () => {
    const led = diode("stray_led", PIN21_NET, "STRAY", LED_KEPT, "negative control")
    expect(() => pin21Budget(withExtra(BOARD, led), PIN21_BUDGET_V)).toThrow(/stray_led/)
  })
  test("a second capacitor on pin 21 is counted in the capacitance", () => {
    const extra = capacitor("extra_c", "100n", PIN21_NET, "GND", CERAMIC_100N, "negative control")
    expect(pin21Budget(withExtra(BOARD, extra), PIN21_BUDGET_V).capacitanceF * 1e6).toBeCloseTo(0.2, 9)
  })
  test("a resistor from pin 21 with no resistor to GND behind it is refused", () => {
    const r = resistor("stray_r", "10k", PIN21_NET, "FLOATING", { mpn: "x", footprint: FP, symbol: "Device:R" }, "negative control")
    expect(() => pin21Budget(withExtra(BOARD, r), PIN21_BUDGET_V)).toThrow(/stray_r/)
  })
})
