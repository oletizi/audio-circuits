// The descriptive text of the control-voltage fixture (control-voltage-fixture.ts): quantity,
// method stimulus and settling, and the notes. Node names are read from the sheet through
// bandNodes, and the numbers from the run and the code's own constants.
import { REFERENCE_ENVIRONMENT } from "../../circuits/cat22/reference/network.ts"
import { CONTROL_VOLTAGE_STOPS } from "./control-voltage-jobs.ts"
import { CONTROL_AGREEMENT_VOLTS, CV_DRIVEN_LEVELS_DBV, CV_FREQUENCY_HZ, CV_WINDOW_CYCLES } from "./control-voltage-measure.ts"
import { bandNodes, GAIN_STAGE_BANDS } from "./gain-stage-deck.ts"
import type { Baseline } from "./gain-stage-deck.ts"
import { POINTS_PER_CYCLE, WINDOW_CYCLES } from "./settled.ts"

export const CV_QUANTITY = "Each band's control-line voltage (mean, minimum and maximum over the window) in the running "
  + "card, closed loop, with its rise above the zero-signal run; each band's compressor input and output AC RMS and "
  + "gain; and the card's pin-4 gain, at 1000 Hz"

function nodesText(): string {
  return GAIN_STAGE_BANDS.map((band) => {
    const n = bandNodes(band)
    return `band ${band}: control line ${n.control}, compressor input (stimulus net) ${n.stimulus}, compressor output net ${n.output}`
  }).join("; ")
}

const TERMINATION = `the stock refitted card as in C3 (record mode, rails ideal), pin 4 read at ${REFERENCE_ENVIRONMENT.load.ohms} ohm`

export function cvStimulus(): string {
  return `Sine at pin 10 (ideal source, 0 ohm, 0 V offset), ${CV_FREQUENCY_HZ} Hz, at ${CV_DRIVEN_LEVELS_DBV.join(", ")} dBV RMS, `
    + "and a zero-signal run (the same deck, sine amplitude 0). No node is forced and nothing is removed: the deck is C3's "
    + "own, referenceTransientDeck(\"stock\", NOMINAL, ...), with the loop closed. Saved and measured: pin 10, pin 4, and "
    + `per band, read from the sheet: ${nodesText()}. Termination: ${TERMINATION}.`
}

const STOPS = CONTROL_VOLTAGE_STOPS.join(", ")
const MV = CONTROL_AGREEMENT_VOLTS * 1000

export const CV_SETTLING = `One transient per stop from t = 0, stops of ${STOPS} s, ${POINTS_PER_CYCLE} points per cycle. `
  + `The window is the last ${CV_WINDOW_CYCLES} cycles before the stop. A driven run is settled at the first stop where `
  + `both hold: C3's rule on pin 4 (${WINDOW_CYCLES}-cycle windows ending at the stop and ${WINDOW_CYCLES} cycles earlier, `
  + `AC RMS agreeing within 0.2%), and, for every band, the control mean over the window and over the ${CV_WINDOW_CYCLES} `
  + `cycles before it agreeing within ${MV} mV. The zero-signal run is settled at the first stop where the control rule `
  + "holds for every band. C3's stop is the first stop where C3's rule alone holds; it is never later than the chosen "
  + "stop. A run unsettled at 4 s keeps its last stop with settled false, never dropped."

export const DIAGNOSTIC_NOTE = "Diagnostic data: validation class \"diagnostic (not fitting data, not an acceptance "
  + "curve)\", no tolerances. Not fitting data and not an acceptance curve. Simulated, from models that include "
  + "Estimated devices (provenance.modelInputs). \"Decision n\" refers to plan "
  + "docs/superpowers/plans/2026-12-12-cat22-control-voltage.md; the report is docs/cat22/control-voltage.md."

export const COLUMN_NOTES: readonly string[] = [
  "One series per band, one row per run: the zero-signal run, then -45, -40 and -30 dBV. Every run is kept, settled or "
  + "not. run is \"zero-signal\" or \"driven\"; inputDbv is the pin-10 level (null at zero signal).",
  `controlMeanVolts, controlMinVolts and controlMaxVolts are the control line's mean (measureWindow, ${POINTS_PER_CYCLE} `
  + "points per cycle) and the minimum and maximum of the saved samples, over the window at the chosen stop (stopSeconds). "
  + "controlChangeVolts is |mean over the window - mean over the window before it| for this band at the chosen stop.",
  "controlRiseVolts = this run's controlMeanVolts - the zero-signal run's controlMeanVolts for the same band, both at "
  + "their chosen stops and from the same launch commit. It is always recorded; riseValid is true only when both the "
  + "driven run and the zero-signal run settled. A rise with riseValid false is diagnostic only.",
  "compressorInputRms and compressorOutputRms are the AC RMS of the band's stimulus net and output net over the window; "
  + "compressorGainDb = 20 log10(compressorOutputRms / compressorInputRms).",
  `pin4GainDb = 20 log10(pin 4 AC RMS / pin 10 AC RMS) over the ${CV_WINDOW_CYCLES}-cycle window at the chosen stop. `
  + "pin4GainDb, c3RuleGainDb, c3PublishedGainDb, relativeChange, settled, stopSeconds and c3StopSeconds are the card's "
  + "(one run), not the band's: they repeat across the four series.",
  `c3RuleGainDb is the pin-4 gain by C3's own ${WINDOW_CYCLES}-cycle window at C3's stop (c3StopSeconds); both are null `
  + "when C3's rule never held by 4 s. c3PublishedGainDb is C3.json's stock 1000 Hz gainDb at the same level. "
  + "relativeChange is C3's rule's relative change on pin 4 at the chosen stop.",
  "The zero-signal row has null for inputDbv, the rise, riseValid, the compressor and pin-4 fields, and the C3 fields: "
  + "with no drive, pin 4 and the compressor nets carry no AC, and a ratio there would divide by near zero.",
]

export function baselineNotes(baselines: readonly Baseline[]): readonly string[] {
  return baselines.map((b) => `Unforced operating point, band ${b.band} (the unforced card's .op): control line `
    + `${b.controlVolts} V (gainStageBaseline, pin 10 held at 0 V). Reported beside the zero-signal mean, not judged.`)
}

export interface PinnedFixture {
  readonly blob: string
  readonly launchCommit: string
  readonly measurementCommit: string
  readonly writerCommit: string
}

export function c3Note(c3: PinnedFixture): string {
  return "The published gains (c3PublishedGainDb) are read from circuits/cat22/reference/fixtures/C3.json as it is at "
    + `the launch commit ${c3.launchCommit}: git blob ${c3.blob}, C3 measurementCommit ${c3.measurementCommit}, `
    + `writerCommit ${c3.writerCommit}.`
}
