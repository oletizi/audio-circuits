/**
 * The VCO current drive's build stages for the bench packet: stuffing order,
 * with each net printed in the stage where its last part is fitted.
 *
 * The grouping is hand-authored. tools/bench-packet/stages.ts compares it with
 * DESIGNATORS and the drawing intent as sets, so a part or pin missing here
 * fails a test rather than reaching paper. Each note is a physical caution that
 * belongs to its stage; none states how pins are wired together.
 */
import type { BuildStage } from "../../tools/bench-packet/stages.ts"

export const BUILD_STAGES: readonly BuildStage[] = [
  {
    title: "Op-amp and supply decoupling",
    refs: ["U2", "C9", "C10"],
    note: "C10 is polarized, and its plus lead goes to VCC. Fitted the other way round it is a fault.",
  },
  {
    title: "Control summing: depth, centre and clamp",
    refs: ["RV5", "R6", "RV6", "R7", "R11"],
  },
  {
    title: "Current sink and sense",
    refs: ["R8", "Q1", "D2", "R9", "RV7", "R10", "C8"],
    note: "D2 conducts one way only: its anode is on VCO_DRIVE and its cathode is on Q1's collector.",
  },
  {
    title: "Startup hold",
    refs: ["Q2", "C11", "R13", "D1"],
    note: "C11 is non-polarized and a polarized part there is a fault. The LFO also has an R13, with a different value: check each part against the parts table, and label the parts physically. Q2 is a MOSFET: handle it as static-sensitive.",
  },
]

/** Sections of docs/vco-current-drive/BENCH.md that print before the assembly steps. */
export const FRONT_HEADINGS: readonly string[] = ["Parts"]
