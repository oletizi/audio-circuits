// The descriptive text of the detector-stages fixture (detector-stages-fixture.ts): quantity,
// stimulus, settling and notes. Nets are read from the sheet through detectorNodes and
// bandNodes; numbers come from the code's own constants.
import { REFERENCE_ENVIRONMENT } from "../../circuits/cat22/reference/network.ts"
import { CV_SETTLING, cvStimulus } from "./control-voltage-notes.ts"
import type { PinnedFixture } from "./control-voltage-notes.ts"
import { CV_WINDOW_CYCLES } from "./control-voltage-measure.ts"
import { STAGE_TRACE_CYCLES, STAGE_TRACE_POINTS_PER_CYCLE } from "./stage-trace.ts"
import { bandNodes, detectorNodes, GAIN_STAGE_BANDS } from "./gain-stage-deck.ts"
import { POINTS_PER_CYCLE } from "./settled.ts"

export const DS_QUANTITY = "Each band's detector stages in the running card, closed loop, at 1000 Hz: the detector "
  + "amplifier's input (the mix) AC RMS, its collector mean, load current and collector current, both phase-splitter "
  + "outputs (AC RMS and mean) and the amplifier's running gains, the rectifier, pre-integrator and follower outputs "
  + "(mean, minimum, maximum and rise above the zero-signal run), each stage's adjacent-window change, and every "
  + "control-voltage column"

export function dsStimulus(): string {
  return `${cvStimulus()} Also saved, per band, read from the sheet: the detector nets and device currents named in the `
    + "notes (\"Nets, band n\")."
}

export const DS_SETTLING = `${CV_SETTLING} No rule is added for the stage nodes: the stop selection is the `
  + "control-voltage run's, so the control-voltage columns reproduce. Each stage's own change between the two adjacent "
  + `${CV_WINDOW_CYCLES}-cycle windows at the chosen stop is recorded (the *ChangeVolts columns), not judged.`

export const DS_DIAGNOSTIC_NOTE = "Diagnostic data: validation class \"diagnostic (not fitting data, not an acceptance "
  + "curve)\", no tolerances. Not fitting data and not an acceptance curve. Simulated, from models that include "
  + "Estimated devices (provenance.modelInputs). \"Decision n\" refers to plan "
  + "docs/superpowers/plans/2026-12-13-cat22-detector-stages.md; the report is docs/cat22/detector-stages.md. The "
  + "replay traces are stored beside this file in detector-stages-traces.json, with the same provenance."

function netsNote(band: (typeof GAIN_STAGE_BANDS)[number]): string {
  const d = detectorNodes(band)
  const b = bandNodes(band)
  return `Nets, band ${band} (read from the sheet): compressor input (stimulus net) ${b.stimulus}, compressor output `
    + `${b.output}, control line ${b.control}; the mix (C${band}07 pin a, its + plate) ${d.mix}; Q${band}07 collector `
    + `${d.ampCollector}; R${band}29's other end ${d.ampLoadOther} (R${band}29 = ${d.loadOhms} ohm, as the stock network `
    + `gives it); Q${band}08 collector ${d.splitterCollector} and emitter ${d.splitterEmitter}; the shared cathode net of `
    + `D${band}02 and D${band}03 ${d.rectifier}; Q${band}09 base ${d.preIntegrator} and emitter ${d.follower}. Device `
    + `currents: Q${band}07 collector ${d.ampCollectorCurrent}, R${band}29 ${d.loadCurrent}, R${band}28 `
    + `${d.feedbackCurrent}, Q${band}08 base ${d.splitterBaseCurrent}, R${band}30 ${d.splitterBiasCurrent}.`
}

export function netsNotes(): readonly string[] {
  return GAIN_STAGE_BANDS.map(netsNote)
}

const MEAN = `measureWindow, ${POINTS_PER_CYCLE} points per cycle`

