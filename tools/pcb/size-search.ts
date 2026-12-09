/**
 * THE OUTLINE SIZE SEARCH (h7 Seed bench board plan, Task 10; CR-BENCH-OUTLINE-SEARCH). For each candidate size in
 * ascending order, the candidate is staged as one coherent board directory (`./candidate.ts`) under
 * `<board-dir>/size-search/<W>x<H>/` (gitignored), the committed layout runner runs every seed on it
 * (`./run-layout.ts`), and the search stops at the first size with a passing run.
 *
 * RECORDS. `<board-dir>/size-search.json` holds one `SizeRecord` per size tried, rewritten after every seed, and each
 * seed's `run.json` is copied to `<board-dir>/size-search-records/<W>x<H>/<seed>/run.json`; both are committed.
 *
 * RESUMABLE BY IDENTITY, NEVER BY PRESENCE. A size's record is resumed only when its `identity` equals the staged
 * candidate's `candidateIdentity` now - the sha256 of its whole input set, role by role - and then only its recorded
 * seeds are skipped. A record that exists and does not match is discarded, with its copied manifests, the candidate is
 * re-run, and the discard is logged. A directory existing is never enough.
 *
 * NOTHING HERE IS A VERDICT ON A LAYOUT: "pass" is the runner's conjunction of checks; whether a board is acceptable
 * is the owner's (EVALUATING-DRAWINGS.md).
 */
import fs from "node:fs"
import path from "node:path"
import { verifyApproval } from "./approval-record.ts"
import type { PcbBoardConfig } from "./board-config.ts"
import { stageCandidate } from "./candidate.ts"
import { canonicalJson, inputSet, sha256Text, type InputSet } from "./input-set.ts"
import { MANIFEST_FILE, RUNS_DIR, runLayout, type LayoutRun, type RunOptions } from "./run-layout.ts"

export { outlineCandidates } from "./outline-candidates.ts"

export const SIZE_SEARCH_FILE = "size-search.json"
export const SIZE_SEARCH_DIR = "size-search"
export const SIZE_SEARCH_RECORDS = "size-search-records"

export interface SeedRecord {
  readonly seed: number
  readonly verdict: "pass" | "fail" | "refused"
  /** The checks that did not pass (a refused check carries " (refused)"), or why the run itself refused. */
  readonly failing: readonly string[]
}

export interface SizeRecord {
  readonly width: number
  readonly height: number
  readonly identity: string
  readonly seeds: readonly SeedRecord[]
}

export interface SearchOptions {
  readonly run?: RunOptions
  readonly log?: (line: string) => void
}

/** The sha256 of the sorted role-to-sha256 map; a role not declared maps to "not-declared". */
export function candidateIdentity(set: InputSet): string {
  const map: Record<string, string> = {}
  for (const [role, entry] of Object.entries(set.roles)) map[role] = entry.status === "present" ? entry.sha256 : "not-declared"
  return sha256Text(canonicalJson(map))
}

export const sizeKey = (c: { readonly width: number; readonly height: number }): string => `${c.width}x${c.height}`

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function seedRecord(raw: unknown, where: string): SeedRecord {
  if (!isRecord(raw)) throw new Error(`${where} is not an object`)
  const { seed, verdict, failing } = raw
  if (typeof seed !== "number" || (verdict !== "pass" && verdict !== "fail" && verdict !== "refused") || !Array.isArray(failing)) {
    throw new Error(`${where} is not { seed, verdict: "pass" | "fail" | "refused", failing: [] }`)
  }
  return { seed, verdict, failing: failing.map(String) }
}

/** The records in `<board-dir>/size-search.json`, or none when it does not exist; a malformed file refuses. */
export function readSizeRecords(file: string): readonly SizeRecord[] {
  if (!fs.existsSync(file)) return []
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  const records = isRecord(raw) ? raw["records"] : undefined
  if (!Array.isArray(records)) throw new Error(`${file} carries no "records" array; it is the size search's own record, rewrite it by re-running the search`)
  return records.map((r: unknown, i: number): SizeRecord => {
    const where = `${file} records[${i}]`
    if (!isRecord(r) || typeof r["width"] !== "number" || typeof r["height"] !== "number" || typeof r["identity"] !== "string" || !Array.isArray(r["seeds"])) {
      throw new Error(`${where} is not { width, height, identity, seeds }`)
    }
    return { width: r["width"], height: r["height"], identity: r["identity"], seeds: r["seeds"].map((s: unknown, k: number) => seedRecord(s, `${where}.seeds[${k}]`)) }
  })
}

