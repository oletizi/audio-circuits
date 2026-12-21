/**
 * Models built here from a part's published datasheet, for parts with no usable
 * manufacturer model. The data is in `generated-parts.ts`; each entry says which
 * features are EXACT (stated by a cited document), which are APPROXIMATE (cosmetic, or not
 * stated) and which are OMITTED, because a fit check against a model that lacks the
 * feature that would collide is a false pass. `datums` are the values the fit checks read
 * by name; only values a public document states are recorded, and a missing datum makes a
 * check "not run" rather than estimated.
 *
 * `bun tools/cad/generated.ts --all` (make cad-models) rebuilds every STEP into
 * `cad/models/generated/`. The committed STEP is the build output; tests compare a fresh
 * build to it by geometry (bbox, volume), not bytes.
 */
import path from "node:path"
import { repoRoot, runCadJson } from "./env.ts"
import { checkDims, runGeometry, type DimCheck } from "./geometry.ts"
import type { Datum } from "./vendor.ts"
import { GENERATED } from "./generated-parts.ts"

export { GENERATED }

export interface GeneratedModel {
  readonly name: string
  /** null for a model of the ordered part; otherwise one sentence: what this stands in for, and from which document. */
  readonly standIn: string | null
  /** Repository-relative path of the committed STEP. */
  readonly file: string
  /** Repository-relative path of the generator script. */
  readonly generator: string
  /** Extra generator arguments after the output path. */
  readonly args: readonly string[]
  /**
   * The model is of the part as fitted after an owner-decided change (a G<n> entry in
   * docs/known-gaps.md), not as sold. A part set may use it only by citing that decision
   * (part-set.ts), so the change is never a silent default.
   */
  readonly asBuilt?: { readonly decision: string; readonly change: string }
  readonly exact: readonly string[]
  readonly approximate: readonly string[]
  readonly omitted: readonly string[]
  readonly checks: readonly DimCheck[]
  readonly datums: readonly Datum[]
}

const GENERATOR_DIR = "tools/cad/py/"

export function generatedStepPath(m: GeneratedModel): string {
  return path.join(repoRoot(), m.file)
}

export interface BuildResult {
  readonly bbox: readonly number[]
}

/** Run the model's generator, writing the STEP to `out`. */
export function buildGenerated(m: GeneratedModel, out: string): BuildResult {
  if (!m.generator.startsWith(GENERATOR_DIR)) {
    throw new Error(`generator "${m.generator}" for "${m.name}" is not under ${GENERATOR_DIR}; fix it in tools/cad/generated-parts.ts`)
  }
  const raw = runCadJson(m.generator.slice(GENERATOR_DIR.length), [out, ...m.args])
  const bbox = typeof raw === "object" && raw !== null && "bbox" in raw ? raw.bbox : undefined
  if (!Array.isArray(bbox) || bbox.length !== 6 || !bbox.every((n) => typeof n === "number")) {
    throw new Error(`${m.generator} printed no six-number bbox; the generator and tools/cad/generated.ts disagree`)
  }
  return { bbox: bbox.map(Number) }
}

export interface Measure {
  readonly bbox: readonly number[]
  readonly volume: number
}

/** Bounding box and volume of a STEP file, in its own frame. */
export function measureStep(step: string): Measure {
  const raw = runCadJson("step_volume.py", [step])
  const bbox = typeof raw === "object" && raw !== null && "bbox" in raw ? raw.bbox : undefined
  const volume = typeof raw === "object" && raw !== null && "volume" in raw ? raw.volume : undefined
  if (!Array.isArray(bbox) || bbox.length !== 6 || !bbox.every((n) => typeof n === "number") || typeof volume !== "number") {
    throw new Error("step_volume.py did not print a six-number bbox and a volume; the script and tools/cad/generated.ts disagree")
  }
  return { bbox: bbox.map(Number), volume }
}

/** Failures of the committed STEP against the entry's own checks (0.05 mm); empty when it agrees. */
export function checkGenerated(m: GeneratedModel, tolMm = 0.05): string[] {
  return checkDims(runGeometry(generatedStepPath(m)), m.checks, tolMm).map((f) => `${m.name}: ${f}`)
}

function main(argv: readonly string[]): void {
  if (!argv.includes("--all")) throw new Error("usage: bun tools/cad/generated.ts --all")
  for (const m of GENERATED) {
    const out = generatedStepPath(m)
    buildGenerated(m, out)
    console.log(`${m.name}: wrote ${m.file}`)
  }
}

if (import.meta.main) main(process.argv.slice(2))
