/**
 * The figures the Seed prototype's panel and I/O are checked against (h7 Seed prototype plan, Task 9), each with its
 * source, and the calculations that use them. `tests/circuits/h7-seed-prototype-panel-io.test.ts` re-runs every one;
 * docs/h7-seed-prototype/decisions.md (CR-SEED-PANEL, CR-SEED-MIDI, CR-SEED-IO, CR-SEED-HW-REV) records the rulings
 * they serve. The 3.3 V rail's highest voltage is Task 5's (`rail3v3MaxV`, RECOM's +/-3 % typical).
 */
import type { Network } from "../../lib/model/index.ts"
import { HW_REV_PROTOTYPE, MIDI_VALUES } from "./blocks/io.ts"
import { LED_RESISTOR_OHMS } from "./blocks/panel.ts"
import { supplyRoot } from "./pin38.ts"
import { R78E_3V3, rail3v3MaxV } from "./supplies.ts"

/** CR-SEED-PASSIVES: MFR-25FBF52, 1 %. */
const TOL = 0.01

/** The 3.3 V rail's lowest voltage: nominal less RECOM's +/-3 % typical (p. I-2), the only figure it publishes. */
export function rail3v3MinV(): number {
  return R78E_3V3.vout.value * (1 - R78E_3V3.accuracy.value)
}

/**
 * Each LED's current at its highest: the rail's highest, the WP7113ID's 1.6 V forward-voltage allowance (power.md:458,
 * CTL-06's floor: the data sheet publishes no minimum VF), the 100 ohm resistor 1 % low, the switch taken as 0 ohm.
 */
export function ledCurrentMax(): number {
  return (rail3v3MaxV() - 1.6) / (LED_RESISTOR_OHMS * (1 - TOL))
}

/** The MIDI OUT loop's resistances: RA four 130 ohm in parallel, RC 10 ohm (power.md:460, CA-033 p. 5). */
function raOhms(): number {
  return MIDI_VALUES.raEachOhms / MIDI_VALUES.raCount
}

/**
 * The MIDI OUT loop current at its highest into a CA-033 receiver: the rail's highest; RA and RC 1 % low; the
 * receiver's 220 ohm 5 % low and 1.4 V forward drop, the figures power.md:443 takes the 8.46 mA allocation on
 * (CA-033 p. 4: "an LED in series with a 220 ohm resistor"); Q_MIDI taken as 0 ohm.
 */
export function midiLoopCurrentMax(): number {
  return (rail3v3MaxV() - 1.4) / ((raOhms() + MIDI_VALUES.rcOhms) * (1 - TOL) + 220 * 0.95)
}

/** The MIDI OUT current with ring (DIN pin 4) shorted to GND: the rail's highest through RA 1 % low (power.md:446's case). */
export function midiShortCurrentMax(): number {
  return rail3v3MaxV() / (raOhms() * (1 - TOL))
}

/** Q_MIDI's gate pull-up current while the buffer holds the gate low: the rail's highest through R_MGP 1 % low. */
export function midiGateCurrentMax(): number {
  return rail3v3MaxV() / (MIDI_VALUES.rMgpOhms * (1 - TOL))
}

/**
 * LP0701N3-G figures (Microchip DS20005447A, 2018). p. 2: VGS(th) -0.5 V minimum magnitude, a -4 mV/C maximum change
 * with temperature; p. 3 AC characteristics: CISS 250 pF and CRSS 60 pF maximum.
 */
export const LP0701 = {
  vthMinMagnitudeV: 0.5,
  vthTempcoVPerC: 0.004,
  cissMaxF: 250e-12,
  crssMaxF: 60e-12,
} as const

/**
 * Q_MIDI's turn-off at the hot threshold, the full design's method (power.md:460): R_MGP 1 % high charges CISS + CRSS
 * (both maxima) from 0 V until the gate is within |VGS(th)| of the source, at 85 C (|VGS(th)| 0.5 V less 60 C x 4 mV,
 * 0.26 V) and the rail's highest. CA-033 p. 2: rise and fall times under 2 us.
 */
export function midiGateTurnOffS(): number {
  const vth = LP0701.vthMinMagnitudeV - LP0701.vthTempcoVPerC * (85 - 25)
  const tau = MIDI_VALUES.rMgpOhms * (1 + TOL) * (LP0701.cissMaxF + LP0701.crssMaxF)
  return tau * Math.log(rail3v3MaxV() / vth)
}

