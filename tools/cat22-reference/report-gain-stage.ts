// Prints, as markdown tables, the figures docs/cat22/gain-stage-sweep.md reports, from the written
// gain-stage fixtures (gain-stage-acceptance.ts).
//   bun tools/cat22-reference/report-gain-stage.ts
import * as fs from "node:fs"
import * as path from "node:path"
import { validateFixture } from "../../circuits/cat22/reference/format.ts"
import type { Fixture } from "../../circuits/cat22/reference/format.ts"
import { consistency, coverage, monotonicity, rangeResults } from "./gain-stage-acceptance.ts"

const DIR = path.resolve(import.meta.dir, "../../circuits/cat22/reference/fixtures")

function read(name: string): Fixture {
  return validateFixture(JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8")))
}

const sweep = read("gain-stage.json")
const range = read("gain-stage-range.json")
const yes = (b: boolean): string => (b ? "met" : "not met")
const lines: string[] = []
const table = (head: readonly string[], rows: readonly (readonly string[])[]): void => {
  lines.push(`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.join(" | ")} |`), "")
}

lines.push(`measurementCommit ${sweep.provenance.measurementCommit}, writerCommit ${sweep.provenance.writerCommit}`, "")
lines.push("(a) consistency")
table(["Band", "Frequency (Hz)", "Baseline control (V)", "Transient gain (dB)", "AC gain (dB)", "Transient - AC (dB)", "(a)"],
  consistency(sweep, range).map((r) => [String(r.band), String(r.frequencyHz), r.controlVolts.toFixed(6), r.transientGainDb.toFixed(5),
    r.acGainDb.toFixed(5), r.differenceDb.toFixed(5), yes(r.met)]))
lines.push("(b) coverage")
table(["Band", "Frequency (Hz)", "Jobs planned", "Jobs recorded", "Points", "Walk complete", "Unsettled", "Largest unsettled change",
  "limiterActive", "limiterAbsoluteActive", "Absolute-only", "Full walks to -10 dBV"],
coverage(sweep, range).map((r) => [String(r.band), String(r.frequencyHz), String(r.plannedJobs), String(r.recordedJobs), String(r.points),
  String(r.walkComplete), String(r.unsettled), r.largestUnsettledChange === null ? "-" : r.largestUnsettledChange.toExponential(3),
  String(r.limiterActive), String(r.limiterAbsoluteActive), String(r.absoluteOnly), String(r.fullWalks)]))
lines.push("(c) range")
table(["Band", "Points", "Control (V)", "Stop reason", "Max attenuation (dB)", "30 dB reached"],
  rangeResults(range).map((r) => [String(r.band), String(r.points), `${r.firstVolts.toFixed(3)} to ${r.lastVolts.toFixed(3)}`, r.stopReason,
    r.maxAttenuationDb.toFixed(3), String(r.reachedTarget)]))
lines.push("monotonicity")
table(["Series", "Pairs", "Decreases", "Largest decrease (dB)", "Highest attenuation at a decrease (dB)", "Levels with a decrease (dBV)"],
  monotonicity(sweep, range).map((r) => [r.label, String(r.pairs), String(r.decreases),
    r.largestDecreaseDb === null ? "-" : r.largestDecreaseDb.toExponential(3),
    r.highestAttenuationAtDecreaseDb === null ? "-" : r.highestAttenuationAtDecreaseDb.toExponential(3), r.levelsWithDecrease.join(", ")]))
console.log(lines.join("\n"))
