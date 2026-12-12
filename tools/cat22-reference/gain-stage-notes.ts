// The descriptive text of the gain-stage fixtures (gain-stage-fixture.ts): quantities, method
// stimulus and settling, the level reference, and the notes. Node names are read from the sheet
// through bandNodes, and the numbers from the run and the code's own constants.
import { REFERENCE_ENVIRONMENT } from "../../circuits/cat22/reference/network.ts"
import { bandNodes, GAIN_STAGE_BANDS, HOLD_TOLERANCE_VOLTS } from "./gain-stage-deck.ts"
import { GAIN_STAGE_FREQUENCIES_HZ, GAIN_STAGE_LEVELS_DBV } from "./gain-stage-jobs.ts"
import {
  CONTROL_STEP_VOLTS, MIN_RANGE_ATTENUATION_DB, RAIL_LIMIT_VOLTS, RANGE_FREQUENCY_HZ, TARGET_ATTENUATION_DB,
} from "./gain-stage-range.ts"
import type { BandRange } from "./gain-stage-range.ts"
import { POINTS_PER_CYCLE, WINDOW_CYCLES } from "./settled.ts"
import { LEVEL_REFERENCE } from "./writer-provenance.ts"

const LOWEST_DBV = GAIN_STAGE_LEVELS_DBV[0]
const HIGHEST_DBV = GAIN_STAGE_LEVELS_DBV[GAIN_STAGE_LEVELS_DBV.length - 1]

function nodesText(): string {
  return GAIN_STAGE_BANDS.map((band) => {
    const n = bandNodes(band)
    return `band ${band}: control line ${n.control}, stimulus node ${n.stimulus}, measured output net ${n.output}, `
      + `limiter test point ${n.limiter}, hold across ${n.control} to ${n.compensation}, FET source ${n.fetSource}`
  }).join("; ")
}

function frequenciesText(): string {
  return GAIN_STAGE_BANDS.map((b) => `band ${b} at ${GAIN_STAGE_FREQUENCIES_HZ[b].join(" and ")} Hz`).join(", ")
}

const TERMINATION = `the stock refitted card (record mode, rails ideal), pin 4 read at ${REFERENCE_ENVIRONMENT.load.ohms} ohm, `
  + "pin 10 held at 0 V by an ideal DC source, the other bands unforced and carrying no signal"

const FORCING = "The loop of the band under test is open: Rn40, Dn06, Dn07 and Dn08 are removed, and the integrator "
  + "capacitor Cn06 is replaced by an ideal DC source between the control line and the compensation node (Qn06's "
  + `emitter), solved so the forced .op puts the control line at the requested voltage within ${HOLD_TOLERANCE_VOLTS * 1000} mV `
  + "(ruling P4). No source runs from the control line to ground, so the FET gates keep the card's Qn06/Cn06 "
  + "bootstrap AC feed."

export function sweepStimulus(): string {
  return `Forced control line, ideal sine on the stimulus node, measured at the compressor output net. ${FORCING} `
    + "The sine (ideal, 0 ohm) sits on the stimulus node (Cn00's + plate, the compressor input), offset by that node's "
    + "own baseline DC; Cn00 and Cn01 (the series input coupling) are as drawn and Rn26 stays connected. "
    + `Levels ${LOWEST_DBV} to ${HIGHEST_DBV} dBV in 5 dB steps at the stimulus node, run upward and stopped after the first `
    + `limiter-active level, which is kept. Frequencies: ${frequenciesText()}. Termination: ${TERMINATION}. `
    + `Nodes, read from the sheet: ${nodesText()}.`
}

export function rangeStimulus(): string {
  return `Forced control line, AC 1 V on the stimulus node at its baseline DC, measured at the compressor output net at `
    + `${RANGE_FREQUENCY_HZ} Hz; Vgs from the forced deck's .op. ${FORCING} Termination: ${TERMINATION}. `
    + `Nodes, read from the sheet: ${nodesText()}.`
}

export const SETTLING = `C3's approved rule, unchanged: ${WINDOW_CYCLES}-cycle windows; settled when the AC RMS of the output `
  + `net over the window ending at the stop and the window ${WINDOW_CYCLES} cycles earlier agree within 0.2%; stops of `
  + `0.5, 1, 2 and 4 s, keeping those of at least 40 cycles; ${POINTS_PER_CYCLE} points per cycle. The first settled stop `
  + "gives the point; if none settles, the last stop's point is kept with settled false and its relative change."

export function levelReference(): string {
  return "Levels (inputDbv) are dBV (dB re 1 V RMS) of the sine at the band's stimulus node (the compressor input), "
    + "not at pin 10; inputRms is the measured AC RMS there. The card's own level reference, for converting to pin 10: "
    + LEVEL_REFERENCE
}

export const SWEEP_QUANTITY = "Gain-stage gain in dB, 20 log10(V_rms(compressor output net) / V_rms(stimulus node)), "
  + "against forced control-line voltage and stimulus level, per band and frequency; attenuationDb against the "
  + "baseline's small-signal AC gain"

