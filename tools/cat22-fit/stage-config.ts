// The real configuration of the Cat. 35 fit's stages (task 3 brief, "Fit stages" and "The
// log"): the search space and Nelder-Mead options per stage, the stage-a start, the
// evaluator (the fixture CAT35_FIT_FIXTURE names, at CAT35_P57's three conditions) and the
// run manifest (the files the measurement depends on, hashed).
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import type { NelderMeadOptions } from "../../lib/fit/nelder-mead.ts"
import { parseValue } from "../../lib/model/units.ts"
import { BAND_AOT, CAT35_P57, CAT35_STAGE_A_START } from "../../circuits/cat22/fit/cat35.ts"
import type { Cat35Condition } from "../../circuits/cat22/fit/cat35.ts"
import { CAT35_FIT_FIXTURE, CAT35_RUN, cat35HarnessFixture, measureCat35With } from "../../circuits/cat22/fit/cat35-harness.ts"
import { cat35Deck } from "../../circuits/cat22/fit/cat35-measure.ts"
import { STAND_IN_FET } from "../../circuits/cat22/fit/fet-candidate.ts"
import type { FetCandidate } from "../../circuits/cat22/fit/fet-candidate.ts"
import { bandCost, bandFeasible, bandViolation } from "../../circuits/cat22/fit/objective.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { hashFiles } from "./log.ts"
import type { JsonValue, LoadedLog, Manifest, Stage } from "./log.ts"
import type { Evaluate, StagePoint, StageSpec } from "./run.ts"
import { AOT_HIGH_OHMS, AOT_LOW_OHMS } from "./select.ts"

const REPO_ROOT = join(import.meta.dir, "..", "..")
const CONDITIONS: readonly Cat35Condition[] = ["gain", "law1", "law2"]
const N = 5 // AOT values per band

// Search in ln(ohms), bounded at [ln 100, ln 1e7]; initialStep ln 3, tolerance 1e-3;
// maxEvaluations 300 (a), 100 per grid point (b), 300 (c).
function options(maxEvaluations: number): NelderMeadOptions {
  return {
    initialStep: new Array<number>(N).fill(Math.log(3)), maxEvaluations, tolerance: 1e-3,
    lower: new Array<number>(N).fill(Math.log(AOT_LOW_OHMS)), upper: new Array<number>(N).fill(Math.log(AOT_HIGH_OHMS)),
  }
}

export const STAGE_OPTIONS: Readonly<Record<Stage, NelderMeadOptions>> = { a: options(300), b: options(100), c: options(300) }

// Stage a: x0 is CAT35_STAGE_A_START (ruling R1), with the 2N5457 stand-in FET (STAND_IN_FET,
// read from SPF321.spice), as the recorded stage a ran; not the fitted SPF321_SHUNT.
export function stageAPoint(band: BandNumber): StagePoint {
  const start = CAT35_STAGE_A_START[band]
  return {
    fet: STAND_IN_FET,
    x0: BAND_AOT[band].map((d) => {
      const v = start[d]
      if (v === undefined) throw new Error(`CAT35_STAGE_A_START band ${band} has no ${d}`)
      return Math.log(parseValue(v))
    }),
  }
}

// One candidate: the band's five AOT values (BAND_AOT order, ln ohms) and the FET, measured at
// CAT35_P57's three conditions in the fit fixture, scored by objective.ts.
export function cat35Evaluator(band: BandNumber): Evaluate {
  return async (x: readonly number[], fet: FetCandidate) => {
    if (CAT35_FIT_FIXTURE !== "harness") {
      throw new Error(`the fit evaluator for fixture "${CAT35_FIT_FIXTURE}" is not implemented: it needs the other bands' AOT values`)
    }
    const designators = BAND_AOT[band]
    if (x.length !== designators.length) throw new Error(`band ${band}: ${x.length} values for ${designators.length} designators`)
    const aot = Object.fromEntries(designators.map((d, i) => [d, String(Math.exp(x[i]))]))
    const measures: Cat35Measure[] = []
    for (const c of CONDITIONS) measures.push(await measureCat35With(band, c, CAT35_P57[c].inputRms, { aot, fet }, CAT35_RUN))
    return {
      cost: bandCost(measures, CAT35_P57), violation: bandViolation(measures, CAT35_P57),
      feasible: bandFeasible(measures, CAT35_P57), measures,
    }
  }
}

// The files the harness measurement depends on: the fit code, the harness and its blocks,
// the sheet files of the blocks it includes, and the simulation layer. The .spice models are
// added per band from the emitted deck.
const SOURCES: readonly string[] = [
  "circuits/cat22/fit/cat35.ts", "circuits/cat22/fit/objective.ts", "circuits/cat22/fit/cat35-harness.ts",
  "circuits/cat22/fit/cat35-measure.ts", "circuits/cat22/fit/cat35-dc.ts", "circuits/cat22/fit/cat35-supplied.ts",
  "circuits/cat22/fit/fet-candidate.ts", "lib/fit/nelder-mead.ts",
  "circuits/cat22/build.ts", "circuits/cat22/model-additions.ts", "circuits/cat22/model-overrides.ts", "circuits/cat22/type-models.ts",
  "circuits/cat22/blocks/compressors.ts", "circuits/cat22/blocks/filters.ts", "circuits/cat22/blocks/summation.ts",
  "circuits/cat22/sheet/compressors.ts", "circuits/cat22/sheet/io-and-filters.ts", "circuits/cat22/sheet/summation-and-outputs.ts",
  "circuits/cat22/sheet/exclusions.ts", "circuits/cat22/sheet/types.ts",
  "lib/sim/transient.ts", "lib/sim/transient-stimulus.ts", "lib/sim/netlist.ts", "lib/sim/device-lines.ts",
  "lib/sim/level-sweep.ts", "lib/sim/ac.ts", "lib/sim/models/index.ts",
]

