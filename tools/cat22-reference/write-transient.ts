// Writes the transient reference fixtures C3, C4 and C6 to circuits/cat22/reference/fixtures/
// from the finished job logs in build/cat22-reference/.
//   bun tools/cat22-reference/write-transient.ts [--logs <dir>]
// Commit the code first: fixtureProvenance refuses a dirty tree. Every log must carry the
// current measurement manifest and one launch commit, which becomes measurementCommit.
import * as fs from "node:fs"
import * as path from "node:path"
import { writeFixture } from "../../circuits/cat22/reference/format.ts"
import { fixtureProvenance } from "../../circuits/cat22/reference/provenance.ts"
import { buildC6Fixture } from "./c6-curve.ts"
import { measurementManifest } from "./job-log.ts"
import { buildTransientFixture } from "./transient-curves.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const FIXTURE_DIR = path.join(ROOT, "circuits/cat22/reference/fixtures")
const DEFAULT_LOGS = path.join(ROOT, "build/cat22-reference")

function logsDir(args: readonly string[]): string {
  const i = args.indexOf("--logs")
  if (i < 0) return DEFAULT_LOGS
  const value = args[i + 1]
  if (value === undefined) throw new Error("write-transient: --logs needs a directory")
  return path.resolve(value)
}

const dir = logsDir(process.argv.slice(2))
const manifest = measurementManifest()
fs.mkdirSync(FIXTURE_DIR, { recursive: true })
for (const curve of ["C3", "C4"] as const) {
  writeFixture(path.join(FIXTURE_DIR, `${curve}.json`), buildTransientFixture(curve, dir, manifest, fixtureProvenance))
}
writeFixture(path.join(FIXTURE_DIR, "C6.json"), buildC6Fixture(dir, manifest, fixtureProvenance))
