// The resumable per-job JSONL log: its first line is the header { launchCommit, manifest,
// job }; every further line is one record. The manifest hashes every file the measurement
// depends on, plus the runtime, so a resumed log is only continued by identical code.
import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import * as path from "node:path"
import { runtimeIdentity } from "../../circuits/cat22/reference/provenance.ts"
import type { SettledPoint } from "./settled.ts"

const ROOT = path.resolve(import.meta.dir, "../..")

const EXCLUDED_DIRS: readonly string[] = ["circuits/cat22/reference/fixtures"]
const TREE_ROOTS: readonly string[] = ["circuits/cat22", "lib/sim", "lib/model"]
// timing.ts is written in a later task; it joins the manifest the moment it exists. The
// writers (ac-curves.ts, write-*.ts) are deliberately not here. The gain-stage files are the
// sweep's deck, range, settled measurement, job runner and its two scripts (Review Focus 5); the
// deck's edits to circuits/cat22/reference/network.ts are covered by TREE_ROOTS.
const TOOL_FILES: readonly string[] = [
  "settled", "job-log", "jobs", "run-job", "timing",
  "gain-stage-deck", "gain-stage-range", "gain-stage-measure", "gain-stage-jobs",
  "run-gain-stage-job", "plan-gain-stage-jobs",
  "control-voltage-measure", "control-voltage-jobs", "run-control-voltage-job", "plan-control-voltage-jobs",
  "detector-stages-measure", "stage-trace", "detector-stages-jobs", "run-detector-stages-job", "plan-detector-stages-jobs",
].map((name) => `tools/cat22-reference/${name}.ts`)
const ROOT_FILES: readonly string[] = ["package.json", "bun.lock"]

function walk(dir: string, out: string[]): void {
  for (const entry of readdirSync(path.join(ROOT, dir)).sort()) {
    const rel = `${dir}/${entry}`
    if (EXCLUDED_DIRS.includes(rel)) continue
    if (statSync(path.join(ROOT, rel)).isDirectory()) walk(rel, out)
    else out.push(rel)
  }
}

function git(args: readonly string[]): string {
  const run = Bun.spawnSync(["git", ...args], { cwd: ROOT })
  if (run.exitCode !== 0) throw new Error(`git ${args.join(" ")} failed: ${run.stderr.toString().trim()}`)
  return run.stdout.toString()
}

function isExcluded(rel: string): boolean {
  return EXCLUDED_DIRS.some((d) => rel.startsWith(`${d}/`))
}

function measurementFiles(): readonly string[] {
  const onDisk: string[] = []
  for (const dir of TREE_ROOTS) walk(dir, onDisk)
  // Files tracked at HEAD count too, so one deleted from the working tree is still named.
  const tracked = git(["ls-files", "--", ...TREE_ROOTS]).split("\n").filter((f) => f !== "" && !isExcluded(f))
  const tree = [...new Set([...onDisk, ...tracked])].sort()
  const explicit = [...TOOL_FILES.filter((f) => existsSync(path.join(ROOT, f))), ...ROOT_FILES]
  for (const f of ROOT_FILES) {
    if (!existsSync(path.join(ROOT, f))) throw new Error(`measurement file ${f} is missing`)
  }
  return [...tree, ...explicit]
}

export const MEASUREMENT_FILES: readonly string[] = measurementFiles()

export interface JobManifest {
  readonly files: Readonly<Record<string, string>>
  readonly runtime: { engine: string; bun: string }
}

export function measurementManifest(): JobManifest {
  const files: Record<string, string> = {}
  for (const f of MEASUREMENT_FILES) {
    files[f] = createHash("sha256").update(readFileSync(path.join(ROOT, f))).digest("hex")
  }
  return { files, runtime: runtimeIdentity() }
}

// HEAD, provided that no measurement file (including one deleted from the working tree)
// differs from it.
export function launchCommit(): string {
  const dirty = git(["status", "--porcelain", "--", ...MEASUREMENT_FILES]).trim()
  if (dirty.length > 0) {
    throw new Error(`launchCommit: measurement files changed since HEAD; commit them first:\n${dirty}`)
  }
  return git(["rev-parse", "HEAD"]).trim()
}

// Throws "measurement files differ from launch commit", naming a file, when any measurement
// file in the working tree (modified, deleted, or an untracked file in a measured root)
// differs from `commit`.
export function assertMeasurementMatchesCommit(commit: string): void {
  const changed = git(["diff", "--name-only", commit, "--", ...MEASUREMENT_FILES]).split("\n").filter((f) => f !== "")
  const untracked = git(["ls-files", "--others", "--exclude-standard", "--", ...TREE_ROOTS, ...TOOL_FILES, ...ROOT_FILES])
    .split("\n").filter((f) => f !== "" && !isExcluded(f))
  const first = changed[0] ?? untracked[0]
  if (first !== undefined) throw new Error(`measurement files differ from launch commit ${commit}: ${first}`)
}

