/**
 * THE OUTLINE SIZE SEARCH (h7 Seed bench board plan, Task 10; CR-BENCH-OUTLINE-SEARCH). For each candidate size in
 * in the list it is given, the candidate is staged as one coherent board directory (`./candidate.ts`) under
 * `<board-dir>/size-search/<W>x<H>/` (gitignored), the committed layout runner runs every seed on it
 * (`./run-layout.ts`), and the call stops at the first size in the list with a passing run. WHICH SIZES to ask about, and
 * in what order, is not decided here: the driver (`./size-search-bisect.ts`, owner decision G340) asks one size at a time
 * in the order `./outline-bisect.ts` gives, largest first and then halving.
 *
 * RECORDS. `<board-dir>/size-search.json` holds one `SizeRecord` per size tried, rewritten after every seed, and each
 * seed's `run.json` is copied to `<board-dir>/size-search-records/<W>x<H>/<seed>/run.json`; both are committed.
 *
 * RESUMABLE BY IDENTITY, NEVER BY PRESENCE. A size's record is resumed only when its `identity` equals the staged
 * candidate's `sizeIdentity` now - its whole input set role by role (`candidateIdentity`), the committed board's
 * sha256 and the pinned engine commit (ruling R21) - and then only its JUDGED
 * seeds ("pass" or "fail") are skipped; a seed recorded "refused" (the runner threw, so no engine run judged it) is run
 * again. A record that exists and does not match is discarded, with its copied manifests, the candidate is re-run, and
 * the discard is logged. A directory existing is never enough.
 *
 * A REFUSAL STOPS THE SEARCH. When no seed at a size passed and any refused, the search throws `SEARCH_STOPPED`, naming
 * the size and each refusal, instead of moving on: a size nobody judged is not a size that failed (Task 10 review I-1).
 *
 * SEEDS AT ONCE (controller ruling R25): a size's seeds run at most `jobs` at a time, each in its own process
 * (`seedInProcess`) and its own `runs/<seed>/`; each finished seed's record is written whole (written beside, then
 * renamed) before the next update. The stop and resume rules are the same as for one at a time.
 *
 * WHAT A RUN RECORDS (controller ruling R24): `fromRun`.
 *
 * NOTHING HERE IS A VERDICT ON A LAYOUT: "pass" is the runner's conjunction of checks; whether a board is acceptable
 * is the owner's (EVALUATING-DRAWINGS.md).
 */
import fs from "node:fs"
import path from "node:path"
import { verifyApproval } from "./approval-record.ts"
import { boardPath, type PcbBoardConfig } from "./board-config.ts"
import { loadEngine } from "./engine-invocations.ts"
import { stageCandidate } from "./candidate.ts"
import { canonicalJson, inputSet, sha256Text, type InputSet } from "./input-set.ts"
import { MANIFEST_FILE, RUNS_DIR, runLayout, type RunOptions } from "./run-layout.ts"

export { outlineCandidates } from "./outline-candidates.ts"

const REPO_ROOT = path.resolve(import.meta.dir, "../..")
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
  /**
   * How many of a size's seeds run at once (controller ruling R25). Required, never defaulted: it is a load the
   * machine must carry, and how much is the caller's choice.
   */
  readonly jobs: number
  /**
   * In-process run options. With `engineHalf` (the tests' stub) each seed runs in this process through `runLayout`;
   * without it each seed runs in its own process (`seedInProcess`), the only way seeds run at once.
   */
  readonly run?: RunOptions
  readonly log?: (line: string) => void
}

/** The sha256 of the sorted role-to-sha256 map; a role not declared maps to "not-declared". */
export function candidateIdentity(set: InputSet): string {
  const map: Record<string, string> = {}
  for (const [role, entry] of Object.entries(set.roles)) map[role] = entry.status === "present" ? entry.sha256 : "not-declared"
  return sha256Text(canonicalJson(map))
}

/**
 * A SIZE RECORD'S IDENTITY (controller ruling R21): the candidate's input set (`candidateIdentity`), the sha256 of the
 * committed `.kicad_pcb` every candidate is staged from, and the pinned engine's commit. A change to any of the three
 * between launches discards the record and re-runs the size: a record made from another board or another engine is not
 * this candidate's.
 */
export function sizeIdentity(set: InputSet, seedBoardSha256: string, engineCommit: string): string {
  return sha256Text(canonicalJson({ inputs: candidateIdentity(set), seedInputBoard: seedBoardSha256, engineCommit }))
}

