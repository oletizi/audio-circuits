// Writes the sensitivity record docs/cat22/data/sensitivity.json (plan Task 7, (a) and (b)):
//   (a) every C6 time at the seven perturbations, from the C6 logs in build/cat22-reference/,
//       and the spread per (variant, frequency, step, measure, threshold);
//   (b) the C2 phase changes at the seven perturbations (AC, run here).
//   bun tools/cat22-reference/write-sensitivity.ts [--logs <dir>]
// Commit the code first: fixtureProvenance (via writerProvenance) refuses a dirty tree. Prints a summary.
import * as fs from "node:fs"
import * as path from "node:path"
import { writerProvenance } from "./writer-provenance.ts"
import { NOMINAL, PERTURBATIONS } from "../../circuits/cat22/reference/network.ts"
import type { FixtureSeries } from "../../circuits/cat22/reference/format.ts"
import { c2Series } from "./ac-curves.ts"
import { loadC6Jobs, sharedLaunchCommit } from "./c6-curve.ts"
import { measurementManifest } from "./job-log.ts"
import { phaseSensitivity, timingSensitivity } from "./sensitivity.ts"
import { afterDriveProposal } from "./timing-proposal.ts"

const VTO_4 = "vto-4"

const ROOT = path.resolve(import.meta.dir, "../..")
const OUT = path.join(ROOT, "docs/cat22/data/sensitivity.json")
const DEFAULT_LOGS = path.join(ROOT, "build/cat22-reference")

// The approved C2 tolerances: stock ±3 deg over 20 Hz-20 kHz; studio trick ±2 deg over
// 252 Hz-20 kHz (the grid point 251.785 Hz is the first counted).
const PHASE_BANDS = [
  { variant: "stock", fromHz: 20, toleranceDeg: 3 },
  { variant: "studio-trick", fromHz: 250, toleranceDeg: 2 },
] as const

function logsDir(args: readonly string[]): string {
  const i = args.indexOf("--logs")
  if (i < 0) return DEFAULT_LOGS
  const value = args[i + 1]
  if (value === undefined) throw new Error("write-sensitivity: --logs needs a directory")
  return path.resolve(value)
}

async function main(): Promise<void> {
  const dir = logsDir(process.argv.slice(2))
  const loaded = loadC6Jobs(dir, measurementManifest(), () => true)
  const launch = sharedLaunchCommit(loaded)
  const jobs = loaded.map((l) => ({ variant: l.job.variant, frequencyHz: l.job.frequencyHz, perturbation: l.job.perturbation, records: l.records }))
  const ids = PERTURBATIONS.map((p) => p.id)
  const timing = timingSensitivity(jobs, ids)
  if (!ids.includes(VTO_4)) throw new Error(`write-sensitivity: no ${VTO_4} perturbation to leave out of proposal A`)
  const perturbed = ids.filter((id) => id !== NOMINAL.id)
  const proposals = [
    afterDriveProposal("A", jobs, ids, perturbed.filter((id) => id !== VTO_4)),
    afterDriveProposal("B", jobs, ids, perturbed),
  ]

  const phase = []
  for (const band of PHASE_BANDS) {
    const nominal = await c2Series(band.variant, NOMINAL)
    const perturbed = new Map<string, FixtureSeries>()
    for (const p of PERTURBATIONS) {
      if (p.id === NOMINAL.id) continue
      perturbed.set(p.id, await c2Series(band.variant, p))
    }
    phase.push({
      inBand: phaseSensitivity(nominal, perturbed, band.fromHz, band.toleranceDeg),
      allFrequencies: phaseSensitivity(nominal, perturbed, 20, band.toleranceDeg),
    })
  }

  const record = {
    what: "Simulated sensitivity of the CAT22 reference curves to the seven perturbations (nominal, U33 leakage "
      + "x0.1 and x10, FET VTO -2 and -4 V, IDSS 1 and 2 mA). (a) C6 timing: every time, valid or not, and the "
      + "spread per (variant, frequency, step, measure, threshold) over the valid times only, with each "
      + "exclusion and its reason. spread = max |perturbed - nominal| / nominal (relativeSpread, timing.ts); "
      + "range = (largest - smallest) / nominal. By operator decision (2026-12-11) afterDrive is C6's timing "
      + "basis; raw is kept as a reference measurement (it times the drive step) and carries no proposal. "
      + "timingProposals: sensitivity-based figures over the valid afterDrive times, the largest relativeSpread "
      + "rounded up to a whole percent: A over the perturbations without VTO -4 V, B over all six. The operator "
      + "approved neither (2026-12-11) and chose a 10% model-agreement tolerance for C6; A and B are kept as "
      + "evidence of hardware uncertainty (C6 timing depends strongly on Estimated FET values). "
      + "(b) C2 phase: the largest change of relDeg and argNOverDDeg against nominal (wrapped to +-180 deg), "
      + "and the change of deltaDeg's minimum: evidence of hardware uncertainty; no approved figure is changed. "
      + "The C2 phase sweeps ran at the writer "
      + "commit (provenance.writerCommit), whose frozen measurement files are identical to the launch commit's.",
    source: "tools/cat22-reference/write-sensitivity.ts",
    provenance: writerProvenance("derived",
      "C6 logs (transient, level step) at the seven perturbations; C2 small-signal AC sweeps at the seven perturbations",
      null, launch),
    perturbations: PERTURBATIONS.map((p) => p.id),
    timing,
    timingProposals: proposals,
    phase,
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true })
  fs.writeFileSync(OUT, `${JSON.stringify(record, null, 1)}\n`)
  console.log(`wrote ${OUT}`)
  console.log(JSON.stringify({ summary: timing.summary, proposals, phase }, null, 1))
}

await main()
