/**
 * The two test tiers and their limits (owner decision G352, docs/known-gaps.md; TESTING.md). Read by
 * `tools/test/run-tier.ts`, which runs a tier, and by `tests/test-limit.ts` and its test.
 */

/** Set by run-tier.ts in the environment of the `bun test` it runs, to the tier's name. */
export const TIER_ENV = "TEST_TIER"

export const TIERS = {
  // the per-test limit is the owner's "a second or so"; the run measured about 40 s on 2026-12-15
  unit: { dir: "./tests", perTestMs: 1_000, wholeRunMs: 5 * 60_000 },
  // per test: the slowest single test measured 47 s on 2026-12-15, with headroom for a slower machine
  integration: { dir: "./integration", perTestMs: 5 * 60_000, wholeRunMs: 60 * 60_000 },
} as const

export type TierName = keyof typeof TIERS

export function isTier(name: string): name is TierName {
  return Object.hasOwn(TIERS, name)
}
