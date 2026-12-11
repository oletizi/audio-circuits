// Writes the refined G4 sweep (plan item O1) to docs/cat22/data/g4-sim-boost-refined.json,
// from the g4-refined logs in build/cat22-reference/, in the shape of
// circuits/cat22/fit/g4-sim-boost-refit.json (what, source, records, points), and the merged
// curve (the refit sweep with the refined points in place of its own inside their span) to
// the --merged path, for tools/cat22-fit/g4-metrics-cli.ts.
//   bun tools/cat22-reference/write-g4-refined.ts --merged <out.json> [--logs <dir>]
// Prints the boosts at the levels both sweeps hold. No G4 point is read or written here.
import * as fs from "node:fs"
import * as path from "node:path"
import { readCurve } from "../cat22-fit/g4-curves.ts"
import { manifestDifference, measurementManifest, readJobLog } from "./job-log.ts"
import { jobLevels, logPath, planJobs } from "./jobs.ts"
import { mergeCurves, overlap, refinedCurve } from "./g4-refined.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const OUT = path.join(ROOT, "docs/cat22/data/g4-sim-boost-refined.json")
const REFIT = path.join(ROOT, "circuits/cat22/fit/g4-sim-boost-refit.json")

function option(args: readonly string[], name: string): string | undefined {
  const i = args.indexOf(name)
  if (i < 0) return undefined
  const value = args[i + 1]
  if (value === undefined) throw new Error(`write-g4-refined: ${name} needs a value`)
  return value
}

const args = process.argv.slice(2)
const mergedPath = option(args, "--merged")
if (mergedPath === undefined) throw new Error("usage: write-g4-refined.ts --merged <out.json> [--logs <dir>]")
const dir = path.resolve(option(args, "--logs") ?? path.join(ROOT, "build/cat22-reference"))
const manifest = measurementManifest()

function load(variant: "stock" | "direct-path") {
  const job = planJobs().find((j) => j.kind === "g4-refined" && j.variant === variant)
  if (job === undefined) throw new Error(`write-g4-refined: the plan has no g4-refined ${variant} job`)
  const file = path.join(dir, path.basename(logPath(job)))
  const log = readJobLog(file, jobLevels(job))
  const difference = manifestDifference(log.manifest, manifest)
  if (difference !== null) throw new Error(`${file}: manifest mismatch, ${difference}`)
  if (log.records.length !== jobLevels(job).length) {
    throw new Error(`${file}: ${log.records.length} records, the job plans ${jobLevels(job).length}`)
  }
  return log
}

const stock = load("stock")
const direct = load("direct-path")
if (stock.launchCommit !== direct.launchCommit) {
  throw new Error(`g4-refined logs differ in launch commit: ${stock.launchCommit} and ${direct.launchCommit}`)
}
const refined = refinedCurve(stock.records, direct.records)
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, `${JSON.stringify({
  what: "Simulated static boost of the refitted CAT22 card (encoder, mode record), pin 10 at 1 kHz, -50 to -40 dBV "
    + "in 0.5 dB steps (plan item O1, the refined sweep); boost = 20 log10(pin 4 RMS bandsOff [] / bandsOff "
    + "[1,2,3,4]); inputDb = 20 log10(pin 10 RMS / 1 V). Records: the settled-level measurement of the "
    + "reference curves (tools/cat22-reference/settled.ts), one per configuration and level.",
  source: "tools/cat22-reference/write-g4-refined.ts",
  launchCommit: stock.launchCommit,
  records: refined.records,
  points: refined.points,
}, null, 1)}\n`)
console.log(`wrote ${OUT}`)

const coarse = readCurve(REFIT)
const merged = mergeCurves(coarse, refined.points)
fs.writeFileSync(mergedPath, `${JSON.stringify({
  what: "The refit sweep (circuits/cat22/fit/g4-sim-boost-refit.json) with its points inside the refined span "
    + "replaced by the refined sweep (docs/cat22/data/g4-sim-boost-refined.json). Simulated.",
  points: merged,
}, null, 1)}\n`)
console.log(`wrote ${mergedPath} (${merged.length} points)`)
for (const o of overlap(coarse, refined.points)) {
  console.log(`${o.inputDb.toFixed(3)} dB: refit ${o.coarseBoostDb.toFixed(4)}, refined ${o.refinedBoostDb.toFixed(4)}, `
    + `refined - refit ${o.difference.toFixed(4)} dB`)
}
