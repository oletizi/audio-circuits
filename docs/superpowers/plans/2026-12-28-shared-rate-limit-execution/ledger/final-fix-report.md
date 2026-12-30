Final-review fix report: shared supplier rate limit

Findings

I1 (Important, unit tier red): FIXED, option (a). The cross-process spacing test moved to
integration/suppliers/limiter-cross-process.test.ts, interval widened to 300 ms with a 250 ms floor (deferred minor 4).
Removed from tests/suppliers/access/limiter.test.ts, and the explicit 20_000 on "a spent daily budget is seen by another
process" deleted. The file header was updated to point to the integration test.

M1 (clock stepped backwards): NOT FIXED. The suggested mechanism does not meet its criterion. In
node_modules/rate-limiter-flexible/lib/RateLimiterQueue.js the deadline is checked only inside _processFIFO, which runs
when the wait timer fires (msBeforeNext, i.e. after the very hour the fix should avoid). The deadline is also in unix
seconds. So passing it would not shorten the stall. Recorded in the spec's Known imprecision.

M2 (daily point spent on an unsent request): recorded as one bullet in the spec's Known imprecision.

M3 (CLAUDE.md "resets the budgets"): CLAUDE.md:548-549 now says deleting the file "resets the local count (not the site's own)".

M4 / deferred minor 1 (deletion comment): tests/suppliers/access/engines.test.ts comment at the deletion (around :235) now says
the hold is dropped, not replaced, and why it has no practical effect; spec Known imprecision has the matching bullet
(including the block(key, secDuration) option for the owner).

M5 / deferred minor 2 (token exchange slot): new test "the Digi-Key token exchange takes a slot" in
tests/suppliers/access/limiter.test.ts (real digikeySite, 200 ms interval; token POST then API call at least 190 ms apart).

Deferred minor 3 (AbortError finality): fixed anyway since the file was reopened: "a limiter refusal is final even when the
site would call it a rate refusal" in limiter.test.ts.

Deferred minor 4: settled with I1 (see above). Ran the integration test 3 times, 1 pass each.

Deferred minor 5 (figures in limiter.ts comment): tools/suppliers/access/limiter.ts:104-106 now keeps the reason and points to
docs/superpowers/plans/2026-12-28-shared-rate-limit-execution/ instead of quoting counts.

Verification

- bun test tests/test-limit.test.ts: 4 pass, 0 fail
- bun test tests/suppliers/: 169 pass, 0 fail
- bun test ./integration/suppliers/limiter-cross-process.test.ts (x3): 1 pass, 0 fail each
- bun run typecheck: clean
- test-access-* directories in $TMPDIR: 0 before, 0 after (access-limiter-* also 0)
- bun run test (unit tier): 4992 pass, 3 fail, all unrelated and named in the review:
  - the real converter prints a multi-page PDF from a page with the guide's print CSS (print-pdf)
  - the bench is isolated from the box version > no bench file ... (bench-isolation)
  - h7-seed-stack-controls: kicad-cli's export of the root, right now, agrees with the whole board model
