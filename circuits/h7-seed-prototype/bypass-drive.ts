/**
 * The bypass relays' coil drive on the Seed prototype (h7 Seed prototype plan, Task 8): the coil voltage with the
 * TN0702 switching both coils, and the drain's peak at turn-off. Ruling CR-SEED-BYPASS in
 * docs/h7-seed-prototype/decisions.md; tests/circuits/h7-seed-prototype-bypass.test.ts re-runs both.
 *
 * Each input is a cited figure. Where the data sheet states a row at a condition other than this circuit's, the figure
 * says so, and the result is a paper bound that bring-up checks (CR-SEED-BYPASS lists the measurements).
 */
import { R78E_3V3, rail3v3MaxV } from "./supplies.ts"

const OMRON = "Omron K106-E1-11 PDF p. 3 (G6K 3 VDC coil)"
const TN0702 = "Supertex DSFP-TN0702 C080813 p. 2"

/** The G6K-2P-Y-DC3 coil. */
export const COIL = {
  ratedV: 3, ohms: 91, tolerance: 0.1, mustOperateFraction: 0.8,
  source: `${OMRON}: 91 Ohm, must operate 80 % of rated; the -10 % resistance tolerance and the method are power.md:441`,
} as const

/** power.md:448: the 2.4 V must-operate voltage scaled for copper resistance to an 85 C coil, 2.978 V. */
export const COIL_HOT = { mustOperateV: 2.978, copperFactor: 2.978 / 2.4, coilC: 85, source: "power.md:448 (the coil's must-operate at an 85 C coil, 70 C ambient)" } as const

export const NFET = {
  /** RDS(on) maximum at VGS = 2.0 V, ID = 50 mA (25 C); the other guaranteed row is 2.5 Ohm at VGS 3.0 V, 200 mA. */
  rdsAt2V: 5.0, rdsRowGateV: 2.0, rdsRowAmps: 0.05,
  /** Change in RDS(on) with temperature, maximum 0.75 %/C (stated at VGS 5 V, 500 mA). */
  rdsTempcoPerC: 0.0075,
  bvdssV: 20,
  /**
   * BVDSS at -40 C over its 25 C value: p. 4 "BVDSS Variation with Temperature" (typical), a straight line from about
   * 0.914 at -50 C to 1.131 at 150 C read off the plot's grid, 0.925 at -40 C. A typical curve applied to the minimum.
   */
  bvdssColdFactor: 0.925,
  source: `${TN0702}: RDS(ON) 5.0 Ohm max at VGS 2.0 V / 50 mA, 2.5 Ohm at 3.0 V / 200 mA; dRDS 0.75 %/C max; BVDSS 20 V min`,
} as const

/**
 * The gate at RELAY_EN high: the full design's figure for the same 3.9 kOhm / 15.0 kOhm divider from the same MCU
 * family, 2.58 V at its 3V3_D minimum of 3.274 V (architecture.md:266). The Seed's own 3V3_D has no published
 * tolerance (contract S-2), so on the prototype this rests on the Seed's rail being at least that.
 */
export const GATE_MIN = { volts: 2.58, source: "architecture.md:266 (2.58 V at the 3V3_D minimum, the same divider); the Seed's 3V3_D tolerance is unpublished (contract S-2)" } as const

export interface CoilDrive {
  readonly vCoilMinV: number
  readonly gateMinV: number
  readonly rdsRowGateV: number
  /** The voltage across each coil at 25 C, both coils through the FET at its VGS = 2.0 V row. */
  readonly coilMinV: number
  readonly mustOperateV: number
  /** The same at an 85 C coil, with the FET's resistance raised by its tempco to 85 C. */
  readonly hotCoilV: number
  readonly hotMustOperateV: number
  /** The coils' current, both together, at 25 C. */
  readonly amps: number
}