export const DS_COLUMN_NOTES: readonly string[] = [
  "No node is forced and nothing is removed: the deck is the control-voltage run's own, with the loop closed. "
  + `Termination: the stock refitted card as in C3 (record mode, rails ideal), pin 4 read at ${REFERENCE_ENVIRONMENT.load.ohms} `
  + "ohm. Saving the stage nets and currents is the only change to the control-voltage runs.",
  `Window: the last ${CV_WINDOW_CYCLES} cycles before the chosen stop (stopSeconds), the control-voltage window. Means `
  + `and AC RMS use ${MEAN}; minima and maxima are over the saved samples inside the window.`,
  "One series per band, one row per run: the zero-signal run, then -45, -40 and -30 dBV. Every run is kept, settled or "
  + "not. The control-voltage columns (run through c3StopSeconds) are named and computed as in control-voltage.json, "
  + "by the same code; c3PublishedGainDb is copied from the pinned control-voltage fixture (the same band and level).",
  "mixRms is the mix's AC RMS. ampCollectorMeanVolts is Q07's collector mean. ampLoadCurrentAmps = (mean V of R29's "
  + "other end - ampCollectorMeanVolts) / R29: the load-resistor current, not the collector current. "
  + "ampCollectorCurrentAmps is Q07's own collector-current vector from the simulator, its mean over the window, "
  + "positive into the collector.",
  "collectorBalanceResidualAmps is the current balance at Q07's collector node, from the window means of the saved "
  + "currents: (R29 + R28 + R30 currents into the node) - Q07's collector current - Q08's base current. The balance "
  + "has five branches: R30 (the splitter's bias resistor, the node's fifth branch) is included beside the decision's "
  + "R29, R28 and Q08's base. This is a departure from decision 2: it has been relayed to the operator and is pending "
  + "the operator's approval. Resistor currents carry ngspice's sign (first node to second), "
  + "turned into a current into the node by the card's pin order.",
  "splitterCollectorRms and splitterEmitterRms are the AC RMS of Q08's collector and emitter; the *MeanVolts are their "
  + "means. ampGainCollectorDb = 20 log10(splitterCollectorRms / mixRms); ampGainEmitterDb = 20 log10(splitterEmitterRms "
  + "/ mixRms). They are reported, not judged.",
  "rectifier*, preIntegrator* and follower* are the mean, minimum and maximum of the shared cathode net of D02 and D03, "
  + "Q09's base and Q09's emitter.",
  "Rises: ampCollectorRiseVolts, rectifierRiseVolts, preIntegratorRiseVolts and followerRiseVolts are this run's mean "
  + "minus the zero-signal run's mean for the same band, both at their chosen stops. riseValid screens the control line "
  + "only: it is inherited unchanged from the control-voltage columns. Each stage rise is unscreened for its own "
  + "stability; beside it are that stage's change at this run's stop and at the zero-signal stop.",
  `<stage>ChangeVolts is the stage's mean over the window minus its mean over the ${CV_WINDOW_CYCLES} cycles before it, `
  + "signed (controlChangeVolts, by contrast, is an absolute value), for ampCollector, splitterCollector, "
  + "splitterEmitter, rectifier, preIntegrator and follower. <stage>ZeroSignalChangeVolts is the same quantity in the "
  + "same band's zero-signal run, at its chosen stop; on the zero-signal row it equals <stage>ChangeVolts.",
  "The zero-signal row is null in three groups: the control-voltage columns that control-voltage.json leaves null "
  + "there (inputDbv, the control rise, riseValid, the compressor, pin-4 and C3 fields); mixRms, both splitter AC RMS "
  + "values and both running gains (no drive, so not applicable); and the four stage rises (a rise is defined against "
  + "the zero-signal run). Every mean, minimum and maximum is recorded.",
  `Replay traces (detector-stages-traces.json): for each band and run, the last ${STAGE_TRACE_CYCLES} cycles before the `
  + `chosen stop, resampled by linear interpolation onto one uniform timebase of ${STAGE_TRACE_POINTS_PER_CYCLE} points `
  + "per cycle whose last sample is the stop, for the compressor input and output, the mix, both splitter outputs, the "
  + "rectifier, the pre-integrator, the follower and the control line.",
]

export function pinnedControlVoltageNote(cv: PinnedFixture): string {
  return "The control-voltage fixture this reproduces is circuits/cat22/reference/fixtures/control-voltage.json as it "
    + `is at the launch commit ${cv.launchCommit}: git blob ${cv.blob}, control-voltage measurementCommit `
    + `${cv.measurementCommit}, writerCommit ${cv.writerCommit}.`
}
