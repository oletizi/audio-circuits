/**
 * THE OUTLINE SEARCH DRIVER (owner decision G340): probes sizes in the order `./outline-bisect.ts` gives, one size at a
 * time through `searchOutline` (`./size-search.ts`), which stages, runs the seeds, records, and resumes by identity.
 *
 * A size PASSES when any of the seeds passed and FAILS when every seed was judged failing; a size a seed refused stops the
 * search (`searchOutline` throws `SEARCH STOPPED`) and is never taken for either. Replaying recorded verdicts costs no
 * engine run, so a relaunch walks the same probes and continues where it stopped.
 *
 * THE ENGINE RUNS END TO END AT AT LEAST TWO SIZES: the largest size and the answer normally already count; if fewer than
 * two do, the next larger sizes are run one at a time until two do or the list ends. If the list ends first the outcome
 * is `found-unmet`, never `found`: the answer is real but the rule was not met, and the CLI exits with its own code.
 */
import type { PcbBoardConfig } from "./board-config.ts"
import { nextProbe, type SizeVerdict } from "./outline-bisect.ts"
import { searchOutline, sizeKey, type SearchOptions, type SizeRecord } from "./size-search.ts"

export type BisectOutcome =
  | { readonly kind: "found"; readonly answer: number; readonly records: readonly SizeRecord[] }
  | { readonly kind: "found-unmet"; readonly answer: number; readonly endToEndSizes: number; readonly records: readonly SizeRecord[] }
  | { readonly kind: "largest-fails"; readonly records: readonly SizeRecord[] }

type Size = { readonly width: number; readonly height: number }

/** A size record whose some seed went through every step: a pass, or a fail not stopped at an engine step. */
export const endToEnd = (r: SizeRecord): boolean =>
  r.seeds.some((s) => s.verdict === "pass" || (s.verdict === "fail" && !s.failing.some((f) => f.startsWith("stopped: "))))

/** The record's verdict for the seeds asked; a refused seed never reaches here (the search stopped on it). */
function sizeVerdict(record: SizeRecord, seeds: readonly number[]): SizeVerdict {
  const asked = record.seeds.filter((s) => seeds.includes(s.seed))
  if (asked.some((s) => s.verdict === "pass")) return "pass"
  if (asked.length === seeds.length && asked.every((s) => s.verdict === "fail")) return "fail"
  throw new Error(`size ${sizeKey(record)} has no passing seed and not every asked seed (${seeds.join(",")}) judged failing; the search does not take it for a fail`)
}

function at(candidates: readonly Size[], index: number): Size {
  const size = candidates[index]
  if (size === undefined) throw new Error(`searchOutlineBisect: no candidate at index ${index} of ${candidates.length}; the probe order was computed for another list`)
  return size
}

export async function searchOutlineBisect(
  config: PcbBoardConfig,
  candidates: readonly Size[],
  seeds: readonly number[],
  options: SearchOptions,
): Promise<BisectOutcome> {
  const log = options.log ?? ((line: string) => console.log(line))
  const verdicts = new Map<number, SizeVerdict>()
  const records = new Map<number, SizeRecord>()
  const ordered = (): readonly SizeRecord[] => [...records.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r)
  const runSize = async (index: number): Promise<SizeRecord> => {
    const size = at(candidates, index)
    const [record] = await searchOutline(config, [size], seeds, options)
    if (record === undefined) throw new Error(`searchOutline recorded no size for ${sizeKey(size)}`)
    records.set(index, record)
    return record
  }
  const span = `${sizeKey(at(candidates, 0))}..${sizeKey(at(candidates, candidates.length - 1))}`
  for (;;) {
    const step = nextProbe(candidates.length, verdicts)
    if (step.kind === "largest-fails") {
      log(`LARGEST FAILS: ${sizeKey(at(candidates, candidates.length - 1))} (the largest of ${span}) has no passing seed, so what fails is not for want of room`)
      return { kind: "largest-fails", records: ordered() }
    }
    if (step.kind === "done") {
      log(`BISECTED: ${sizeKey(at(candidates, step.answer))} is the smallest passing candidate (index ${step.answer} of ${candidates.length})`)
      let next = step.answer + 1
      while ([...records.values()].filter(endToEnd).length < 2 && next < candidates.length) {
        // Larger than the answer, so it only adds a run through the engine; its verdict does not move the bracket.
        if (!records.has(next)) {
          log(`the engine has run end to end at ${[...records.values()].filter(endToEnd).length} size(s); the next larger, ${sizeKey(at(candidates, next))}, is run as well`)
          await runSize(next)
        }
        next += 1
      }
      const count = [...records.values()].filter(endToEnd).length
      if (count < 2) {
        log(`END-TO-END RULE UNMET: the engine ran end to end at ${count} size(s) and no larger candidate is left to run; the answer stands but the rule is not met`)
        return { kind: "found-unmet", answer: step.answer, endToEndSizes: count, records: ordered() }
      }
      return { kind: "found", answer: step.answer, records: ordered() }
    }
    const failIndexes = [...verdicts].filter(([, v]) => v === "fail").map(([i]) => i)
    const passIndexes = [...verdicts].filter(([, v]) => v === "pass").map(([i]) => i)
    const bracketText =
      verdicts.size === 0
        ? `the largest candidate first, to find out whether any size passes (range ${span})`
        : `bracket ${failIndexes.length === 0 ? "below" : `${sizeKey(at(candidates, Math.max(...failIndexes)))} (fails)`} .. ${sizeKey(at(candidates, Math.min(...passIndexes)))} (passes)`
    log(`PROBE ${sizeKey(at(candidates, step.index))}: ${bracketText}`)
    verdicts.set(step.index, sizeVerdict(await runSize(step.index), seeds))
  }
}
