## Global Constraints

- Standard engines only (G390): no hand-written pacing, counting, window, expiry or retry logic. Configure rate-limiter-flexible, drizzle-orm and p-retry.
- No insurance (in-memory) limiter and no fallback: a limiter store that cannot be opened, or that errors, refuses with an error naming the file; nothing is sent.
- Rates: Mouser one request per 2,000 ms (`MOUSER_MIN_INTERVAL_MS`, unchanged), Digi-Key one per 500 ms (`DIGIKEY_MIN_INTERVAL_MS`, unchanged). Mouser daily cap 1,000 (published at https://www.mouser.com/apihome); Digi-Key has no published fixed daily figure, so its daily cap is declared absent with that reason in a comment.
- Daily cap spent: the request is refused without sending and without waiting; the error names the site and how long until the budget frees.
- Every request actually sent takes an interval slot: each p-retry attempt and the Digi-Key token exchange included.
- An interval of 0 or less is refused at layer creation (the engine reads a zero duration as never resetting).
- Real limiter file: `~/.cache/audio-circuits/suppliers/ratelimit.sqlite`, exported as `supplierLimiterFile(home: string): string` from access.ts beside `supplierCacheFile`.
- Client code (mouser.ts, digikey.ts, clients.ts and everything above) does not change (G392).
- TypeScript: no `any`, no `as` except `as const`, no ts-ignore, relative `.ts` imports, files under 500 lines, no fallbacks or mock data outside tests.
- Exact dependency versions in package.json, as the existing ones are. Remove p-queue.
- Tests use `freshTempScratch` plus `afterAll(cleanUpTempScratch)` (tests/stripboard/temp-scratch.test.ts guards this); never the real ~/.cache files.
- No `#` inside Bash heredocs or multi-line quoted args (Write a file, `git commit -F`); no sed writes; no git hooks, never --no-verify; no AI attribution in commits; commit explicit paths and push.
- Never run `git remote -v` in .tools/krt; never read, print or log the supplier credential files (only tools/suppliers/credentials.ts reads them).
- Never add or delete the untracked drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/.
- Both freeze guards exit 0 before every commit:
  `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh` and
  `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`

## Review Focus

- Three commands started at the same moment against one site: their requests, taken together, keep the site's spacing (Task 1 cross-process test).
- A spent daily budget left by one process is seen by the next process (Task 1 test).
- The limiter file is unopenable (a directory at its path): refuses at creation, sends nothing (Task 1 test).
- A rate refusal retried by p-retry: the retry attempt still waits for an interval slot (Task 1 test).
- A daily-cap refusal from Mouser itself (MaxCallPerDay) is not retried and surfaces (already pinned by sites.test.ts; Task 1 must keep it passing).