const DECK_SETTINGS = { stepSeconds: 1e-5, stopSeconds: 1e-3, saveFromSeconds: 0, maxStepSeconds: 1e-5 }

export function modelFiles(band: BandNumber): readonly string[] {
  const start = stageAPoint(band)
  const aot = Object.fromEntries(BAND_AOT[band].map((d, i) => [d, String(Math.exp(start.x0[i]))]))
  const deck = cat35Deck(cat35HarnessFixture(band, { aot, fet: STAND_IN_FET }), CAT35_P57.gain.inputRms, DECK_SETTINGS)
  const names = [...new Set([...deck.matchAll(/^\.(?:model|subckt)\s+(\S+)/gim)].map((m) => m[1] ?? ""))].sort()
  return names.map((name) => {
    const path = `lib/sim/models/${name}.spice`
    if (!existsSync(join(REPO_ROOT, path))) throw new Error(`manifest: the deck's model ${name} has no file ${path}`)
    return path
  })
}

function engineVersion(): string {
  const parsed: unknown = JSON.parse(readFileSync(join(REPO_ROOT, "node_modules", "eecircuit-engine", "package.json"), "utf-8"))
  const v = typeof parsed === "object" && parsed !== null && "version" in parsed ? parsed.version : undefined
  if (typeof v !== "string") throw new Error("manifest: eecircuit-engine's package.json has no version")
  return `eecircuit-engine ${v}`
}

// The manifest of an evidence-run log (evidence.ts): the same files, fixture, engine and run
// settings as the fit's, with that run's own options.
export function evidenceManifest(band: BandNumber, options: JsonValue): Manifest {
  return {
    files: hashFiles([...SOURCES, "tools/cat22-fit/evidence.ts", ...modelFiles(band)], REPO_ROOT),
    fixture: CAT35_FIT_FIXTURE, engine: engineVersion(), run: { ...CAT35_RUN }, options,
  }
}

function pointsJson(points: readonly StagePoint[]): JsonValue {
  return points.map((p) => ({ fet: { vto: p.fet.vto, beta: p.fet.beta }, x0: [...p.x0] }))
}

export function fitManifest(stage: Stage, band: BandNumber, points: readonly StagePoint[]): Manifest {
  const o = STAGE_OPTIONS[stage]
  return {
    files: hashFiles([...SOURCES, ...modelFiles(band)], REPO_ROOT),
    fixture: CAT35_FIT_FIXTURE, engine: engineVersion(), run: { ...CAT35_RUN },
    options: {
      stage, band, points: pointsJson(points), initialStep: [...o.initialStep], maxEvaluations: o.maxEvaluations,
      tolerance: o.tolerance, lower: [...o.lower], upper: [...o.upper],
    },
  }
}

export function realStageSpec(stage: Stage, band: BandNumber, logPath: string, points: readonly StagePoint[]): StageSpec {
  return {
    logPath, manifest: fitManifest(stage, band, points), stage, band, points, options: STAGE_OPTIONS[stage],
    evaluate: cat35Evaluator(band), warn: (m) => console.warn(m),
  }
}

// ---- reading a finished stage's band and points back from its manifest

const isJsonArray = (v: JsonValue | undefined): v is readonly JsonValue[] => Array.isArray(v)

function member(v: JsonValue | undefined, name: string): JsonValue | undefined {
  if (v === undefined || v === null || typeof v !== "object" || isJsonArray(v)) return undefined
  return v[name]
}

function finite(v: JsonValue | undefined, what: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${what} is not a finite number`)
  return v
}

export function decodeStageLog(loaded: LoadedLog, path: string): { readonly band: BandNumber; readonly points: readonly StagePoint[] } {
  if (loaded.manifest === undefined) throw new Error(`${path}: no manifest (empty or missing log)`)
  const o = loaded.manifest.options
  const band = member(o, "band")
  if (band !== 1 && band !== 2 && band !== 3 && band !== 4) throw new Error(`${path}: manifest options.band is not 1-4`)
  const raw = member(o, "points")
  if (!Array.isArray(raw)) throw new Error(`${path}: manifest options.points is not an array`)
  const points = raw.map((p: JsonValue, i: number): StagePoint => {
    const fet = member(p, "fet")
    const x0 = member(p, "x0")
    if (!Array.isArray(x0)) throw new Error(`${path}: points[${i}].x0 is not an array`)
    return {
      fet: { vto: finite(member(fet, "vto"), `${path}: points[${i}].fet.vto`), beta: finite(member(fet, "beta"), `${path}: points[${i}].fet.beta`) },
      x0: x0.map((v: JsonValue, j: number) => finite(v, `${path}: points[${i}].x0[${j}]`)),
    }
  })
  return { band, points }
}
