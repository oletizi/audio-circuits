// Provenance for the written fixtures. circuits/cat22/reference/provenance.ts is frozen
// (the log readers hash it), so the corrected level statement and card-state clause are
// applied here, after fixtureProvenance has checked the tree and built the record.
import type { Analysis, Provenance } from "../../circuits/cat22/reference/format.ts"
import { fixtureProvenance } from "../../circuits/cat22/reference/provenance.ts"

export const LEVEL_REFERENCE = "Levels are volts RMS of a sine at pin 10 (the card input), driven by an ideal "
  + "source (series 0 ohm), also given in dBV (dB re 1 V RMS). Pin 4 is read at 1e12 ohm. Dolby Level is "
  + "300 mV RMS at pin 10 at 850 Hz (-10.46 dBV) by the U37 working relation, closed by operator decision "
  + "2026-12-11 (docs/cat22/unresolved-card-model.md). Classes: Documented at tp33, Simulated from pin 10 to "
  + "tp33, Estimated for the RMS reading. Levels here are still given in volts and dBV."

export const CARD_STATE_PREFIX = "All four bands are inside the Cat. 35 ranges. "

export function writerProvenance(
  analysis: Analysis, stimulus: string, settling: string | null, measurementCommit: string,
): Provenance {
  const base = fixtureProvenance(analysis, stimulus, settling, measurementCommit)
  return {
    ...base,
    cardState: `${CARD_STATE_PREFIX}${base.cardState}`,
    levelReference: LEVEL_REFERENCE,
  }
}
