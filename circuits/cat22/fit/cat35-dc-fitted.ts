// DC figures for the Cat. 35 fixtures at the fitted card (fitting plan, Task 4): the encoder
// composition's DC operating point, mode "none", at the fitted values (CAT22_FITTED_VALUES)
// and the fitted FET (CAT22_FITTED_FET), rails at CAT22_ENCODER_RAILS, R502/R583/?M9-1 at
// their working values, pin 10 at DC 0. Produced by
// `bun run tools/cat22-cat35-dc-run.ts --fitted` (ngspice via eecircuit-engine 1.5.8) and
// stored as numbers, rounded to the microvolt; tests/circuits/cat22-encoder-fitted.test.ts
// re-runs it and checks the record.
//
// Why a second record: Task 4's 1% re-check of the R5 record (cat35-dc.ts, stage-a start
// values and the stand-in FET) failed at the fitted values on the output DCs (up to 1.65%)
// and the common line (1.21%); docs/cat22/fitting.md, "Task 4". The R5 record stays as it
// is: Task 2's checks and the fit itself were made with it. Class: Simulated (from Estimated
// models).
import type { BandNumber } from "../index.ts"

export interface Cat35DcRecord {
  readonly pin: Readonly<Record<BandNumber, number>> // each band's drive pin (pin F, J, M, S)
  readonly output: Readonly<Record<BandNumber, number>> // each compressor output (pin B, H, L, R)
  readonly summing: number // summation_common_line
}

export const CAT35_FITTED_DC: Cat35DcRecord = {
  pin: { 1: 10.383172, 2: 7.630534, 3: 9.312792, 4: 9.308435 },
  output: { 1: 7.386616, 2: 7.447276, 3: 7.360993, 4: 7.356756 },
  summing: 7.378603,
}
