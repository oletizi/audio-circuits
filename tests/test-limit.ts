/**
 * Loaded before every `bun test` run by bunfig.toml's `[test].preload`. Owner decision G352 (docs/known-gaps.md): a
 * unit test takes a second or so at most, and the slow tests are a separate tier. TESTING.md says which is which.
 *
 * THIS FILE DOES NOT SET THE LIMIT, BECAUSE IT CANNOT. Measured on bun 1.3.8, 2026-12-15: a preload's
 * `setDefaultTimeout` holds for the FIRST test file of a run only, and every later file falls back to bun's default of
 * 5 s; a `beforeAll` in the preload does no better, and bunfig.toml's `[test]` table has no timeout key bun honours.
 * Only `bun test --timeout <ms>` holds across every file, so the limit is passed by `tools/test/run-tier.ts`, which
 * `bun run test` and `bun run test:integration` go through. (A first version of this file set the limit here and was
 * believed for one unit-tier run, which held only its first file to one second.)
 *
 * What it does instead: a run that did not come through run-tier.ts says so, once, on stderr, so a plain `bun test` is
 * never mistaken for a checked one. It is not refused: a single file run by hand, or by a board's `make check`, is
 * ordinary, and its limit is whatever `--timeout` it was given.
 */
import { TIER_ENV } from "../tools/test/tiers.ts"

if (process.env[TIER_ENV] === undefined) {
  console.error(
    "test-limit.ts: this run did not come through tools/test/run-tier.ts, so no tier limit is set: a test's limit is " +
      "this command's --timeout, or bun's default of 5 s. `bun run test` runs the unit tier at 1 s a test; " +
      "`bun run test:integration` runs the integration tier (TESTING.md).",
  )
}
