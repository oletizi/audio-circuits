Final re-review: shared supplier rate limit (eb313c2d..7a439c57)

Finding verdicts

- I1 unit tier red: RESOLVED. Cross-process test moved to integration/suppliers/limiter-cross-process.test.ts (300 ms interval, 250 ms floor); both 20_000 timeouts gone from limiter.test.ts. `bun test tests/test-limit.test.ts tests/suppliers/access/`: 42 pass, 0 fail. The integration test passes (`bun test ./integration/suppliers/limiter-cross-process.test.ts`, 1 pass; the directory filter `integration/suppliers/` matches nothing under bun, so the file needs a ./ path).
- M1 clock stepped backwards: DECLINE HOLDS. RateLimiterQueue.js:116-141 runs the expiresUnixAt sweep only inside _processFIFO, which runs from the wait timer (setTimeout of msBeforeNext, lines 96/163) or after a consume. Deadline is in unix seconds (line 138). So passing it would not shorten the stall; the spec's Known imprecision now records this.
- M2 daily point spent on unsent request: RESOLVED (recorded as a spec bullet; the criterion was recording).
- M3 CLAUDE.md: RESOLVED (CLAUDE.md now says "resets the local count (not the site's own)").
- M4 deletion comment: RESOLVED (engines.test.ts comment now says dropped, not replaced; spec bullet names block(key, secDuration)).
- M5 token exchange slot: RESOLVED (new test uses real digikeySite, asserts token POST then API call at least 190 ms apart; passes).
- Deferred minor 3 (AbortError finality): RESOLVED (new test, passes).
- Deferred minor 4: RESOLVED with I1.
- Deferred minor 5 (figures in comment): RESOLVED (limiter.ts:104-106 points to the execution record).

New findings

- Minor: the comment at limiter.ts points to docs/superpowers/plans/2026-12-28-shared-rate-limit-execution/, which I did not verify exists on disk (it may be created when the plan record is committed). Check before closing.
- Minor: the new Digi-Key test and the integration test's 190/250 ms floors are timing-based; low risk at these margins, noted only.

Verdict: all findings resolved or validly declined, no new Critical or Important breakage.
