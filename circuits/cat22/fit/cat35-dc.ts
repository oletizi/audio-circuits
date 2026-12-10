// DC figures for the Cat. 35 fixtures, from one run (controller ruling R5): the encoder
// composition's DC operating point, mode "none", at the stage-a start values
// (CAT35_STAGE_A_START, all four bands) and the 2N5457 stand-in FET (STAND_IN_FET, read
// from SPF321.spice; not the fitted SPF321_SHUNT, which Task 4 re-checks), rails at
// CAT22_ENCODER_RAILS, R502/R583/?M9-1 at their working values, pin 10 at DC 0. Produced by
// `bun run tools/cat22-cat35-dc-run.ts` (ngspice via eecircuit-engine 1.5.8) and stored as
// numbers, rounded to the microvolt; tests/circuits/cat22-cat35-harness.test.ts re-runs it
// and checks the record.
//
// The drive pins sit before the compressors' input coupling capacitors (Cn00), so the AOT
// values do not set them; the outputs and the common line do depend on them, and Task 4
// re-checks all three with the fitted values. Class: Simulated (from Estimated models).
import type { BandNumber } from "../index.ts"

// Each band's drive pin (CAT35_PINS.drive: pin F, J, M, S).
export const CAT35_PIN_DC: Readonly<Record<BandNumber, number>> = {
  1: 10.383216, 2: 7.630540, 3: 9.312882, 4: 9.308527,
}

// summation_common_line: recorded, not forced onto the line by the harness.
export const CAT35_SUMMING_DC = 7.468958

// Each compressor output (CAT35_PINS.output: pin B, H, L, R): the return for the undriven
// bands' Rn09 in the harness.
export const CAT35_OUTPUT_DC: Readonly<Record<BandNumber, number>> = {
  1: 7.478667, 2: 7.460649, 3: 7.480137, 4: 7.480115,
}