// The first difference between a logged manifest and the current one, or null.
export function manifestDifference(logged: JobManifest, current: JobManifest): string | null {
  if (logged.runtime.engine !== current.runtime.engine) {
    return `runtime engine ${logged.runtime.engine} in the log, ${current.runtime.engine} now`
  }
  if (logged.runtime.bun !== current.runtime.bun) {
    return `runtime bun ${logged.runtime.bun} in the log, ${current.runtime.bun} now`
  }
  const names = [...new Set([...Object.keys(logged.files), ...Object.keys(current.files)])].sort()
  for (const name of names) {
    if (logged.files[name] !== current.files[name]) return `file ${name} differs`
  }
  return null
}

export interface JobRecord {
  readonly level: number // dBV
  readonly point: SettledPoint
}

export interface Log<R> {
  readonly launchCommit: string
  readonly manifest: JobManifest
  readonly job: Record<string, unknown>
  readonly records: readonly R[]
}

export type JobLog = Log<JobRecord>

// How one job kind's records are recognised and keyed: `keys` are the records the job plans,
// `noun` names a key in errors ("level", "step").
export interface RecordSchema<R> {
  readonly noun: string
  readonly keys: readonly string[]
  readonly is: (value: unknown) => value is R
  readonly keyOf: (record: R) => string
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isManifest(value: unknown): value is JobManifest {
  if (!isObject(value) || !isObject(value.files) || !isObject(value.runtime)) return false
  return typeof value.runtime.engine === "string" && typeof value.runtime.bun === "string"
    && Object.values(value.files).every((h) => typeof h === "string")
}

const POINT_NUMBERS = ["inputRms", "outputRms", "outputMean", "relativeChange", "stopSeconds", "wallSeconds"] as const

function isLevelRecord(value: unknown): value is JobRecord {
  if (!isObject(value) || typeof value.level !== "number" || !isObject(value.point)) return false
  const point = value.point
  return typeof point.settled === "boolean" && POINT_NUMBERS.every((k) => typeof point[k] === "number")
}

export function levelKey(level: number): string {
  return String(level)
}

// The records of a level-keyed job (C3, C4, g4-refined): one per level.
export function levelSchema(levels: readonly number[]): RecordSchema<JobRecord> {
  return { noun: "level", keys: levels.map(levelKey), is: isLevelRecord, keyOf: (r) => levelKey(r.level) }
}

// Strict: a malformed line, a record of another kind, a key the job does not plan and a
// duplicate key all throw, naming the line.
export function readLog<R>(file: string, schema: RecordSchema<R>): Log<R> {
  const text = readFileSync(file, "utf8")
  if (text.length > 0 && !text.endsWith("\n")) {
    throw new Error(`${file}: the final line is unterminated (a killed process left a partial record). `
      + "Recovery: truncate the file to its last complete line, then relaunch")
  }
  const lines = text.split("\n").filter((l) => l.trim() !== "")
  if (lines.length === 0) throw new Error(`${file}: empty log, no header`)
  const parsed = lines.map((line, i) => {
    try {
      const value: unknown = JSON.parse(line)
      return value
    } catch {
      throw new Error(`${file} line ${i + 1}: not valid JSON`)
    }
  })
  const header = parsed[0]
  if (!isObject(header) || typeof header.launchCommit !== "string" || !isManifest(header.manifest) || !isObject(header.job)) {
    throw new Error(`${file} line 1: not a log header`)
  }
  const { noun } = schema
  const records: R[] = []
  const seen = new Set<string>()
  parsed.slice(1).forEach((value, i) => {
    if (!schema.is(value)) throw new Error(`${file} line ${i + 2}: not a ${noun} record`)
    const key = schema.keyOf(value)
    if (!schema.keys.includes(key)) throw new Error(`${file} line ${i + 2}: ${noun} ${key} is not a ${noun} of this job`)
    if (seen.has(key)) throw new Error(`${file} line ${i + 2}: duplicate ${noun} ${key}`)
    seen.add(key)
    records.push(value)
  })
  return { launchCommit: header.launchCommit, manifest: header.manifest, job: header.job, records }
}

// A level-keyed log.
export function readJobLog(file: string, allowedLevels: readonly number[]): JobLog {
  return readLog(file, levelSchema(allowedLevels))
}
