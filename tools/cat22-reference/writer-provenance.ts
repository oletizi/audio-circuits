// Provenance for the written fixtures. circuits/cat22/reference/provenance.ts is frozen
// (the log readers hash it), so the corrected level statement and card-state clause are
// applied here, after fixtureProvenance has checked the tree and built the record.
import type { Analysis, Provenance } from "../../circuits/cat22/reference/format.ts"
import { fixtureProvenance } from "../../circuits/cat22/reference/provenance.ts"

export const LEVEL_REFERENCE = "Levels are volts RMS of a sine at pin 10 (the card input), driven by an ideal "
  + "source (series 0 ohm), also given in dBV (dB re 1 V RMS). Pin 4 is read at 1e12 ohm. The relation to "
  + "Dolby Level is open (U37, docs/cat22/unresolved-card-model.md); no level here is dB re Dolby Level."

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
