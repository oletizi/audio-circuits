// Writes the small-signal reference fixtures C1, C2 and C5 to circuits/cat22/reference/fixtures/.
//   bun tools/cat22-reference/write-ac.ts [--c5-check <path to C3.json>]
// Commit the code first: fixtureProvenance refuses a dirty tree. Without --c5-check, C5
// carries the note "C3 check pending"; with it, the written C3 fixture is compared.
import * as fs from "node:fs"
import * as path from "node:path"
import type { CurveId, Fixture, FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { VARIANT_IDS, writeFixture } from "../../circuits/cat22/reference/format.ts"
import { NOMINAL } from "../../circuits/cat22/reference/network.ts"
import { fixtureProvenance } from "../../circuits/cat22/reference/provenance.ts"
import type { Analysis } from "../../circuits/cat22/reference/format.ts"
import {
  C1_TOLERANCES, C2_TOLERANCES, C5_TOLERANCES, c1Series, c2Series, c5CheckNote, c5Series,
  readC3Fixture,
} from "./ac-curves.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const FIXTURE_DIR = path.join(ROOT, "circuits/cat22/reference/fixtures")
const STIMULUS = "AC small signal: 1 V at pin 10 (ideal source, 0 ohm, 0 V DC), pin 4 read at 1e12 ohm; "
  + "31 points, 20 x 10^(k/10) Hz, k = 0..30"
const REFERENCE_PAIR = ["stock", "studio-trick"] as const

function head(): string {
  const run = Bun.spawnSync(["git", "rev-parse", "HEAD"], { cwd: ROOT })
  if (run.exitCode !== 0) throw new Error(`git rev-parse HEAD failed: ${run.stderr.toString().trim()}`)
  return run.stdout.toString().trim()
}

function fixture(curve: CurveId, quantity: string, analysis: Analysis, commit: string,
  tolerances: Fixture["tolerances"], series: readonly FixtureSeries[], notes: readonly string[]): Fixture {
  return {
    format: "cat22-reference-curve", curve, quantity,
    provenance: fixtureProvenance(analysis, STIMULUS, null, commit),
    tolerances, series, notes,
  }
}

function c3Path(args: readonly string[]): string | undefined {
  const i = args.indexOf("--c5-check")
  if (i < 0) return undefined
  const value = args[i + 1]
  if (value === undefined) throw new Error("write-ac: --c5-check needs the path to C3.json")
  return value
}

async function main(): Promise<void> {
  const commit = head()
  const checkPath = c3Path(process.argv.slice(2))
  fs.mkdirSync(FIXTURE_DIR, { recursive: true })

  const c1 = await Promise.all(VARIANT_IDS.map((v) => c1Series(v)))
  writeFixture(path.join(FIXTURE_DIR, "C1.json"), fixture("C1",
    "Pin 4 / pin 10: magnitude (dB) and phase (deg, unwrapped from the principal value at 20 Hz)",
    "small-signal AC", commit, C1_TOLERANCES, c1,
    ["Simulated. Direct path and single-band series are non-reference combinations, for internal correctness only."]))

  const c2 = await Promise.all(REFERENCE_PAIR.map((v) => c2Series(v, NOMINAL)))
  writeFixture(path.join(FIXTURE_DIR, "C2.json"), fixture("C2",
    "Relative phase: relDeg = arg(V(tp33) / V(pin 8)); argNOverDDeg = arg(N / D) at pin 4 with N = T - D, "
    + "D = pin 4 with every band off; nOverTDb = 20 log10(|N| / |T|); deltaDeg = the correction-path phase "
    + "error that moves |T| by 0.5 dB at worst alignment (180 where none can)",
    "small-signal AC", commit, C2_TOLERANCES, c2,
    ["Simulated. Phases are unwrapped along the sweep, so the studio trick's values run through 180 degrees."]))

  const c3 = checkPath === undefined ? undefined : readC3Fixture(checkPath, fs.readFileSync(checkPath, "utf8"))
  const c5 = await Promise.all(REFERENCE_PAIR.map((v) => c5Series(v)))
  const checkNotes = c3 === undefined ? ["C3 check pending"] : c5.map((s) => c5CheckNote(s, c3))
  writeFixture(path.join(FIXTURE_DIR, "C5.json"), fixture("C5",
    "Maximum enhancement: boost (dB) = C1 magnitude of the variant minus C1 magnitude of the direct path, against frequency",
    "derived", commit, C5_TOLERANCES, c5, ["Simulated.", ...checkNotes]))
}

await main()
