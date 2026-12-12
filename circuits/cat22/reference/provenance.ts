// Provenance every reference-curve fixture carries, and the dirty-tree guard that makes the
// recorded writerCommit mean what it says.
import * as fs from "node:fs"
import * as path from "node:path"
import type { Analysis, ModelInput, Provenance } from "./format.ts"

const ROOT = path.resolve(import.meta.dir, "../../..")

function git(args: readonly string[]): string {
  const run = Bun.spawnSync(["git", ...args], { cwd: ROOT })
  if (run.exitCode !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${run.stderr.toString().trim()}`)
  }
  return run.stdout.toString()
}

// The installed eecircuit-engine version and the Bun version.
export function runtimeIdentity(): { engine: string; bun: string } {
  const file = path.join(ROOT, "node_modules/eecircuit-engine/package.json")
  if (!fs.existsSync(file)) {
    throw new Error(`runtimeIdentity: ${file} is missing; run bun install`)
  }
  const pkg: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (typeof pkg !== "object" || pkg === null || !("version" in pkg) || typeof pkg.version !== "string") {
    throw new Error(`runtimeIdentity: ${file} has no version string`)
  }
  return { engine: pkg.version, bun: Bun.version }
}

const MODEL_INPUTS: readonly ModelInput[] = [
  {
    name: "fitted AOT values",
    evidenceClass: "Estimated",
    provenance: "Fitted to the CAT35 bench readings, not measured on a CAT22 card "
      + "(circuits/cat22/fitted-values.ts; docs/cat22/refit.md).",
  },
  {
    name: "SPF321_SHUNT (fitted FET)",
    evidenceClass: "Estimated",
    provenance: "Shunt FET parameters fitted for the card (VTO -3 V, BETA 1.67E-4, IDSS 1.5 mA) "
      + "(lib/sim/models/SPF321_SHUNT.spice; lib/sim/models/cat22-provenance.ts).",
  },
  {
    name: "SFD108",
    evidenceClass: "Estimated",
    provenance: "Germanium diode with parameters Estimated from the KiCad-Spice-Library OA91 line "
      + "(docs/cat22/devices.md, \"SFD108\").",
  },
  {
    name: "U33 leakage additions",
    evidenceClass: "Estimated",
    provenance: "Leakage elements added at U33 to the sheet netlist "
      + "(circuits/cat22/model-additions.ts, U33).",
  },
  {
    name: "R502",
    evidenceClass: "Estimated",
    provenance: "Input-amplifier resistor value not legible on the sheet; working value recorded "
      + "(docs/cat22/unresolved.md, U6).",
  },
  {
    name: "?M9-1",
    evidenceClass: "Estimated",
    provenance: "No type printed; 2N4058 (the BC416A parameter set) stands in for BC416LC. The "
      + "working-value record is the ?M9-1 entry of CAT22_WORKING_VALUES "
      + "(circuits/cat22/supplied-basis.ts; docs/cat22/devices.md).",
  },
]

// The pathspec of the dirty check; the fixtures directory is excluded so that writing one
// fixture does not block the next.
export const DIRTY_CHECK_PATHSPEC: readonly string[] = [
  "circuits", "lib", "tools/cat22-reference", ":!circuits/cat22/reference/fixtures",
]

// Pure rule over `git status --porcelain` output: any line means uncommitted code.
export function assertCleanTree(porcelain: string): void {
  const dirty = porcelain.trim()
  if (dirty.length > 0) {
    throw new Error(`fixtureProvenance: dirty tree; commit or stash before writing a fixture:\n${dirty}`)
  }
}

export interface ProvenanceInputs {
  readonly analysis: Analysis
  readonly stimulus: string
  readonly settling: string | null
  readonly measurementCommit: string
  readonly writerCommit: string
  readonly runtime: { engine: string; bun: string }
}

// Pure construction of the provenance record.
export function buildProvenance(i: ProvenanceInputs): Provenance {
  return {
    measurementCommit: i.measurementCommit,
    writerCommit: i.writerCommit,
    runtime: i.runtime,
    schematic: {
      sourceId: "src-loc-cat22-schematic",
      title: "Dolby CAT22 schematic",
      revision: "AOC441/3 Issue 4",
    },
    method: {
      analysis: i.analysis,
      solver: `ngspice (eecircuit-engine ${i.runtime.engine})`,
      stimulus: i.stimulus,
      settling: i.settling,
    },
    modelInputs: MODEL_INPUTS.map((m) => ({ ...m })),
    validationClass: "Reconstruction agreement",
    cardState: "Refitted card, encoder composition, record mode: Law 1 for bands 1, 3 and 4 sits "
      + "near the 65 mV edge, outside p. 68's 55-63 mV (docs/cat22/refit.md).",
    levelReference: "0 dB reference level at pin 10 (ideal source, 0 ohm) with pin 4 read "
      + "at 1e12 ohm; level read at the U37 output.",
  }
}

export function fixtureProvenance(
  analysis: Analysis, stimulus: string, settling: string | null, measurementCommit: string,
): Provenance {
  assertCleanTree(git(["status", "--porcelain", "--", ...DIRTY_CHECK_PATHSPEC]))
  return buildProvenance({
    analysis, stimulus, settling, measurementCommit,
    writerCommit: git(["rev-parse", "HEAD"]).trim(),
    runtime: runtimeIdentity(),
  })
}
