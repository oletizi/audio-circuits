/**
 * The start-up half of CONTRACT-FREEZE blocker 7 (ruling R-18's "loop-stability and
 * start-up check of the module's 3V3 buck with its total capacitance plus the
 * contract's external capacitance"), computed from the TPS62933F data sheet.
 *
 * Source: TI SLUSEA4D (June 2021, revised August 2022), fetched 2026-11-30 from
 * https://www.ti.com/lit/ds/symlink/tps62933.pdf. It covers the TPS62933F (title and
 * p. 1). Every data-sheet figure below names its page.
 *
 * What it answers: during soft start the output follows the SS ramp only while
 * the current the ramp demands (charging all of the capacitance plus the load)
 * stays under the converter's current-limited output, SLUSEA4D Eq. 11 and 12
 * (p. 25). This computes that demand at its worst corner and the limit at its
 * minimum. It does NOT answer loop stability: SLUSEA4D gives no small-signal model
 * of its internal compensation (see `LOOP_STABILITY_MISSING`).
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import type { Network } from "../../lib/model/index.ts"
import { moduleCapacitance3v3 } from "./module-3v3-budget.ts"

/** The SLUSEA4D figures this check reads; every field is a number in SI units, named with its unit. */
export interface Slusea4dFigures {
  readonly issMax_A: number
  readonly vref_V: number
  readonly ihsLimitMin_A: number
  readonly ilsLimitMin_A: number
  readonly fswMin_Hz: number
  readonly table10_2TypicalCout_F: number
}

/** SLUSEA4D figures, each with its page. */
export const SLUSEA4D: Slusea4dFigures = {
  /** p. 7, §8.5, SS charge current ISS, TPS62933F, maximum. */
  issMax_A: 6.5e-6,
  /** p. 22, Eq. 6: tSS = CSS × VREF / ISS, VREF 0.8 V. */
  vref_V: 0.8,
  /** p. 6, §8.5, high-side current limit IHS_LIMIT, TPS62933 and TPS62933x, minimum. */
  ihsLimitMin_A: 4.2,
  /** p. 7, §8.5, low-side current limit ILS_LIMIT, TPS62933 and TPS62933x, minimum. */
  ilsLimitMin_A: 2.9,
  /** p. 7, §8.5, fSW with RT floating, minimum. */
  fswMin_Hz: 450e3,
  /**
   * p. 32, Table 10-2, VOUT 3.3 V, fSW 500 kHz, L 4.7 µH: typical effective COUT. Above the
   * table's values, p. 32 asks for "a careful study of start-up at full load and loop stability".
   */
  table10_2TypicalCout_F: 40e-6,
}

/** The module design inputs this check reads; every field is a number in SI units or a fraction. */
export interface ModuleBuckInputs {
  readonly css_F: number
  readonly cssTolerance: number
  readonly l_H: number
  readonly lTolerance: number
  readonly voutMax_V: number
  readonly vinMax_V: number
  readonly loadPeak_A: number
  readonly capacitanceAllowance: number
}

/** The module design's inputs, each with where it is recorded. */
export const MODULE_BUCK: ModuleBuckInputs = {
  /** power.md line 379: C_SS 33 nF, CL10B333KB8NNNC (K, ±10 %); the fastest tSS takes −10 %. */
  css_F: 33e-9,
  cssTolerance: 0.1,
  /** power.md line 376: L_BUCK 4.7 µH; the contract's ripple bound takes −20 % (module-interface.json line 267). */
  l_H: 4.7e-6,
  lTolerance: 0.2,
  /** module-interface.json line 241: 3V3_D maxV 3.513 V, the highest setpoint. */
  voutMax_V: 3.513,
  /** module-interface.json lines 138-139: VIN_MOD survivalV 18 V, continuous; the widest ripple (Eq. 15, used in Eq. 12). */
  vinMax_V: 18,
  /** power.md line 353: the module's 3V3 budget, about 892 mA; 1.5 × it is the peak the contract's VIN_MOD figures take. */
  loadPeak_A: 1.5 * 0.892,
  /**
   * An allowance, not a data-sheet figure: the capacitance sum is nominal
   * (CR-MODULE-3V3-SUM), so +20 % covers a ±20 % (M) MLCC at its high end.
   */
  capacitanceAllowance: 0.2,
}

