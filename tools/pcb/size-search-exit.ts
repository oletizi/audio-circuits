/**
 * WHAT THE SIZE SEARCH CLI PRINTS AND EXITS WITH (`./size-search-cli.ts`), kept apart so it can be tested without a run.
 *
 * 0   the smallest passing candidate was found and the engine ran end to end at two sizes.
 * 2   a refusal, `SEARCH STOPPED` included: some size was never judged (relaunch resumes).
 * 3   the largest candidate was judged and no seed passed: what fails is not for want of room (G340).
 * 4   the smallest passing candidate was found but the two-sizes rule is UNMET (no larger size was left to run). It is
 *     not 0, because 0 would read as the rule met, and not 2, because 2 means the search did not finish and a relaunch
 *     would only replay it: the answer is real and recorded, and the owner decides what the unmet rule means.
 */
import { SEARCH_STOPPED, sizeKey, type SizeRecord } from "./size-search.ts"
import type { BisectOutcome } from "./size-search-bisect.ts"

export const EXIT_FOUND = 0
export const EXIT_REFUSED = 2
export const EXIT_EXHAUSTED = 3
export const EXIT_RULE_UNMET = 4

type Size = { readonly width: number; readonly height: number }

function sizeAt(candidates: readonly Size[], index: number): Size {
  const size = candidates[index]
  if (size === undefined) throw new Error(`size-search-exit: no candidate at index ${index} of ${candidates.length}`)
  return size
}

/** The closing lines and exit code for a finished search; the per-size listing is printed before these. */
export function closing(outcome: BisectOutcome, candidates: readonly Size[]): { readonly lines: readonly string[]; readonly code: number } {
  if (outcome.kind === "found") {
    return { lines: [`DONE: the smallest passing candidate is ${sizeKey(sizeAt(candidates, outcome.answer))}`], code: EXIT_FOUND }
  }
  if (outcome.kind === "found-unmet") {
    return {
      lines: [
        `DONE, BUT THE END-TO-END RULE IS UNMET: the smallest passing candidate is ${sizeKey(sizeAt(candidates, outcome.answer))}, ` +
          `yet the engine ran end to end at ${outcome.endToEndSizes} size(s), not two, and no larger candidate is left to run`,
      ],
      code: EXIT_RULE_UNMET,
    }
  }
  return {
    lines: [
      `DONE: the largest candidate, ${sizeKey(sizeAt(candidates, candidates.length - 1))}, was judged by the engine and no seed passed, ` +
        "so what fails is not for want of room; no smaller size was tried (decision G340). The failing checks are listed above.",
    ],
    code: EXIT_EXHAUSTED,
  }
}

/** The line and exit code for a thrown error: `SEARCH STOPPED` is printed as is, anything else as a refusal. */
export function refusal(error: unknown): { readonly line: string; readonly code: number } {
  const message = error instanceof Error ? error.message : String(error)
  return { line: message.startsWith(SEARCH_STOPPED) ? message : `REFUSED: ${message}`, code: EXIT_REFUSED }
}

/** Every size tried, with each seed's verdict and the checks that failed; printed before `closing`, so exit 3 shows why. */
export function listing(records: readonly SizeRecord[]): readonly string[] {
  return records.flatMap((r) => [
    `${sizeKey(r)}  identity ${r.identity}`,
    ...r.seeds.map((s) => `  seed ${s.seed}: ${s.verdict}${s.failing.length > 0 ? ` - ${s.failing.join("; ")}` : ""}`),
  ])
}
