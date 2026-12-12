// Writes the gain-stage fitting-data fixtures, gain-stage.json (sweep) and gain-stage-range.json
// (range), to circuits/cat22/reference/fixtures/ from the finished run.
//   bun tools/cat22-reference/write-gain-stage.ts [--logs <dir>]
// Commit the code first: fixtureProvenance (via writerProvenance) refuses a dirty tree. Every log
// and range file must carry one launch commit, which becomes measurementCommit, and the current
// measurement manifest.
import * as fs from "node:fs"
import * as path from "node:path"
import { writeFixture } from "../../circuits/cat22/reference/format.ts"
import { buildGainStageFixture, buildGainStageRangeFixture } from "./gain-stage-fixture.ts"
import { GAIN_STAGE_OUT_DIR } from "./gain-stage-jobs.ts"
import { writerProvenance } from "./writer-provenance.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const FIXTURE_DIR = path.join(ROOT, "circuits/cat22/reference/fixtures")

function logsDir(args: readonly string[]): string {
  const i = args.indexOf("--logs")
  if (i < 0) return GAIN_STAGE_OUT_DIR
  const value = args[i + 1]
  if (value === undefined) throw new Error("write-gain-stage: --logs needs a directory")
  return path.resolve(value)
}

const dir = logsDir(process.argv.slice(2))
const started = Date.now()
fs.mkdirSync(FIXTURE_DIR, { recursive: true })
writeFixture(path.join(FIXTURE_DIR, "gain-stage-range.json"), buildGainStageRangeFixture(dir, writerProvenance))
writeFixture(path.join(FIXTURE_DIR, "gain-stage.json"), await buildGainStageFixture(dir, writerProvenance))
console.log(`wrote gain-stage.json and gain-stage-range.json from ${dir} in ${((Date.now() - started) / 1000).toFixed(1)} s`)