/**
 * H11L1M figures (onsemi H11L3M/D Rev. 4, September 2024). p. 3: IF(on) 1.6 mA maximum (RL 270 ohm, VCC 5 V, 25 C),
 * note 2's 10 % guard band; VF 1.5 V maximum at 10 mA and 0.75 V minimum at 0.3 mA; p. 2 IF 30 mA continuous maximum.
 * IF(on) at the board's 3.3 V VCC is only the typical p. 4 Fig. 2, which falls below the 5 V value there: not a
 * guaranteed figure, so the 5 V maximum is used.
 */
export const MIDI_IN_FIGURES = {
  ifOnMaxA: 0.0016,
  ifMaxA: 0.030,
  vfMaxV: 1.5,
  vfMinV: 0.75,
} as const

/** The two CA-033 senders (p. 2 Figure 1 table): VTX and RA, RC at +/-5 %. */
const SENDERS = {
  "3.3V": { vMin: 3.3 * 0.95, vMax: 3.3 * 1.05, ra: 33, rc: 10 },
  "5V": { vMin: 5 * 0.9, vMax: 5 * 1.1, ra: 220, rc: 220 },
} as const

/** The opto LED's forward current from a CA-033 sender, through RB (1 %) and the sender's RA + RC (5 %). */
export function midiInForwardCurrent(sender: keyof typeof SENDERS): { readonly min: number; readonly max: number } {
  const s = SENDERS[sender]
  const rb = MIDI_VALUES.rbOhms
  return {
    min: (s.vMin - MIDI_IN_FIGURES.vfMaxV) / ((s.ra + s.rc) * 1.05 + rb * (1 + TOL)),
    max: (s.vMax - MIDI_IN_FIGURES.vfMinV) / ((s.ra + s.rc) * 0.95 + rb * (1 - TOL)),
  }
}

/**
 * EXPR_DETECT over VREF_A with no plug (analog.md:340): VREF_A through the BAT43 (330 mV maximum at 2 mA, Vishay 85660
 * Rev. 2.2 p. 2, well above its current here), R_REF 3.30 kOhm 1 % high, the ring-normal, 1 kOhm 1 % high, into
 * 100 kOhm 1 % low. VREF_A taken at 3.3 V, the Seed's nominal (S-10: its tolerance is unpublished), and against VIH
 * 0.7 VDD (DS12110 Table 60, analog.md:340) with VDD taken equal to it.
 */
export function detectHighRatio(): number {
  const vref = 3.3
  const top = 3300 * (1 + TOL) + 1000 * (1 + TOL)
  const bottom = 100e3 * (1 - TOL)
  return ((vref - 0.33) * bottom / (top + bottom)) / vref
}

/**
 * HW_REV's worst-case ratio band, analog.md section 11's method: each resistor 1 % plus TCR 100 ppm/C x 65 C (0.65 %),
 * non-tracking; the ADC error budgeted at +/-1 % of full scale; pin leakage +/-250 nA x the Thevenin resistance over
 * VREF_A at 3.3 V; charge sharing 4 pF / 100 nF.
 */
export function hwRevBand(): { readonly nominal: number; readonly lo: number; readonly hi: number } {
  const t = 0.01 + 100e-6 * 65
  const top = HW_REV_PROTOTYPE.topOhm
  const bottom = HW_REV_PROTOTYPE.bottomOhm
  const nominal = bottom / (top + bottom)
  const thevenin = (top * bottom) / (top + bottom)
  const extra = 0.01 + (250e-9 * thevenin) / 3.3 + 4e-12 / 100e-9
  const lo = (bottom * (1 - t)) / (bottom * (1 - t) + top * (1 + t)) - extra
  const hi = (bottom * (1 + t)) / (bottom * (1 + t) + top * (1 - t)) + extra
  return { nominal, lo, hi }
}

/**
 * The capacitance on the R-78E's 3.3 V rail over a composed board: every capacitor with one end on a net whose
 * `supplyRoot` is `railNet` (the R-78E's output as the composed board names it) and the other on GND. RECOM R-78E-0.5
 * REV. 9/2025 p. I-1: 220 uF maximum capacitive load.
 */
export function rail3v3CapacitanceF(board: Network, railNet: string): number {
  let sum = 0
  for (const c of board.components) {
    if (c.kind !== "capacitor") continue
    const p = c.parameters
    const farads = "farads" in p && typeof p.farads === "number" ? p.farads : undefined
    const nets = c.units.flatMap((u) => Object.values(u.pins)).flatMap((conn) => (conn.kind === "net" ? [conn.net] : []))
    if (farads === undefined || nets.length !== 2) continue
    if (nets.includes("GND") && nets.some((n) => n !== "GND" && supplyRoot(board, n) === railNet)) sum += farads
  }
  return sum
}
