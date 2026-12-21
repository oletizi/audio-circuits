/**
 * One-solid companions of the detailed models, for the Onshape export (one solid per
 * part). Each companion is a single closed box equal to its detailed model's bounding
 * box in KiCad's placement frame, built by `py/simple_body.py`; the detail (bores, pins,
 * threads) is deliberately dropped, and `checkSimple` holds the companion to the
 * detailed model's extent. `bun tools/cad/simple.ts --all` (make cad-models) rebuilds
 * `cad/models/simple/`.
 */
import fs from "node:fs"
import path from "node:path"
import { repoRoot, runCadJson } from "./env.ts"
import { GENERATED, generatedStepPath } from "./generated.ts"
import { runGeometry, type Transform, type Vec3 } from "./geometry.ts"
import { loadVendorManifest, vendorModelPath } from "./vendor.ts"

export interface SimpleModel {
  /** Name of the detailed model: a GENERATED name or a vendor.json name. */
  readonly detailed: string
  /** Repository-relative path of the committed companion STEP. */
  readonly file: string
  /** Translation applied to the detailed model (after its own placement transform) before the box is taken. */
  readonly offset: Vec3
}

const NEUTRIK = "neutrik-nmj6hcd2"
// The Seed3 comes from the generated model: the vendor entry is rejected (cad/models/vendor.json).
const names = [NEUTRIK, ...GENERATED.map((g) => g.name)]

export const SIMPLE: readonly SimpleModel[] = names.map((n) => ({
  detailed: n,
  file: `cad/models/simple/${n}.step`,
  offset: [0, 0, 0],
}))

/** The detailed model's STEP path and the placement transform its companion is built in. */
function detailedSource(name: string): { step: string; transform: Transform } {
  const g = GENERATED.find((m) => m.name === name)
  if (g !== undefined) return { step: generatedStepPath(g), transform: { offset: [0, 0, 0], rotate: [0, 0, 0], scale: [1, 1, 1] } }
  const v = loadVendorManifest().find((m) => m.name === name)
  if (v === undefined) throw new Error(`simple model names "${name}", which is neither a generated model nor in cad/models/vendor.json; fix SIMPLE in tools/cad/simple.ts`)
  if (v.rejected !== undefined) throw new Error(`"${name}" is a rejected vendor model; its companion must come from the generated model`)
  return { step: vendorModelPath(name), transform: v.transform }
}

export function simpleStepPath(m: SimpleModel): string {
  return path.join(repoRoot(), m.file)
}

export function buildSimple(m: SimpleModel, out: string): void {
  const { step, transform } = detailedSource(m.detailed)
  runCadJson("simple_body.py", [out, step, "--offset", ...addOffset(transform.offset, m.offset).map(String), "--rotate", ...transform.rotate.map(String)])
}

type Box = readonly [number, number, number, number, number, number]

/** Model-frame bbox of a STEP under a transform (runGeometry reports footprint Y, the negation of model Y). */
function modelBox(step: string, t: Transform): Box {
  const b = runGeometry(step, t).bbox
  return [b[0], -b[4], b[2], b[3], -b[1], b[5]]
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null
}

function addOffset(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

export function solidCount(step: string): { solids: number; invalid: number; openShells: number } {
  const raw = runCadJson("step_solids.py", [step])
  const solids = isRecord(raw) ? raw["solids"] : undefined
  const invalid = isRecord(raw) ? raw["invalid"] : undefined
  const open_shells = isRecord(raw) ? raw["open_shells"] : undefined
  if (typeof solids !== "number" || typeof invalid !== "number" || typeof open_shells !== "number") {
    throw new Error("step_solids.py printed an unexpected record; the script and tools/cad/simple.ts disagree")
  }
  return { solids, invalid, openShells: open_shells }
}

const TOL_MM = 0.05
/** Numerical noise of a STEP round trip; beyond it a companion end that falls short of the model is "smaller". */
const NOISE_MM = 0.001
const AXES = ["x", "y", "z"] as const

/** Failures of a companion file against its detailed model; empty when it is one valid closed solid covering the model at every end within 0.05 mm. */
export function checkSimple(m: SimpleModel, file: string = simpleStepPath(m)): string[] {
  const failures: string[] = []
  const s = solidCount(file)
  if (s.solids !== 1) failures.push(`${m.detailed}: companion has ${s.solids} solids, needs exactly 1`)
  if (s.invalid > 0 || s.openShells > 0) failures.push(`${m.detailed}: companion solid is not valid and closed (${s.invalid} invalid, ${s.openShells} open shells)`)
  const { step, transform } = detailedSource(m.detailed)
  const want = modelBox(step, { ...transform, offset: addOffset(transform.offset, m.offset) })
  const got = modelBox(file, { offset: [0, 0, 0], rotate: [0, 0, 0], scale: [1, 1, 1] })
  for (let i = 0; i < 6; i++) {
    const end = i < 3 ? "min" : "max"
    const axis = AXES[i % 3]
    const d = (got[i] ?? NaN) - (want[i] ?? NaN)
    // never smaller: a min end may not sit above, a max end may not sit below, the detailed model's
    const smaller = end === "min" ? d > NOISE_MM : d < -NOISE_MM
    if (smaller || !(Math.abs(d) <= TOL_MM)) {
      failures.push(`${m.detailed}: ${axis} ${end} is ${(got[i] ?? NaN).toFixed(3)} mm, detailed model ${(want[i] ?? NaN).toFixed(3)} mm${smaller ? " (companion is smaller)" : ""}`)
    }
  }
  return failures
}

/**
 * The assembly with one solid per body (py/simple_assembly.py): a one-solid body is kept, a
 * body of several solids becomes its bounding box, the same rule as the companions above.
 * Returns the names of the bodies that became boxes.
 */
export function simpleAssembly(step: string, out: string): string[] {
  const raw = runCadJson("simple_assembly.py", [step, out])
  const boxed = isRecord(raw) ? raw["boxed"] : undefined
  if (!Array.isArray(boxed) || !boxed.every((b) => typeof b === "string")) throw new Error("simple_assembly.py printed no boxed list; the script and tools/cad/simple.ts disagree")
  return boxed.map(String)
}

function main(argv: readonly string[]): void {
  if (!argv.includes("--all")) throw new Error("usage: bun tools/cad/simple.ts --all")
  for (const m of SIMPLE) {
    fs.mkdirSync(path.dirname(simpleStepPath(m)), { recursive: true })
    buildSimple(m, simpleStepPath(m))
    console.log(`${m.detailed}: wrote ${m.file}`)
  }
}

if (import.meta.main) main(process.argv.slice(2))