/**
 * Coil voltage = V_COIL x Rc / (Rc + 2 RDS): both coils in parallel from V_COIL to RELAY_DRV, one FET to GND, so the FET
 * carries both currents. V_COIL at its lowest, 3.3 V less RECOM's +/-3 % typical (the only accuracy it publishes); Rc at
 * its -10 % (more current, more drop); RDS at the VGS = 2.0 V row, which is stated at 50 mA, below the ~70 mA here.
 */
export function coilDrive(): CoilDrive {
  const vCoilMin = R78E_3V3.vout.value * (1 - R78E_3V3.accuracy.value)
  const rc = COIL.ohms * (1 - COIL.tolerance)
  const rds = NFET.rdsAt2V
  const coilMinV = vCoilMin * rc / (rc + 2 * rds)
  const rcHot = rc * COIL_HOT.copperFactor
  const rdsHot = rds * (1 + NFET.rdsTempcoPerC * (COIL_HOT.coilC - 25))
  return {
    vCoilMinV: vCoilMin, gateMinV: GATE_MIN.volts, rdsRowGateV: NFET.rdsRowGateV,
    coilMinV, mustOperateV: COIL.ratedV * COIL.mustOperateFraction,
    hotCoilV: vCoilMin * rcHot / (rcHot + 2 * rdsHot), hotMustOperateV: COIL_HOT.mustOperateV,
    amps: (2 * vCoilMin) / (rc + 2 * rds),
  }
}

/** power.md:441: the coil's resistance at -40 C, x 0.755 of its 25 C value. */
const COLD_FACTOR = 0.755

/** 1N4148-TAP and 1N5242B, the suppressor per coil (CR-SEED-RELAY-DRIVER). */
export const SUPPRESSOR = {
  /** Vishay 81857 Rev. 1.6 p. 2: VF max 1 V at IF = 10 mA, the only forward-voltage row. */
  vfMaxV: 1.0, vfRowAmps: 0.01,
  /** onsemi 1N5221B/D Rev. 5 p. 2: 1N5242B VZ max 12.6 V at IZT 20 mA, ZZT max 30 Ohm. */
  vzMaxV: 12.6, izt: 0.02, zztOhms: 30,
  source: "Vishay 81857 Rev. 1.6 p. 2; onsemi 1N5221B/D Rev. 5 p. 2",
} as const

export interface FlybackPeak {
  readonly coilAmps: number
  readonly drainPeakV: number
  readonly bvdssV: number
  readonly detail: string
}

/**
 * The drain at turn-off: V_COIL at its highest, plus the diode's VF and the Zener's VZ at the coil current (VZ max plus
 * ZZT times the current above IZT). The current is one coil's, at -10 % resistance and cold (power.md:441's x 0.755 for
 * -40 C), the largest it can be. VF is the data sheet's 1 V row at 10 mA: at the coil's current it is not guaranteed.
 */
export function flybackPeak(): FlybackPeak {
  const vMax = rail3v3MaxV()
  const coilAmps = vMax / (COIL.ohms * (1 - COIL.tolerance) * COLD_FACTOR)
  const vz = SUPPRESSOR.vzMaxV + SUPPRESSOR.zztOhms * Math.max(0, coilAmps - SUPPRESSOR.izt)
  const drainPeakV = vMax + SUPPRESSOR.vfMaxV + vz
  // The current is taken at -40 C, so the breakdown is too (fix round 1): BVDSS falls as it gets colder.
  const bvdssV = NFET.bvdssV * NFET.bvdssColdFactor
  return {
    coilAmps, drainPeakV, bvdssV,
    detail: `${vMax.toFixed(3)} V + VF ${SUPPRESSOR.vfMaxV} V (the 10 mA row; at ${(coilAmps * 1e3).toFixed(1)} mA not guaranteed) + VZ ${vz.toFixed(2)} V = ` +
      `${drainPeakV.toFixed(2)} V against BVDSS ${bvdssV.toFixed(2)} V at -40 C (${NFET.bvdssV} V x ${NFET.bvdssColdFactor}, p. 4 typical)`,
  }
}
