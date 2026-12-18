/**
 * G371's CANDIDATE SELECTION: which of a board's layout runs is shown to the owner. The approved placement policy's
 * `candidate_selection` states it: among the runs whose verdict is pass (every check passed), the one with the FEWEST
 * vias, counted on its final board (`runVias`, recorded in each `run.json` as `vias`); a tie as the policy's
 * `tie_break` says. A run that did not pass is never chosen on its via count, however few it has; it is listed apart.
 *
 * The selection decides which candidate is SHOWN and judges nothing (the policy's `not_a_verdict`). It reads the
 * board's `runs/<seed>/run.json` files, prints the choice with every passing seed's count and the others' verdicts, and
 * writes the same to `runs/selection.json`. It refuses, writing nothing:
 * - a policy with no `candidate_selection.tie_break`, or one whose wording it does not recognise (the tie-break is read
 *   from the approved file, never chosen here);
 * - a passing run whose `run.json` records no via count (a run made before the count existed must be re-run, not
 *   guessed at);
 * - no passing run (the policy's `no_passing_candidate`: nothing is selected), and no run at all.
 *
 * `bun tools/pcb/select-candidate.ts <board-dir>` (`make -C <board-dir> pcb-select`); exit 0 with a selection, 2 on a
 * refusal.
 */
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig, requireKey } from "./board-config.ts"
import { copperGeometry } from "./routed-survey.ts"

export const SELECTION_FILE = "selection.json"
const RUNS_DIR = "runs"
const MANIFEST_FILE = "run.json"

/** A run's via count for its `run.json`: the final board's vias, or null with the reason there is no final board. */
export function runVias(final: string | null, stoppedAt: string | null): { readonly vias: number | null; readonly viasNote: string } {
  if (final === null) return { vias: null, viasNote: `no final board: the run stopped at ${stoppedAt ?? "an unrecorded step"}` }
  return { vias: copperGeometry(final).vias.vias, viasNote: `counted on ${final} (tools/pcb/routed-survey.ts copperGeometry, vias.vias)` }
}

export type TieBreak = "lowest-seed"

/** The tie-break the policy's wording states, or refused: a tie-break this tool cannot read is not guessed. */
export function tieBreakOf(text: unknown): TieBreak {
  if (typeof text !== "string" || text === "") throw new Error("the policy's candidate_selection.tie_break is absent; the tie-break is the policy's to state, not this tool's to choose")
  if (/the same fewest via count, the one with the lowest seed/.test(text)) return "lowest-seed"
  throw new Error(`this tool does not recognise the policy's candidate_selection.tie_break (${JSON.stringify(text)}); teach it that wording with a test, rather than letting it guess`)
}

export interface Selection {
  readonly selected: { readonly seed: number; readonly vias: number }
  readonly tieBreak: TieBreak
  readonly passing: readonly { readonly seed: number; readonly vias: number }[]
  readonly notPassing: readonly { readonly seed: number; readonly verdict: string; readonly vias: number | null }[]
  /** Seed directories with no `run.json`: interrupted runs, never candidates. */
  readonly unfinished: readonly string[]
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

/** Reads the board's runs, selects as the policy says, writes `runs/selection.json`; refuses as the module says. */
export function selectCandidate(boardDir: string): Selection {
  const config = loadPcbBoardConfig(boardDir)
  const policyPath = requireKey(config, "policy", "candidate selection")
  const policy: unknown = JSON.parse(fs.readFileSync(policyPath, "utf8"))
  const rule = isRecord(policy) ? policy["candidate_selection"] : undefined
  if (!isRecord(rule)) throw new Error(`${policyPath} has no candidate_selection; which candidate is shown is the approved policy's to say`)
  const tieBreak = tieBreakOf(rule["tie_break"])

  const runs = path.join(config.dir, RUNS_DIR)
  const dirs = fs.existsSync(runs) ? fs.readdirSync(runs).filter((d) => /^\d+$/.test(d)).sort((a, b) => Number(a) - Number(b)) : []
  const unfinished = dirs.filter((d) => !fs.existsSync(path.join(runs, d, MANIFEST_FILE)))
  const records = dirs.filter((d) => !unfinished.includes(d)).map((d) => {
    const file = path.join(runs, d, MANIFEST_FILE)
    const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
    if (!isRecord(raw) || raw["seed"] !== Number(d) || typeof raw["verdict"] !== "string") throw new Error(`${file} is not a run record for seed ${d} (no matching "seed", or no "verdict")`)
    const vias = raw["vias"]
    return { seed: Number(d), verdict: raw["verdict"], vias: typeof vias === "number" ? vias : null }
  })
  if (records.length === 0) throw new Error(`no run.json under ${runs}; run the board first (make pcb-run SEEDS="...")`)

  const passing = records.filter((r) => r.verdict === "pass").map((r) => {
    if (r.vias === null) throw new Error(`seed ${r.seed} passed and its run.json records no via count; re-run it with the current runner rather than select without one`)
    return { seed: r.seed, vias: r.vias }
  })
  const notPassing = records.filter((r) => r.verdict !== "pass")
  if (passing.length === 0) {
    throw new Error(`no run passed every check, so nothing is selected: ${notPassing.map((r) => `seed ${r.seed} ${r.verdict}`).join(", ")}`)
  }
  const [best] = [...passing].sort((a, b) => a.vias - b.vias || a.seed - b.seed)
  if (best === undefined) throw new Error("unreachable: passing runs but no best")
  const selection: Selection = { selected: best, tieBreak, passing, notPassing, unfinished }
  fs.writeFileSync(path.join(runs, SELECTION_FILE), `${JSON.stringify({ ...selection, policy: policyPath, rule: "candidate_selection: fewest vias among the passing runs" }, null, 2)}\n`)
  return selection
}

if (import.meta.main) {
  const [dir] = process.argv.slice(2)
  if (dir === undefined) {
    console.error("usage: bun tools/pcb/select-candidate.ts <board-dir>   (make -C <board-dir> pcb-select)")
    process.exit(2)
  }
  try {
    const s = selectCandidate(dir)
    console.log(`SELECTED seed ${s.selected.seed}: ${s.selected.vias} via(s), the fewest of the passing runs (tie-break: ${s.tieBreak})`)
    for (const p of s.passing) console.log(`  pass  seed ${p.seed}: ${p.vias} via(s)`)
    for (const r of s.notPassing) console.log(`  ${r.verdict.padEnd(5)} seed ${r.seed}: ${r.vias ?? "no"} via(s), not a candidate`)
    for (const u of s.unfinished) console.log(`  unfinished seed ${u}: no run.json, not a candidate`)
    console.log(`(written to ${path.join(path.resolve(dir), RUNS_DIR, SELECTION_FILE)}; the selection judges nothing, the verdict is the owner's)`)
  } catch (error) {
    console.error(`REFUSED: ${error instanceof Error ? error.message : String(error)}`)
    process.exit(2)
  }
}
