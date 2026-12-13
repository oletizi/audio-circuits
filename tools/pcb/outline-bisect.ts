/**
 * THE OUTLINE SEARCH'S PROBE ORDER (owner decision G340; CR-BENCH-OUTLINE-SEARCH in docs/h7-seed-bench/decisions.md):
 * the largest candidate first, then halve. Candidates are addressed by INDEX into the ascending list, so every probe is a
 * real candidate and never a millimetre figure between two.
 *
 * `lo` is the largest index known to fail (below index 0 when none is), `hi` the smallest index known to pass. The
 * largest index is probed first: if it fails, what fails is not for want of room (`largest-fails`). Otherwise the middle
 * index between `lo` and `hi` is probed, a pass moving `hi` down and a fail moving `lo` up, until `hi` is index 0 or
 * `hi - lo` is 1; the answer is `hi`.
 *
 * The order is a PURE FUNCTION of the candidate count and the verdicts so far, so a relaunch that replays recorded
 * verdicts reaches the same next probe. It rests on the assumption the ascending search made, that a size that passes
 * means every larger size passes; a verdict map that contradicts it is refused rather than searched on.
 */

export type SizeVerdict = "pass" | "fail"

export type Probe =
  | { readonly kind: "probe"; readonly index: number }
  | { readonly kind: "done"; readonly answer: number }
  | { readonly kind: "largest-fails" }

/** The bracket the next probe halves: `lo` is -1 when no size is known to fail. */
export function bracket(candidateCount: number, verdicts: ReadonlyMap<number, SizeVerdict>): { readonly lo: number; readonly hi: number } | null {
  if (!Number.isInteger(candidateCount) || candidateCount < 1) {
    throw new Error(`nextProbe: ${candidateCount} candidate sizes. There is no candidate to probe; pass the list outlineCandidates(...) returned, which is not defaulted.`)
  }
  let lo = -1
  let hi = candidateCount
  for (const index of verdicts.keys()) {
    if (!Number.isInteger(index) || index < 0 || index >= candidateCount) {
      throw new Error(`nextProbe: a verdict at index ${index} is outside the ${candidateCount} candidates (0..${candidateCount - 1}); the verdict map was built from another candidate list.`)
    }
  }
  for (const [index, verdict] of verdicts) {
    if (verdict === "pass") hi = Math.min(hi, index)
  }
  for (const [index, verdict] of verdicts) {
    if (verdict !== "fail") continue
    if (index >= hi) {
      throw new Error(
        `nextProbe: index ${index} failed but index ${hi} (a smaller size) passed, so the verdicts are not monotone in size. ` +
          "The bisection assumes a size that passes means every larger size passes (G340); it does not search on past a contradiction.",
      )
    }
    lo = Math.max(lo, index)
  }
  return hi === candidateCount ? null : { lo, hi }
}

/** What to do next (module comment); the exact sequence of probes is a function of the arguments alone. */
export function nextProbe(candidateCount: number, verdicts: ReadonlyMap<number, SizeVerdict>): Probe {
  const known = bracket(candidateCount, verdicts)
  if (known === null) {
    // Nothing is known to pass: the largest candidate has not been probed, or it failed.
    return verdicts.get(candidateCount - 1) === "fail" ? { kind: "largest-fails" } : { kind: "probe", index: candidateCount - 1 }
  }
  const { lo, hi } = known
  if (hi === 0 || hi - lo === 1) return { kind: "done", answer: hi }
  return { kind: "probe", index: Math.floor((lo + hi) / 2) }
}