export const RANGE_QUANTITY = `Small-signal AC gain in dB at ${RANGE_FREQUENCY_HZ} Hz from the stimulus node to the compressor `
  + "output net, and the shunt FETs' DC Vgs, against forced control-line voltage, per band"

export const FITTING_NOTE = "Fitting data, not an acceptance curve: validation class \"fitting data (not an acceptance "
  + "curve)\", no tolerances. Simulated, from models that include Estimated devices (provenance.modelInputs)."

const RANGE_RULES = `The range runs from the baseline control-line voltage in +${CONTROL_STEP_VOLTS} V steps and stops at the first `
  + `of: small-signal attenuation at ${RANGE_FREQUENCY_HZ} Hz reaching ${TARGET_ATTENUATION_DB} dB (target-attenuation, that `
  + "point kept); either shunt FET's DC Vgs reaching 0 V (gate-forward-bias, that point not kept); the control voltage "
  + `exceeding ${RAIL_LIMIT_VOLTS} V (rail, not run). Direction check (ruling P5): the first step must raise both FETs' `
  + `Vgs toward 0 V, and the range must reach at least ${MIN_RANGE_ATTENUATION_DB} dB somewhere.`

export const SWEEP_NOTES: readonly string[] = [
  FITTING_NOTE,
  "One series per band and frequency; its rows are every (control voltage, level) the run recorded, control voltages "
  + "in range order (gain-stage-range.json gives each band's range), levels upward. A control voltage's levels stop "
  + "after the first limiterActive level, which is kept; no recorded point is dropped, and unsettled points are kept "
  + "with settled false and their relativeChange.",
  "attenuationDb = baselineSmallSignalGainDb - gainDb (ruling P8). baselineSmallSignalGainDb is the small-signal AC "
  + "gain of the forced deck at the band's baseline control voltage at the series frequency, computed by the writer "
  + "at a measurement manifest equal to the run's (ruling P9); it is the same in every row of a series. Where the "
  + "baseline is uncompressed this equals operator decision 1's definition (the gain at the baseline control voltage "
  + "at the same level minus the gain at the point); it stays defined above the level at which the baseline's own "
  + "walk stops. gainDb is kept so any other reference can be computed.",
  "controlVolts is the requested control-line voltage, a .op value: the hold source is solved on the forced deck's "
  + "operating point. achievedControlVolts is that .op's control-line voltage (within 1 mV of controlVolts). The hold "
  + "fixes V(control line) - V(compensation node), not the line's voltage to ground, so under a large signal the "
  + "line's mean follows the compensation node's DC shift; that shift is not recorded.",
  "limiterActive is the stop flag: the largest |V - window mean| at the limiter test point (limiterSwingVolts) reaches "
  + "the knee (ruling P7). It uses the swing because the test point's DC (about 36 mV in band 1) comes only from the "
  + "Estimated U33 leakage resistors on Cn04/Cn05, and no result may depend on their exact value. limiterPeakVolts is "
  + "the largest |V| (absolute, DC included) and limiterAbsoluteActive = limiterPeakVolts >= knee; a fit can exclude "
  + "either set of points.",
  "inputDbv is the planned level; inputRms and outputRms are the measured AC RMS of the stimulus node and the output "
  + "net over the window ending at the stop; gainDb = 20 log10(outputRms / inputRms).",
  `Range stop rules (gain-stage-range.json): ${RANGE_RULES}`,
]

export const RANGE_NOTES: readonly string[] = [
  FITTING_NOTE,
  RANGE_RULES,
  "attenuationDb is the range finder's own: the small-signal gain at the baseline control voltage minus the gain at "
  + "the point. stopReason is the range's stop on its last row and null elsewhere. vgsQn01 and vgsQn02 are V(gate) - "
  + "V(source) of the shunt FETs at the forced .op.",
  "This file holds the range series apart from gain-stage.json because a range series and its band's 1 kHz sweep "
  + "series have the same variant and coordinates, which one fixture may not hold twice.",
]

export function baselineNotes(ranges: readonly BandRange[]): readonly string[] {
  return ranges.map((r) => `Baseline, band ${r.band} (the unforced card's .op): control line ${r.baseline.controlVolts} V, `
    + `stimulus node DC ${r.baseline.stimulusDcVolts} V, Vgs Qn01 ${r.baseline.vgs[0]} V, Qn02 ${r.baseline.vgs[1]} V.`)
}

export function kneeNote(kneeVolts: number): string {
  return `Limiter knee ${kneeVolts} V: the voltage across the anti-parallel 1N914 pair (Dn00/Dn01) at which the forward `
    + "diode's incremental conductance equals 1/Rn19, from the 1N914 model file's IS and N at the model temperature "
    + "(operator decision 3; ruling P6). The reverse diode's conductance there is neglected."
}
