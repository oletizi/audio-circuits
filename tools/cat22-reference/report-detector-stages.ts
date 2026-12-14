// Prints, as markdown, the figures docs/cat22/detector-stages.md reports, from the written
// detector-stages fixture and traces, control-voltage.json and the sheet (plan
// docs/superpowers/plans/2026-12-13-cat22-detector-stages.md, Task 4 Step 6, decision 4).
//   bun tools/cat22-reference/report-detector-stages.ts
import * as fs from "node:fs"
import * as path from "node:path"
import { findSeries, validateFixture } from "../../circuits/cat22/reference/format.ts"
import type { Cell, Fixture, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { NOMINAL, referenceNetwork } from "../../circuits/cat22/reference/network.ts"
import { CV_COLUMNS } from "./control-voltage-fixture.ts"
import { validateDetectorStagesTraces } from "./detector-stages-traces.ts"
import { bandNodes, detectorNodes, GAIN_STAGE_BANDS, netsOf, part, pin, SHEET } from "./gain-stage-deck.ts"
import type { GainStageBand } from "./gain-stage-deck.ts"

const DIR = path.resolve(import.meta.dir, "../../circuits/cat22/reference/fixtures")
const readJson = (name: string): unknown => JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8"))
const ds: Fixture = validateFixture(readJson("detector-stages.json"))
const cv: Fixture = validateFixture(readJson("control-voltage.json"))
const traces = validateDetectorStagesTraces(readJson("detector-stages-traces.json"))
const lines: string[] = []
const yes = (b: boolean): string => (b ? "met" : "not met")
const table = (head: readonly string[], rows: readonly (readonly string[])[]): void => {
  lines.push(`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.join(" | ")} |`), "")
}
const series = (f: Fixture, band: GainStageBand): FixtureSeries => findSeries(f, "stock", { band, frequencyHz: 1000 })
function col(s: FixtureSeries, name: string): readonly Cell[] {
  const i = s.columns.indexOf(name)
  if (i < 0) throw new Error(`${s.label}: no column ${name}`)
  return s.rows.map((r) => {
    const v = r[i]
    if (v === undefined) throw new Error(`${s.label}: short row`)
    return v
  })
}
const fmt = (v: Cell, digits = 6): string => (typeof v === "number" ? v.toPrecision(digits) : v === null ? "null" : String(v))
const runName = (s: FixtureSeries, row: number): string => {
  const level = col(s, "inputDbv")[row]
  return typeof level === "number" ? `${level} dBV` : "zero signal"
}

lines.push(`detector-stages.json: measurementCommit ${ds.provenance.measurementCommit}, writerCommit ${ds.provenance.writerCommit}`)
lines.push(`control-voltage.json: measurementCommit ${cv.provenance.measurementCommit}, writerCommit ${cv.provenance.writerCommit}`, "")

// (a) Node identity, read again from the sheet and the stock card.
lines.push("(a) node identity")
const stockNets = netsOf(referenceNetwork("stock", NOMINAL))
const identity = GAIN_STAGE_BANDS.map((band) => {
  const block = SHEET[band]
  const d02 = pin(part(block, `D${band}02`), "cathode")
  const d03 = pin(part(block, `D${band}03`), "cathode")
  const q07c = pin(part(block, `Q${band}07`), "collector")
  const q08b = pin(part(block, `Q${band}08`), "base")
  const q09b = pin(part(block, `Q${band}09`), "base")
  const r36 = part(block, `R${band}36`)
  const onR36 = pin(r36, "a") === q09b || pin(r36, "b") === q09b
  const d = detectorNodes(band)
  const b = bandNodes(band)
  const nets = [d.mix, d.ampCollector, d.ampLoadOther, d.splitterCollector, d.splitterEmitter, d.rectifier, d.preIntegrator,
    d.follower, b.stimulus, b.output, b.control]
  const missing = nets.filter((n) => !stockNets.has(n))
  const traced = traces.traces.filter((t) => t.band === band)
  const sameMap = traced.every((t) => Object.values(t.nodeMap).every((n) => stockNets.has(n)))
  return { band, d02, d03, q07c, q08b, q09b, onR36, missing, sameMap }
})
table(["Band", "D02 / D03 cathodes", "One net", "Q07 collector / Q08 base", "On it", "Q09 base on an R36 end", "Nets not on the stock card", "Trace nets on the card", "(a)"],
  identity.map((r) => [String(r.band), `${r.d02} / ${r.d03}`, String(r.d02 === r.d03), `${r.q07c} / ${r.q08b}`, String(r.q07c === r.q08b),
    `${r.q09b}: ${r.onR36}`, r.missing.length === 0 ? "none" : r.missing.join(", "), String(r.sameMap),
    yes(r.d02 === r.d03 && r.q07c === r.q08b && r.onR36 && r.missing.length === 0 && r.sameMap)]))