export const LOOP_STABILITY_MISSING =
  "SLUSEA4D states the compensation is internal (p. 1; p. 16, §9.1: \"With the optimized internal loop compensation, the devices eliminate the external compensation components\") and gives no small-signal model of it: no error-amplifier transconductance, no compensation network values, no current-sense gain or slope compensation. Its only loop data are Table 10-2 (p. 32: at 3.3 V, 500 kHz, 4.7 µH, typical effective COUT 40 µF, minimum 15 µF), one measured response at 5 V and 3 A (Figure 10-7, p. 35: BW 49.4 kHz, PM 57°), and p. 32's statement that the maximum total output capacitance is in TI's \"TPS62933 Thermal Performance with SOT583 Package Application Report\" and that above Table 10-2's values \"a careful study of start-up at full load and loop stability must be performed\". So loop stability with the module's capacitance needs that application report, TI's small-signal model, or a measured Bode plot"

/** The contract's external capacitance on the module's 3V3 domain: 3V3_D and VREF_A, read from the file. */
export function contractExternalCapacitance_F(contractPath: string = join(import.meta.dir, "module-interface.json")): { readonly net: string; readonly farads: number }[] {
  const raw: unknown = JSON.parse(readFileSync(contractPath, "utf8"))
  if (typeof raw !== "object" || raw === null || !("rails" in raw) || !Array.isArray(raw.rails)) {
    throw new Error("module-buck-startup: the contract has no rails array; the external capacitance is read from rails[].limits.maxExternalCapacitanceUf")
  }
  const out: { net: string; farads: number }[] = []
  for (const net of ["3V3_D", "VREF_A"]) {
    const rail: unknown = raw.rails.find((r: unknown) => typeof r === "object" && r !== null && "net" in r && r.net === net)
    const v = typeof rail === "object" && rail !== null && "limits" in rail && typeof rail.limits === "object" && rail.limits !== null && "maxExternalCapacitanceUf" in rail.limits ? rail.limits.maxExternalCapacitanceUf : undefined
    const value = typeof v === "object" && v !== null && "value" in v ? v.value : undefined
    const unit = typeof v === "object" && v !== null && "unit" in v ? v.unit : undefined
    if (typeof value !== "number" || unit !== "uF") {
      throw new Error(`module-buck-startup: rails[${net}].limits.maxExternalCapacitanceUf is not a number in uF; R-18's check adds it to the module's own capacitance`)
    }
    out.push({ net, farads: value * 1e-6 })
  }
  return out
}

export interface StartupBound {
  readonly moduleCapacitance_F: number
  readonly externalCapacitance_F: number
  readonly worstCapacitance_F: number
  readonly tssFastest_s: number
  readonly chargeCurrent_A: number
  readonly demand_A: number
  readonly rippleMax_A: number
  /** The smaller of Eq. 11 and Eq. 12 at their minimum limits. */
  readonly outputLimitMin_A: number
}

/** The soft-start demand against the current-limited output, at the worst corner of each. */
export function moduleBuckStartup(module: Network, contractPath?: string): StartupBound {
  const moduleC = moduleCapacitance3v3(module).total_F
  const externalC = contractExternalCapacitance_F(contractPath).reduce((s, e) => s + e.farads, 0)
  const worstC = (moduleC + externalC) * (1 + MODULE_BUCK.capacitanceAllowance)
  const tss = (MODULE_BUCK.css_F * (1 - MODULE_BUCK.cssTolerance) * SLUSEA4D.vref_V) / SLUSEA4D.issMax_A
  const charge = (worstC * MODULE_BUCK.voutMax_V) / tss
  const lMin = MODULE_BUCK.l_H * (1 - MODULE_BUCK.lTolerance)
  const vin = MODULE_BUCK.vinMax_V
  const vout = MODULE_BUCK.voutMax_V
  // ΔIL. This is Eq. 15 (p. 30), the same ripple expression power.md line 376 cites "Eq. 15, 17"
  // for; Eq. 12 (p. 25) subtracts half of it from IHS_LIMIT, so the two citations name one quantity.
  const ripple = ((vin - vout) * vout) / (lMin * SLUSEA4D.fswMin_Hz * vin)
  const eq11 = (SLUSEA4D.ihsLimitMin_A + SLUSEA4D.ilsLimitMin_A) / 2
  const eq12 = SLUSEA4D.ihsLimitMin_A - ripple / 2
  return {
    moduleCapacitance_F: moduleC,
    externalCapacitance_F: externalC,
    worstCapacitance_F: worstC,
    tssFastest_s: tss,
    chargeCurrent_A: charge,
    demand_A: charge + MODULE_BUCK.loadPeak_A,
    rippleMax_A: ripple,
    outputLimitMin_A: Math.min(eq11, eq12),
  }
}
