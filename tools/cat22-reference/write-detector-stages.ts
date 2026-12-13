// Writes the detector-stages diagnostic fixture, detector-stages.json, and its replay traces,
// detector-stages-traces.json, to circuits/cat22/reference/fixtures/ from the finished run.
//   bun tools/cat22-reference/write-detector-stages.ts [--logs <dir>]
// Commit the code first: fixtureProvenance (via writerProvenance) refuses a dirty tree. The four
// logs must carry one launch commit, which becomes measurementCommit, and the current measurement
// manifest; control-voltage.json must equal its blob at that launch commit.
import * as fs from "node:fs"
import * as path from "node:path"
import { validateFixture, writeFixture } from "../../circuits/cat22/reference/format.ts"
import { buildDetectorStages } from "./detector-stages-fixture.ts"
import { DETECTOR_STAGES_OUT_DIR } from "./detector-stages-jobs.ts"
import { writeDetectorStagesTraces } from "./detector-stages-traces.ts"
import { writerProvenance } from "./writer-provenance.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const FIXTURE_DIR = path.join(ROOT, "circuits/cat22/reference/fixtures")

function logsDir(args: readonly string[]): string {
  const i = args.indexOf("--logs")
  if (i < 0) return DETECTOR_STAGES_OUT_DIR
  const value = args[i + 1]
  if (value === undefined) throw new Error("write-detector-stages: --logs needs a directory")
  return path.resolve(value)
}

const dir = logsDir(process.argv.slice(2))
const started = Date.now()
const controlVoltage = validateFixture(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "control-voltage.json"), "utf8")))
const { fixture, traces } = await buildDetectorStages(dir, controlVoltage, writerProvenance)
writeFixture(path.join(FIXTURE_DIR, "detector-stages.json"), fixture)
writeDetectorStagesTraces(path.join(FIXTURE_DIR, "detector-stages-traces.json"), traces)
console.log(`wrote detector-stages.json and detector-stages-traces.json from ${dir} in ${((Date.now() - started) / 1000).toFixed(1)} s`)
