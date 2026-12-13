/**
 * The CMOS chaos LFO's build stages for the bench packet: stuffing order, with
 * each net printed in the stage where its last part is fitted.
 *
 * The grouping is hand-authored. tools/bench-packet/stages.ts compares it with
 * DESIGNATORS and the drawing intent as sets, so a part or pin missing here
 * fails a test rather than reaching paper. Each note is a physical caution that
 * belongs to its stage; none states how pins are wired together.
 */
import type { BuildStage } from "../../tools/bench-packet/stages.ts"

export const BUILD_STAGES: readonly BuildStage[] = [
  {
    title: "Inverter chip and supply bypass",
    refs: ["U1", "C7"],
    note: "U1 has unused inverters D, E and F: their outputs stay open and their inputs go to GND. The pins are in the net rows and the open-pin table below.",
  },
  {
    title: "Oscillator A: rate, range and timing",
    refs: ["R1", "RV1", "C1", "C2", "C3", "SW1"],
    note: "C1, C2 and C3 must be film. See the film section of this procedure.",
  },
  {
    title: "Oscillator B: rate and timing",
    refs: ["R2", "RV2", "C4"],
    note: "C4 must be film.",
  },
  {
    title: "Oscillator C: rate and timing",
    refs: ["R3", "RV3", "C5"],
    note: "C5 must be film.",
  },
  {
    title: "Coupling resistors",
    refs: ["R12", "R4", "R13"],
    note: "The drive circuit also has an R13, with a different value: check each part against the parts table, and label the parts physically.",
  },
  {
    title: "Chaos depth, shape select and CV smoothing",
    refs: ["RV4", "SW2", "R5", "C6"],
  },
]

/** Sections of docs/cmos-chaos-lfo/BENCH.md that print before the assembly steps. */
export const FRONT_HEADINGS: readonly string[] = ["Parts", "Which capacitors must be film"]