export const sizeKey = (c: { readonly width: number; readonly height: number }): string => `${c.width}x${c.height}`

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function seedRecord(raw: unknown, where: string): SeedRecord {
  if (!isRecord(raw)) throw new Error(`${where} is not an object`)
  const { seed, verdict, failing } = raw
  if (typeof seed !== "number" || (verdict !== "pass" && verdict !== "fail" && verdict !== "refused") || !Array.isArray(failing)) {
    throw new Error(`${where} is not { seed, verdict: "pass" | "fail" | "refused", failing: [] }`)
  }
  const texts = failing.map((f: unknown, k: number) => {
    if (typeof f !== "string") throw new Error(`${where}.failing[${k}] is not a string; the search writes each failing check by name, so this record was edited or corrupted - re-run the size`)
    return f
  })
  return { seed, verdict, failing: texts }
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

/** Written beside and renamed over, so a kill mid-write never leaves a truncated record (review m-4). */
function writeSizeRecords(file: string, records: readonly SizeRecord[]): void {
  const sorted = [...records].sort((a, b) => a.width - b.width || a.height - b.height)
  const temporary = `${file}.writing`
  fs.writeFileSync(temporary, `${JSON.stringify({ schema: 1, records: sorted }, null, 2)}\n`)
  fs.renameSync(temporary, file)
}

/** What the search reads from a run: `LayoutRun` carries it, and so does a `run.json` read back from a seed's process. */
export interface RunOutcome {
  readonly seed: number
  readonly verdict: string
  readonly stoppedAt: string | null
  readonly checks: readonly { readonly name: string; readonly status: string }[]
  readonly placementGrade: { readonly exit: number | null; readonly meaning: string } | null
  /**
   * Each step the run REFUSED by name and carried on past (its deviation starts "REFUSED: "; the closing pass, review
   * I-1 and n-2), as "<step>: <reason>". The run's verdict is already "fail" for it; this names it in `failing`.
   */
  readonly refusedSteps: readonly string[]
}

/** How a run.json step that was refused by name and carried past begins its deviation (tools/pcb/run-closing.ts). */
const REFUSED = "REFUSED: "

/** The steps a run refused by name and carried past, as "<step>: <reason>" (RunOutcome.refusedSteps). */
export function refusedStepsOf(steps: readonly { readonly name: string; readonly deviation: string | null }[]): readonly string[] {
  return steps.flatMap((st) => (st.deviation !== null && st.deviation.startsWith(REFUSED) ? [`${st.name}: ${st.deviation.slice(REFUSED.length)}`] : []))
}

/** The grader's exit for "graded successfully, error-severity violations found" (tools/pcb/grade-cli.ts GRADER_EXITS). */
const GRADE_VIOLATIONS = 4

/**
 * A finished run's record (controller ruling R24, which supersedes R22). "pass" only on the runner's pass. "fail" only
 * when something JUDGED the seed failing: a check with status "fail", or the placement grade's exit 4 (graded, with
 * error-severity violations), which is a judgement on the placement's merits even when every later check refused.
 * Otherwise - no judgement against it, and some check refused or a step stopped - the seed is "refused", which stops
 * the search: a run that judged nothing is not a failed size. `failing` names everything that did not pass.
 */
export function fromRun(run: RunOutcome): SeedRecord {
  const grade = run.placementGrade
  const gradeFailed = grade !== null && grade.exit === GRADE_VIOLATIONS
  const failing = [
    ...(gradeFailed ? [`placement-grade (exit ${GRADE_VIOLATIONS}: ${grade.meaning})`] : []),
    ...(run.stoppedAt === null ? [] : [`stopped: ${run.stoppedAt}`]),
    ...run.refusedSteps.map((r) => `refused step: ${r}`),
    ...run.checks.filter((c) => c.status !== "pass").map((c) => (c.status === "fail" ? c.name : `${c.name} (refused)`)),
  ]
  if (run.verdict === "pass") return { seed: run.seed, verdict: "pass", failing }
  const judged = gradeFailed || run.checks.some((c) => c.status === "fail")
  return { seed: run.seed, verdict: judged ? "fail" : "refused", failing }
}

/** A `run.json` read back as the search reads it; a malformed one refuses. */
export function readRunOutcome(file: string): RunOutcome {
  if (!fs.existsSync(file)) throw new Error(`${file} does not exist: the seed's run wrote no manifest`)
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (!isRecord(raw) || typeof raw["seed"] !== "number" || typeof raw["verdict"] !== "string" || !Array.isArray(raw["checks"])) {
    throw new Error(`${file} is not a run manifest (seed, verdict, checks); it is written by tools/pcb/run-layout.ts`)
  }
  const stoppedAt = raw["stoppedAt"]
  if (stoppedAt !== null && typeof stoppedAt !== "string") throw new Error(`${file}: stoppedAt is neither null nor a string`)
  const checks = raw["checks"].map((c: unknown, i: number) => {
    if (!isRecord(c) || typeof c["name"] !== "string" || typeof c["status"] !== "string") throw new Error(`${file}: checks[${i}] has no name and status`)
    return { name: c["name"], status: c["status"] }
  })
  const g = raw["placementGrade"]
  let placementGrade: RunOutcome["placementGrade"] = null
  if (g !== null) {
    if (!isRecord(g) || (g["exit"] !== null && typeof g["exit"] !== "number") || typeof g["meaning"] !== "string") throw new Error(`${file}: placementGrade is neither null nor { exit, meaning }`)
    placementGrade = { exit: typeof g["exit"] === "number" ? g["exit"] : null, meaning: g["meaning"] }
  }
  const steps = raw["steps"]
  if (!Array.isArray(steps)) throw new Error(`${file}: steps is not a list; every run manifest records its steps (tools/pcb/run-layout.ts)`)
  const refusedSteps = refusedStepsOf(steps.flatMap((st: unknown) => {
    if (!isRecord(st) || typeof st["name"] !== "string") return []
    const d = st["deviation"]
    return [{ name: st["name"], deviation: typeof d === "string" ? d : null }]
  }))
  return { seed: raw["seed"], verdict: raw["verdict"], stoppedAt, checks, placementGrade, refusedSteps }
}

const RUN_LAYOUT_CLI = path.join(import.meta.dir, "run-layout-cli.ts")

/**
 * One seed of a staged candidate in ITS OWN PROCESS (`bun tools/pcb/run-layout-cli.ts <dir> <seed>`), so seeds can
 * run at once: the runner is synchronous throughout (every engine step is a `spawnSync`), so two seeds in one process
 * would run one after the other. The process's output goes to `<dir>/seed-<seed>.log`; its `runs/<seed>/` is its own.
 * A process that exits non-zero refused, and the refusal is its last `REFUSED:` line.
 */
export async function seedInProcess(staged: PcbBoardConfig, seed: number): Promise<RunOutcome> {
  const logFile = path.join(staged.dir, `seed-${seed}.log`)
  const child = Bun.spawn([process.execPath, RUN_LAYOUT_CLI, staged.dir, String(seed)], { stdout: Bun.file(logFile), stderr: "pipe" })
  const stderr = await new Response(child.stderr).text()
  const exit = await child.exited
  fs.appendFileSync(logFile, stderr)
  if (exit !== 0) {
    const at = stderr.indexOf("REFUSED:")
    throw new Error(at < 0 ? `run-layout-cli exited ${exit} without a REFUSED line (see ${logFile})` : stderr.slice(at).trim())
  }
  return readRunOutcome(path.join(staged.dir, RUNS_DIR, String(seed), MANIFEST_FILE))
}

/** Runs `work` over `items`, at most `jobs` at once. */
async function bounded<T>(items: readonly T[], jobs: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0
  const worker = async (): Promise<void> => {
    for (let item = items[next++]; item !== undefined; item = items[next++]) await work(item)
  }
  await Promise.all(Array.from({ length: Math.min(jobs, items.length) }, worker))
}

/** The first words of the error `searchOutline` throws when a size was not judged; the CLI exits 2 on it. */
export const SEARCH_STOPPED = "SEARCH STOPPED"

/** The search (module comment). Returns the records of the sizes this call tried, in order. */
export async function searchOutline(
  config: PcbBoardConfig,
  candidates: readonly { readonly width: number; readonly height: number }[],
  seeds: readonly number[],
  options: SearchOptions,
): Promise<readonly SizeRecord[]> {
  const log = options.log ?? ((line: string) => console.log(line))
  if (!Number.isInteger(options.jobs) || options.jobs < 1) {
    throw new Error(`searchOutline: jobs ${options.jobs} is not a positive integer. Pass how many seeds may run at once (--jobs <n>); it is not defaulted, because it is the load the machine carries.`)
  }
  const engineHalf = options.run?.engineHalf
  const runSeed = engineHalf !== undefined
    ? async (staged: PcbBoardConfig, seed: number): Promise<RunOutcome> => {
      const [run] = await runLayout(staged, [seed], options.run)
      if (run === undefined) throw new Error(`runLayout returned no run for seed ${seed}`)
      return { ...run, refusedSteps: refusedStepsOf(run.steps) }
    }
    : seedInProcess
  if (candidates.length === 0) throw new Error("searchOutline: no candidate sizes were given. Pass outlineCandidates(...)'s list; an empty search would record nothing and look finished.")
  if (seeds.length === 0 || new Set(seeds).size !== seeds.length) {
    throw new Error(`searchOutline: seeds [${seeds.join(",")}] are empty or repeat one. Pass each seed once (--seeds 1,2,3,4); each seed is one run directory, and none is defaulted.`)
  }
  verifyApproval(config)
  // The engine is read where the runner loads it (`loadEngine`, which refuses loudly without a stamp: `make krt`).
  const engineCommit = loadEngine(options.run?.repoRoot ?? REPO_ROOT).commit
  const seedBoard = boardPath(config)
  if (!fs.existsSync(seedBoard)) throw new Error(`${seedBoard} does not exist; every candidate is staged from the committed board, and a size record's identity binds its sha256`)
  const seedBoardSha = sha256Text(fs.readFileSync(seedBoard))
  const file = path.join(config.dir, SIZE_SEARCH_FILE)
  let records = readSizeRecords(file)
  const tried: SizeRecord[] = []
  for (const candidate of candidates) {
    const key = sizeKey(candidate)
    const dir = path.join(config.dir, SIZE_SEARCH_DIR, key)
    const copies = path.join(config.dir, SIZE_SEARCH_RECORDS, key)
    const staged = await stageCandidate(config, candidate.width, candidate.height, dir)
    const identity = sizeIdentity(await inputSet(staged), seedBoardSha, engineCommit)
    const prior = records.find((r) => r.width === candidate.width && r.height === candidate.height)
    let done: SeedRecord[] = []
    if (prior !== undefined && prior.identity === identity) {
      // Only an engine's judgement carries over. A refused seed was never judged and is run again (review I-1); a
      // judged seed outside this call's list is kept, so a narrower --seeds never drops a record (review m-2).
      done = prior.seeds.filter((s) => s.verdict !== "refused")
      const again = prior.seeds.filter((s) => s.verdict === "refused").map((s) => s.seed)
      log(`RESUME ${key}: its record's identity ${identity} is the candidate's; seeds judged: ${done.map((s) => s.seed).join(",") || "none"}${again.length > 0 ? `; refused before, run again: ${again.join(",")}` : ""}`)
    } else if (prior !== undefined) {
      log(`DISCARD ${key}: its record's identity ${prior.identity} is not the candidate's ${identity}; the size is re-run`)
      fs.rmSync(copies, { recursive: true, force: true })
    }
    let current: SizeRecord = { ...candidate, identity, seeds: done }
    records = [...records.filter((r) => r !== prior), current]
    writeSizeRecords(file, records)
    const pending = seeds.filter((seed) => !done.some((s) => s.seed === seed))
    await bounded(pending, options.jobs, async (seed) => {
      fs.rmSync(path.join(dir, RUNS_DIR, String(seed)), { recursive: true, force: true })
      log(`RUN    ${key} seed ${seed}`)
      let result: SeedRecord
      try {
        result = fromRun(await runSeed(staged, seed))
        fs.mkdirSync(path.join(copies, String(seed)), { recursive: true })
        fs.copyFileSync(path.join(dir, RUNS_DIR, String(seed), MANIFEST_FILE), path.join(copies, String(seed), MANIFEST_FILE))
      } catch (error) {
        result = { seed, verdict: "refused", failing: [`the run refused: ${error instanceof Error ? error.message.split("\n").map((l) => l.trim()).filter((l) => l !== "").join(" / ") : String(error)}`] }
      }
      // From here to the write there is no await, so concurrent seeds never interleave a record update.
      log(`       ${key} seed ${seed}: ${result.verdict}${result.failing.length > 0 ? `: ${result.failing.join("; ")}` : ""}`)
      done = [...done.filter((s) => s.seed !== seed), result].sort((a, b) => a.seed - b.seed)
      const next: SizeRecord = { ...candidate, identity, seeds: done }
      records = [...records.filter((r) => r !== current), next]
      current = next
      writeSizeRecords(file, records)
    })
    tried.push(current)
    const asked = current.seeds.filter((s) => seeds.includes(s.seed))
    if (asked.some((s) => s.verdict === "pass")) {
      log(`PASS   ${key}: a passing run`)
      break
    }
    // No seed passed and at least one was never judged: this size is not known to fail, so the search does not walk on
    // past it as if it had been (review I-1). The record keeps the seeds as "refused", never "fail".
    const refused = asked.filter((s) => s.verdict === "refused")
    if (refused.length > 0) {
      throw new Error(
        `${SEARCH_STOPPED} at ${key}: ${refused.length} of ${asked.length} seed(s) refused and none passed, so no engine run judged this size and ` +
          "the search does not move on to another size as if it had failed. Fix the cause and relaunch: the refused seeds are run again.\n  " +
          refused.map((s) => `seed ${s.seed}: ${s.failing.join("; ")}`).join("\n  "),
      )
    }
  }
  return tried
}
