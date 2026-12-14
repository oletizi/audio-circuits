// Writes the control-voltage diagnostic fixture, control-voltage.json, to
// circuits/cat22/reference/fixtures/ from the finished run.
//   bun tools/cat22-reference/write-control-voltage.ts [--logs <dir>]
// Commit the code first: fixtureProvenance (via writerProvenance) refuses a dirty tree. The four
// logs must carry one launch commit, which becomes measurementCommit, and the current measurement
// manifest; C3.json must equal its blob at that launch commit.
import * as fs from "node:fs"
import * as path from "node:path"
import { validateFixture, writeFixture } from "../../circuits/cat22/reference/format.ts"
import { buildControlVoltageFixture } from "./control-voltage-fixture.ts"
import { CONTROL_VOLTAGE_OUT_DIR } from "./control-voltage-jobs.ts"
import { writerProvenance } from "./writer-provenance.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const FIXTURE_DIR = path.join(ROOT, "circuits/cat22/reference/fixtures")

function logsDir(args: readonly string[]): string {
  const i = args.indexOf("--logs")
  if (i < 0) return CONTROL_VOLTAGE_OUT_DIR
  const value = args[i + 1]
  if (value === undefined) throw new Error("write-control-voltage: --logs needs a directory")
  return path.resolve(value)
}

const dir = logsDir(process.argv.slice(2))
const started = Date.now()
const c3 = validateFixture(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "C3.json"), "utf8")))
writeFixture(path.join(FIXTURE_DIR, "control-voltage.json"), await buildControlVoltageFixture(dir, c3, writerProvenance))
console.log(`wrote control-voltage.json from ${dir} in ${((Date.now() - started) / 1000).toFixed(1)} s`)
