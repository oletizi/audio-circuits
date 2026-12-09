/**
 * THE SIZES A SIZE SEARCH TRIES (h7 Seed bench board plan, Task 10): one side fixed, the other stepped up from a lower
 * bound. Kept apart from `./size-search.ts` so a circuit's outline module can take the ONE rounding from here
 * (`circuits/h7-seed-bench/layout/outline-size.ts` `outlineLowerBound`, Task 8 review m6) without importing the runner.
 */

const r6 = (v: number): number => Math.round(v * 1e6) / 1e6

/**
 * `height` is `panelSide`; `width`, the depth, ascends in `stepMm` steps from `lowerBound / panelSide` rounded up to
 * the next multiple of `stepMm`, up to and including `maxDepth`. `lowerBound` is an AREA in mm^2. A bound whose first
 * depth already exceeds `maxDepth` is refused, naming both figures: no size fits, and the envelope is not widened here.
 */
export function outlineCandidates(lowerBound: number, panelSide: number, maxDepth: number, stepMm: number): readonly { readonly width: number; readonly height: number }[] {
  for (const [name, v] of [["lowerBound", lowerBound], ["panelSide", panelSide], ["maxDepth", maxDepth], ["stepMm", stepMm]] as const) {
    if (!Number.isFinite(v) || v <= 0) throw new Error(`outlineCandidates: ${name} ${v} is not a positive figure`)
  }
  const first = Math.ceil(r6(lowerBound / panelSide) / stepMm) * stepMm
  if (first > maxDepth + 1e-9) {
    throw new Error(
      `outlineCandidates: a lower bound of ${r6(lowerBound)} mm^2 at ${panelSide} mm on the panel side needs ${first} mm of depth, ` +
        `past the ${maxDepth} mm maximum depth. No candidate size fits; the envelope is the owner's and is not widened here.`,
    )
  }
  const out: { width: number; height: number }[] = []
  for (let k = 0; ; k++) {
    const width = r6(first + k * stepMm)
    if (width > maxDepth + 1e-9) break
    out.push({ width, height: panelSide })
  }
  return out
}
