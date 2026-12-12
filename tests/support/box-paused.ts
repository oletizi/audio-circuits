/**
 * The box-fitted h7 Seed prototype is paused (docs/known-gaps.md G334, G347).
 *
 * Its layout work stopped mid-change: the board file predates the small-pots
 * placement (G331), its criteria file predates the G332 packing, and the
 * board does not place with through-hole parts (G333). The checks below
 * describe that unfinished layout, so they fail until it is resumed, with
 * surface-mount parts, once the bench board has proven the circuit.
 *
 * G347 (the owner) chose to mark them skipped rather than change the paused
 * version. A skip is not a pass: each one keeps its body unchanged, is named
 * with the reason in the run's output, and is counted as a skip. To resume a
 * check, change its `pausedBoxTest(` back to `test(`.
 */
import { test } from "bun:test"

export const BOX_PAUSED =
  "PAUSED (G334, G347): box-fitted h7 Seed prototype layout, resumed with SMD parts once the circuit is proven"

type TestBody = Parameters<typeof test.skip>[1]
type TestOptions = Parameters<typeof test.skip>[2]

export function pausedBoxTest(name: string, body: TestBody, options?: TestOptions): void {
  test.skip(`${BOX_PAUSED} - ${name}`, body, options)
}