function writeSizeRecords(file: string, records: readonly SizeRecord[]): void {
  const sorted = [...records].sort((a, b) => a.width - b.width || a.height - b.height)
  fs.writeFileSync(file, `${JSON.stringify({ schema: 1, records: sorted }, null, 2)}\n`)
}

function fromRun(run: LayoutRun): SeedRecord {
  const failing = [
    ...(run.stoppedAt === null ? [] : [`stopped: ${run.stoppedAt}`]),
    ...run.checks.filter((c) => c.status !== "pass").map((c) => (c.status === "fail" ? c.name : `${c.name} (refused)`)),
  ]
  const verdict = run.verdict === "pass" ? "pass" : run.verdict === "fail" ? "fail" : "refused"
  return { seed: run.seed, verdict, failing }
}

/** The search (module comment). Returns the records of the sizes this call tried, in order. */
export async function searchOutline(
  config: PcbBoardConfig,
  candidates: readonly { readonly width: number; readonly height: number }[],
  seeds: readonly number[],
  options: SearchOptions = {},
): Promise<readonly SizeRecord[]> {
  const log = options.log ?? ((line: string) => console.log(line))
  if (candidates.length === 0) throw new Error("searchOutline: no candidate sizes; outlineCandidates gives them")
  if (seeds.length === 0 || new Set(seeds).size !== seeds.length) throw new Error(`searchOutline: seeds ${seeds.join(",")} are empty or repeat one`)
  verifyApproval(config)
  const file = path.join(config.dir, SIZE_SEARCH_FILE)
  let records = readSizeRecords(file)
  const tried: SizeRecord[] = []
  for (const candidate of candidates) {
    const key = sizeKey(candidate)
    const dir = path.join(config.dir, SIZE_SEARCH_DIR, key)
    const copies = path.join(config.dir, SIZE_SEARCH_RECORDS, key)
    const staged = await stageCandidate(config, candidate.width, candidate.height, dir)
    const identity = candidateIdentity(await inputSet(staged))
    const prior = records.find((r) => r.width === candidate.width && r.height === candidate.height)
    let done: SeedRecord[] = []
    if (prior !== undefined && prior.identity === identity) {
      done = prior.seeds.filter((s) => seeds.includes(s.seed))
      log(`RESUME ${key}: its record's identity ${identity} is the candidate's; seeds done: ${done.map((s) => s.seed).join(",") || "none"}`)
    } else if (prior !== undefined) {
      log(`DISCARD ${key}: its record's identity ${prior.identity} is not the candidate's ${identity}; the size is re-run`)
      fs.rmSync(copies, { recursive: true, force: true })
    }
    let current: SizeRecord = { ...candidate, identity, seeds: done }
    records = [...records.filter((r) => r !== prior), current]
    writeSizeRecords(file, records)
    for (const seed of seeds) {
      if (done.some((s) => s.seed === seed)) continue
      fs.rmSync(path.join(dir, RUNS_DIR, String(seed)), { recursive: true, force: true })
      log(`RUN    ${key} seed ${seed}`)
      let result: SeedRecord
      try {
        const [run] = await runLayout(staged, [seed], options.run)
        if (run === undefined) throw new Error(`runLayout returned no run for seed ${seed}`)
        result = fromRun(run)
        fs.mkdirSync(path.join(copies, String(seed)), { recursive: true })
        fs.copyFileSync(path.join(run.dir, MANIFEST_FILE), path.join(copies, String(seed), MANIFEST_FILE))
      } catch (error) {
        result = { seed, verdict: "refused", failing: [`the run refused: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`] }
      }
      log(`       ${result.verdict}${result.failing.length > 0 ? `: ${result.failing.join("; ")}` : ""}`)
      done = [...done, result]
      const next: SizeRecord = { ...candidate, identity, seeds: done }
      records = [...records.filter((r) => r !== current), next]
      current = next
      writeSizeRecords(file, records)
    }
    tried.push(current)
    if (current.seeds.some((s) => s.verdict === "pass")) {
      log(`PASS   ${key}: the first size with a passing run`)
      break
    }
  }
  return tried
}