// (b) Reproduction: every control-voltage column, cell by cell.
lines.push("(b) reproduction")
const diffs: string[] = []
let cells = 0
for (const band of GAIN_STAGE_BANDS) {
  const d = series(ds, band)
  const c = series(cv, band)
  if (c.columns.join() !== CV_COLUMNS.join()) diffs.push(`band ${band}: control-voltage.json columns differ from CV_COLUMNS`)
  if (d.rows.length !== c.rows.length) diffs.push(`band ${band}: ${d.rows.length} rows against ${c.rows.length}`)
  for (const name of c.columns) {
    const dv = col(d, name)
    const cvv = col(c, name)
    cvv.forEach((v, row) => {
      cells++
      const w = dv[row]
      if (w !== v) {
        const delta = typeof w === "number" && typeof v === "number" ? `, difference ${(w - v).toExponential(3)}` : ""
        diffs.push(`band ${band}, ${runName(c, row)}, ${name}: detector-stages ${fmt(w ?? null, 17)}, control-voltage ${fmt(v, 17)}${delta}`)
      }
    })
  }
}
lines.push(diffs.length === 0 ? `identical: ${cells} cells compared, every one equal (strict equality, including the chosen stops).` : diffs.join("\n"), "")
lines.push(`(b) ${yes(diffs.length === 0)}`, "")

// (c) Coverage.
lines.push("(c) coverage")
table(["Band", "Rows", "Runs", "Unsettled rows", "Trace entries"], GAIN_STAGE_BANDS.map((band) => {
  const s = series(ds, band)
  const unsettled = col(s, "settled").filter((v) => v === false).length
  return [String(band), String(s.rows.length), s.rows.map((_, i) => runName(s, i)).join(", "), String(unsettled),
    String(traces.traces.filter((t) => t.band === band).length)]
}))
lines.push("Stops per run (card-wide): " + series(ds, 1).rows.map((_, i) =>
  `${runName(series(ds, 1), i)} ${fmt(col(series(ds, 1), "stopSeconds")[i] ?? null, 3)} s (settled ${String(col(series(ds, 1), "settled")[i])})`).join("; "), "")

// Per band: stages, gains, currents and changes.
const STAGES = ["ampCollector", "splitterCollector", "splitterEmitter", "rectifier", "preIntegrator", "follower"]
for (const band of GAIN_STAGE_BANDS) {
  const s = series(ds, band)
  const runs = s.rows.map((_, i) => runName(s, i))
  const v = (name: string, i: number): string => fmt(col(s, name)[i] ?? null)
  lines.push(`### Band ${band}`, "", "Stages (V):", "")
  table(["Run", "Stage", "Mean", "Min", "Max", "Rise"], runs.flatMap((run, i) => ["rectifier", "preIntegrator", "follower"].map((st) =>
    [run, st, v(`${st}MeanVolts`, i), v(`${st}MinVolts`, i), v(`${st}MaxVolts`, i), v(`${st}RiseVolts`, i)])))
  lines.push("Amplifier, splitter, running gains and collector currents:", "")
  table(["Run", "mixRms (V)", "Collector mean (V)", "Collector rise (V)", "Splitter collector RMS / mean (V)", "Splitter emitter RMS / mean (V)",
    "Gain collector (dB)", "Gain emitter (dB)", "Load current (A)", "Collector current (A)", "Balance residual (A)"],
  runs.map((run, i) => [run, v("mixRms", i), v("ampCollectorMeanVolts", i), v("ampCollectorRiseVolts", i),
    `${v("splitterCollectorRms", i)} / ${v("splitterCollectorMeanVolts", i)}`, `${v("splitterEmitterRms", i)} / ${v("splitterEmitterMeanVolts", i)}`,
    v("ampGainCollectorDb", i), v("ampGainEmitterDb", i), v("ampLoadCurrentAmps", i), v("ampCollectorCurrentAmps", i),
    v("collectorBalanceResidualAmps", i)]))
  lines.push("Each stage's change, at this run's chosen stop / at the zero-signal stop (V):", "")
  table(["Run", ...STAGES], runs.map((run, i) => [run, ...STAGES.map((st) =>
    `${fmt(col(s, `${st}ChangeVolts`)[i] ?? null, 3)} / ${fmt(col(s, `${st}ZeroSignalChangeVolts`)[i] ?? null, 3)}`)]))
}

console.log(lines.join("\n"))
