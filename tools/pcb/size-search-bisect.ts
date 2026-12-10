/**
 * THE OUTLINE SEARCH DRIVER (owner decision G340): probes sizes in the order `./outline-bisect.ts` gives, one size at a
 * time through `searchOutline` (`./size-search.ts`), which stages, runs the seeds, records, and resumes by identity.
 *
 * A size PASSES when any of the seeds passed and FAILS when every seed was judged failing; a size a seed refused stops the
 * search (`searchOutline` throws `SEARCH STOPPED`) and is never taken for either. Replaying recorded verdicts costs no
 * engine run, so a relaunch walks the same probes and continues where it stopped.
 *
 * THE ENGINE RUNS END TO END AT AT LEAST TWO SIZES: the largest size and the answer normally already count; if fewer than
 * two do, the next larger unrecorded sizes are run one at a time until two do or the list ends.
 */
import type { PcbBoardConfig } from "./board-config.ts"
import { nextProbe, type SizeVerdict } from "./outline-bisect.ts"
import { searchOutline, sizeKey, type SearchOptions, type SizeRecord } from "./size-search.ts"

export type BisectOutcome =
  | { readonly kind: "found"; readonly answer: number; readonly records: readonly SizeRecord[] }
  | { readonly kind: "largest-fails"; readonly records: readonly SizeRecord[] }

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

export async function searchOutlineBisect(
  config: PcbBoardConfig,
  candidates: readonly { readonly width: number; readonly height: number }[],
  seeds: readonly number[],
  options: SearchOptions,
): Promise<BisectOutcome> {
  const log = options.log ?? ((line: string) => console.log(line))
  const verdicts = new Map<number, SizeVerdict>()
  const records = new Map<number, SizeRecord>()
  const run = async (index: number, why: string): Promise<void> => {
    const size = candidates[index]
    if (size === undefined) throw new Error(`no candidate at index ${index}`)
    log(`PROBE ${sizeKey(size)}: ${why}`)
    const [record] = await searchOutline(config, [size], seeds, options)
    if (record === undefined) throw new Error(`searchOutline recorded no size for ${sizeKey(size)}`)
    records.set(index, record)
    verdicts.set(index, sizeVerdict(record, seeds))
  }
  const ordered = (): readonly SizeRecord[] => [...records.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r)
  const first = candidates[0]
  const last = candidates[candidates.length - 1]
  const span = first === undefined || last === undefined ? "none" : `${sizeKey(first)}..${sizeKey(last)}`
  for (;;) {
    const step = nextProbe(candidates.length, verdicts)
    if (step.kind === "largest-fails") {
      log(`LARGEST FAILS: ${sizeKey(candidates[candidates.length - 1] ?? { width: 0, height: 0 })} (the largest of ${span}) has no passing seed, so what fails is not for want of room`)
      return { kind: "largest-fails", records: ordered() }
    }
    if (step.kind === "done") {
      const answer = candidates[step.answer]
      log(`BISECTED: ${answer === undefined ? "?" : sizeKey(answer)} is the smallest passing candidate (index ${step.answer} of ${candidates.length})`)
      let next = step.answer + 1
      while ([...records.values()].filter(endToEnd).length < 2 && candidates[next] !== undefined) {
        // Larger than the answer, so it only adds a run through the engine; its verdict does not move the bracket.
        if (!records.has(next)) await runExtra(next)
        next += 1
      }
      return { kind: "found", answer: step.answer, records: ordered() }
    }
    const lo = [...verdicts].filter(([, v]) => v === "fail").map(([i]) => i)
    const hi = [...verdicts].filter(([, v]) => v === "pass").map(([i]) => i)
    const loSize = lo.length === 0 ? first : candidates[Math.max(...lo)]
    const hiSize = hi.length === 0 ? last : candidates[Math.min(...hi)]
    await run(step.index, verdicts.size === 0 ? `the largest candidate first, to find out whether any size passes (range ${span})` : `bracket ${loSize === undefined ? "?" : sizeKey(loSize)}${lo.length === 0 ? " (lowest, not yet probed)" : " (fails)"} .. ${hiSize === undefined ? "?" : sizeKey(hiSize)} (passes)`)
  }

  async function runExtra(index: number): Promise<void> {
    const size = candidates[index]
    if (size === undefined) return
    log(`the engine has run end to end at ${[...records.values()].filter(endToEnd).length} size(s); the next larger, ${sizeKey(size)}, is run as well`)
    const [record] = await searchOutline(config, [size], seeds, options)
    if (record !== undefined) records.set(index, record)
  }
}
