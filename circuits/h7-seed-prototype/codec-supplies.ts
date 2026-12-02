/**
 * The board-codec configuration's supply figures (h7 Seed prototype plan, Task 6; ruling
 * CR-SEED-CODEC-PATH-SUPPLY in docs/h7-seed-prototype/decisions.md). With the codec path fitted, U_OUT (an
 * OPA1688 dual) loads VA_PROTO, and the codec path's 5V_A LDO loads VIN_9V; CR-SEED-POWER-ENTRY leaves the
 * VIN_9V diode's share to this task. Every figure carries its source, and
 * tests/circuits/h7-seed-prototype-codec-path.test.ts re-runs each calculation on Task 5's own figures
 * (`supplies.ts`).
 */
import {
  type Figure, TLC2272, VA_ALLOCATION, VA_RESISTORS, schottkyVf, vin9vCurrentWith,
} from "./supplies.ts"

const fig = (value: number, source: string): Figure => ({ value, source })

const SBOS724A = "TI SBOS724A (OPA1688)"

/** OPA1688IDR, U_OUT and U_ADC (parts.md:105), as analog.md carries SBOS724A's guaranteed figures. */
export const OPA1688_FIG = {
  iqMaxPerChannelA: fig(0.002, `analog.md:142 (${SBOS724A} IQ maximum over -40 to 85 C, 2 mA per channel)`),
  linearEdgeV: fig(0.35, `analog.md:105 (${SBOS724A} section 7.5: guaranteed linear (V-) + 0.35 V to (V+) - 0.35 V at RL = 10 kOhm, -40 to 85 C)`),
  vosMaxV: fig(0.0016, `analog.md:105 (${SBOS724A} VOS maximum over -40 to 85 C, 1.6 mV)`),
  /** The difference amplifier's noise gain, which multiplies its offset at the output. */
  noiseGain: fig(2, "analog.md:105 (1.6 mV x noise gain 2 (difference amp))"),
  channelOutputA: fig(VA_ALLOCATION.channelOutputA.value, `CR-SEED-VA-PROTO's per-channel output allocation (${VA_ALLOCATION.channelOutputA.source}), taken for U_OUT's two channels`),
} as const

/** The codec path's 5V_A, from the full design's TPS7A4901 LDO on VIN_9V (power.md section 7). */
export const CODEC_5VA = {
  voutV: fig(5.024, "power.md:474 (32.4 kOhm over 10.0 kOhm, VFB 1.185 V: 5.024 V)"),
  dropoutV: fig(0.6, "power.md:474 (dropout <= 600 mV at 150 mA)"),
  /**
   * power.md:476's 60.75 mA: codec VCC 36 mA, ADC drivers 4 + 1 mA, VBIAS dividers 2.51 mA, LDO feedback
   * 0.12 mA, the codec domain's 17.15 mA, and 0.006 mA for the full design's supervisor U_PF, which the
   * prototype does not have; carried whole, 6 uA over.
   */
  loadA: fig(0.06075, "power.md:476 (5V_A load on the split pedal, 60.75 mA)"),
  /** A typical figure, taken as an allowance: power.md publishes no maximum. */
  ldoGroundA: fig(0.0008, "power.md:478 (IGND 0.8 mA typical)"),
} as const

/** U_OUT's load on VA_PROTO: the dual's quiescent current and both channels' output allocation. */
export function codecVaExtraA(): number {
  return 2 * OPA1688_FIG.iqMaxPerChannelA.value + 2 * OPA1688_FIG.channelOutputA.value
}

/** What the codec path adds through the VIN_9V diode: U_OUT's VA_PROTO load and the 5V_A LDO's input. */
export function codecVin9vExtraA(): number {
  return codecVaExtraA() + CODEC_5VA.loadA.value + CODEC_5VA.ldoGroundA.value
}

/** VIN_9V, the 5V_A LDO's input, at its lowest with the codec path fitted. */
export function ldoInputMin(adapterV: number): number {
  return adapterV - schottkyVf(vin9vCurrentWith(adapterV, codecVin9vExtraA()))
}

/**
 * The largest symmetric swing U_OUT is guaranteed on VA_PROTO = `va`, about VMID_PROTO: VA/2 from Task 5's
 * two 1 % resistors plus its TLC2272 buffer's offset (as `stageHeadroom` takes it), less U_OUT's own offset
 * at noise gain 2, inside SBOS724A's guaranteed-linear edge on each side (analog.md:105's method). The edge
 * is stated at RL = 10 kOhm; U_OUT's real load is the common output stage's input (Task 8), not known here.
 */
export function codecOutputHeadroom(va: number): number {
  const tol = VA_RESISTORS.tolerance.value
  const offset = OPA1688_FIG.vosMaxV.value * OPA1688_FIG.noiseGain.value
  const vmidHi = va * (1 + tol) / 2 + TLC2272.vioMax.value + offset
  const vmidLo = va * (1 - tol) / 2 - TLC2272.vioMax.value - offset
  const edge = OPA1688_FIG.linearEdgeV.value
  return 2 * Math.min(va - edge - vmidHi, vmidLo - edge)
}
